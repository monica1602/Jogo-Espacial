// Catálogo do jogo. Cada valor tem uma "origem":
//   real  = constante física ou dado público de missões/hardware (ver aba Fontes)
//   simpl = simplificação educacional de uma relação física real
//   jogo  = parâmetro de jogabilidade (ordem de grandeza plausível, NÃO é dado oficial da NASA)

export const CONST = {
  G0: 9.80665,          // real: gravidade padrão (m/s²)
  SOLAR: 1361,          // real: constante solar a 1 UA (W/m²)
  C: 299792458,         // real: velocidade da luz (m/s)
  K: 1.380649e-23,      // real: constante de Boltzmann (J/K)
  UA_KM: 149597870.7,   // real: unidade astronômica (km)
  XE: 0.65, XD: 0.85,   // simpl: eficiências de carga/descarga no dimensionamento solar (método do SMAD)
  EBN0: 4,              // simpl: Eb/N0 exigido + margem de enlace (≈6 dB, linear)
};

export const BANDAS = {
  UHF: { nome: 'UHF (437 MHz)', freq: 437e6, maxMbps: 0.0096, ganhoFixo: 2, desc: 'Barata e simples, só serve perto da Terra.' },
  S:   { nome: 'Banda S (2,2 GHz)', freq: 2.2e9, maxMbps: 2, ganhoFixo: 1.6, desc: 'Antena omnidirecional robusta; taxa baixa.' },
  X:   { nome: 'Banda X (8,4 GHz)', freq: 8.4e9, maxMbps: 150, desc: 'Padrão de espaço profundo; exige antena parabólica.' },
  Ka:  { nome: 'Banda Ka (32 GHz)', freq: 32e9, maxMbps: 1000, desc: 'Ganho altíssimo, mas sofre com chuva na estação (−10% de disponibilidade).', disponibilidade: 0.9 },
};

export const ESTACOES = {
  local: { nome: 'Estação terrestre de 10 m', D: 10, eta: 0.6, tsys: 150, custoAno: 1 },
  dsn:   { nome: 'Deep Space Network — antena de 34 m', D: 34, eta: 0.6, tsys: 30, custoAno: 6 },
};

export const BARRAMENTOS = {
  cubesat: { nome: 'CubeSat 12U', massa: 14, custo: 3, potBase: 8, cargaUtil: 10, areaMax: 1.2, antenaMax: 0.5, meses: 12, risco: 0.03, desc: 'Minúsculo e barato; pouco espaço para instrumentos.' },
  micro:   { nome: 'Microssatélite', massa: 70, custo: 15, potBase: 45, cargaUtil: 60, areaMax: 5, antenaMax: 1, meses: 20, risco: 0.015, desc: 'Equilíbrio entre custo e capacidade.' },
  medio:   { nome: 'Plataforma média', massa: 450, custo: 60, potBase: 180, cargaUtil: 400, areaMax: 25, antenaMax: 2.5, meses: 26, risco: 0.008, desc: 'Plataforma robusta para missões científicas completas.' },
  grande:  { nome: 'Plataforma flagship', massa: 1400, custo: 180, potBase: 450, cargaUtil: 1500, areaMax: 80, antenaMax: 4, meses: 40, risco: 0.005, desc: 'Para observatórios e missões de grande porte.' },
};

