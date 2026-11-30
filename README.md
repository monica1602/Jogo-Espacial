# Arquiteto de Missões — Laboratório de Engenharia Espacial

**Jogar agora:** https://monica1602.github.io/Jogo-Espacial/

Jogo educativo para o desafio [NASA Space Apps 2026 — Space Mission Design Game](https://www.spaceappschallenge.org/2026/challenges/space-mission-design-game/).
Ele combina três ideias:

- **Mission Architect**: você monta a espaçonave peça por peça, com orçamento, massa e energia limitados.
- **Space Engineering Lab**: você varia um parâmetro e vê o efeito em toda a missão.
- **Controle de missão**: a missão é simulada mês a mês, com imprevistos que pedem decisões.

> Projetar uma missão espacial não é escolher as melhores peças. É encontrar o **equilíbrio** entre objetivos científicos, recursos, restrições e riscos.

Este projeto não é afiliado nem endossado pela NASA.

---

## Sumário

1. [Para quem é](#para-quem-é)
2. [Como jogar](#como-jogar)
3. [Cenários](#cenários)
4. [Componentes da espaçonave](#componentes-da-espaçonave)
5. [Física usada](#física-usada)
6. [Simulação e imprevistos](#simulação-e-imprevistos)
7. [Pontuação](#pontuação)
8. [Laboratório e Monte Carlo](#laboratório-e-monte-carlo)
9. [Modo equipe](#modo-equipe)
10. [Transparência dos dados](#transparência-dos-dados)
11. [Rodar localmente](#rodar-localmente)
12. [Arquitetura do código](#arquitetura-do-código)
13. [Como estender](#como-estender)
14. [Acessibilidade](#acessibilidade)
15. [Fontes](#fontes)

---

## Para quem é

- Estudantes do ensino médio e da graduação. O nível **iniciante** dá mais orçamento, mais prazo e menos imprevistos.
- Professores que querem uma atividade de 30 a 60 minutos sobre engenharia de sistemas, física orbital ou comunicação.
- Equipes de hackathon e clubes de ciência, com o **modo equipe** (4 papéis no mesmo dispositivo).

Não precisa instalar nada nem criar conta. O site funciona no computador, no tablet e no celular.

## Como jogar

O jogo tem 7 etapas, acessíveis pela barra de navegação.

| # | Etapa | O que você faz | O que aprende |
|---|---|---|---|
| 1 | **Missão** | Escolhe um dos 6 cenários e o nível (iniciante, intermediário, avançado). | Cada destino tem restrições diferentes de distância, luz solar e Δv. |
| 2 | **Objetivos e órbita** | Marca os objetivos científicos (o principal é obrigatório) e escolhe a órbita ou trajetória. | A órbita define eclipses, tempo de contato com a Terra e Δv. |
| 3 | **Espaçonave** | Monta a nave em 5 abas: estrutura, instrumentos, energia, comunicação e dados, propulsão e risco. | Toda escolha tem custo em massa, energia, dinheiro, prazo ou risco. |
| 4 | **Lançamento** | Escolhe o foguete. No modo equipe, os 4 papéis aprovam o projeto. | A capacidade do lançador depende da órbita de destino. |
| 5 | **Laboratório** | Varre um parâmetro (área do painel, antena, bateria…) e roda o Monte Carlo. | Sensibilidade, margens e probabilidade de sucesso. |
| 6 | **Simulação** | Acompanha desenvolvimento, lançamento, cruzeiro, inserção e operações. Decide o que fazer em cada imprevisto. | Operar uma missão também é engenharia. |
| 7 | **Resultado** | Vê a nota de 0 a 100, onde perdeu pontos, conquistas e a comparação com estratégias anteriores. | Por que o projeto funcionou ou falhou. |

**Painel lateral.** Fica sempre visível e mostra em tempo real massa, orçamento, energia (início e fim de vida), bateria, dados por dia, memória, cronograma e risco. Abaixo aparecem os problemas do projeto em três níveis:

- **Bloqueio**: a missão não pode funcionar assim (por exemplo, a nave é mais pesada do que o foguete leva). A nota fica limitada a 25.
- **Alerta**: funciona, mas com pouca margem.
- **Dica**: oportunidade de melhorar ou peça desperdiçada.

Cada problema traz uma sugestão de correção.

**Desafios prontos** na tela inicial:

- **Exemplo: observação da Terra**: um projeto equilibrado para estudar e modificar.
- **Exemplo: orbitador de Marte**: distâncias reais do JPL Horizons, conjunções solares e janela de lançamento.
- **Conserte esta missão**: um projeto de Marte cheio de erros (painel de silício pequeno, banda S, pouca memória, sem margem de Δv) para o jogador diagnosticar e corrigir.

**Salvar e compartilhar.** O projeto é salvo automaticamente no navegador (`localStorage`). O botão de compartilhar gera um link `#p=...` com o projeto inteiro. Quem abre o link vê o mesmo projeto, validado antes de carregar.

## Cenários

| Cenário | Destino | Opções de órbita | Desafio principal |
|---|---|---|---|
| 🌍 Observação da Terra | Órbita baixa | Heliossíncrona 700 km; baixa 450 km | Volume de dados e eclipses frequentes |
| 🌀 Satélite meteorológico | Geoestacionária | GEO 35 786 km; polar 830 km | Imagens contínuas e lançador para GTO |
| 🌕 Orbitador lunar | Lua | Polar baixa 100 km; elíptica alta | Δv de inserção e eclipses longos |
| 🔴 Sonda de Marte | Marte | Circular 300 km; elíptica alta | Distância variável, conjunção solar e Δv |
| 🔭 Telescópio espacial | L2 ou LEO | Halo em L2; LEO 540 km | Instrumento frio e pesado, alto volume de dados |
| ☄️ Asteroide Bennu | 101955 Bennu | Encontro (rendezvous); sobrevoo | Grande Δv, longe do Sol, coleta de amostra |

Para Marte e Bennu, a distância ao Sol e à Terra em cada mês vem das efemérides reais do JPL Horizons (2029–2036). Isso muda a energia solar disponível, a taxa de dados e faz aparecer **conjunções solares**, quando o Sol fica entre a Terra e a nave e a comunicação é interrompida.

## Componentes da espaçonave

| Sistema | Opções | Trade-off |
|---|---|---|
| **Estrutura (barramento)** | CubeSat 12U, microssatélite, plataforma média, flagship | Carga útil, área de painel e antena máximas contra massa, custo e prazo |
| **Instrumentos** | Câmeras multiespectral e de alta resolução, sondador IR, radar SAR, espectrômetros IR e gama, altímetro laser, magnetômetro, detector de partículas, telescópio IR de 1,2 m, braço de coleta (TAG) | Cada um atende funções científicas e tem massa, potência, taxa de dados e ciclo de uso ajustável |
| **Energia** | Painel de silício ou tripla junção (GaAs), área do painel, bateria (Wh), 0 a 3 RTGs | Eficiência contra massa e custo, eclipses, degradação e distância ao Sol |
| **Comunicação** | Bandas UHF, S, X ou Ka, diâmetro da antena, potência do transmissor, estação local ou DSN de 34 m | Taxa de dados contra massa, energia e custo de operação |
| **Dados** | Memória a bordo (Gb) | Guardar dados quando não há contato ou durante a conjunção solar |
| **Propulsão** | Nenhuma, monopropelente, bipropelente ou iônica, mais a margem de Δv | Isp contra massa seca. O motor iônico exige cerca de 2,3 kW |
| **Risco** | Redundância, blindagem contra radiação (0–2), reserva financeira | Mais confiabilidade contra mais massa e custo |
| **Lançador** | Carona (rideshare), leve, médio, pesado, superpesado | Capacidade por classe de órbita (LEO, GTO, lunar, interplanetária) contra custo e risco |

## Física usada

Todas as fórmulas estão em `js/motor.js`.

**Propulsão: equação do foguete (Tsiolkovsky)**

$$m_{prop} = m_{seca}\left(e^{\Delta v/(I_{sp} g_0)} - 1\right)$$

O Δv necessário é a soma da inserção em órbita e da manutenção por ano, multiplicada por (1 + margem). Na simulação, a inserção tem uma dispersão aleatória de até 8%. Sem margem, a nave pode passar direto pelo destino.

**Energia solar: inverso do quadrado da distância**

$$P = 1361\ \tfrac{W}{m^2} \cdot \eta \cdot A \cdot \frac{1}{d_{UA}^2} \cdot (1 - deg)^{anos}$$

O painel é dimensionado pela fórmula clássica de SMAD, que compensa o tempo em eclipse, com eficiências diferentes de transferência no sol (Xd) e no eclipse (Xe). Os RTGs dão potência constante, que cai cerca de 3,5% ao ano.

**Bateria**

A bateria precisa cobrir o consumo no eclipse menos o que o RTG fornece, respeitando a profundidade de descarga (DoD). Na simulação, uma bateria pequena desliga os instrumentos no escuro. Uma bateria que não sustenta nem os sistemas básicos desliga a nave.

**Comunicação: Friis e Shannon**

- Ganho da antena parabólica: $G = \eta\,(\pi D/\lambda)^2$.
- Potência recebida pela equação de Friis, com perda de espaço livre $(\lambda / 4\pi d)^2$.
- Ruído: $N_0 = k_B T_{sys}$.
- A taxa é limitada pelo $E_b/N_0$ exigido, pelo limite de Shannon e pelo máximo do rádio de cada banda.

Dobrar o diâmetro da antena quadruplica a taxa, até o limite do rádio. Isso é verificado nos testes.

**Dados**

Por mês: dados gerados = Σ (taxa × ciclo de uso) dos instrumentos ativos. Dados enviados = mínimo entre (memória + gerado) e a capacidade do enlace no tempo de contato. O excesso fica na memória e, se ela encher, é perdido. Cada objetivo precisa de um volume de dados (`gbMissao`) para atingir qualidade 100%.

**Custo, prazo e risco**

São modelos de jogo: soma dos componentes, fator de complexidade e reserva. A probabilidade de perda combina o risco do lançador com o risco anual dos componentes ao longo da missão, reduzida por redundância e blindagem.

## Simulação e imprevistos

A simulação (`simulacao()` em `js/motor.js`) é um *generator* JavaScript. Ela avança mês a mês e **pausa** em cada imprevisto com `yield { tipo: 'evento' }`. A interface abre uma janela com as opções e devolve a escolha com `next(decisao)`.

Fases:

1. **Desenvolvimento**: pode haver estouro de custo, coberto pela reserva ou com pedido de verba ou atraso.
2. **Lançamento**: risco do foguete. O atraso pode fazer perder a janela de lançamento de Marte ou Bennu.
3. **Cruzeiro e inserção**: consumo de Δv com dispersão. O motor iônico precisa de energia suficiente.
4. **Operações**: energia, eclipses, enlace, memória, ciência e propelente mês a mês.

Imprevistos:

| Evento | Decisões |
|---|---|
| Tempestade solar | Modo de segurança ou continuar observando (a blindagem ajuda) |
| Falha em roda de reação | Usar propulsores ou operar com apontamento degradado. A redundância resolve sozinha |
| Degradação da bateria | Reduzir instrumentos no eclipse ou manter operação normal |
| Conflito de agenda nas antenas | Comprimir com perdas ou guardar na memória |
| Micrometeoroide | Perda de parte da geração solar |
| Anomalia de software | Diagnóstico completo ou retomar imediatamente |
| Oportunidades (poeira em Marte, queimadas, ciclone, supernova, partículas de Bennu) | Campanha extra, que dá bônus se houver margem de energia e dados |

Cada evento mostra o **conceito de engenharia** por trás da decisão. A simulação é determinística por semente: a mesma semente e o mesmo projeto dão o mesmo resultado.

## Pontuação

| Critério | Pontos | Como é calculado |
|---|---|---|
| Ciência | 30 | Qualidade final de cada objetivo selecionado, ponderada pelo peso, mais bônus de oportunidades |
| Engenharia | 20 | Margens de massa, energia (fim de vida) e bateria, retorno de dados e margem de Δv. Ideal: 10–50% |
| Orçamento | 15 | Nota máxima até 75% do orçamento. Estourar derruba rápido |
| Risco | 10 | 1 − 2 × probabilidade de perda. Zero se a nave for perdida |
| Cronograma | 10 | Atraso em relação ao prazo. Perder a janela de lançamento dá 0,2 |
| Imprevistos | 10 | Qualidade das decisões nos eventos |
| Planejamento | 5 | Objetivos escolhidos que chegaram a 60% de qualidade, menos peças desperdiçadas |

No **modo equipe**, imprevistos valem 5 e entra **colaboração** (5 pontos), com base nas aprovações e nos papéis ativos.

**Tetos:**

- 25 pontos se houver bloqueio.
- 35 se a missão terminou antes do previsto.
- 45 se o objetivo principal ficou abaixo de 50% de qualidade.

**Medalhas:** ouro a partir de 85, prata a partir de 70, bronze a partir de 55.

**Conquistas:** Engenharia enxuta, Margens de ouro, Controle de missão, Ciência completa, Olho vivo, Maratonista e Arquiteto(a) sênior.

O relatório lista os critérios em ordem de pontos perdidos, com a explicação e a sugestão de cada um. A tabela de comparação guarda as últimas 8 estratégias, cada uma com o projeto exato que foi simulado, e permite recarregá-las.

## Laboratório e Monte Carlo

- **Varredura**: escolha um parâmetro (área dos painéis, bateria, diâmetro da antena, potência do transmissor, memória, margem de Δv, ciclo de uso dos instrumentos ou duração da missão). O laboratório simula o projeto com 30 valores, sem imprevistos, e desenha nota, margem de energia e retorno de dados.
- **Monte Carlo**: roda o projeto 200 vezes com sementes diferentes e mostra a taxa de sucesso e a distribuição das notas. Ensina que uma boa nota única pode ter sido sorte.

## Modo equipe

Quatro papéis no mesmo dispositivo. Cada um cuida de uma parte do projeto:

| Papel | Responsável por |
|---|---|
| Engenheiro(a) de sistemas | Estrutura, massa, propulsão e integração |
| Cientista da missão | Objetivos e instrumentos |
| Especialista em operações | Energia, comunicação e órbita |
| Gerente da missão | Orçamento, cronograma, riscos e lançamento |

Antes do lançamento, cada papel revisa os indicadores da sua área e aprova. É uma revisão de projeto simplificada, como as que acontecem em missões reais.

## Transparência dos dados

Cada valor em `js/dados.js` é classificado:

| Classe | O que é | Exemplos |
|---|---|---|
| **real** | Constante física ou dado público | g₀ = 9,80665 m/s², constante solar 1361 W/m², c, k<sub>B</sub>, 1 UA, frequências das bandas, efemérides do JPL Horizons, DSN de 34 m |
| **simplificação** | Física real em forma simplificada | Equação do foguete, inverso do quadrado, Friis, Shannon, SMAD, degradação, eclipses |
| **jogo** | Parâmetro de jogabilidade com ordem de grandeza plausível | Custos, prazos, probabilidades de falha, eventos, pesos da pontuação |

Os valores da classe **jogo** não são dados oficiais da NASA. A aba **Fontes** do site explica isso ao jogador.

### Atualizar as efemérides

```bash
python3 pipeline/efemerides.py
```

O script consulta a API do [JPL Horizons](https://ssd.jpl.nasa.gov/api/horizons.api) com:

- alvos `499` (Marte) e `101955;` (Bennu);
- observador `500@399` (centro da Terra);
- período de 2029-01-01 a 2036-01-01, com passo de 10 dias;
- colunas de distância ao Sol, distância à Terra e elongação solar.

O resultado é gravado em `js/efemerides.js`. Só usa a biblioteca padrão do Python 3.

## Rodar localmente

Site estático, sem build nem dependências:

```bash
git clone https://github.com/monica1602/Jogo-Espacial.git
cd Jogo-Espacial
python3 -m http.server 8000   # ou: npm start
# abra http://localhost:8000
```

É preciso usar um servidor HTTP, porque os módulos ES não carregam por `file://`.

Testes do motor (Node 18 ou superior, sem dependências):

```bash
npm test
```

Os testes cobrem:

- a equação do foguete;
- o inverso do quadrado da energia solar;
- o enlace com antena maior;
- a conjunção solar de Marte nas efemérides;
- os desafios prontos, viáveis e "conserte";
- o teto de 25 pontos;
- os limites da nota e o determinismo por semente;
- o laboratório e o Monte Carlo.

### Publicação

O site é publicado pelo **GitHub Pages** a partir da branch `main`, na raiz do repositório. Cada merge na `main` atualiza https://monica1602.github.io/Jogo-Espacial/ em cerca de um minuto.

## Arquitetura do código

```
index.html            estrutura das etapas, painel lateral e <dialog> de eventos
css/estilo.css        tema, layout responsivo, foco visível, prefers-reduced-motion
js/dados.js           catálogo: constantes, bandas, estações, componentes, cenários, eventos, papéis, exemplos
js/motor.js           lógica pura, sem DOM: avaliar(), simulacao(), executar(), pontuar(), varrer(), monteCarlo()
js/app.js             interface: estado, navegação, controles, desenho da nave em SVG, gráficos, relatório
js/efemerides.js      gerado por pipeline/efemerides.py
tests/motor.test.mjs  testes com node:test
```

Fluxo de dados:

```
projeto (objeto p) ──► avaliar(p) ──► painel lateral (massa, energia, dados, custo, risco, problemas)
                  └──► simulacao(p) ──yield evento──► <dialog> ──next(decisão)──► … ──► pontuar(sim) ──► relatório
```

O motor não acessa o DOM, então pode ser testado no Node e reaproveitado em outra interface (3D, app, bot de sala de aula).

## Como estender

- **Novo instrumento**: acrescente uma entrada em `INSTRUMENTOS` (`js/dados.js`) com massa, potência, taxa, custo, meses, risco e `funcoes`. Ele atende os objetivos cuja `funcao` estiver na lista.
- **Novo cenário**: acrescente uma entrada em `CENARIOS` com objetivos (`funcao`, `gbMissao`, `peso`, um `principal`), órbitas (`classe`, `eclipseFrac`, `eclipseH`, `distKm` ou efemérides, `contatoH`, `dvInsercao`, `dvAno`), orçamento e prazo.
- **Novo evento**: acrescente uma entrada em `EVENTOS` com probabilidade por mês, texto, conceito e opções. Implemente o efeito no laço de operações de `simulacao()`.
- **Novo alvo com efemérides**: acrescente o comando Horizons em `ALVOS` (`pipeline/efemerides.py`) e rode o script.

Ao mudar o motor, rode `npm test` e confira se os desafios prontos continuam com o resultado esperado.

## Acessibilidade

- Navegação completa por teclado, link "Pular para o conteúdo" e foco visível.
- Controles nativos (`input range`, `select`, `button`, `dialog`) com rótulos.
- Status do projeto, resultado do laboratório e registro de voo com `aria-live`, para que leitores de tela anunciem mudanças.
- O estado não depende só da cor: cada indicador também tem texto.
- Respeita `prefers-reduced-motion`.
- Layout de uma coluna em telas pequenas.

## Fontes

- [JPL Horizons](https://ssd.jpl.nasa.gov/horizons/): efemérides de Marte e Bennu.
- [NASA Planetary Fact Sheet](https://nssdc.gsfc.nasa.gov/planetary/factsheet/): dados planetários.
- [NASA Small Spacecraft Technology — State of the Art](https://www.nasa.gov/smallsat-institute/sst-soa/): ordens de grandeza de componentes.
- [NASA Deep Space Network](https://www.nasa.gov/communicating-with-missions/dsn/) e [JPL DESCANSO](https://descanso.jpl.nasa.gov/): comunicação no espaço profundo.
- [NASA Radioisotope Power Systems](https://science.nasa.gov/planetary-science/programs/radioisotope-power-systems/): RTGs.
- [Mars Reconnaissance Orbiter](https://science.nasa.gov/mission/mars-reconnaissance-orbiter/) e [James Webb](https://science.nasa.gov/mission/webb/): missões de referência.
- [NASA Technical Reports Server](https://ntrs.nasa.gov/): relatórios técnicos.
- [NASA Space Apps 2026 — Space Mission Design Game](https://www.spaceappschallenge.org/2026/challenges/space-mission-design-game/): o desafio.
