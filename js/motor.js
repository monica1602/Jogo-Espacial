// Motor de engenharia e simulação do Mission Architect Lab.
// Funções puras: recebem um "projeto" (decisões do jogador) e devolvem números + explicações.
import { CONST, BANDAS, ESTACOES, BARRAMENTOS, INSTRUMENTOS, PAINEIS, RTG, BATERIA, ANTENA, TX, ARMAZ,
  PROPULSOES, LANCADORES, NIVEIS, CENARIOS, EVENTOS } from './dados.js';
import { EFEMERIDES } from './efemerides.js';

export const LANCAMENTO = '2029-01-01';
const MESES = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Jun: 5, Jul: 6, Aug: 7, Sep: 8, Oct: 9, Nov: 10, Dec: 11 };

export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export function rng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
export const clonar = (o) => JSON.parse(JSON.stringify(o));

// ---------- efemérides reais (JPL Horizons) ----------
function mesDe(dataTxt) { const [a, m] = dataTxt.split('-'); return (+a - 2029) * 12 + MESES[m]; }
export function efemerideMes(nome, mes) {
  const lin = EFEMERIDES.alvos[nome];
  const doMes = lin.filter(l => mesDe(l[0]) === mes);
  const amostras = doMes.length ? doMes : [lin[mes < 0 ? 0 : lin.length - 1]];
  const media = (i) => amostras.reduce((s, l) => s + l[i], 0) / amostras.length;
  return { r: media(1), delta: media(2), sot: Math.min(...amostras.map(l => l[3])) };
}

// ---------- física simplificada ----------
export function lambda(freq) { return CONST.C / freq; }
export function ganhoParabolica(D, freq, eta = ANTENA.eta) { return eta * (Math.PI * D / lambda(freq)) ** 2; }
// Equação de Friis + limite de Shannon simplificado (Eb/N0 exigido): taxa = Pr / (k·T·Eb/N0)
export function taxaEnlaceMbps({ banda, antenaD, txW }, distKm, estacaoId) {
  const b = BANDAS[banda]; const est = ESTACOES[estacaoId];
  const gt = b.ganhoFixo ?? ganhoParabolica(antenaD, b.freq);
  const gr = ganhoParabolica(est.D, b.freq, est.eta);
  const tsys = banda === 'UHF' ? Math.max(est.tsys, 500) : est.tsys;
  const pr = txW * gt * gr * (lambda(b.freq) / (4 * Math.PI * distKm * 1000)) ** 2;
  const bps = pr / (CONST.K * tsys * CONST.EBN0);
  return Math.min(bps / 1e6, b.maxMbps) * (b.disponibilidade ?? 1);
}
export function geracaoSolar(painel, distSolUA) {
  const t = PAINEIS[painel.tec];
  return painel.area * CONST.SOLAR * t.eficiencia * 0.85 / (distSolUA ** 2);
}
export function fatorSMAD(f) { return f >= 1 ? Infinity : (f / CONST.XE + (1 - f) / CONST.XD) / (1 - f); }
export function propelente(massaSeca, dvKms, isp) {
  if (!isp || dvKms <= 0) return 0;
  return massaSeca * (Math.exp(dvKms * 1000 / (isp * CONST.G0)) - 1);
}

function contexto(p) {
  const c = CENARIOS[p.cenario]; const o = c.orbitas[p.orbita]; const n = NIVEIS[p.nivel];
  return { c, o, n, bus: BARRAMENTOS[p.barramento], prop: PROPULSOES[p.propulsao], lan: LANCADORES[p.lancador],
    orcamento: Math.round(c.orcamento * n.fatorOrcamento), prazo: Math.round(c.prazoMeses * n.fatorPrazo) };
}
function listaInstr(p) { return Object.entries(p.instrumentos || {}).map(([id, v]) => ({ id, ...INSTRUMENTOS[id], ciclo: v.ciclo })); }
function radFator(o, p) { return 1 + o.radiacao * (1 - 0.35 * p.blindagem); }

export function distanciasOperacao(p, mesesCruzeiro) {
  const { c, o } = contexto(p);
  const n = Math.max(1, Math.round(p.duracaoAnos * 12));
  const out = [];
  for (let m = 0; m < n; m++) {
    if (c.efemeride) { const e = efemerideMes(c.efemeride, mesesCruzeiro + m); out.push({ distKm: e.delta * CONST.UA_KM, distSol: e.r, sot: e.sot }); }
    else out.push({ distKm: o.distKm, distSol: o.distSol, sot: 180 });
  }
  return out;
}