export const INSTRUMENTOS = {
  cam_multi: { nome: 'Câmera multiespectral', massa: 12, pot: 25, taxa: 10, custo: 12, meses: 14, risco: 0.005, funcoes: ['imagem'], desc: 'Imagens em várias cores (vegetação, água, minerais).' },
  cam_alta:  { nome: 'Câmera de alta resolução', massa: 55, pot: 70, taxa: 60, custo: 35, meses: 24, risco: 0.008, funcoes: ['imagem', 'imagem-alta'], desc: 'Detalhes de poucos metros; gera muitos dados.' },
  sondador:  { nome: 'Sondador infravermelho atmosférico', massa: 35, pot: 55, taxa: 0.5, custo: 25, meses: 20, risco: 0.006, funcoes: ['atmosfera'], desc: 'Mede temperatura e umidade em camadas da atmosfera.' },
  sar:       { nome: 'Radar de abertura sintética (SAR)', massa: 140, pot: 700, taxa: 100, custo: 70, meses: 30, risco: 0.01, funcoes: ['radar', 'imagem'], desc: 'Enxerga através de nuvens e à noite; consome muita energia.' },
  espec_ir:  { nome: 'Espectrômetro de imagem infravermelho', massa: 35, pot: 40, taxa: 3, custo: 28, meses: 22, risco: 0.006, funcoes: ['composicao', 'atmosfera'], desc: 'Identifica minerais e gases pela luz refletida.' },
  gama:      { nome: 'Espectrômetro de raios gama e nêutrons', massa: 25, pot: 15, taxa: 0.02, custo: 22, meses: 22, risco: 0.005, funcoes: ['composicao', 'agua'], desc: 'Detecta hidrogênio (gelo de água) e elementos sob a superfície.' },
  lidar:     { nome: 'Altímetro laser', massa: 22, pot: 35, taxa: 0.5, custo: 20, meses: 18, risco: 0.006, funcoes: ['topografia'], desc: 'Mapeia o relevo com precisão de metros.' },
  magneto:   { nome: 'Magnetômetro', massa: 4, pot: 4, taxa: 0.005, custo: 4, meses: 10, risco: 0.003, funcoes: ['campo'], desc: 'Mede campos magnéticos; leve e barato.' },
  particulas:{ nome: 'Detector de partículas e plasma', massa: 6, pot: 6, taxa: 0.01, custo: 6, meses: 12, risco: 0.003, funcoes: ['particulas'], desc: 'Mede o vento solar e a radiação.' },
  telescopio:{ nome: 'Telescópio infravermelho de 1,2 m', massa: 380, pot: 160, taxa: 5, custo: 180, meses: 40, risco: 0.01, funcoes: ['astronomia'], desc: 'Observa galáxias e exoplanetas; precisa de ambiente frio e estável.' },
  amostrador:{ nome: 'Braço de coleta por toque (TAG)', massa: 45, pot: 60, taxa: 0.1, custo: 40, meses: 30, risco: 0.015, funcoes: ['amostra'], desc: 'Coleta material da superfície com um toque rápido.' },
};

export const PAINEIS = {
  si:   { nome: 'Silício', eficiencia: 0.17, kgM2: 3.2, custoM2: 0.25, degAno: 0.03, desc: 'Barato e pesado.' },
  gaas: { nome: 'Tripla junção (GaAs)', eficiencia: 0.29, kgM2: 2.4, custoM2: 0.9, degAno: 0.02, desc: 'Padrão espacial atual: mais eficiente e caro.' },
};

export const RTG = { nome: 'Gerador termoelétrico de radioisótopo (RTG)', massa: 45, potBOL: 110, degAno: 0.035, custo: 90, meses: 12, risco: 0.004 };
export const BATERIA = { whKg: 120, custoWh: 0.004, risco: 0.003 };
export const ANTENA = { eta: 0.55, kgPorM2: 6, massaBase: 1.5, custoBase: 1, custoM2: 2.5 };
export const TX = { eficienciaDC: 0.35, massaBase: 1.5, kgPorW: 0.04, custoBase: 1.5, custoW: 0.04, risco: 0.004 };
export const ARMAZ = { kgPorTb: 0.6, custoTb: 0.4 };

export const PROPULSOES = {
  nenhuma: { nome: 'Sem propulsão', isp: 0, massa: 0, custo: 0, risco: 0, desc: 'Mais leve; não corrige a órbita.' },
  mono:    { nome: 'Monopropelente (hidrazina)', isp: 225, massa: 12, custo: 4, risco: 0.003, desc: 'Simples e confiável; empuxo moderado.' },
  bi:      { nome: 'Bipropelente (MMH/NTO)', isp: 315, massa: 65, custo: 15, risco: 0.004, desc: 'Mais eficiente; para grandes manobras de inserção.' },
  ionica:  { nome: 'Propulsão iônica', isp: 3100, massa: 60, custo: 35, risco: 0.006, potW: 2300, empuxoN: 0.092, desc: 'Gasta pouquíssimo propelente, mas exige 2,3 kW e meses de empuxo.' },
};

