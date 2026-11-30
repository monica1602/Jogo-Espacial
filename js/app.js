import {
  BANDAS, ESTACOES, BARRAMENTOS, INSTRUMENTOS, PAINEIS, RTG, PROPULSOES, LANCADORES, NIVEIS, CENARIOS, PAPEIS,
  projetoVazio, EXEMPLOS,
} from './dados.js';
import {
  avaliar, simulacao, pontuar, varrer, monteCarlo, fmtGb, clonar, PARAMETROS_LAB, aplicarParametro, NOMES_CAT,
} from './motor.js';
import { EFEMERIDES } from './efemerides.js';

const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const pct = (x) => `${Math.round(x * 100)}%`;
const n0 = (x) => Math.round(x).toLocaleString('pt-BR');
const n1 = (x) => x.toLocaleString('pt-BR', { maximumFractionDigits: 1 });

const ETAPAS = [
  ['inicio', 'Início'], ['missao', 'Missão'], ['objetivos', 'Objetivos e órbita'], ['nave', 'Espaçonave'],
  ['lancamento', 'Lançamento'], ['lab', 'Laboratório'], ['simulacao', 'Simulação'], ['resultado', 'Resultado'], ['fontes', 'Fontes'],
];
const COM_PAINEL = new Set(['objetivos', 'nave', 'lancamento', 'lab']);
const PAPEL_DA_ABA = { estrutura: 'sistemas', instrumentos: 'cientista', energia: 'operacoes', comunicacao: 'operacoes', propulsao: 'sistemas', objetivos: 'cientista', lancamento: 'gerente' };

const salvo = (() => { try { return JSON.parse(localStorage.getItem('arquiteto-missoes') || 'null'); } catch { return null; } })();
const E = {
  etapa: 'inicio', aba: 'estrutura',
  p: salvo?.p || projetoVazio('terra'),
  modo: salvo?.modo || 'solo', papel: salvo?.papel || 'sistemas',
  aprovacoes: new Set(salvo?.aprovacoes || []), papeisAtivos: new Set(salvo?.papeisAtivos || []),
  historico: salvo?.historico || [], decisoes: [], ultimo: null, labParam: 'painel.area',
};
function guardar() {
  localStorage.setItem('arquiteto-missoes', JSON.stringify({ p: E.p, modo: E.modo, papel: E.papel, aprovacoes: [...E.aprovacoes], papeisAtivos: [...E.papeisAtivos], historico: E.historico }));
}
function sanitizar(q) {
  const ok = (v, cat, pad) => (typeof v === 'string' && Object.hasOwn(cat, v) ? v : pad);
  const num = (v, min, max, pad) => (Number.isFinite(+v) ? Math.min(max, Math.max(min, +v)) : pad);
  const cen = ok(q?.cenario, CENARIOS, 'terra'); const c = CENARIOS[cen]; const p = projetoVazio(cen, ok(q?.nivel, NIVEIS, 'iniciante'));
  p.orbita = ok(q?.orbita, c.orbitas, p.orbita);
  const ids = new Set(c.objetivos.map((o) => o.id));
  p.objetivos = [...new Set([...p.objetivos, ...(Array.isArray(q?.objetivos) ? q.objetivos.filter((x) => ids.has(x)) : [])])];
  p.barramento = ok(q?.barramento, BARRAMENTOS, p.barramento);
  p.instrumentos = {};
  for (const k of Object.keys(q?.instrumentos || {})) if (Object.hasOwn(INSTRUMENTOS, k)) p.instrumentos[k] = { ciclo: num(q.instrumentos[k]?.ciclo, 0.05, 1, 0.5) };
  p.painel = { tec: ok(q?.painel?.tec, PAINEIS, 'gaas'), area: num(q?.painel?.area, 0, 80, p.painel.area) };
  p.rtg = Math.round(num(q?.rtg, 0, 3, 0)); p.bateriaWh = num(q?.bateriaWh, 50, 8000, p.bateriaWh);
  p.banda = ok(q?.banda, BANDAS, p.banda); p.antenaD = num(q?.antenaD, 0.1, 4, p.antenaD); p.txW = num(q?.txW, 1, 200, p.txW);
  p.armazenamentoGb = num(q?.armazenamentoGb, 8, 16000, p.armazenamentoGb);
  p.propulsao = ok(q?.propulsao, PROPULSOES, p.propulsao); p.margemDv = num(q?.margemDv, 0, 0.6, p.margemDv);
  p.redundancia = q?.redundancia === true; p.blindagem = Math.round(num(q?.blindagem, 0, 2, 0)); p.reserva = num(q?.reserva, 0, 0.4, p.reserva);
  p.lancador = ok(q?.lancador, LANCADORES, p.lancador); p.duracaoAnos = Math.round(num(q?.duracaoAnos, 1, 10, p.duracaoAnos));
  return p;
}
E.p = sanitizar(E.p); E.historico = E.historico.map((h) => ({ ...h, p: sanitizar(h.p) }));
try { if (location.hash.startsWith('#p=')) { E.p = sanitizar(JSON.parse(decodeURIComponent(escape(atob(location.hash.slice(3)))))); E.etapa = 'nave'; } } catch { /* link inválido */ }

// ---------- navegação ----------
function ir(etapa) {
  E.etapa = etapa;
  $$('.etapa').forEach((s) => s.classList.toggle('oculto', s.dataset.etapa !== etapa));
  $('#layout').classList.toggle('sem-painel', !COM_PAINEL.has(etapa));
  renderPassos(); render[etapa]?.(); if (COM_PAINEL.has(etapa)) renderPainel();
  window.scrollTo({ top: 0 });
  $(`[data-etapa="${etapa}"] h2`)?.focus?.();
}
function renderPassos() {
  $('#passos').innerHTML = ETAPAS.map(([id, nome], i) =>
    `<button data-ir="${id}" ${E.etapa === id ? 'aria-current="step"' : ''}>${i ? `<b>${i}</b>` : ''}${nome}</button>`).join('');
  const pa = $('#papelAtual');
  pa.classList.toggle('oculto', E.modo !== 'equipe');
  if (E.modo === 'equipe') { pa.textContent = `Papel: ${PAPEIS[E.papel].nome}`; pa.style.borderColor = PAPEIS[E.papel].cor; }
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-ir]'); if (b) { e.preventDefault(); ir(b.dataset.ir); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Enter' && e.target.matches('.marca')) ir('inicio'); });

