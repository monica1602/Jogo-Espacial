import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/motor.js';
import { EXEMPLOS, CENARIOS, projetoVazio } from '../js/dados.js';

test('equação do foguete (Tsiolkovsky)', () => {
  // Δv = Isp·g0·ln(m0/mf) -> para Δv = Isp·g0, m0/mf = e
  const mp = M.propelente(1000, 315 * 9.80665 / 1000, 315);
  assert.ok(Math.abs(mp - 1000 * (Math.E - 1)) < 1e-6);
  assert.equal(M.propelente(1000, 1, 0), 0);
});

test('energia solar cai com o inverso do quadrado da distância', () => {
  const p = { tec: 'gaas', area: 10 };
  const a = M.geracaoSolar(p, 1), b = M.geracaoSolar(p, 1.524);
  assert.ok(Math.abs(a / b - 1.524 ** 2) < 1e-9);
  assert.ok(Math.abs(a - 10 * 1361 * 0.29 * 0.85) < 1e-6);
});

test('enlace: dobrar a antena quadruplica a taxa (antes do limite do rádio)', () => {
  const r1 = M.taxaEnlaceMbps({ banda: 'X', antenaD: 1, txW: 20 }, 2e8, 'dsn');
  const r2 = M.taxaEnlaceMbps({ banda: 'X', antenaD: 2, txW: 20 }, 2e8, 'dsn');
  assert.ok(Math.abs(r2 / r1 - 4) < 1e-6);
  const far = M.taxaEnlaceMbps({ banda: 'X', antenaD: 1, txW: 20 }, 4e8, 'dsn');
  assert.ok(Math.abs(r1 / far - 4) < 1e-6);
});

test('efemérides reais do Horizons incluem conjunção solar de Marte', () => {
  const sots = Array.from({ length: 60 }, (_, m) => M.efemerideMes('marte', m).sot);
  assert.ok(Math.min(...sots) < 3);
  const d = M.efemerideMes('marte', 0).delta;
  assert.ok(d > 0.3 && d < 2.7);
});

test('exemplos viáveis pontuam bem e "conserte" falha com explicação', () => {
  for (const k of ['terra', 'marte']) {
    const sim = M.executar(EXEMPLOS[k], { semEventos: true });
    assert.ok(sim.av.viavel, k);
    assert.ok(M.pontuar(sim).total >= 70, k);
  }
  const s = M.executar(EXEMPLOS.conserte, { semEventos: true });
  const pt = M.pontuar(s);
  assert.ok(pt.total <= 35);
  assert.ok(s.av.problemas.some(x => x.area === 'Dados'));
  assert.ok(pt.explicacao.length > 0);
});

test('condições mínimas: projeto inviável tem teto de 25 pontos', () => {
  const p = structuredClone(EXEMPLOS.marte); p.lancador = 'leve';
  const sim = M.executar(p, { semEventos: true });
  assert.ok(!sim.av.viavel);
  assert.ok(M.pontuar(sim).total <= 25);
});

test('pontuação sempre entre 0 e 100 e simulação determinística por semente', () => {
  for (const c of Object.keys(CENARIOS)) {
    const p = projetoVazio(c);
    const a = M.pontuar(M.executar(p, { seed: 5 })), b = M.pontuar(M.executar(p, { seed: 5 }));
    assert.ok(a.total >= 0 && a.total <= 100);
    assert.equal(a.total, b.total);
  }
});

test('laboratório e Monte Carlo', () => {
  const v = M.varrer(EXEMPLOS.marte, 'antenaD', 8);
  assert.equal(v.length, 8);
  assert.ok(v[v.length - 1].retorno >= v[0].retorno);
  const mc = M.monteCarlo(EXEMPLOS.marte, 30);
  assert.ok(mc.sucesso > 0.5 && mc.sucesso <= 1);
});