export const LANCADORES = {
  rideshare: { nome: 'Carona (rideshare)', cap: { LEO: 250, GTO: 0, LUNAR: 0, INTERP: 0 }, custo: 2, risco: 0.03, orbitasFixas: true, desc: 'Muito barato, mas você vai para a órbita do passageiro principal.' },
  leve:      { nome: 'Lançador leve', cap: { LEO: 350, GTO: 0, LUNAR: 40, INTERP: 0 }, custo: 8, risco: 0.04, desc: 'Dedicado para satélites pequenos.' },
  medio:     { nome: 'Lançador médio', cap: { LEO: 9000, GTO: 3500, LUNAR: 2600, INTERP: 2000 }, custo: 60, risco: 0.02, desc: 'O cavalo de batalha das missões científicas.' },
  pesado:    { nome: 'Lançador pesado', cap: { LEO: 22000, GTO: 8000, LUNAR: 6000, INTERP: 4500 }, custo: 95, risco: 0.02, desc: 'Para sondas grandes e trajetórias exigentes.' },
  super:     { nome: 'Lançador superpesado', cap: { LEO: 60000, GTO: 26000, LUNAR: 16000, INTERP: 12000 }, custo: 160, risco: 0.025, desc: 'Capacidade enorme, custo enorme.' },
};

export const NIVEIS = {
  iniciante:     { nome: 'Iniciante', fatorOrcamento: 1.35, fatorPrazo: 1.3, fatorEventos: 0.6 },
  intermediario: { nome: 'Intermediário', fatorOrcamento: 1, fatorPrazo: 1, fatorEventos: 1 },
  avancado:      { nome: 'Avançado', fatorOrcamento: 0.8, fatorPrazo: 0.85, fatorEventos: 1.5 },
};