function set(caminho, valor) {
  const ks = caminho.split('.'); let o = E.p;
  for (const k of ks.slice(0, -1)) o = o[k];
  o[ks.at(-1)] = valor;
  if (E.modo === 'equipe') { E.papeisAtivos.add(E.papel); E.aprovacoes.clear(); }
  guardar(); renderPainel();
}
function controles(raiz) {
  $$('[data-campo]', raiz).forEach((el) => {
    const ev = el.type === 'range' ? 'input' : 'change';
    el.addEventListener(ev, () => {
      let v = el.type === 'checkbox' ? el.checked : el.type === 'range' || el.type === 'number' ? +el.value : el.value;
      if (el.dataset.num) v = +v;
      set(el.dataset.campo, v);
      const out = $(`output[for="${el.id}"]`); if (out) out.textContent = fmtCampo(el.dataset.campo, v);
      if (el.dataset.rerender) render[E.etapa]();
    });
  });
}
const fmtCampo = (c, v) => ({ 'painel.area': `${n1(v)} m²`, bateriaWh: `${n0(v)} Wh`, antenaD: `${n1(v)} m`, txW: `${n0(v)} W`, armazenamentoGb: fmtGb(v), margemDv: pct(v), reserva: pct(v), duracaoAnos: `${v} anos`, blindagem: ['nenhuma', 'leve', 'pesada'][v], rtg: `${v} RTG` })[c] ?? (typeof v === 'number' && v <= 1 ? pct(v) : v);
function slider(campo, nome, min, max, passo, valor, extra = '') {
  const id = `c-${campo.replace(/\W/g, '-')}`;
  return `<label for="${id}">${nome} <output class="valor" for="${id}">${esc(fmtCampo(campo, valor))}</output></label>
    <input type="range" id="${id}" data-campo="${campo}" min="${min}" max="${max}" step="${passo}" value="${+valor}" ${extra}>`;
}
function seletor(campo, nome, opcoes, valor, extra = '') {
  return `<label>${nome}<select data-campo="${campo}" ${extra}>${Object.entries(opcoes).map(([k, o]) => `<option value="${k}" ${k === valor ? 'selected' : ''}>${esc(o.nome)}</option>`).join('')}</select></label>`;
}
const tagPapel = (aba) => E.modo === 'equipe' && PAPEL_DA_ABA[aba] ? `<span class="tag" style="border-color:${PAPEIS[PAPEL_DA_ABA[aba]].cor}">${PAPEIS[PAPEL_DA_ABA[aba]].nome}</span>` : '';
const avisoPapel = (aba) => E.modo === 'equipe' && PAPEL_DA_ABA[aba] && PAPEL_DA_ABA[aba] !== E.papel
  ? `<p class="aviso">Esta área é responsabilidade de <b>${PAPEIS[PAPEL_DA_ABA[aba]].nome}</b>. Troque de papel no topo da etapa ou combine com quem está nesse papel.</p>` : '';

// ---------- painel de recursos ----------
function barra(rot, usado, total, txt, invert = false) {
  const f = total > 0 ? usado / total : 1;
  const cls = invert ? (f < 0.7 ? 'ruim' : f < 0.9 ? 'med' : '') : (f > 1 ? 'ruim' : f > 0.9 ? 'med' : '');
  return `<div class="recurso"><div class="rot">${rot}<span class="num">${txt}</span></div>
    <div class="barra" role="meter" aria-label="${rot}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(Math.min(f, 1.5) * 100)}"><i class="${cls}" style="width:${Math.min(100, f * 100)}%"></i></div></div>`;
}
function renderPainel() {
  if (!COM_PAINEL.has(E.etapa)) return;
  const a = avaliar(E.p); const c = a.cenario;
  const ordem = { bloqueio: 0, alerta: 1, dica: 2 };
  const probs = [...a.problemas].sort((x, y) => ordem[x.nivel] - ordem[y.nivel]);
  $('#painel').innerHTML = `
    <div class="cartao">
      <h3>${c.icone} ${esc(c.nome)}</h3>
      <svg id="nave" viewBox="0 0 320 200" role="img" aria-label="Desenho da espaçonave">${desenharNave(E.p)}</svg>
      <p class="nota" aria-live="polite">${a.viavel ? '<span class="tag ok">Projeto viável</span>' : `<span class="tag ruim">${a.bloqueios.length} bloqueio(s)</span>`} ${a.problemas.filter((x) => x.nivel === 'alerta').length} alerta(s)</p>
      ${barra('Massa no lançador', a.massa.total, a.massa.capacidade, `${n0(a.massa.total)} / ${n0(a.massa.capacidade)} kg`)}
      ${barra('Orçamento', a.custo.total, a.orcamento, `${n0(a.custo.total)} / ${n0(a.orcamento)} M$`)}
      ${barra('Energia (fim da missão)', a.energia.demandaEOL, a.energia.solarEOL + a.energia.rtgEOL, `${n0(a.energia.demandaEOL)} / ${n0(a.energia.solarEOL + a.energia.rtgEOL)} W`)}
      ${barra('Bateria no eclipse', a.energia.bateriaNec, E.p.bateriaWh, `${n0(a.energia.bateriaNec)} / ${n0(E.p.bateriaWh)} Wh`)}
      ${barra('Dados que chegam à Terra', a.dados.retorno, 1, `${pct(a.dados.retorno)} · ${fmtGb(a.dados.geradoGbDia)}/dia`, true)}
      ${barra('Memória de bordo', a.dados.armazNec, E.p.armazenamentoGb, `${fmtGb(a.dados.armazNec)} / ${fmtGb(E.p.armazenamentoGb)}`)}
      ${barra('Cronograma', a.cronograma.mesesDev, a.prazo, `${a.cronograma.mesesDev} / ${a.prazo} meses`)}
      ${barra('Risco de perda', a.risco.probPerda, 0.5, pct(a.risco.probPerda))}
      <p class="nota">Δv necessário: ${n0(a.propulsao.dvNec * 1000)} m/s · propelente: ${n0(a.massa.propelente)} kg</p>
    </div>
    <div class="cartao"><h3>Diagnóstico do engenheiro-chefe</h3>
      <ul class="problemas">${probs.map((x) => `<li class="${x.nivel}"><b>${x.nivel === 'bloqueio' ? 'Bloqueio' : x.nivel === 'alerta' ? 'Alerta' : 'Dica'} · ${esc(x.area)}</b>${esc(x.msg)}${x.sugestao ? `<small>→ ${esc(x.sugestao)}</small>` : ''}</li>`).join('') || '<li>Nenhum problema detectado. Simule para ver como a missão se sai!</li>'}</ul>
    </div>`;
}
function desenharNave(p) {
  const bus = { cubesat: 26, micro: 40, medio: 56, grande: 72 }[p.barramento];
  const cx = 160, cy = 104, h = bus / 2;
  const asa = Math.min(118, 18 + Math.sqrt(p.painel.area) * 20);
  const cor = p.painel.tec === 'gaas' ? '#2b59c3' : '#3b4c7a';
  const ant = Math.min(60, 8 + p.antenaD * 14);
  const inst = Object.keys(p.instrumentos);
  const cores = ['#f72585', '#4cd28a', '#f2c14e', '#b388ff', '#00d9b8', '#ff8c42'];
  let s = '';
  for (let i = 0; i < 40; i++) s += `<circle cx="${(i * 73) % 320}" cy="${(i * 41) % 200}" r="${i % 3 ? 0.6 : 1.1}" fill="#fff" opacity=".5"/>`;
  if (p.painel.area > 0) for (const d of [-1, 1]) {
    const x0 = d < 0 ? cx - h - asa : cx + h;
    s += `<line x1="${cx + d * h}" y1="${cy}" x2="${cx + d * (h + 6)}" y2="${cy}" stroke="#aaa" stroke-width="2"/>
      <rect x="${x0 + (d < 0 ? 0 : 6)}" y="${cy - 14}" width="${asa - 6}" height="28" fill="${cor}" stroke="#9ec1ff" stroke-width="1"/>`;
    for (let k = 1; k < 5; k++) s += `<line x1="${x0 + (d < 0 ? 0 : 6) + (asa - 6) * k / 5}" y1="${cy - 14}" x2="${x0 + (d < 0 ? 0 : 6) + (asa - 6) * k / 5}" y2="${cy + 14}" stroke="#9ec1ff" stroke-width=".5"/>`;
  }
  s += `<rect x="${cx - h}" y="${cy - h}" width="${bus}" height="${bus}" rx="3" fill="#d9a441" stroke="#fff3" />`;
  if (p.redundancia) s += `<rect x="${cx - h + 3}" y="${cy - h + 3}" width="${bus - 6}" height="${bus - 6}" rx="2" fill="none" stroke="#fff" stroke-dasharray="3 2" opacity=".6"/>`;
  if (p.blindagem) s += `<rect x="${cx - h - 2}" y="${cy - h - 2}" width="${bus + 4}" height="${bus + 4}" rx="4" fill="none" stroke="#8892b0" stroke-width="${p.blindagem * 2}"/>`;
  inst.forEach((k, i) => { s += `<rect x="${cx - h + 4 + (i % 3) * (bus / 3.3)}" y="${cy + h - 2}" width="${bus / 4}" height="${8 + INSTRUMENTOS[k].massa / 40}" fill="${cores[i % cores.length]}"><title>${INSTRUMENTOS[k].nome}</title></rect>`; });
  if (p.banda === 'X' || p.banda === 'Ka') s += `<line x1="${cx}" y1="${cy - h}" x2="${cx}" y2="${cy - h - 10}" stroke="#ccc" stroke-width="2"/><path d="M${cx - ant / 2} ${cy - h - 10 - ant / 4} Q${cx} ${cy - h - 6} ${cx + ant / 2} ${cy - h - 10 - ant / 4}" fill="#eee" stroke="#fff"/>`;
  else s += `<line x1="${cx}" y1="${cy - h}" x2="${cx}" y2="${cy - h - 22}" stroke="#ddd" stroke-width="2"/><circle cx="${cx}" cy="${cy - h - 22}" r="3" fill="#fff"/>`;
  for (let i = 0; i < p.rtg; i++) s += `<rect x="${cx + h + 2}" y="${cy + h - 10 + i * 10}" width="22" height="8" rx="3" fill="#777" stroke="#ff6b3d"/>`;
  if (p.propulsao !== 'nenhuma') s += `<path d="M${cx - 6} ${cy + h + 22} L${cx + 6} ${cy + h + 22} L${cx + 10} ${cy + h + 34} L${cx - 10} ${cy + h + 34} Z" fill="#666"/>${p.propulsao === 'ionica' ? `<path d="M${cx - 8} ${cy + h + 36} L${cx} ${cy + h + 58} L${cx + 8} ${cy + h + 36}" fill="#4cc9f0" opacity=".7"/>` : ''}`;
  return s;
}

