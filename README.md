# Arquiteto de Missões — Laboratório de Engenharia Espacial

Jogo educativo para o desafio [NASA Space Apps 2026 — Space Mission Design Game](https://www.spaceappschallenge.org/2026/challenges/space-mission-design-game/).
Combina o **Mission Architect** (montagem modular da espaçonave com orçamento, massa e energia) com o
**Space Engineering Lab** (variar parâmetros e ver as consequências) e um **controle de missão** com imprevistos.

A ideia central: projetar uma missão não é escolher as melhores peças, é **equilibrar** objetivos, recursos, restrições e riscos.

## Como jogar

1. **Missão** — 6 cenários (observação da Terra, meteorológico, orbitador lunar, Marte, telescópio em L2, asteroide Bennu) e 3 níveis.
2. **Objetivos e órbita** — o que medir e de onde.
3. **Espaçonave** — estrutura, instrumentos, energia, comunicação/dados, propulsão e risco. O painel lateral mostra massa, custo, energia, bateria, dados, memória, cronograma e risco em tempo real, com diagnóstico e sugestões.
4. **Lançamento** — escolha do foguete e (no modo equipe) aprovação dos 4 papéis.
5. **Laboratório** — varre um parâmetro e mostra nota, energia e dados; Monte Carlo com 200 missões.
6. **Simulação** — desenvolvimento, lançamento, cruzeiro, inserção e operações mês a mês; eventos pausam para o jogador decidir.
7. **Resultado** — nota de 0 a 100 por critério, motivos da perda de pontos, conquistas e comparação de estratégias.

Modo equipe: até 4 papéis (sistemas, ciência, operações, gerência) no mesmo dispositivo. Projetos podem ser compartilhados por link.

## Rodar

Site estático, sem dependências:

```bash
python3 -m http.server 8000   # ou: npm start
# abra http://localhost:8000
```

Testes do motor (Node 18+): `npm test`

## Estrutura

| Arquivo | Conteúdo |
|---|---|
| `index.html`, `css/estilo.css`, `js/app.js` | Interface |
| `js/dados.js` | Catálogo de componentes, cenários, eventos e papéis |
| `js/motor.js` | Avaliação do projeto, simulação, pontuação, laboratório e Monte Carlo |
| `js/efemerides.js` | Distâncias reais de Marte e Bennu (gerado) |
| `pipeline/efemerides.py` | Baixa as efemérides da API JPL Horizons |
| `tests/motor.test.mjs` | Testes do motor |

## Transparência dos dados

Cada valor é classificado como:

- **real** — constantes físicas (g₀, constante solar 1361 W/m², c, k<sub>B</sub>), frequências das bandas e efemérides do [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/);
- **simplificação** — física real simplificada: equação do foguete, inverso do quadrado da distância, equação de Friis, limite de Shannon, degradação, eclipses;
- **jogo** — custos, prazos, probabilidades de falha, eventos e pesos da pontuação. São ordens de grandeza plausíveis, **não** dados oficiais da NASA.

Atualizar efemérides: `python3 pipeline/efemerides.py`.

Este projeto não é afiliado nem endossado pela NASA.