// Distâncias, eclipses e Δv são valores aproximados de referência (simpl);
// contato diário e fatores de qualidade são parâmetros de jogo.
export const CENARIOS = {
  terra: {
    nome: 'Satélite de observação da Terra', icone: '🌍', destino: 'Órbita baixa da Terra',
    resumo: 'Monitore desmatamento, queimadas e enchentes com imagens frequentes.',
    orcamento: 180, prazoMeses: 36, duracaoAnos: 5, estacao: 'local', custoOpsAno: 2,
    objetivos: [
      { id: 'veg', nome: 'Mapear vegetação e desmatamento', funcao: 'imagem', gbMissao: 40000, peso: 4, principal: true },
      { id: 'nuvem', nome: 'Observar mesmo com nuvens (enchentes)', funcao: 'radar', gbMissao: 60000, peso: 3 },
      { id: 'detalhe', nome: 'Imagens detalhadas de cidades', funcao: 'imagem-alta', gbMissao: 80000, peso: 2 },
      { id: 'atm', nome: 'Perfis de umidade da atmosfera', funcao: 'atmosfera', gbMissao: 500, peso: 1 },
    ],
    orbitas: {
      sso: { nome: 'Heliossíncrona 700 km', classe: 'LEO', distSol: 1, eclipseFrac: 0.35, eclipseH: 0.58, distKm: 2000, contatoH: 0.8, dvInsercao: 0.05, dvAno: 0.005, radiacao: 0.3, eficienciaObs: 0.4, fatores: {}, desc: 'Passa sempre no mesmo horário solar: iluminação constante para comparar imagens.' },
      baixa: { nome: 'Órbita baixa 450 km (inclinada)', classe: 'LEO', distSol: 1, eclipseFrac: 0.38, eclipseH: 0.6, distKm: 1500, contatoH: 0.6, dvInsercao: 0, dvAno: 0.03, radiacao: 0.2, eficienciaObs: 0.4, fatores: { imagem: 0.75, radar: 0.75, 'imagem-alta': 0.8 }, rideshare: true, desc: 'Compatível com carona; arrasto atmosférico maior e sem cobertura dos polos.' },
    },
    eventosExtras: ['oportunidade_queimada'],
  },
  meteo: {
    nome: 'Satélite meteorológico', icone: '🌀', destino: 'Órbita geoestacionária',
    resumo: 'Acompanhe tempestades em tempo real sobre o Brasil.',
    orcamento: 320, prazoMeses: 42, duracaoAnos: 10, estacao: 'local', custoOpsAno: 2,
    objetivos: [
      { id: 'nuvens', nome: 'Imagens contínuas de nuvens', funcao: 'imagem', gbMissao: 120000, peso: 4, principal: true },
      { id: 'perfil', nome: 'Perfis de temperatura e umidade', funcao: 'atmosfera', gbMissao: 8000, peso: 3 },
      { id: 'clima_esp', nome: 'Monitorar o clima espacial', funcao: 'particulas', gbMissao: 5, peso: 1 },
    ],
    orbitas: {
      geo: { nome: 'Geoestacionária 35 786 km', classe: 'GTO', distSol: 1, eclipseFrac: 0.05, eclipseH: 1.2, distKm: 38000, contatoH: 24, dvInsercao: 1.5, dvAno: 0.05, radiacao: 0.6, eficienciaObs: 0.9, fatores: {}, desc: 'Fica parada sobre o mesmo ponto: vê o tempo mudar minuto a minuto.' },
      polar: { nome: 'Polar baixa 830 km', classe: 'LEO', distSol: 1, eclipseFrac: 0.34, eclipseH: 0.58, distKm: 2200, contatoH: 1.2, dvInsercao: 0.05, dvAno: 0.005, radiacao: 0.3, eficienciaObs: 0.5, fatores: { imagem: 0.5 }, desc: 'Cobre o planeta inteiro, mas revisita cada região só 2 vezes por dia.' },
    },
    eventosExtras: ['oportunidade_furacao'],
  },
  lua: {
    nome: 'Orbitador lunar', icone: '🌕', destino: 'Órbita da Lua',
    resumo: 'Procure gelo de água nas crateras escuras do polo sul lunar.',
    orcamento: 300, prazoMeses: 40, duracaoAnos: 3, estacao: 'dsn', custoOpsAno: 5,
    objetivos: [
      { id: 'gelo', nome: 'Detectar gelo de água no polo sul', funcao: 'agua', gbMissao: 30, peso: 4, principal: true },
      { id: 'relevo', nome: 'Mapa de relevo para futuros pousos', funcao: 'topografia', gbMissao: 400, peso: 3 },
      { id: 'mapa', nome: 'Mapa de imagens da superfície', funcao: 'imagem', gbMissao: 20000, peso: 2 },
      { id: 'minerais', nome: 'Mapa de minerais', funcao: 'composicao', gbMissao: 5000, peso: 2 },
    ],
    orbitas: {
      baixa: { nome: 'Polar baixa 100 km', classe: 'LUNAR', distSol: 1, eclipseFrac: 0.4, eclipseH: 0.8, distKm: 384400, contatoH: 8, dvInsercao: 0.85, dvAno: 0.12, radiacao: 0.5, eficienciaObs: 0.5, mesesCruzeiro: 1, fatores: {}, desc: 'Perto da superfície: máxima resolução, mas os mascons exigem correções frequentes.' },
      alta: { nome: 'Polar elíptica alta', classe: 'LUNAR', distSol: 1, eclipseFrac: 0.15, eclipseH: 1, distKm: 384400, contatoH: 8, dvInsercao: 0.55, dvAno: 0.02, radiacao: 0.5, eficienciaObs: 0.5, mesesCruzeiro: 1, fatores: { imagem: 0.5, topografia: 0.6, agua: 0.7, composicao: 0.6 }, desc: 'Gasta menos combustível, mas fica longe da superfície na maior parte do tempo.' },
    },
    eventosExtras: [],
  },
  marte: {
    nome: 'Sonda orbital de Marte', icone: '🔴', destino: 'Órbita de Marte',
    resumo: 'Estude o clima marciano e procure sinais de água antiga.',
    orcamento: 600, prazoMeses: 38, duracaoAnos: 4, estacao: 'dsn', custoOpsAno: 8, efemeride: 'marte',
    janelaMeses: 26,
    objetivos: [
      { id: 'clima', nome: 'Acompanhar o clima e as tempestades de poeira', funcao: 'atmosfera', gbMissao: 3000, peso: 3, principal: true },
      { id: 'agua_antiga', nome: 'Encontrar minerais formados em água', funcao: 'composicao', gbMissao: 8000, peso: 3 },
      { id: 'detalhe', nome: 'Imagens de alta resolução de locais de pouso', funcao: 'imagem-alta', gbMissao: 60000, peso: 3 },
      { id: 'gelo_sub', nome: 'Mapear gelo subterrâneo', funcao: 'agua', gbMissao: 20, peso: 2 },
      { id: 'campo', nome: 'Medir campos magnéticos fósseis', funcao: 'campo', gbMissao: 1, peso: 1 },
    ],
    orbitas: {
      baixa: { nome: 'Circular baixa 300 km', classe: 'INTERP', eclipseFrac: 0.37, eclipseH: 0.7, contatoH: 8, dvInsercao: 1.6, dvAno: 0.01, radiacao: 0.7, eficienciaObs: 0.3, mesesCruzeiro: 7, fatores: {}, desc: 'Ideal para imagens nítidas, mas a frenagem para entrar nela é cara.' },
      eliptica: { nome: 'Elíptica alta', classe: 'INTERP', eclipseFrac: 0.15, eclipseH: 1.5, contatoH: 8, dvInsercao: 0.9, dvAno: 0.005, radiacao: 0.7, eficienciaObs: 0.3, mesesCruzeiro: 7, fatores: { 'imagem-alta': 0.35, composicao: 0.6, agua: 0.6 }, desc: 'Inserção barata; boa para ver o clima global, ruim para detalhes.' },
    },
    eventosExtras: ['oportunidade_poeira'],
  },
  telescopio: {
    nome: 'Telescópio espacial', icone: '🔭', destino: 'Ponto de Lagrange L2',
    resumo: 'Observe galáxias distantes e atmosferas de exoplanetas.',
    orcamento: 900, prazoMeses: 60, duracaoAnos: 5, estacao: 'dsn', custoOpsAno: 10,
    objetivos: [
      { id: 'galaxias', nome: 'Imagens profundas de galáxias', funcao: 'astronomia', gbMissao: 15000, peso: 4, principal: true },
      { id: 'exo', nome: 'Espectros de exoplanetas', funcao: 'astronomia', gbMissao: 25000, peso: 3, exigeFrio: true },
      { id: 'vento', nome: 'Medir o vento solar em L2', funcao: 'particulas', gbMissao: 2, peso: 1 },
    ],
    orbitas: {
      l2: { nome: 'Halo em torno de L2 (1,5 milhão de km)', classe: 'LUNAR', distSol: 1.01, eclipseFrac: 0, eclipseH: 0, distKm: 1500000, contatoH: 6, dvInsercao: 0.15, dvAno: 0.004, radiacao: 0.5, eficienciaObs: 0.85, mesesCruzeiro: 1, fatores: {}, frio: true, desc: 'Sol, Terra e Lua sempre do mesmo lado: telescópio frio e estável.' },
      leo: { nome: 'Órbita baixa 540 km', classe: 'LEO', distSol: 1, eclipseFrac: 0.37, eclipseH: 0.6, distKm: 1800, contatoH: 1, dvInsercao: 0, dvAno: 0.01, radiacao: 0.3, eficienciaObs: 0.45, fatores: { astronomia: 0.8 }, desc: 'Barata e de fácil acesso, mas a Terra bloqueia metade das observações e aquece o telescópio.' },
    },
    eventosExtras: ['oportunidade_supernova'],
  },
  asteroide: {
    nome: 'Missão ao asteroide Bennu', icone: '☄️', destino: 'Asteroide 101955 Bennu',
    resumo: 'Descubra do que é feito um asteroide primitivo — e talvez traga um pedaço.',
    orcamento: 750, prazoMeses: 44, duracaoAnos: 3, estacao: 'dsn', custoOpsAno: 8, efemeride: 'bennu',
    objetivos: [
      { id: 'forma', nome: 'Mapear forma e relevo', funcao: 'topografia', gbMissao: 300, peso: 3, principal: true },
      { id: 'comp', nome: 'Determinar a composição', funcao: 'composicao', gbMissao: 3000, peso: 3 },
      { id: 'imagens', nome: 'Mapa global de imagens', funcao: 'imagem', gbMissao: 4000, peso: 2 },
      { id: 'amostra', nome: 'Coletar amostra da superfície', funcao: 'amostra', gbMissao: 1, peso: 3 },
    ],
    orbitas: {
      encontro: { nome: 'Encontro e órbita (rendezvous)', classe: 'INTERP', eclipseFrac: 0, eclipseH: 0, contatoH: 6, dvInsercao: 2.4, dvAno: 0.02, radiacao: 0.6, eficienciaObs: 0.6, mesesCruzeiro: 24, fatores: {}, desc: 'Igualar a velocidade do asteroide exige muito Δv, mas permite estudo detalhado.' },
      sobrevoo: { nome: 'Sobrevoo rápido (flyby)', classe: 'INTERP', eclipseFrac: 0, eclipseH: 0, contatoH: 6, dvInsercao: 0.2, dvAno: 0.005, radiacao: 0.6, eficienciaObs: 0.6, mesesCruzeiro: 24, fatores: { topografia: 0.25, composicao: 0.3, imagem: 0.3, amostra: 0 }, desc: 'Passa a milhares de km/h: poucas horas de observação.' },
    },
    eventosExtras: ['oportunidade_ejecao'],
  },
};