// ---------- etapas ----------
const render = {};
render.inicio = () => {
  $('[data-etapa="inicio"]').innerHTML = `
  <div class="hero">
    <div>
      <h1 id="t-inicio" tabindex="-1">Projetar uma missão espacial não é escolher <em>as melhores peças</em>.<br>É encontrar o <em>equilíbrio</em>.</h1>
      <p>Você é a pessoa que arquiteta a missão. Escolha um destino, defina o que quer descobrir, monte a espaçonave peça por peça e veja, em tempo real, como cada decisão mexe na massa, na energia, nos dados, no orçamento e no risco. Depois, lance e acompanhe a missão no controle — e responda aos imprevistos.</p>
      <div class="acoes"><button class="primario" data-novo="solo">Começar sozinho(a)</button><button data-novo="equipe">Jogar em equipe (até 4 papéis)</button>${salvo ? '<button data-ir="nave">Continuar projeto salvo</button>' : ''}</div>
      <p class="nota">Funciona em computador, tablet e celular. Os cálculos usam física real simplificada; veja <a href="#" data-ir="fontes">o que é real e o que é jogo</a>.</p>
    </div>
    <div class="cartao"><h3>Como funciona</h3><ol>
      <li><b>Missão</b>: escolha entre 6 cenários e 3 níveis.</li>
      <li><b>Objetivos e órbita</b>: decida o que medir e de onde.</li>
      <li><b>Espaçonave</b>: estrutura, instrumentos, energia, comunicação, propulsão.</li>
      <li><b>Lançamento</b>: escolha o foguete e aprove o projeto.</li>
      <li><b>Laboratório</b>: varie um parâmetro e veja o efeito em tudo.</li>
      <li><b>Simulação</b>: lançamento, cruzeiro, inserção e operações, com eventos.</li>
      <li><b>Resultado</b>: nota de 0 a 100 explicada, conquistas e comparação.</li></ol></div>
  </div>
  <h2>Ou comece com um desafio pronto</h2>
  <div class="grade">
    <button class="opcao" data-exemplo="conserte"><div class="ic">🛠️</div><h3>Conserte esta missão</h3><p>Uma sonda de Marte cheia de erros de projeto. Você consegue salvá-la?</p></button>
    <button class="opcao" data-exemplo="terra"><div class="ic">🌍</div><h3>Exemplo: observação da Terra</h3><p>Um projeto equilibrado para estudar e modificar.</p></button>
    <button class="opcao" data-exemplo="marte"><div class="ic">🔴</div><h3>Exemplo: orbitador de Marte</h3><p>Distâncias reais do JPL Horizons, conjunções solares e janela de lançamento.</p></button>
  </div>`;
  $$('[data-novo]').forEach((b) => b.onclick = () => { E.modo = b.dataset.novo; E.aprovacoes.clear(); E.papeisAtivos.clear(); guardar(); ir('missao'); });
  $$('[data-exemplo]').forEach((b) => b.onclick = () => { E.p = clonar(EXEMPLOS[b.dataset.exemplo]); guardar(); ir('nave'); });
};