// ---------- avaliação estática (painel de recursos + assistente de engenharia) ----------
export function avaliar(p) {
  const { c, o, n, bus, prop, lan, orcamento, prazo } = contexto(p);
  const inst = listaInstr(p);
  const anos = p.duracaoAnos;
  const problemas = [];
  const add = (nivel, area, msg, sugestao) => problemas.push({ nivel, area, msg, sugestao });

  // massa seca
  const m = {
    barramento: bus.massa * (p.redundancia ? 1.12 : 1),
    instrumentos: inst.reduce((s, i) => s + i.massa, 0),
    paineis: p.painel.area * PAINEIS[p.painel.tec].kgM2,
    rtg: p.rtg * RTG.massa,
    bateria: p.bateriaWh / BATERIA.whKg,
    antena: BANDAS[p.banda].ganhoFixo ? 0.8 : ANTENA.massaBase + ANTENA.kgPorM2 * Math.PI * (p.antenaD / 2) ** 2,
    transmissor: TX.massaBase + TX.kgPorW * p.txW,
    armazenamento: p.armazenamentoGb / 1000 * ARMAZ.kgPorTb,
    propulsao: prop.massa,
  };
  let seca = Object.values(m).reduce((s, x) => s + x, 0);
  m.blindagem = seca * 0.03 * p.blindagem; seca += m.blindagem;
  const dvNec = o.dvInsercao + o.dvAno * anos;
  const dvCarregado = prop.isp ? dvNec * (1 + p.margemDv) : 0;
  const mProp = propelente(seca, dvCarregado, prop.isp);
  const total = seca + mProp;
  const capacidade = (lan.orbitasFixas && !o.rideshare) ? 0 : (lan.cap[o.classe] || 0);
  const margemMassa = capacidade ? (capacidade - total) / capacidade : -1;

  // tempo de empuxo da propulsão iônica (a = F/m)
  let mesesEmpuxo = 0;
  if (prop.empuxoN) mesesEmpuxo = (o.dvInsercao * 1000) / (prop.empuxoN / total) / (86400 * 30.44);
  const mesesCruzeiro = Math.round(Math.max(o.mesesCruzeiro || 0, mesesEmpuxo * 1.1));

  // energia
  const dist = distanciasOperacao(p, mesesCruzeiro);
  const distSolPior = Math.max(...dist.map(d => d.distSol));
  const distKmMedia = dist.reduce((s, d) => s + d.distKm, 0) / dist.length;
  const distKmPior = Math.max(...dist.map(d => d.distKm));
  const fracContato = Math.min(1, o.contatoH / 24);
  const txDC = p.txW / TX.eficienciaDC;
  const potBus = bus.potBase * (p.redundancia ? 1.1 : 1);
  const potInstrMedia = inst.reduce((s, i) => s + i.pot * i.ciclo, 0);
  const potMedia = potBus + potInstrMedia + txDC * fracContato;
  const potPico = potBus + inst.reduce((s, i) => s + i.pot, 0) + txDC;
  const k = fatorSMAD(o.eclipseFrac);
  const degAno = PAINEIS[p.painel.tec].degAno * (0.5 + o.radiacao);
  const solarBOL = geracaoSolar(p.painel, Math.min(...dist.map(d => d.distSol)));
  const solarEOL = geracaoSolar(p.painel, distSolPior) * (1 - degAno) ** anos;
  const rtgBOL = p.rtg * RTG.potBOL; const rtgEOL = rtgBOL * (1 - RTG.degAno) ** anos;
  const demanda = (R) => R + Math.max(0, potMedia - R) * k;
  const margemEnergiaBOL = (solarBOL + rtgBOL) / demanda(rtgBOL) - 1;
  const margemEnergiaEOL = (solarEOL + rtgEOL) / demanda(rtgEOL) - 1;
  const dod = (o.classe === 'LEO') ? 0.3 : 0.6;
  const energiaEclipse = Math.max(0, potMedia - rtgBOL) * o.eclipseH;
  const bateriaNec = Math.max(energiaEclipse / (dod * 0.9), potBus * 1 / 0.8);
  const margemBateria = p.bateriaWh / bateriaNec - 1;

  // dados
  const geradoGbDia = inst.reduce((s, i) => s + i.taxa * i.ciclo, 0) * o.eficienciaObs * 86400 / 1000;
  const taxaMedia = taxaEnlaceMbps(p, distKmMedia, c.estacao);
  const taxaPior = taxaEnlaceMbps(p, distKmPior, c.estacao);
  const downGbDia = taxaMedia * o.contatoH * 3600 / 1000;
  const downPiorGbDia = taxaPior * o.contatoH * 3600 / 1000;
  const retorno = geradoGbDia > 0 ? Math.min(1, downGbDia / geradoGbDia) : 1;
  const armazNec = geradoGbDia * Math.max(0.2, 1 - fracContato) * 1.5;

  // custo (M$ de jogo)
  const custo = {
    barramento: bus.custo * (p.redundancia ? 1.25 : 1),
    instrumentos: inst.reduce((s, i) => s + i.custo, 0),
    energia: p.painel.area * PAINEIS[p.painel.tec].custoM2 + p.rtg * RTG.custo + p.bateriaWh * BATERIA.custoWh,
    comunicacao: (BANDAS[p.banda].ganhoFixo ? 0.5 : ANTENA.custoBase + ANTENA.custoM2 * p.antenaD ** 2) + TX.custoBase + TX.custoW * p.txW + p.armazenamentoGb / 1000 * ARMAZ.custoTb,
    propulsao: prop.custo, blindagem: p.blindagem * bus.custo * 0.05,
    lancamento: lan.custo, operacoes: c.custoOpsAno * anos,
  };
  const subtotal = Object.values(custo).reduce((s, x) => s + x, 0);
  custo.reserva = subtotal * p.reserva;
  const custoTotal = subtotal + custo.reserva;

  // cronograma
  const mesesDev = Math.max(bus.meses, ...inst.map(i => i.meses), 0) + 8 + (p.rtg ? RTG.meses : 0) + (p.redundancia ? 2 : 0) + (p.propulsao === 'ionica' ? 4 : 0);

  // risco (parâmetros de jogo)
  const rf = radFator(o, p);
  const riscoBusAno = (bus.risco * (p.redundancia ? 0.4 : 1) + TX.risco + BATERIA.risco + prop.risco + p.rtg * RTG.risco) * rf;
  const riscoInstrAno = inst.reduce((s, i) => s + i.risco, 0) * rf;
  const probPerda = 1 - (1 - lan.risco) * (1 - riscoBusAno) ** anos;

  // ciência potencial por objetivo
  const funcoesGb = {};
  for (const i of inst) for (const f of i.funcoes) funcoesGb[f] = (funcoesGb[f] || 0) + i.taxa * i.ciclo * o.eficienciaObs * 86400 / 1000 * retorno * 365 * anos;
  const objetivos = c.objetivos.map(ob => {
    const selecionado = p.objetivos.includes(ob.id);
    const temInstr = inst.some(i => i.funcoes.includes(ob.funcao));
    const fator = (o.fatores[ob.funcao] ?? 1) * (ob.exigeFrio && !o.frio ? 0.3 : 1);
    const q = temInstr ? Math.min(1, (funcoesGb[ob.funcao] || 0) / ob.gbMissao) * fator : 0;
    return { ...ob, selecionado, temInstr, fator, q };
  });

  // ---------- regras do assistente de engenharia ----------
  const pct = (x) => `${Math.round(x * 100)}%`;
  if (!capacidade) add('bloqueio', 'Lançamento', `O ${lan.nome.toLowerCase()} não leva nada para a classe de órbita ${o.classe}.`, 'Escolha um lançador mais potente ou outra órbita.');
  else if (margemMassa < 0) add('bloqueio', 'Massa', `A espaçonave tem ${Math.round(total)} kg (${Math.round(mProp)} kg de propelente), mas o lançador só leva ${capacidade} kg a esta órbita.`, 'Reduza massa (instrumentos, painéis, propelente), use propulsão mais eficiente ou um lançador maior.');
  else if (margemMassa < 0.1) add('alerta', 'Massa', `Margem de massa de só ${pct(margemMassa)}. Espaçonaves costumam "engordar" durante o desenvolvimento.`, 'Prática comum: reservar 10–30% de margem de massa.');
  if (custoTotal > orcamento) add('bloqueio', 'Orçamento', `Custo de ${Math.round(custoTotal)} M$ ultrapassa o orçamento de ${orcamento} M$.`, 'Corte instrumentos secundários, use um lançador mais barato ou encurte a missão.');
  else if (custoTotal < orcamento * 0.5) add('dica', 'Orçamento', `Você está usando só ${pct(custoTotal / orcamento)} do orçamento.`, 'Há espaço para mais ciência ou mais confiabilidade.');
  if (p.reserva < 0.1) add('alerta', 'Orçamento', 'Reserva financeira abaixo de 10%: um problema no desenvolvimento pode estourar o orçamento.', 'Aumente a reserva para 10–20%.');
  if (margemEnergiaBOL < 0) add('bloqueio', 'Energia', `Mesmo no início da missão a geração (${Math.round(solarBOL + rtgBOL)} W) não cobre a demanda (${Math.round(demanda(rtgBOL))} W em luz solar, incluindo a recarga da bateria).`, 'Aumente a área dos painéis, use células mais eficientes ou reduza o ciclo de uso dos instrumentos.');
  else if (margemEnergiaEOL < 0) add('alerta', 'Energia', `No fim da missão (degradação + ${distSolPior.toFixed(2)} UA do Sol) a geração cai para ${Math.round(solarEOL + rtgEOL)} W: faltará energia.`, 'Os instrumentos serão desligados aos poucos. Aumente os painéis ou aceite perder ciência no fim.');
  else if (margemEnergiaEOL > 1) add('dica', 'Energia', `Margem de energia de ${pct(margemEnergiaEOL)} no fim da vida: painéis superdimensionados.`, `Reduzir a área economiza ${(p.painel.area * 0.3 * PAINEIS[p.painel.tec].kgM2).toFixed(0)} kg para cada 30% de área.`);
  if (margemBateria < 0) add('alerta', 'Bateria', `A bateria (${p.bateriaWh} Wh) é menor que o necessário (${Math.round(bateriaNec)} Wh) para atravessar eclipses de ${Math.round(o.eclipseH * 60)} min com descarga máxima de ${pct(dod)}.`, 'Os instrumentos terão de ser desligados no escuro. Aumente a bateria ou reduza o consumo.');
  if (p.propulsao === 'nenhuma' && o.dvInsercao > 0.01) add('bloqueio', 'Propulsão', `Esta órbita exige ${o.dvInsercao.toFixed(2)} km/s de Δv para inserção, mas a espaçonave não tem propulsão.`, 'Adicione um sistema de propulsão.');
  else if (p.propulsao === 'nenhuma' && o.dvAno > 0.01) add('alerta', 'Propulsão', `Sem propulsão não há como compensar ${(o.dvAno * 1000).toFixed(0)} m/s por ano (arrasto/perturbações).`, 'A órbita vai decair: a missão pode terminar mais cedo.');
  if (p.propulsao !== 'nenhuma' && p.margemDv < 0.05) add('alerta', 'Propulsão', 'Margem de Δv menor que 5%: dispersões do lançamento podem deixar a sonda sem combustível na inserção.', 'Use pelo menos 5–10% de margem.');
  if (p.propulsao === 'ionica') {
    const potCruzeiro = geracaoSolar(p.painel, 1) + rtgBOL;
    if (potCruzeiro < potBus + PROPULSOES.ionica.potW / CONST.XD) add('bloqueio', 'Propulsão', `O motor iônico precisa de ${PROPULSOES.ionica.potW} W, mas a geração no cruzeiro é ${Math.round(potCruzeiro)} W.`, 'Aumente muito a área de painéis ou use propulsão química.');
    if (mesesEmpuxo > (o.mesesCruzeiro || 0)) add('dica', 'Cronograma', `Com empuxo de ${PROPULSOES.ionica.empuxoN * 1000} mN, a manobra leva ${mesesEmpuxo.toFixed(0)} meses de motor ligado.`, 'Propulsão iônica troca propelente por tempo.');
  }
  if (inst.reduce((s, i) => s + i.massa, 0) > bus.cargaUtil) add('bloqueio', 'Integração', `Os instrumentos somam ${Math.round(m.instrumentos)} kg, acima da carga útil do ${bus.nome} (${bus.cargaUtil} kg).`, 'Use uma plataforma maior ou menos instrumentos.');
  if (p.painel.area > bus.areaMax) add('bloqueio', 'Integração', `Painéis de ${p.painel.area} m² não cabem no ${bus.nome} (máx. ${bus.areaMax} m²).`, 'Use uma plataforma maior ou células mais eficientes.');
  if (!BANDAS[p.banda].ganhoFixo && p.antenaD > bus.antenaMax) add('bloqueio', 'Integração', `Antena de ${p.antenaD} m não cabe no ${bus.nome} (máx. ${bus.antenaMax} m).`, 'Reduza a antena ou use uma plataforma maior.');
  if (p.lancador === 'rideshare' && !o.rideshare) add('bloqueio', 'Lançamento', 'A carona só vai para a órbita do passageiro principal, que não é a sua.', 'Escolha um lançador dedicado.');
  if (!inst.length) add('bloqueio', 'Ciência', 'Nenhum instrumento a bordo.', 'Adicione instrumentos na aba Instrumentos.');
  for (const ob of objetivos.filter(x => x.selecionado && !x.temInstr)) add(ob.principal ? 'bloqueio' : 'alerta', 'Ciência', `Objetivo "${ob.nome}" sem instrumento capaz (precisa de função "${ob.funcao}").`, 'Adicione um instrumento compatível ou desmarque o objetivo.');
  for (const ob of objetivos.filter(x => x.selecionado && x.temInstr && x.fator < 1)) add('alerta', 'Órbita', `A órbita ${o.nome} reduz a qualidade de "${ob.nome}" para ${pct(ob.fator)}.`, ob.exigeFrio && !o.frio ? 'Observações no infravermelho exigem um ambiente frio e estável, como L2.' : 'Uma órbita mais próxima melhora a resolução.');
  for (const i of inst) if (!objetivos.some(ob => ob.selecionado && i.funcoes.includes(ob.funcao))) add('dica', 'Ciência', `${i.nome} não atende nenhum objetivo selecionado: ${i.massa} kg e ${i.custo} M$ sem retorno.`, 'Remova-o ou selecione um objetivo que o use.');
  if (geradoGbDia > 0 && retorno < 0.9) add(retorno < 0.2 ? 'alerta' : 'dica', 'Dados', `Os instrumentos geram ${fmtGb(geradoGbDia)}/dia, mas o rádio só transmite ${fmtGb(downGbDia)}/dia: ${pct(1 - retorno)} dos dados nunca chegarão à Terra.`, 'Antena maior, mais potência, banda de frequência mais alta ou menor ciclo de uso dos instrumentos.');
  if (p.armazenamentoGb < armazNec) add('alerta', 'Dados', `Memória de ${fmtGb(p.armazenamentoGb)} é menor que o necessário para guardar os dados entre contatos (${fmtGb(armazNec)}).`, 'Aumente o armazenamento a bordo.');
  if (c.efemeride && Math.min(...dist.map(d => d.sot)) < 3) add('dica', 'Dados', 'Haverá uma conjunção solar durante a missão (o Sol fica entre a Terra e a sonda): semanas sem contato.', 'Armazenamento extra evita perder dados.');
  if (mesesDev > prazo) add('alerta', 'Cronograma', `Desenvolvimento estimado em ${mesesDev} meses, mas o prazo é ${prazo}.`, c.janelaMeses ? `Perder a janela de lançamento significa esperar ${c.janelaMeses} meses pela próxima.` : 'Use componentes mais simples ou menos instrumentos novos.');
  if (anos >= 4 && !p.redundancia) add('dica', 'Risco', `Missão de ${anos} anos sem redundância: uma única falha pode encerrá-la.`, 'Redundância custa massa e dinheiro, mas reduz o risco.');
  if (o.radiacao >= 0.6 && p.blindagem === 0) add('dica', 'Risco', 'Ambiente de radiação intensa sem blindagem extra.', 'Blindagem reduz falhas causadas por tempestades solares.');

  const bloqueios = problemas.filter(x => x.nivel === 'bloqueio');
  return {
    p, cenario: c, orbita: o, nivel: n, orcamento, prazo, anos,
    massa: { ...m, seca, propelente: mProp, total, capacidade, margem: margemMassa },
    propulsao: { dvNec, dvCarregado, isp: prop.isp, mesesEmpuxo, mesesCruzeiro },
    energia: { solarBOL, solarEOL, rtgBOL, rtgEOL, potMedia, potPico, potBus, potInstrMedia, demandaBOL: demanda(rtgBOL), demandaEOL: demanda(rtgEOL), margemBOL: margemEnergiaBOL, margemEOL: margemEnergiaEOL, k, degAno, distSolPior, bateriaNec, margemBateria, dod },
    dados: { geradoGbDia, taxaMedia, taxaPior, downGbDia, downPiorGbDia, retorno, armazNec, distKmMedia, distKmPior },
    custo: { ...custo, subtotal, total: custoTotal },
    cronograma: { mesesDev, prazo },
    risco: { riscoBusAno, riscoInstrAno, probPerda, lancamento: lan.risco },
    objetivos, problemas, bloqueios, viavel: bloqueios.length === 0,
  };
}