// Eventos inesperados. As probabilidades por mês são parâmetros de jogo.
export const EVENTOS = {
  tempestade_solar: {
    nome: 'Tempestade solar', probMes: 0.025, porRadiacao: true,
    texto: 'Uma explosão solar lançou partículas energéticas na direção da espaçonave.',
    conceito: 'Partículas de alta energia podem corromper a memória e degradar painéis solares. Blindagem e modo de segurança protegem a eletrônica.',
    opcoes: [
      { id: 'seguro', nome: 'Entrar em modo de segurança por 3 dias', efeito: 'Perde 10% da ciência deste mês, sem danos.' },
      { id: 'continuar', nome: 'Continuar observando', efeito: 'Mantém a ciência, mas arrisca danificar painéis e instrumentos (menos risco com blindagem).' },
    ], padrao: 'seguro',
  },
  roda_reacao: {
    nome: 'Falha em roda de reação', probMes: 0.012,
    texto: 'Uma das rodas que controlam o apontamento da espaçonave travou.',
    conceito: 'Sem controle de atitude preciso, a antena e os instrumentos não apontam para o alvo. Redundância evita a perda.',
    opcoes: [
      { id: 'propulsores', nome: 'Controlar atitude com propulsores', efeito: 'Mantém o apontamento, mas consome propelente todo mês.' },
      { id: 'degradado', nome: 'Operar com apontamento degradado', efeito: 'Taxa de dados −40% e imagens menos nítidas pelo resto da missão.' },
    ], padrao: 'propulsores',
  },
  bateria: {
    nome: 'Degradação da bateria', probMes: 0.01,
    texto: 'Uma célula da bateria falhou e a capacidade caiu 25%.',
    conceito: 'A bateria precisa sustentar a espaçonave em cada eclipse. Com pouca margem, os instrumentos precisam ser desligados no escuro.',
    opcoes: [
      { id: 'reduzir', nome: 'Reduzir o uso dos instrumentos no eclipse', efeito: 'Menos ciência, mas protege a bateria.' },
      { id: 'manter', nome: 'Manter operação normal', efeito: 'Se a margem for pequena, a bateria pode se esgotar.' },
    ], padrao: 'reduzir',
  },
  dsn_conflito: {
    nome: 'Conflito de agenda nas antenas', probMes: 0.04,
    texto: 'Outra missão prioritária precisa das antenas terrestres este mês: seu tempo de contato caiu pela metade.',
    conceito: 'O tempo de antena é um recurso compartilhado. Armazenamento a bordo permite esperar a próxima oportunidade.',
    opcoes: [
      { id: 'comprimir', nome: 'Comprimir os dados (com perdas)', efeito: 'Cabe no link, mas a qualidade científica cai 15% este mês.' },
      { id: 'guardar', nome: 'Guardar os dados a bordo', efeito: 'Sem perda se houver memória livre suficiente.' },
    ], padrao: 'guardar',
  },
  micrometeoroide: {
    nome: 'Impacto de micrometeoroide', probMes: 0.008,
    texto: 'Um grão de poeira a dezenas de km/s atingiu um painel solar.',
    conceito: 'Margem de energia permite absorver perdas inesperadas de geração.',
    opcoes: [{ id: 'aceitar', nome: 'Avaliar danos e seguir', efeito: 'Perde 8% da geração solar.' }], padrao: 'aceitar',
  },
  software: {
    nome: 'Anomalia de software', probMes: 0.015,
    texto: 'O computador de bordo reiniciou sozinho.',
    conceito: 'Computadores redundantes permitem trocar de unidade em minutos.',
    opcoes: [
      { id: 'diagnostico', nome: 'Diagnóstico completo antes de voltar', efeito: 'Perde 20% da ciência do mês (10% com redundância), sem riscos.' },
      { id: 'rapido', nome: 'Retomar imediatamente', efeito: 'Sem perda de tempo, mas 25% de chance de falha grave sem redundância.' },
    ], padrao: 'diagnostico',
  },
  oportunidade_poeira: {
    nome: 'Oportunidade: tempestade global de poeira', probMes: 0.03, oportunidade: true, funcao: 'atmosfera',
    texto: 'Uma tempestade de poeira está envolvendo Marte inteiro!',
    conceito: 'Eventos raros valem muito para a ciência, mas observar exige energia e banda extras.',
    opcoes: [
      { id: 'observar', nome: 'Campanha intensiva de observação', efeito: 'Bônus de ciência se houver margem de energia ≥10% e o instrumento certo.' },
      { id: 'ignorar', nome: 'Manter o plano', efeito: 'Nada muda.' },
    ], padrao: 'observar',
  },
  oportunidade_queimada: {
    nome: 'Oportunidade: grande frente de queimadas', probMes: 0.05, oportunidade: true, funcao: 'imagem',
    texto: 'Focos de calor se multiplicam no Cerrado e na Amazônia.',
    conceito: 'Reapontar o satélite para eventos urgentes gera dados valiosos para a defesa civil.',
    opcoes: [
      { id: 'observar', nome: 'Priorizar a região das queimadas', efeito: 'Bônus de ciência se houver margem de energia e de dados.' },
      { id: 'ignorar', nome: 'Manter o plano', efeito: 'Nada muda.' },
    ], padrao: 'observar',
  },
  oportunidade_furacao: {
    nome: 'Oportunidade: ciclone no Atlântico Sul', probMes: 0.04, oportunidade: true, funcao: 'atmosfera',
    texto: 'Um raro ciclone tropical se forma perto da costa brasileira.',
    conceito: 'Varreduras rápidas de uma região exigem mais energia e mais dados.',
    opcoes: [
      { id: 'observar', nome: 'Varredura rápida a cada 1 minuto', efeito: 'Bônus de ciência se houver margem de energia e de dados.' },
      { id: 'ignorar', nome: 'Manter o plano', efeito: 'Nada muda.' },
    ], padrao: 'observar',
  },
  oportunidade_supernova: {
    nome: 'Oportunidade: supernova em galáxia próxima', probMes: 0.02, oportunidade: true, funcao: 'astronomia',
    texto: 'Uma estrela explodiu numa galáxia vizinha!',
    conceito: 'Observações de oportunidade dependem de flexibilidade operacional e banda disponível.',
    opcoes: [
      { id: 'observar', nome: 'Interromper o plano e observar', efeito: 'Bônus de ciência se houver margem de energia e de dados.' },
      { id: 'ignorar', nome: 'Manter o plano', efeito: 'Nada muda.' },
    ], padrao: 'observar',
  },
  oportunidade_ejecao: {
    nome: 'Oportunidade: ejeção de partículas do asteroide', probMes: 0.05, oportunidade: true, funcao: 'imagem',
    texto: 'Pedrinhas estão sendo lançadas da superfície do asteroide!',
    conceito: 'Fenômenos inesperados exigem câmeras disponíveis e margem para dados extras.',
    opcoes: [
      { id: 'observar', nome: 'Campanha de imagens das partículas', efeito: 'Bônus de ciência se houver margem de energia e de dados.' },
      { id: 'ignorar', nome: 'Manter o plano', efeito: 'Nada muda.' },
    ], padrao: 'observar',
  },
};