render.missao = () => {
  const s = $('[data-etapa="missao"]');
  s.innerHTML = `<h2 id="t-missao" tabindex="-1">1. Escolha a missão</h2>
  <p class="intro">Cada destino muda tudo: a distância derruba a taxa de dados, o Sol mais longe reduz a energia e trajetórias difíceis exigem mais combustível.</p>
  <div class="grade">${Object.entries(CENARIOS).map(([k, c]) => `<button class="opcao" data-cen="${k}" aria-pressed="${E.p.cenario === k}">
    <div class="ic">${c.icone}</div><h3>${esc(c.nome)}</h3><p>${esc(c.resumo)}</p>
    <div class="meta"><span class="tag">${esc(c.destino)}</span><span class="tag">${n0(c.orcamento)} M$</span><span class="tag">${c.prazoMeses} meses p/ construir</span>${c.efemeride ? '<span class="tag ok">JPL Horizons</span>' : ''}</div></button>`).join('')}</div>
  <h3>Nível</h3>
  <div class="grade">${Object.entries(NIVEIS).map(([k, n]) => `<button class="opcao" data-niv="${k}" aria-pressed="${E.p.nivel === k}"><h3>${n.nome}</h3>
    <p>Orçamento ×${n.fatorOrcamento} · prazo ×${n.fatorPrazo} · imprevistos ×${n.fatorEventos}</p></button>`).join('')}</div>
  ${E.modo === 'equipe' ? blocoEquipe() : ''}
  <div class="acoes"><button class="primario" data-ir="objetivos">Próximo: objetivos e órbita →</button></div>`;
  $$('[data-cen]', s).forEach((b) => b.onclick = () => { if (b.dataset.cen !== E.p.cenario) { E.p = projetoVazio(b.dataset.cen, E.p.nivel); guardar(); } render.missao(); });
  $$('[data-niv]', s).forEach((b) => b.onclick = () => { set('nivel', b.dataset.niv); render.missao(); });
  ligarEquipe(s);
};
function blocoEquipe() {
  return `<h3>Papéis da equipe</h3><p class="nota">Cada participante assume um papel no mesmo dispositivo (passem o tablet!). Todos precisam aprovar antes do lançamento.</p>
  <div class="papeis">${Object.entries(PAPEIS).map(([k, r]) => `<button class="opcao papel" style="--c:${r.cor}" data-papel="${k}" aria-pressed="${E.papel === k}"><h3>${r.nome}</h3><p>Cuida de ${r.cuida}.</p>${E.papeisAtivos.has(k) ? '<span class="tag ok">participou</span>' : ''}</button>`).join('')}</div>`;
}
function ligarEquipe(s) { $$('[data-papel]', s).forEach((b) => b.onclick = () => { E.papel = b.dataset.papel; guardar(); renderPassos(); render[E.etapa](); }); }

render.objetivos = () => {
  const s = $('[data-etapa="objetivos"]'); const a = avaliar(E.p); const c = a.cenario;
  s.innerHTML = `<h2 id="t-objetivos" tabindex="-1">2. Objetivos científicos e órbita ${tagPapel('objetivos')}</h2>
  <p class="intro">Escolha o que a missão vai medir. Cada objetivo precisa de um instrumento com a função certa e de dados suficientes chegando à Terra. Objetivos demais custam caro; de menos, desperdiçam a missão.</p>
  ${avisoPapel('objetivos')}
  <div class="grade">${a.objetivos.map((o) => `<label class="cartao check" style="align-items:flex-start">
    <input type="checkbox" data-obj="${o.id}" ${o.selecionado ? 'checked' : ''} ${o.principal ? 'disabled' : ''}>
    <span><b>${esc(o.nome)}</b> ${o.principal ? '<span class="tag med">principal</span>' : ''}<br>
    <span class="nota">Função: ${o.funcao} · ${fmtGb(o.gbMissao)} na missão · peso ${o.peso}</span><br>
    ${o.selecionado ? (o.temInstr ? `<span class="tag ok">instrumento OK · qualidade prevista ${pct(o.q)}</span>` : '<span class="tag ruim">falta instrumento</span>') : ''}
    <span class="nota">Instrumentos: ${Object.values(INSTRUMENTOS).filter((i) => i.funcoes.includes(o.funcao)).map((i) => i.nome).join(', ')}</span></span></label>`).join('')}</div>
  <h3>Órbita / trajetória</h3>
  <div class="grade">${Object.entries(c.orbitas).map(([k, o]) => `<button class="opcao" data-orb="${k}" aria-pressed="${E.p.orbita === k}"><h3>${esc(o.nome)}</h3><p>${esc(o.desc)}</p>
    <div class="meta"><span class="tag">Δv inserção ${n0(o.dvInsercao * 1000)} m/s</span><span class="tag">eclipse ${pct(o.eclipseFrac)}</span><span class="tag">radiação ${o.radiacao}</span>${o.rideshare ? '<span class="tag ok">aceita carona</span>' : ''}</div></button>`).join('')}</div>
  <div class="cartao" style="max-width:480px">${slider('duracaoAnos', 'Duração das operações', 1, 10, 1, E.p.duracaoAnos)}</div>
  <div class="acoes"><button data-ir="missao">← Missão</button><button class="primario" data-ir="nave">Próximo: montar a espaçonave →</button></div>`;
  $$('[data-obj]', s).forEach((el) => el.onchange = () => {
    const set_ = new Set(E.p.objetivos); el.checked ? set_.add(el.dataset.obj) : set_.delete(el.dataset.obj);
    set('objetivos', [...set_]); render.objetivos();
  });
  $$('[data-orb]', s).forEach((b) => b.onclick = () => { set('orbita', b.dataset.orb); render.objetivos(); });
  controles(s);
};