export function fmtGb(gb) {
  if (gb >= 1000) return `${(gb / 1000).toFixed(gb >= 10000 ? 0 : 1)} Tb`;
  if (gb >= 1) return `${gb.toFixed(gb >= 100 ? 0 : 1)} Gb`;
  if (gb >= 0.001) return `${(gb * 1000).toFixed(gb >= 0.1 ? 0 : 1)} Mb`;
  return `${(gb * 1e6).toFixed(0)} kb`;
}

// ---------- simulação por etapas (gerador: pausa em cada evento para o jogador decidir) ----------
export function* simulacao(p, { seed = 1, semEventos = false } = {}) {
  const av = avaliar(p);
  const { c, o, n, prop, orcamento } = { ...contexto(p), ...av };
  const r = rng(seed);
  const log = []; const serie = []; const eventos = [];
  const L = (fase, txt, tipo = 'info') => log.push({ fase, txt, tipo });
  const est = {
    fim: null, mes: 0, custoExtra: 0, atrasoMeses: 0, janelaPerdida: false, instrumentosAtivos: Object.keys(p.instrumentos),
    fatorSolar: 1, bateriaWh: p.bateriaWh, eclipseDesligado: false, apontamento: 1, dvExtraAno: 0, bonus: 0,
  };
  const resultado = () => ({ av, log, serie, eventos, est, ciencia: cienciaFinal(), sucesso: !est.fim && cienciaFinal().principalOk });
  const entregue = {}; // Gb entregues por função
  const cienciaFinal = () => {
    const objs = av.objetivos.map(ob => {
      if (!ob.selecionado || !ob.temInstr) return { ...ob, qFinal: 0 };
      const q = Math.min(1, (entregue[ob.funcao] || 0) / ob.gbMissao) * ob.fator * (ob.funcao.startsWith('imagem') ? est.apontamento : 1);
      return { ...ob, qFinal: q };
    });
    const principal = objs.find(x => x.principal);
    return { objetivos: objs, bonus: est.bonus, principalOk: principal.qFinal >= 0.5 };
  };

  // 1. desenvolvimento
  const hardware = av.custo.subtotal - av.custo.lancamento - av.custo.operacoes;
  if (!semEventos && r() < 0.35 * n.fatorEventos) {
    const estouro = hardware * 0.12;
    if (av.custo.reserva >= estouro) { L('Desenvolvimento', `Um teste de vibração revelou falhas na estrutura. O conserto custou ${estouro.toFixed(1)} M$, coberto pela reserva financeira.`, 'bom'); eventos.push({ id: 'dev', nome: 'Problema no desenvolvimento', resultado: 'bom', decisao: 'reserva' }); }
    else {
      const ev = { id: 'dev', nome: 'Problema no desenvolvimento', texto: `Um teste de vibração revelou falhas na estrutura. O conserto custa ${estouro.toFixed(1)} M$ e a reserva (${av.custo.reserva.toFixed(1)} M$) não cobre.`, conceito: 'Reservas financeiras e de cronograma existem porque problemas no desenvolvimento são comuns.',
        opcoes: [{ id: 'verba', nome: 'Pedir verba extra', efeito: `Custo +${(estouro - av.custo.reserva).toFixed(1)} M$ e atraso de 4 meses.` }, { id: 'adiar', nome: 'Consertar sem verba nova, atrasando 8 meses', efeito: 'Sem custo extra, mas um atraso grande.' }], padrao: 'verba' };
      const d = yield { tipo: 'evento', fase: 'Desenvolvimento', evento: ev };
      const dec = ev.opcoes.some(x => x.id === d) ? d : ev.padrao;
      if (dec === 'verba') { est.custoExtra += estouro - av.custo.reserva; est.atrasoMeses += 4; } else est.atrasoMeses += 8;
      L('Desenvolvimento', dec === 'verba' ? `Verba extra aprovada (+${(estouro - av.custo.reserva).toFixed(1)} M$), 4 meses de atraso.` : 'Conserto feito com a equipe atual: 8 meses de atraso.', 'ruim');
      eventos.push({ id: 'dev', nome: ev.nome, decisao: dec, resultado: 'neutro' });
    }
  }
  const mesesDevReal = av.cronograma.mesesDev + est.atrasoMeses;
  if (c.janelaMeses && mesesDevReal > av.prazo) {
    est.janelaPerdida = true; est.custoExtra += c.janelaMeses * 1.5;
    L('Desenvolvimento', `A espaçonave ficou pronta em ${mesesDevReal} meses e perdeu a janela de lançamento. Esperar ${c.janelaMeses} meses pela próxima custou +${(c.janelaMeses * 1.5).toFixed(0)} M$.`, 'ruim');
  } else L('Desenvolvimento', `Espaçonave integrada e testada em ${mesesDevReal} meses (prazo: ${av.prazo}).`, mesesDevReal > av.prazo ? 'ruim' : 'bom');
  yield { tipo: 'fase', fase: 'Desenvolvimento' };

  // 2. lançamento
  if (!av.massa.capacidade || av.massa.margem < 0) { est.fim = 'lancamento'; L('Lançamento', `O foguete não teve desempenho para colocar ${Math.round(av.massa.total)} kg na órbita: a espaçonave ficou numa órbita inútil.`, 'ruim'); return resultado(); }
  if (!semEventos && r() < av.risco.lancamento) { est.fim = 'lancamento'; L('Lançamento', 'Falha no segundo estágio do foguete. A espaçonave foi perdida. (Lançamentos têm um risco pequeno, mas real.)', 'ruim'); return resultado(); }
  L('Lançamento', `Lançamento perfeito no ${LANCADORES[p.lancador].nome.toLowerCase()}! Margem de massa: ${Math.round(av.massa.margem * 100)}%.`, 'bom');
  if (av.energia.margemBOL < 0) { est.fim = 'energia'; L('Lançamento', 'Painéis abertos, mas a geração não cobre o consumo: a bateria se esgotou em poucas horas.', 'ruim'); return resultado(); }
  yield { tipo: 'fase', fase: 'Lançamento' };

  // 3. cruzeiro e inserção
  let dvRest = av.propulsao.dvCarregado;
  if (o.dvInsercao > 0.01) {
    if (p.propulsao === 'ionica' && av.bloqueios.some(x => x.area === 'Propulsão')) { est.fim = 'insercao'; L('Inserção', 'O motor iônico não recebeu energia suficiente para a manobra: a espaçonave não entrou em órbita.', 'ruim'); return resultado(); }
    if (!prop.isp) { est.fim = 'insercao'; L('Inserção', 'Sem propulsão, a espaçonave não conseguiu frear para entrar em órbita e passou direto.', 'ruim'); return resultado(); }
    const dvReal = o.dvInsercao * (1 + (semEventos ? 0.03 : r() * 0.08));
    dvRest -= dvReal;
    if (dvRest < 0) { est.fim = 'insercao'; L('Inserção', `A manobra de inserção exigiu ${(dvReal * 1000).toFixed(0)} m/s (dispersão de lançamento), mais do que o propelente permitia. Sem margem de Δv, a missão falhou.`, 'ruim'); return resultado(); }
    L('Inserção', `${av.propulsao.mesesCruzeiro ? `Após ${av.propulsao.mesesCruzeiro} meses de cruzeiro, a` : 'A'} manobra de inserção usou ${(dvReal * 1000).toFixed(0)} m/s. Restam ${(dvRest * 1000).toFixed(0)} m/s para manutenção.`, 'bom');
  } else dvRest -= o.dvInsercao;
  yield { tipo: 'fase', fase: 'Inserção' };

  // 4. operações mês a mês
  const meses = Math.max(1, Math.round(p.duracaoAnos * 12));
  const dist = distanciasOperacao(p, av.propulsao.mesesCruzeiro);
  const inst = () => listaInstr(p).filter(i => est.instrumentosAtivos.includes(i.id));
  const rf = radFator(o, p);
  const listaEventos = ['tempestade_solar', 'roda_reacao', 'bateria', 'dsn_conflito', 'micrometeoroide', 'software', ...c.eventosExtras];
  let armazenado = 0; const buffer = {};
  for (let mes = 0; mes < meses; mes++) {
    est.mes = mes;
    const d = dist[mes];
    let creditoMes = 1, creditoDown = 1, contatoFator = 1, fimMes = null;
    // eventos
    if (!semEventos) {
      const ordem = listaEventos.slice().sort(() => r() - 0.5);
      for (const id of ordem) {
        const ev = EVENTOS[id];
        const prob = ev.probMes * n.fatorEventos * (ev.porRadiacao ? 0.5 + o.radiacao : 1);
        if (r() >= prob) continue;
        const ctx = { fase: 'Operações', mes, evento: { id, ...ev } };
        let dec, res = 'neutro', txt;
        if (id === 'roda_reacao' && p.redundancia) { dec = 'redundancia'; res = 'bom'; txt = 'Uma roda de reação falhou, mas a roda reserva assumiu. A redundância salvou o apontamento!'; }
        else if (ev.opcoes.length === 1) { dec = ev.opcoes[0].id; }
        else { const resp = yield { tipo: 'evento', ...ctx }; dec = ev.opcoes.some(x => x.id === resp) ? resp : ev.padrao; }
        if (id === 'tempestade_solar') {
          if (dec === 'seguro') { creditoMes *= 0.9; res = 'bom'; txt = 'Modo de segurança ativado: 3 dias sem ciência, nenhum dano.'; }
          else if (r() < 0.5 * (1 - 0.4 * p.blindagem)) {
            est.fatorSolar *= 0.9; res = 'ruim';
            const ativos = inst(); let perdido = '';
            if (ativos.length && r() < 0.4) { const v = ativos[Math.floor(r() * ativos.length)]; est.instrumentosAtivos = est.instrumentosAtivos.filter(x => x !== v.id); perdido = ` e danificaram o ${v.nome.toLowerCase()}`; }
            txt = `As partículas degradaram 10% dos painéis${perdido}.`;
          } else { res = 'bom'; txt = p.blindagem ? 'A blindagem segurou a tempestade: nenhum dano.' : 'Sorte: a tempestade passou sem danos.'; }
        } else if (id === 'roda_reacao' && dec !== 'redundancia') {
          if (dec === 'propulsores' && prop.isp && p.propulsao !== 'ionica') { est.dvExtraAno += 0.005; txt = 'Propulsores assumiram o controle de atitude: +5 m/s de consumo por ano.'; res = 'neutro'; }
          else { est.apontamento = 0.6; txt = dec === 'propulsores' ? 'Sem propulsores químicos para controlar a atitude: operação com apontamento degradado (−40% de dados).' : 'Operação com apontamento degradado: −40% na taxa de dados e imagens menos nítidas.'; res = 'ruim'; }
        } else if (id === 'bateria') {
          est.bateriaWh *= 0.75;
          if (dec === 'reduzir') { est.eclipseDesligado = true; txt = 'Instrumentos passam a desligar durante os eclipses.'; res = o.eclipseFrac ? 'neutro' : 'bom'; }
          else if (o.eclipseFrac > 0 && est.bateriaWh < av.energia.bateriaNec && r() < 0.5) { fimMes = 'bateria'; txt = 'A bateria enfraquecida não aguentou um eclipse: a espaçonave desligou e não voltou.'; res = 'ruim'; }
          else { txt = 'A bateria aguentou a operação normal.'; res = 'bom'; }
        } else if (id === 'dsn_conflito') {
          if (dec === 'comprimir') { creditoDown *= 0.85; txt = 'Dados comprimidos com perdas para caber no tempo de antena.'; res = 'neutro'; }
          else { contatoFator = 0.5; txt = 'Dados guardados a bordo até a próxima oportunidade.'; res = 'neutro'; }
        } else if (id === 'micrometeoroide') { est.fatorSolar *= 0.92; txt = 'O painel perdeu 8% da geração.'; res = 'neutro'; }
        else if (id === 'software') {
          if (dec === 'diagnostico') { creditoMes *= p.redundancia ? 0.9 : 0.8; txt = 'Diagnóstico concluído, operação retomada com segurança.'; res = 'bom'; }
          else if (!p.redundancia && r() < 0.25) { fimMes = 'software'; txt = 'O erro voltou e corrompeu o computador de bordo: missão perdida.'; res = 'ruim'; }
          else { txt = 'Operação retomada imediatamente, sem consequências.'; res = 'bom'; }
        } else if (ev.oportunidade) {
          if (dec === 'observar') {
            const tem = inst().some(i => i.funcoes.includes(ev.funcao));
            if (tem && av.energia.margemEOL >= 0.1 && av.dados.retorno >= 0.9) { est.bonus += 0.06; res = 'bom'; txt = 'Campanha um sucesso: dados raros obtidos! (+6% de ciência)'; }
            else { creditoMes *= 0.9; res = 'ruim'; txt = !tem ? 'Não havia um instrumento adequado: a campanha não rendeu nada.' : 'Faltou margem de energia ou de transmissão para a campanha extra: pouca coisa chegou à Terra.'; }
          } else { txt = 'Plano mantido.'; res = 'neutro'; }
        }
        L(`Mês ${mes + 1}`, `${ev.nome}: ${txt}`, res);
        eventos.push({ id, nome: ev.nome, mes, decisao: dec, resultado: res });
        break;
      }
    }
    if (fimMes) { est.fim = fimMes; break; }

    // falhas aleatórias de equipamento
    if (!semEventos) {
      for (const i of inst()) if (r() < i.risco * rf / 12) { est.instrumentosAtivos = est.instrumentosAtivos.filter(x => x !== i.id); L(`Mês ${mes + 1}`, `O ${i.nome.toLowerCase()} parou de funcionar.`, 'ruim'); }
      if (r() < av.risco.riscoBusAno / 12) { est.fim = 'falha'; L(`Mês ${mes + 1}`, 'Falha grave no barramento (computador/energia/rádio). Contato perdido.', 'ruim'); break; }
    }

    // propelente para manter a órbita
    const dvMes = (o.dvAno + est.dvExtraAno) / 12;
    if (dvMes > 0.0001) {
      dvRest -= dvMes;
      if (dvRest < -1e-9) { est.fim = 'propelente'; L(`Mês ${mes + 1}`, 'Acabou o propelente para manter a órbita. A missão terminou antes do previsto.', 'ruim'); break; }
    }

    // energia do mês
    const t = mes / 12;
    const solar = geracaoSolar(p.painel, d.distSol) * (1 - av.energia.degAno) ** t * est.fatorSolar;
    const R = p.rtg * RTG.potBOL * (1 - RTG.degAno) ** t;
    const ativos = inst();
    const fracContato = Math.min(1, o.contatoH / 24);
    const pMax = R + solar / av.energia.k;
    const potInstr = ativos.reduce((s, i) => s + i.pot * i.ciclo, 0);
    const livre = pMax - av.energia.potBus - (p.txW / TX.eficienciaDC) * fracContato;
    if (livre < 0) { est.fim = 'energia'; L(`Mês ${mes + 1}`, `A geração caiu para ${Math.round(solar + R)} W e não sustenta nem os sistemas básicos. A espaçonave entrou em hibernação definitiva.`, 'ruim'); break; }
    const fatorEnergia = potInstr ? clamp(livre / potInstr, 0, 1) : 1;
    if (fatorEnergia < 1 && (mes === 0 || serie[mes - 1]?.fatorEnergia >= 1)) L(`Mês ${mes + 1}`, `Energia insuficiente (${Math.round(solar + R)} W): instrumentos operando a ${Math.round(fatorEnergia * 100)}% do planejado.`, 'ruim');
    const necBat = Math.max(0, av.energia.potBus + potInstr * fatorEnergia - R) * o.eclipseH / 0.9;
    let fatorBateria = 1;
    if (o.eclipseFrac > 0) {
      if (Math.max(0, av.energia.potBus - R) * o.eclipseH > est.bateriaWh * 0.8) { est.fim = 'bateria'; L(`Mês ${mes + 1}`, 'A bateria não sustenta nem os sistemas básicos durante o eclipse. A espaçonave desligou.', 'ruim'); break; }
      if (est.eclipseDesligado || necBat > est.bateriaWh * av.energia.dod * 1.2) {
        fatorBateria = 1 - o.eclipseFrac;
        if (!est.avisoBat) { est.avisoBat = true; L(`Mês ${mes + 1}`, `Bateria pequena para o eclipse: instrumentos desligados no escuro (−${Math.round(o.eclipseFrac * 100)}% de ciência).`, 'ruim'); }
      }
    }

    // dados do mês
    const conj = d.sot < 3;
    if (conj && !est.avisoConj) { est.avisoConj = true; L(`Mês ${mes + 1}`, `Conjunção solar: o Sol está a ${d.sot.toFixed(1)}° da sonda vista da Terra. Duas semanas sem comunicação.`, 'info'); }
    if (!conj) est.avisoConj = false;
    const dias = 30.44;
    const gerado = ativos.reduce((s, i) => s + i.taxa * i.ciclo, 0) * o.eficienciaObs * 86400 / 1000 * fatorEnergia * fatorBateria * dias;
    const taxa = taxaEnlaceMbps(p, d.distKm, c.estacao) * est.apontamento;
    const capDown = taxa * o.contatoH * 3600 / 1000 * dias * contatoFator * (conj ? 0.5 : 1);
    const disponivel = armazenado + gerado;
    const enviado = Math.min(capDown, disponivel);
    let sobra = disponivel - enviado; let perdido = 0;
    if (sobra > p.armazenamentoGb) { perdido = sobra - p.armazenamentoGb; sobra = p.armazenamentoGb; }
    armazenado = sobra;
    const fracEnviada = disponivel > 0 ? enviado / disponivel : 1;
    const fracGuardada = disponivel - enviado > 0 ? sobra / (disponivel - enviado) : 0;
    const somaTaxa = ativos.reduce((s, i) => s + i.taxa * i.ciclo, 0) || 1;
    const novo = {};
    for (const i of ativos) for (const f of i.funcoes) novo[f] = (novo[f] || 0) + gerado * (i.taxa * i.ciclo / somaTaxa) * creditoMes;
    for (const f of new Set([...Object.keys(buffer), ...Object.keys(novo)])) {
      const tot = (buffer[f] || 0) + (novo[f] || 0);
      entregue[f] = (entregue[f] || 0) + tot * fracEnviada * creditoDown;
      buffer[f] = tot * (1 - fracEnviada) * fracGuardada;
    }
    serie.push({ mes, distKm: d.distKm, distSol: d.distSol, potencia: solar + R, fatorEnergia, fatorBateria, taxaMbps: taxa, gerado, enviado, perdido, armazenado, dvRest, conj, ciencia: cienciaFinal().objetivos.reduce((s, x) => s + x.qFinal * x.peso, 0) });
    if (perdido > 0 && !est.avisoPerda) { est.avisoPerda = true; L(`Mês ${mes + 1}`, `A memória de bordo encheu: ${fmtGb(perdido)} de dados foram descartados.`, 'ruim'); }
    yield { tipo: 'mes', mes, ponto: serie[serie.length - 1] };
  }
  if (!est.fim) L('Fim', `Missão concluída após ${meses} meses de operação!`, 'bom');
  else if (serie.length) L('Fim', `A missão terminou no mês ${serie.length} de ${meses}.`, 'ruim');
  return resultado();
}