export const PAPEIS = {
  sistemas: { nome: 'Engenheiro(a) de sistemas', cor: '#4cc9f0', cuida: 'estrutura, massa, propulsão e integração' },
  cientista: { nome: 'Cientista da missão', cor: '#f72585', cuida: 'objetivos e instrumentos' },
  operacoes: { nome: 'Especialista em operações', cor: '#4cd28a', cuida: 'energia, comunicação e órbita' },
  gerente: { nome: 'Gerente da missão', cor: '#f2c14e', cuida: 'orçamento, cronograma, riscos e lançamento' },
};

export function projetoVazio(cenario = 'terra', nivel = 'iniciante') {
  const c = CENARIOS[cenario];
  return {
    cenario, nivel, orbita: Object.keys(c.orbitas)[0],
    objetivos: c.objetivos.filter(o => o.principal).map(o => o.id),
    barramento: 'micro', instrumentos: {},
    painel: { tec: 'gaas', area: 2 }, rtg: 0, bateriaWh: 300,
    banda: 'S', antenaD: 0.5, txW: 5, armazenamentoGb: 64,
    propulsao: 'mono', margemDv: 0.1,
    redundancia: false, blindagem: 0, reserva: 0.1,
    lancador: 'medio', duracaoAnos: c.duracaoAnos,
  };
}