const ABAS = [['estrutura', 'Estrutura'], ['instrumentos', 'Instrumentos'], ['energia', 'Energia'], ['comunicacao', 'Comunicação e dados'], ['propulsao', 'Propulsão e risco']];
render.nave = () => {
  const s = $('[data-etapa="nave"]'); const p = E.p; const bus = BARRAMENTOS[p.barramento];
  const corpo = {
    estrutura: () => `<div class="grade">${Object.entries(BARRAMENTOS).map(([k, b]) => `<button class="opcao" data-bus="${k}" aria-pressed="${p.barramento === k}"><h3>${b.nome}</h3><p>${esc(b.desc)}</p>
      <div class="meta"><span class="tag">${b.massa} kg</span><span class="tag">${b.custo} M$</span><span class="tag">carga útil ${b.cargaUtil} kg</span><span class="tag">painel máx. ${b.areaMax} m²</span><span class="tag">antena máx. ${b.antenaMax} m</span></div></button>`).join('')}</div>
      <div class="cartao"><label class="check"><input type="checkbox" data-campo="redundancia" ${p.redundancia ? 'checked' : ''}> Redundância (computador, rodas de reação e rádio em dobro: +12% massa da estrutura, +25% custo)</label>
      ${slider('blindagem', 'Blindagem contra radiação', 0, 2, 1, p.blindagem)}</div>`,
    instrumentos: () => `<p class="nota">Carga útil usada: ${n0(Object.keys(p.instrumentos).reduce((x, k) => x + INSTRUMENTOS[k].massa, 0))} de ${bus.cargaUtil} kg. O ciclo de uso é a fração do tempo em que o instrumento fica ligado: mais ciclo = mais dados e mais energia.</p>
      <div class="lista-instr">${Object.entries(INSTRUMENTOS).map(([k, i]) => { const on = !!p.instrumentos[k]; return `<div class="cartao ${on ? 'ativo' : ''}">
        <label class="check"><input type="checkbox" data-instr="${k}" ${on ? 'checked' : ''}> <b>${i.nome}</b></label>
        <p class="nota">${esc(i.desc)}</p><div class="meta"><span class="tag">${i.massa} kg</span><span class="tag">${i.pot} W</span><span class="tag">${i.taxa} Mbps</span><span class="tag">${i.custo} M$</span><span class="tag">${i.funcoes.join(', ')}</span></div>
        ${on ? slider(`instrumentos.${k}.ciclo`, 'Ciclo de uso', 0.05, 1, 0.05, p.instrumentos[k].ciclo) : ''}</div>`; }).join('')}</div>`,
    energia: () => `<div class="grade2"><div class="cartao">${seletor('painel.tec', 'Tecnologia dos painéis', PAINEIS, p.painel.tec)}
      ${slider('painel.area', 'Área dos painéis solares', 0, bus.areaMax, 0.1, p.painel.area)}
      <p class="nota">Potência = área × 1361 W/m² × eficiência ÷ (distância do Sol em UA)². Em Marte chega só ~43% da luz.</p></div>
      <div class="cartao">${slider('bateriaWh', 'Capacidade da bateria', 50, 8000, 50, p.bateriaWh)}
      ${slider('rtg', 'Geradores de radioisótopo (RTG)', 0, 3, 1, p.rtg)}
      <p class="nota">RTG: ${RTG.potBOL} W cada, ${RTG.massa} kg, ${RTG.custo} M$. Não depende do Sol, mas é caro e decai com o tempo.</p></div></div>`,
    comunicacao: () => `<div class="grade2"><div class="cartao">${seletor('banda', 'Banda de rádio', BANDAS, p.banda)}<p class="nota">${esc(BANDAS[p.banda].desc)}</p>
      ${slider('antenaD', 'Diâmetro da antena', 0.1, bus.antenaMax, 0.1, p.antenaD)}
      ${slider('txW', 'Potência do transmissor', 1, 200, 1, p.txW)}
      <p class="nota">Estação em solo: ${ESTACOES[avaliar(p).cenario.estacao].nome}. A taxa cai com o quadrado da distância (equação de Friis).</p></div>
      <div class="cartao">${slider('armazenamentoGb', 'Armazenamento a bordo', 8, 16000, 8, p.armazenamentoGb)}<p class="nota">A memória guarda os dados enquanto a espaçonave não vê a antena. Se encher, dados são descartados.</p></div></div>`,
    propulsao: () => `<div class="grade2"><div class="cartao">${seletor('propulsao', 'Sistema de propulsão', PROPULSOES, p.propulsao, 'data-rerender="1"')}<p class="nota">${esc(PROPULSOES[p.propulsao].desc)}</p>
      ${slider('margemDv', 'Margem de Δv (combustível extra)', 0, 0.6, 0.01, p.margemDv)}
      <p class="nota">Propelente pela equação do foguete: m<sub>p</sub> = m<sub>seca</sub>·(e<sup>Δv/(Isp·g₀)</sup> − 1).</p></div>
      <div class="cartao">${slider('reserva', 'Reserva financeira', 0, 0.4, 0.01, p.reserva)}<p class="nota">Dinheiro guardado para problemas no desenvolvimento.</p></div></div>`,
  };
  s.innerHTML = `<h2 id="t-nave" tabindex="-1">3. Monte a espaçonave</h2>
  <p class="intro">Cada peça soma massa, custo, consumo de energia e risco. Observe o painel de recursos mudar enquanto você ajusta.</p>
  <div class="abas" role="tablist">${ABAS.map(([k, n]) => `<button role="tab" data-aba="${k}" aria-selected="${E.aba === k}">${n}</button>`).join('')}</div>
  <div role="tabpanel">${tagPapel(E.aba)}${avisoPapel(E.aba)}${corpo[E.aba]()}</div>
  <div class="acoes"><button data-ir="objetivos">← Objetivos</button><button data-ir="lab">Testar no laboratório</button><button class="primario" data-ir="lancamento">Próximo: lançamento →</button><button data-compartilhar>Copiar link do projeto</button></div>`;
  $$('[data-aba]', s).forEach((b) => b.onclick = () => { E.aba = b.dataset.aba; render.nave(); });
  $$('[data-bus]', s).forEach((b) => b.onclick = () => {
    const nb = BARRAMENTOS[b.dataset.bus]; set('barramento', b.dataset.bus);
    if (p.painel.area > nb.areaMax) set('painel.area', nb.areaMax); if (p.antenaD > nb.antenaMax) set('antenaD', nb.antenaMax);
    render.nave();
  });
  $$('[data-instr]', s).forEach((el) => el.onchange = () => {
    const ins = { ...p.instrumentos }; if (el.checked) ins[el.dataset.instr] = { ciclo: 0.5 }; else delete ins[el.dataset.instr];
    set('instrumentos', ins); render.nave();
  });
  $('[data-compartilhar]', s).onclick = async (ev) => {
    const url = `${location.origin}${location.pathname}#p=${btoa(unescape(encodeURIComponent(JSON.stringify(E.p))))}`;
    try { await navigator.clipboard.writeText(url); ev.target.textContent = 'Link copiado!'; } catch { prompt('Copie o link:', url); }
  };
  controles(s);
};

render.lancamento = () => {
  const s = $('[data-etapa="lancamento"]'); const a = avaliar(E.p);
  s.innerHTML = `<h2 id="t-lancamento" tabindex="-1">4. Lançador e revisão do projeto ${tagPapel('lancamento')}</h2>
  <p class="intro">O foguete precisa levar a massa total (com combustível) até a órbita de destino (${a.orbita.classe}). Foguetes maiores custam mais.</p>
  ${avisoPapel('lancamento')}
  <div class="grade">${Object.entries(LANCADORES).map(([k, l]) => { const cap = l.cap[a.orbita.classe]; const ok = cap >= a.massa.total; return `<button class="opcao" data-lan="${k}" aria-pressed="${E.p.lancador === k}"><h3>${l.nome}</h3><p>${esc(l.desc)}</p>
    <div class="meta"><span class="tag ${ok ? 'ok' : 'ruim'}">leva ${n0(cap)} kg (${a.orbita.classe})</span><span class="tag">${l.custo} M$</span><span class="tag">falha ${pct(l.risco)}</span></div></button>`; }).join('')}</div>
  ${E.modo === 'equipe' ? `<div class="cartao"><h3>Revisão de projeto (todos os papéis)</h3><p class="nota">Qualquer alteração no projeto cancela as aprovações.</p>
    ${Object.entries(PAPEIS).map(([k, r]) => `<label class="check"><input type="checkbox" data-aprova="${k}" ${E.aprovacoes.has(k) ? 'checked' : ''}> <span style="color:${r.cor}">${r.nome}</span> aprova o lançamento</label>`).join('')}</div>` : ''}
  <div class="cartao"><h3>Resumo de custos</h3><table><tbody>${Object.entries(a.custo).filter(([k]) => !['subtotal', 'total'].includes(k)).map(([k, v]) => `<tr><th>${({ barramento: 'Estrutura', instrumentos: 'Instrumentos', energia: 'Energia', comunicacao: 'Comunicação e dados', propulsao: 'Propulsão', blindagem: 'Blindagem', lancamento: 'Lançamento', operacoes: 'Operações', reserva: 'Reserva' })[k] || k}</th><td class="num">${n1(v)} M$</td></tr>`).join('')}<tr><th>Total</th><td class="num"><b>${n1(a.custo.total)} M$</b> de ${n0(a.orcamento)} M$</td></tr></tbody></table></div>
  <div class="acoes"><button data-ir="nave">← Espaçonave</button><button data-ir="lab">Laboratório</button><button class="primario" data-ir="simulacao">Lançar e simular 🚀</button></div>`;
  $$('[data-lan]', s).forEach((b) => b.onclick = () => { set('lancador', b.dataset.lan); render.lancamento(); });
  $$('[data-aprova]', s).forEach((el) => el.onchange = () => { el.checked ? E.aprovacoes.add(el.dataset.aprova) : E.aprovacoes.delete(el.dataset.aprova); guardar(); });
};