// Executa a simulação inteira, decidindo os eventos com uma função (padrão = opção recomendada)
export function executar(p, opts = {}) {
  const g = simulacao(p, opts); const decidir = opts.decidir || ((ev) => ev.padrao);
  let x = g.next();
  while (!x.done) x = g.next(x.value.tipo === 'evento' ? decidir(x.value.evento) : undefined);
  return x.value;
}

// ---------- pontuação 0–100 ----------
export const PESOS = { ciencia: 30, engenharia: 20, orcamento: 15, risco: 10, cronograma: 10, imprevistos: 10, planejamento: 5 };
export function notaMargem(m) {
  if (m < 0) return 0; if (m < 0.1) return 0.5 + 5 * m; if (m <= 0.5) return 1; if (m <= 1.5) return 1 - 0.4 * (m - 0.5); return 0.6;
}
export function pontuar(sim, { equipe = null } = {}) {
  const av = sim.av; const { objetivos, bonus } = sim.ciencia;
  const pesoTotal = av.cenario.objetivos.reduce((s, o) => s + o.peso, 0);
  const sc = {};
  sc.ciencia = clamp(objetivos.reduce((s, o) => s + o.peso * o.qFinal, 0) / pesoTotal + bonus, 0, 1);
  const dvM = av.p.propulsao === 'nenhuma' ? (av.orbita.dvInsercao + av.orbita.dvAno > 0.01 ? 0 : 1) : (av.p.margemDv < 0.05 ? 0.4 + 8 * av.p.margemDv : av.p.margemDv <= 0.3 ? 1 : 0.8);
  const eng = { massa: notaMargem(av.massa.margem), energia: notaMargem(av.energia.margemEOL), bateria: notaMargem(av.energia.margemBateria), dados: av.dados.retorno, propulsao: dvM };
  sc.engenharia = Object.values(eng).reduce((s, x) => s + x, 0) / 5;
  const custoFinal = av.custo.total + sim.est.custoExtra;
  const f = custoFinal / av.orcamento;
  sc.orcamento = f > 1 ? clamp(0.6 - (f - 1) * 3, 0, 0.6) : f <= 0.75 ? 1 : 1 - (f - 0.75) * 1.6;
  sc.risco = sim.est.fim ? 0 : clamp(1 - av.risco.probPerda * 2, 0, 1);
  const mesesDev = av.cronograma.mesesDev + sim.est.atrasoMeses;
  sc.cronograma = sim.est.janelaPerdida ? 0.2 : mesesDev <= av.prazo ? 1 : clamp(1 - (mesesDev - av.prazo) / 12, 0, 1);
  const ev = sim.eventos;
  sc.imprevistos = ev.length ? ev.reduce((s, e) => s + ({ bom: 1, neutro: 0.7, ruim: 0.2 })[e.resultado], 0) / ev.length : 1;
  const sel = objetivos.filter(o => o.selecionado);
  const desperdicio = av.problemas.filter(x => x.nivel === 'dica' && x.area === 'Ciência').length;
  sc.planejamento = clamp((sel.length ? sel.filter(o => o.qFinal >= 0.6).length / sel.length : 0) - 0.15 * desperdicio, 0, 1);
  const pesos = { ...PESOS };
  if (equipe) { pesos.imprevistos = 5; pesos.colaboracao = 5; sc.colaboracao = clamp(equipe.aprovacoes / 4 * 0.6 + equipe.papeisAtivos / 4 * 0.4, 0, 1); }
  const parciais = Object.fromEntries(Object.entries(pesos).map(([k, w]) => [k, { peso: w, nota: sc[k], pontos: w * sc[k] }]));
  let total = Object.values(parciais).reduce((s, x) => s + x.pontos, 0);
  let teto = 100; const motivosTeto = [];
  if (av.bloqueios.length) { teto = 25; motivosTeto.push('O projeto viola condições mínimas obrigatórias (veja os bloqueios).'); }
  if (sim.est.fim) { teto = Math.min(teto, 35); motivosTeto.push('A missão terminou antes do previsto.'); }
  if (!sim.ciencia.principalOk) { teto = Math.min(teto, 45); motivosTeto.push('O objetivo principal não foi cumprido (qualidade < 50%).'); }
  total = Math.round(Math.min(total, teto));
  const medalha = total >= 85 ? 'ouro' : total >= 70 ? 'prata' : total >= 55 ? 'bronze' : null;
  const conquistas = [];
  if (!sim.est.fim && f <= 0.75) conquistas.push(['Engenharia enxuta', 'Missão bem-sucedida com até 75% do orçamento.']);
  if (Object.values(eng).every(x => x >= 0.95)) conquistas.push(['Margens de ouro', 'Todas as margens entre 10% e 50%.']);
  if (ev.filter(e => e.resultado === 'bom').length >= 3) conquistas.push(['Controle de missão', 'Resolveu bem 3 ou mais imprevistos.']);
  if (sel.length >= 3 && sel.every(o => o.qFinal >= 0.9)) conquistas.push(['Ciência completa', 'Cumpriu 3 ou mais objetivos com qualidade ≥ 90%.']);
  if (bonus > 0) conquistas.push(['Olho vivo', 'Aproveitou uma oportunidade científica rara.']);
  if (!sim.est.fim && av.anos >= 5) conquistas.push(['Maratonista', 'Operou 5 anos ou mais sem perder a espaçonave.']);
  if (av.p.nivel === 'avancado' && total >= 70) conquistas.push(['Arquiteto(a) sênior', '70+ pontos no nível avançado.']);
  return { total, teto, motivosTeto, parciais, medalha, conquistas, eng, custoFinal, explicacao: explicar(sim, sc, pesos, eng) };
}