// Projetos de exemplo: um viável por cenário e um "conserte esta missão".
export const EXEMPLOS = {
  terra: { cenario: 'terra', nivel: 'intermediario', orbita: 'sso', objetivos: ['veg', 'atm'], barramento: 'micro', instrumentos: { cam_multi: { ciclo: 0.6 }, sondador: { ciclo: 0.5 } }, painel: { tec: 'gaas', area: 1.2 }, rtg: 0, bateriaWh: 900, banda: 'X', antenaD: 0.4, txW: 10, armazenamentoGb: 512, propulsao: 'mono', margemDv: 0.2, redundancia: true, blindagem: 1, reserva: 0.15, lancador: 'leve', duracaoAnos: 5 },
  marte: { cenario: 'marte', nivel: 'intermediario', orbita: 'baixa', objetivos: ['clima', 'agua_antiga', 'gelo_sub'], barramento: 'medio', instrumentos: { sondador: { ciclo: 0.6 }, espec_ir: { ciclo: 0.3 }, gama: { ciclo: 1 } }, painel: { tec: 'gaas', area: 9 }, rtg: 0, bateriaWh: 1600, banda: 'X', antenaD: 2.5, txW: 100, armazenamentoGb: 1024, propulsao: 'bi', margemDv: 0.1, redundancia: true, blindagem: 1, reserva: 0.15, lancador: 'medio', duracaoAnos: 4 },
  conserte: { cenario: 'marte', nivel: 'intermediario', orbita: 'baixa', objetivos: ['clima', 'detalhe'], barramento: 'medio', instrumentos: { sondador: { ciclo: 0.7 }, cam_alta: { ciclo: 0.6 } }, painel: { tec: 'si', area: 6 }, rtg: 0, bateriaWh: 400, banda: 'S', antenaD: 0.5, txW: 10, armazenamentoGb: 64, propulsao: 'mono', margemDv: 0, redundancia: false, blindagem: 0, reserva: 0, lancador: 'medio', duracaoAnos: 4 },
};