// ---------- gráfico simples em canvas ----------
function grafico(cv, { x, series, xlabel = '', marcador = null, yfmt = (v) => v }) {
  const dpr = window.devicePixelRatio || 1; const W = cv.clientWidth, H = cv.clientHeight;
  cv.width = W * dpr; cv.height = H * dpr; const g = cv.getContext('2d'); g.scale(dpr, dpr);
  const L = 44, R = 10, T = 26, B = 28; const xs = x.length ? [Math.min(...x), Math.max(...x)] : [0, 1];
  const ys = series.flatMap((s) => s.y); let y0 = Math.min(0, ...ys), y1 = Math.max(...ys, 1e-9);
  const px = (v) => L + (W - L - R) * (v - xs[0]) / (xs[1] - xs[0] || 1); const py = (v) => H - B - (H - T - B) * (v - y0) / (y1 - y0 || 1);
  g.fillStyle = '#a9b3dc'; g.font = '11px system-ui'; g.strokeStyle = '#24315f';
  for (let i = 0; i <= 4; i++) { const v = y0 + (y1 - y0) * i / 4; g.beginPath(); g.moveTo(L, py(v)); g.lineTo(W - R, py(v)); g.stroke(); g.fillText(yfmt(v), 2, py(v) + 4); }
  g.fillText(xlabel, W / 2 - 30, H - 6); g.fillText(String(+xs[0].toFixed(2)), L, H - 14); g.fillText(String(+xs[1].toFixed(2)), W - R - 30, H - 14);
  if (marcador != null) { g.strokeStyle = '#fff'; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(px(marcador), T); g.lineTo(px(marcador), H - B); g.stroke(); g.setLineDash([]); }
  let lx = L;
  for (const s of series) {
    g.strokeStyle = s.cor; g.lineWidth = 2; g.beginPath();
    s.y.forEach((v, i) => (i ? g.lineTo(px(x[i]), py(v)) : g.moveTo(px(x[i]), py(v)))); g.stroke();
    g.fillStyle = s.cor; g.fillRect(lx, 8, 10, 10); g.fillStyle = '#e8ecff'; g.fillText(s.nome, lx + 14, 17); lx += g.measureText(s.nome).width + 30;
  }
  g.lineWidth = 1;
}

render.lab = () => {
  const s = $('[data-etapa="lab"]');
  s.innerHTML = `<h2 id="t-lab" tabindex="-1">5. Laboratório de engenharia</h2>
  <p class="intro">Escolha um parâmetro: o laboratório simula a missão inteira (sem imprevistos) para vários valores dele e mostra como a nota, a margem de energia, o retorno de dados e a massa respondem. Repare que o melhor valor quase nunca é o máximo.</p>
  <div class="cartao"><label>Parâmetro<select id="labParam">${Object.entries(PARAMETROS_LAB).map(([k, d]) => `<option value="${k}" ${k === E.labParam ? 'selected' : ''}>${d.nome} (${d.unidade})</option>`).join('')}</select></label>
  <canvas class="grafico" id="cvLab" role="img" aria-label="Gráfico do efeito do parâmetro na missão"></canvas><p id="labResumo" aria-live="polite"></p>
  <div class="acoes"><button id="labAplicar" class="primario">Usar o melhor valor</button><button id="labMC">Rodar 200 missões com imprevistos (Monte Carlo)</button></div><div id="labMCout"></div></div>
  <div class="acoes"><button data-ir="nave">← Espaçonave</button><button class="primario" data-ir="simulacao">Simular 🚀</button></div>`;
  const desenhar = () => {
    const param = E.labParam; const d = PARAMETROS_LAB[param]; const r = varrer(E.p, param, 30);
    const atual = param === 'painel.area' ? E.p.painel.area : param === 'ciclo' ? (Object.values(E.p.instrumentos)[0]?.ciclo ?? 0.5) : E.p[param];
    grafico($('#cvLab'), { x: r.map((q) => q.v), xlabel: `${d.nome} (${d.unidade})`, marcador: atual, yfmt: (v) => `${Math.round(v)}`,
      series: [{ nome: 'Nota (0–100)', cor: '#ff6b3d', y: r.map((q) => q.total) }, { nome: 'Retorno de dados %', cor: '#4cc9f0', y: r.map((q) => q.retorno * 100) },
        { nome: 'Margem de energia % (limitada a 100)', cor: '#4cd28a', y: r.map((q) => Math.max(-50, Math.min(100, q.margemEnergia * 100))) }] });
    const best = r.reduce((b, q) => (q.total > b.total ? q : b), r[0]);
    $('#labResumo').textContent = `Melhor nota: ${best.total} com ${d.pct ? pct(best.v) : n1(best.v) + ' ' + d.unidade}. Linha tracejada = valor atual.`;
    $('#labAplicar').onclick = () => { E.p = aplicarParametro(E.p, param, best.v); guardar(); renderPainel(); desenhar(); };
  };
  $('#labParam').onchange = (e) => { E.labParam = e.target.value; desenhar(); };
  $('#labMC').onclick = () => {
    $('#labMCout').textContent = 'Calculando…';
    setTimeout(() => {
      const mc = monteCarlo(E.p, 200);
      const nomes = { ok: 'sucesso', ciencia: 'objetivo principal não cumprido', falha: 'falha de componente', lancamento: 'falha no lançamento', insercao: 'falha na inserção', propelente: 'falta de propelente', energia: 'falta de energia', bateria: 'bateria esgotada' };
      $('#labMCout').innerHTML = `<p><b>${pct(mc.sucesso)}</b> das missões tiveram sucesso. Nota média ${n0(mc.media)} (10% piores ≤ ${mc.p10}, mediana ${mc.p50}, 10% melhores ≥ ${mc.p90}).</p>
        <p class="nota">Desfechos: ${Object.entries(mc.causas).map(([k, v]) => `${nomes[k] || k}: ${v}`).join(' · ')}</p>`;
    }, 20);
  };
  requestAnimationFrame(desenhar);
};