const NOMES_CAT = { ciencia: 'Ciência', engenharia: 'Engenharia', orcamento: 'Orçamento', risco: 'Risco', cronograma: 'Cronograma', imprevistos: 'Imprevistos', planejamento: 'Planejamento', colaboracao: 'Colaboração' };
export { NOMES_CAT };
function explicar(sim, sc, pesos, eng) {
  const av = sim.av; const out = [];
  const perdas = Object.keys(pesos).map(k => ({ k, perda: pesos[k] * (1 - sc[k]) })).sort((a, b) => b.perda - a.perda);
  for (const { k, perda } of perdas) {
    if (perda < 1) continue;
    let txt = '';
    if (k === 'ciencia') {
      const piores = sim.ciencia.objetivos.filter(o => o.selecionado && o.qFinal < 0.9).map(o => `"${o.nome}" (${Math.round(o.qFinal * 100)}%)`);
      const nao = sim.ciencia.objetivos.filter(o => !o.selecionado).map(o => o.nome);
      txt = [piores.length ? `Objetivos abaixo do esperado: ${piores.join(', ')}.` : '', av.dados.retorno < 0.9 ? `Só ${Math.round(av.dados.retorno * 100)}% dos dados gerados chegam à Terra.` : '', nao.length ? `Objetivos não escolhidos também valem pontos: ${nao.join('; ')}.` : ''].filter(Boolean).join(' ');
    } else if (k === 'engenharia') {
      const nomes = { massa: 'massa', energia: 'energia no fim da vida', bateria: 'bateria', dados: 'retorno de dados', propulsao: 'margem de Δv' };
      txt = 'Margens fora da faixa ideal (10–50%): ' + Object.entries(eng).filter(([, v]) => v < 0.95).map(([n, v]) => `${nomes[n]} (${Math.round(v * 100)}%)`).join(', ') + '. Margem negativa causa falhas; margem exagerada desperdiça massa e dinheiro.';
    } else if (k === 'orcamento') txt = `Custo final de ${Math.round(av.custo.total + sim.est.custoExtra)} M$ para um orçamento de ${av.orcamento} M$.`;
    else if (k === 'risco') txt = sim.est.fim ? 'A espaçonave foi perdida durante a missão.' : `Probabilidade estimada de perda: ${Math.round(av.risco.probPerda * 100)}% (redundância e blindagem reduzem).`;
    else if (k === 'cronograma') txt = sim.est.janelaPerdida ? 'A janela de lançamento foi perdida.' : `Desenvolvimento de ${av.cronograma.mesesDev + sim.est.atrasoMeses} meses para um prazo de ${av.prazo}.`;
    else if (k === 'imprevistos') txt = 'Algumas decisões durante os imprevistos causaram perdas. Margens e redundância dão mais opções seguras.';
    else if (k === 'planejamento') txt = 'Objetivos declarados não cumpridos ou instrumentos sem objetivo.';
    else if (k === 'colaboracao') txt = 'Nem todos os papéis participaram ou aprovaram o projeto antes do lançamento.';
    out.push({ categoria: NOMES_CAT[k], perda: Math.round(perda * 10) / 10, txt });
  }
  return out;
}