// ---------- simulação ao vivo ----------
let simAtual = null;
const FASES = ['Desenvolvimento', 'Lançamento', 'Inserção', 'Operações', 'Fim'];
render.simulacao = () => {
  const s = $('[data-etapa="simulacao"]'); const a = avaliar(E.p);
  s.innerHTML = `<h2 id="t-simulacao" tabindex="-1">6. Controle da missão</h2>
  <p class="intro">${a.cenario.icone} ${esc(a.cenario.nome)} — ${a.viavel ? 'projeto viável.' : `<b style="color:var(--ruim)">atenção: o projeto tem ${a.bloqueios.length} bloqueio(s) e provavelmente vai falhar.</b>`} Quando algo inesperado acontecer, a simulação pausa para você decidir.</p>
  ${E.modo === 'equipe' && E.aprovacoes.size < 4 ? `<p class="aviso">Só ${E.aprovacoes.size} de 4 papéis aprovaram o lançamento. Isso reduz a nota de colaboração.</p>` : ''}
  <div class="fases" id="fases">${FASES.map((f) => `<span data-fase="${f}">${f}</span>`).join('')}</div>
  <div class="acoes"><button class="primario" id="btnSim">▶ Iniciar simulação</button>
    <label class="check">Velocidade <select id="vel"><option value="250">lenta</option><option value="80" selected>normal</option><option value="15">rápida</option></select></label>
    <label class="check"><input type="checkbox" id="semEv"> sem imprevistos</label></div>
  <div class="grade2"><div class="cartao"><h3>Registro de voo</h3><ul class="linha-tempo" id="log" aria-live="polite"></ul></div>
    <div class="cartao"><h3>Telemetria</h3><canvas class="grafico" id="cvTel" role="img" aria-label="Telemetria: energia, memória e ciência ao longo dos meses"></canvas>
    <p class="nota" id="telTxt"></p></div></div>
  <div class="acoes"><button data-ir="lancamento">← Voltar ao projeto</button><button id="btnRes" class="primario oculto" data-ir="resultado">Ver resultado →</button></div>`;
  $('#btnSim').onclick = iniciarSim;
};
function iniciarSim() {
  const seed = Math.floor(Math.random() * 1e9);
  const projeto = clonar(E.p);
  const g = simulacao(projeto, { seed, semEventos: $('#semEv').checked });
  E.decisoes = []; let mostrados = 0; const tel = [];
  const pesoTotal = avaliar(E.p).cenario.objetivos.reduce((x, o) => x + o.peso, 0);
  $('#btnSim').disabled = true; $('#log').innerHTML = ''; $('#btnRes').classList.add('oculto');
  const fase = (f, falhou) => { const i = FASES.indexOf(f); $$('#fases span').forEach((el, j) => { el.className = j < i ? 'feito' : j === i ? (falhou ? 'falha' : 'atual') : ''; }); };
  const fluxoLog = (log) => { for (; mostrados < log.length; mostrados++) { const l = log[mostrados]; $('#log').insertAdjacentHTML('beforeend', `<li class="${l.tipo}"><b>${esc(l.fase)}</b>${esc(l.txt)}</li>`); } $('#log').scrollTop = 1e9; };
  let log = null;
  const passo = (resp) => {
    let x = g.next(resp);
    while (!x.done && x.value.tipo === 'fase') { fase(x.value.fase); x = g.next(); }
    if (x.done) {
      simAtual = x.value; simAtual.projeto = projeto; fluxoLog(simAtual.log); fase('Fim', !!simAtual.est.fim);
      if (!simAtual.est.fim) $$('#fases span').forEach((el) => el.className = 'feito');
      $('#btnSim').disabled = false; $('#btnSim').textContent = '↻ Simular de novo';
      $('#btnRes').classList.remove('oculto'); $('#btnRes').focus(); return;
    }
    const v = x.value;
    if (v.tipo === 'mes') {
      fase('Operações'); tel.push(v.ponto);
      if (v.mes % 2 === 0 || v.mes < 3) {
        grafico($('#cvTel'), { x: tel.map((t) => t.mes + 1), xlabel: 'mês de operação', yfmt: (q) => `${Math.round(q)}%`, series: [
          { nome: 'Energia disponível', cor: '#4cd28a', y: tel.map((t) => Math.min(100, t.fatorEnergia * 100)) },
          { nome: 'Memória ocupada', cor: '#4cc9f0', y: tel.map((t) => Math.min(100, t.armazenado / E.p.armazenamentoGb * 100)) },
          { nome: 'Ciência acumulada', cor: '#ff6b3d', y: tel.map((t) => (t.ciencia ?? 0) / pesoTotal * 100) }] });
        $('#telTxt').textContent = `Mês ${v.mes + 1}: distância ${n0(v.ponto.distKm / 1e6)} milhões de km · ${n1(v.ponto.taxaMbps)} Mbps · Δv restante ${n0(v.ponto.dvRest * 1000)} m/s`;
      }
      setTimeout(passo, +$('#vel').value);
    } else if (v.tipo === 'evento') {
      abrirEvento(v, (d) => { E.decisoes.push({ evento: v.evento.nome, decisao: d }); setTimeout(() => passo(d), 50); });
    } else passo();
  };
  log = passo; passo();
}
function abrirEvento(v, cb) {
  const ev = v.evento; const d = $('#dlgEvento');
  d.innerHTML = `<h2 id="dlgTitulo">${ev.oportunidade ? '✨' : '⚠️'} ${esc(ev.nome)}</h2><p class="nota">${esc(v.fase)}${v.mes != null ? ` · mês ${v.mes + 1}` : ''}</p>
    <p>${esc(ev.texto)}</p><p class="aviso"><b>Conceito:</b> ${esc(ev.conceito)}</p>
    <div class="opcoes">${ev.opcoes.map((o) => `<button data-op="${o.id}" ${o.id === ev.padrao ? 'class="primario"' : ''}><b>${esc(o.nome)}</b><br><span class="nota">${esc(o.efeito)}</span></button>`).join('')}</div>`;
  $$('[data-op]', d).forEach((b) => b.onclick = () => { d.close(); cb(b.dataset.op); });
  d.oncancel = (e) => e.preventDefault();
  d.showModal(); $('[data-op]', d).focus();
}