// ---------- laboratório: varredura de um parâmetro ----------
export const PARAMETROS_LAB = {
  'painel.area': { nome: 'Área dos painéis solares', unidade: 'm²', min: 0.2, max: 40, passo: 0.2 },
  bateriaWh: { nome: 'Capacidade da bateria', unidade: 'Wh', min: 50, max: 6000, passo: 50 },
  antenaD: { nome: 'Diâmetro da antena', unidade: 'm', min: 0.2, max: 4, passo: 0.1 },
  txW: { nome: 'Potência do transmissor', unidade: 'W', min: 1, max: 200, passo: 1 },
  armazenamentoGb: { nome: 'Armazenamento a bordo', unidade: 'Gb', min: 8, max: 16000, passo: 8 },
  margemDv: { nome: 'Margem de Δv', unidade: '%', min: 0, max: 0.6, passo: 0.01, pct: true },
  ciclo: { nome: 'Ciclo de uso dos instrumentos', unidade: '%', min: 0.05, max: 1, passo: 0.05, pct: true },
  duracaoAnos: { nome: 'Duração da missão', unidade: 'anos', min: 1, max: 7, passo: 1 },
};
export function aplicarParametro(p, param, v) {
  const q = clonar(p);
  if (param === 'painel.area') q.painel.area = v;
  else if (param === 'ciclo') for (const k of Object.keys(q.instrumentos)) q.instrumentos[k].ciclo = v;
  else q[param] = v;
  return q;
}
export function varrer(p, param, n = 24) {
  const d = PARAMETROS_LAB[param]; const out = [];
  for (let i = 0; i < n; i++) {
    let v = d.min + (d.max - d.min) * i / (n - 1);
    v = Math.round(v / d.passo) * d.passo; v = +v.toFixed(3);
    const q = aplicarParametro(p, param, v);
    const sim = executar(q, { semEventos: true });
    const pt = pontuar(sim);
    out.push({ v, total: pt.total, massa: sim.av.massa.total, custo: sim.av.custo.total, margemEnergia: sim.av.energia.margemEOL, retorno: sim.av.dados.retorno, ciencia: pt.parciais.ciencia.nota, viavel: sim.av.viavel });
  }
  return out;
}

// ---------- Monte Carlo ----------
export function monteCarlo(p, n = 200) {
  const notas = []; const causas = {}; let sucessos = 0;
  for (let s = 1; s <= n; s++) {
    const sim = executar(p, { seed: s * 7919 });
    const pt = pontuar(sim);
    notas.push(pt.total);
    if (sim.sucesso) sucessos++;
    const causa = sim.est.fim || (sim.ciencia.principalOk ? 'ok' : 'ciencia');
    causas[causa] = (causas[causa] || 0) + 1;
  }
  notas.sort((a, b) => a - b);
  return { n, sucesso: sucessos / n, media: notas.reduce((s, x) => s + x, 0) / n, p10: notas[Math.floor(n * 0.1)], p50: notas[Math.floor(n * 0.5)], p90: notas[Math.floor(n * 0.9)], notas, causas };
}