// ---------- resultado ----------
render.resultado = () => {
  const s = $('[data-etapa="resultado"]');
  if (!simAtual) { s.innerHTML = '<h2 id="t-resultado" tabindex="-1">7. Resultado</h2><p>Simule a missão primeiro.</p><button class="primario" data-ir="simulacao">Ir para a simulação</button>'; return; }
  const equipe = E.modo === 'equipe' ? { aprovacoes: E.aprovacoes.size, papeisAtivos: E.papeisAtivos.size } : null;
  const pt = pontuar(simAtual, { equipe }); const a = simAtual.av;
  const cor = pt.total >= 70 ? 'var(--ok)' : pt.total >= 45 ? 'var(--med)' : 'var(--ruim)';
  s.innerHTML = `<h2 id="t-resultado" tabindex="-1">7. Relatório da missão</h2>
  <div class="placar"><div class="nota-final" style="border-color:${cor}">${pt.total}<small>de 100</small></div>
    <div><p class="medalha ${pt.medalha || ''}">${pt.medalha ? `Medalha de ${pt.medalha}` : 'Sem medalha desta vez'} — ${simAtual.sucesso ? 'missão bem-sucedida' : 'missão não cumpriu o objetivo principal'}</p>
    ${pt.motivosTeto.map((m) => `<p class="aviso">Nota limitada a ${pt.teto}: ${esc(m)}</p>`).join('')}
    ${pt.conquistas.length ? `<p>${pt.conquistas.map(([n, d]) => `<span class="tag ok" title="${esc(d)}">🏅 ${esc(n)}</span>`).join(' ')}</p>` : ''}</div></div>
  <div class="grade2">
    <div class="cartao"><h3>Pontuação por critério</h3><table><thead><tr><th>Critério</th><th>Nota</th><th>Pontos</th></tr></thead><tbody>
      ${Object.entries(pt.parciais).map(([k, v]) => `<tr><td>${NOMES_CAT[k]}</td><td>${pct(v.nota)}</td><td class="num">${n1(v.pontos)} / ${v.peso}</td></tr>`).join('')}</tbody></table></div>
    <div class="cartao"><h3>Por que perdi pontos?</h3><ul class="problemas">${pt.explicacao.map((x) => `<li class="alerta"><b>${x.categoria} · −${n1(x.perda)} pts</b>${esc(x.txt)}</li>`).join('') || '<li>Missão quase perfeita!</li>'}</ul></div>
  </div>
  <div class="cartao"><h3>Objetivos científicos</h3><table><tbody>${simAtual.ciencia.objetivos.map((o) => `<tr><td>${esc(o.nome)}</td><td>${o.selecionado ? `${pct(o.qFinal)} de qualidade` : 'não escolhido'}</td></tr>`).join('')}</tbody></table>
    ${E.decisoes.length ? `<p class="nota">Suas decisões: ${E.decisoes.map((d) => `${esc(d.evento)} → ${esc(d.decisao)}`).join(' · ')}</p>` : ''}</div>
  <div class="acoes"><button class="primario" data-ir="nave">Melhorar o projeto</button><button id="btnSalvar">Guardar para comparar</button><button data-ir="simulacao">Simular de novo</button><button data-novo-proj>Nova missão</button></div>
  ${E.historico.length ? `<div class="cartao"><h3>Comparar estratégias</h3><table><thead><tr><th>#</th><th>Missão</th><th>Nota</th><th>Massa</th><th>Custo</th><th>Energia EOL</th><th>Dados</th><th>Risco</th><th></th></tr></thead><tbody>
    ${E.historico.map((h, i) => `<tr><td>${i + 1}</td><td>${esc(h.nome)}</td><td><b>${h.total}</b></td><td>${n0(h.massa)} kg</td><td>${n0(h.custo)} M$</td><td>${pct(h.energia)}</td><td>${pct(h.dados)}</td><td>${pct(h.risco)}</td><td><button data-carregar="${i}">carregar</button></td></tr>`).join('')}</tbody></table></div>` : ''}`;
  $('#btnSalvar').onclick = (e) => {
    const q = simAtual.projeto;
    E.historico.push({ nome: `${a.cenario.icone} ${BARRAMENTOS[q.barramento].nome}, ${Object.keys(q.instrumentos).length} instr.`, total: pt.total, massa: a.massa.total, custo: pt.custoFinal, energia: a.energia.margemEOL, dados: a.dados.retorno, risco: a.risco.probPerda, p: clonar(q) });
    E.historico = E.historico.slice(-8); guardar(); render.resultado(); e.target?.blur?.();
  };
  $$('[data-carregar]', s).forEach((b) => b.onclick = () => { E.p = clonar(E.historico[+b.dataset.carregar].p); guardar(); ir('nave'); });
  $('[data-novo-proj]', s).onclick = () => ir('missao');
};

// ---------- fontes ----------
render.fontes = () => {
  const s = $('[data-etapa="fontes"]');
  const m = EFEMERIDES.alvos?.marte || [];
  s.innerHTML = `<h2 id="t-fontes" tabindex="-1">Fontes, física e transparência</h2>
  <p class="intro">Este é um jogo educativo. Para não inventar dados atribuídos à NASA, cada número do catálogo é classificado:</p>
  <div class="grade"><div class="cartao"><span class="tag ok">real</span><p>Constantes físicas e dados públicos: g₀ = 9,80665 m/s², constante solar 1361 W/m², velocidade da luz, constante de Boltzmann, frequências das bandas de rádio, distâncias de Marte e Bennu (JPL Horizons).</p></div>
  <div class="cartao"><span class="tag med">simplificação</span><p>Relações físicas reais aplicadas de forma simplificada: equação do foguete de Tsiolkovsky, lei do inverso do quadrado para energia solar, equação de Friis e limite de Shannon para o enlace de rádio, degradação de painéis, eclipses e Δv de referência.</p></div>
  <div class="cartao"><span class="tag ruim">jogo</span><p>Custos, prazos, probabilidades de falha, taxas de eventos, qualidade científica e pesos da pontuação. São ordens de grandeza plausíveis para fins didáticos e <b>não</b> são dados oficiais da NASA.</p></div></div>
  <div class="cartao"><h3>Distância Terra–Marte real (JPL Horizons, 2029–2036)</h3><canvas class="grafico" id="cvEf" role="img" aria-label="Distância entre Terra e Marte e elongação solar ao longo do tempo"></canvas>
  <p class="nota">Quando a elongação (ângulo Sol–Terra–Marte) chega perto de 0°, ocorre a conjunção solar: o Sol bloqueia as comunicações. Gerado por <code>pipeline/efemerides.py</code> a partir da API Horizons.</p></div>
  <div class="cartao"><h3>Referências</h3><ul>
    <li><a href="https://ssd.jpl.nasa.gov/horizons/" target="_blank" rel="noopener">NASA/JPL Horizons System</a> — efemérides de Marte e do asteroide Bennu.</li>
    <li><a href="https://nssdc.gsfc.nasa.gov/planetary/factsheet/" target="_blank" rel="noopener">NASA Planetary Fact Sheet</a> — distâncias e parâmetros planetários.</li>
    <li><a href="https://www.nasa.gov/smallsat-institute/sst-soa/" target="_blank" rel="noopener">NASA Small Spacecraft Technology State of the Art</a> — ordens de grandeza de painéis, baterias, rádios e propulsão.</li>
    <li><a href="https://deepspace.jpl.nasa.gov/" target="_blank" rel="noopener">NASA Deep Space Network</a> — antenas de 34 m e bandas S/X/Ka.</li>
    <li><a href="https://descanso.jpl.nasa.gov/" target="_blank" rel="noopener">JPL DESCANSO</a> — projeto de enlaces de telecomunicação no espaço profundo.</li>
    <li><a href="https://science.nasa.gov/planetary-science/programs/radioisotope-power-systems/" target="_blank" rel="noopener">NASA Radioisotope Power Systems</a> — geradores RTG.</li>
    <li><a href="https://science.nasa.gov/mission/mars-reconnaissance-orbiter/" target="_blank" rel="noopener">Mars Reconnaissance Orbiter</a> e <a href="https://science.nasa.gov/mission/webb/" target="_blank" rel="noopener">James Webb</a> — missões de referência.</li>
    <li><a href="https://ntrs.nasa.gov/" target="_blank" rel="noopener">NASA Technical Reports Server</a> — literatura técnica.</li>
    <li><a href="https://www.spaceappschallenge.org/2026/challenges/space-mission-design-game/" target="_blank" rel="noopener">NASA Space Apps 2026 — Space Mission Design Game</a>.</li></ul></div>`;
  requestAnimationFrame(() => {
    if (!m.length) return;
    const x = m.map((_, i) => 2029 + i * 10 / 365.25);
    grafico($('#cvEf'), { x, xlabel: 'ano', yfmt: (v) => n1(v), series: [{ nome: 'Distância Terra–Marte (UA)', cor: '#ff6b3d', y: m.map((l) => l[2]) }, { nome: 'Elongação solar (÷100 °)', cor: '#f2c14e', y: m.map((l) => l[3] / 100) }] });
  });
};

window.addEventListener('resize', () => { if (E.etapa === 'lab' || E.etapa === 'fontes') render[E.etapa](); });
ir(E.etapa);
