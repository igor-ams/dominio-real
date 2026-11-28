/* Testes de regras do motor (js/engine.js).
   Rodar com:  node tests/engine.test.js   (Node 16 ou mais novo, sem dependências) */
const assert = require('assert');
const path = require('path');
const ENGINE = require(path.join(__dirname, '..', 'js', 'engine.js'));

const T = Object.fromEntries(ENGINE.TYPES.map((t, i) => [t, i]));
// casa no formato "e2" -> índice 0..63 (linha 0 = 8ª fileira, lado das Escuras)
const sq = s => (8 - Number(s[1])) * 8 + (s.charCodeAt(0) - 97);
const name = i => String.fromCharCode(97 + (i & 7)) + (8 - (i >> 3));

/* monta uma posição: [tipo, cor ('L' Claras | 'D' Escuras), casa, casaInicial?] */
function pos(list, opts = {}) {
  return {
    pieces: list.map(([t, c, s, h]) => [T[t], c === 'L' ? 0 : 1, sq(s), sq(h || s), -99]),
    ply: 0, turn: opts.turn === 'D' ? 1 : 0, ally: !!opts.ally, dist: !!opts.dist,
  };
}
/* executa a jogada da peça `id` que satisfaz `pred` e devolve o estado resultante */
function play(p, id, pred) {
  const legal = ENGINE.legal(p);
  const idx = legal.findIndex(m => m.id === id && pred(m));
  assert.ok(idx >= 0, 'jogada não encontrada entre as legais');
  const r = ENGINE.play(p, idx);
  r.at = i => (r.pos[i] < 0 ? 'fora' : name(r.pos[i]));
  return r;
}
const push = (target, dr, dc) => m => !m.mv && m.qid === target && m.dir && m.dir[0] === dr && m.dir[1] === dc;

const tests = [];
const test = (n, f) => tests.push([n, f]);

/* posição inicial do jogo */
function inicial() {
  const back = ['cavalo', 'mago', 'arqueiro', 'rainha', 'rei', 'arqueiro', 'mago', 'cavalo'];
  const front = ['barreira', 'empurrador', 'invasor', 'invasor', 'invasor', 'invasor', 'empurrador', 'barreira'];
  const l = [];
  for (let c = 0; c < 8; c++) {
    const f = 'abcdefgh'[c];
    l.push([back[c], 'D', f + 8], [front[c], 'D', f + 7], [front[c], 'L', f + 2], [back[c], 'L', f + 1]);
  }
  return pos(l);
}

test('posição inicial tem 30 jogadas para as Claras', () => {
  assert.strictEqual(ENGINE.legal(inicial()).length, 30);
});

test('empurrão para o buraco elimina a peça', () => {
  const p = pos([['invasor', 'L', 'b4'], ['invasor', 'D', 'c4'], ['rei', 'L', 'e1'], ['rei', 'D', 'e8']]);
  const r = play(p, 0, push(1, 0, 1));
  assert.strictEqual(r.pos[1], -1);
});

test('empurrão para fora do tabuleiro elimina a peça', () => {
  const p = pos([['invasor', 'L', 'g4'], ['invasor', 'D', 'h4'], ['rei', 'L', 'e1'], ['rei', 'D', 'e8']]);
  assert.strictEqual(play(p, 0, push(1, 0, 1)).pos[1], -1);
});

test('casa de trás ocupada bloqueia o empurrão', () => {
  const p = pos([['invasor', 'L', 'b6'], ['invasor', 'D', 'c6'], ['invasor', 'D', 'd6'], ['rei', 'L', 'e1'], ['rei', 'D', 'e8']]);
  assert.ok(!ENGINE.legal(p).some(push(1, 0, 1)));
});

test('Barreira não pode ser empurrada', () => {
  const p = pos([['invasor', 'L', 'b6'], ['barreira', 'D', 'c6'], ['rei', 'L', 'e1'], ['rei', 'D', 'e8']]);
  assert.ok(!ENGINE.legal(p).some(m => m.qid === 1));
});

test('regra anti-defensiva expulsa a peça da fileira inicial', () => {
  const p = pos([['invasor', 'L', 'c6'], ['invasor', 'D', 'c7'], ['cavalo', 'D', 'c8'], ['rei', 'L', 'e1'], ['rei', 'D', 'e8']]);
  const r = play(p, 0, push(1, -1, 0));
  assert.strictEqual(r.pos[2], -1, 'Cavalo deveria ser expulso');
  assert.strictEqual(r.at(1), 'c8', 'Invasor ocupa o lugar do Cavalo');
});

test('Empurrador: sem a opção "à distância" a peça para antes da fileira inicial', () => {
  const l = [['empurrador', 'L', 'c4'], ['invasor', 'D', 'c5'], ['cavalo', 'D', 'c8'], ['rei', 'L', 'e1'], ['rei', 'D', 'e8']];
  const r = play(pos(l), 0, push(1, -1, 0));
  assert.strictEqual(r.at(1), 'c7');
  assert.strictEqual(r.at(2), 'c8');
});

test('Empurrador: com a opção "à distância" a peça da fileira inicial é expulsa', () => {
  const l = [['empurrador', 'L', 'c4'], ['invasor', 'D', 'c5'], ['cavalo', 'D', 'c8'], ['rei', 'L', 'e1'], ['rei', 'D', 'e8']];
  const r = play(pos(l, { dist: true }), 0, push(1, -1, 0));
  assert.strictEqual(r.at(1), 'c8');
  assert.strictEqual(r.pos[2], -1);
});

test('Rei derrubado no buraco volta para perto da casa inicial', () => {
  const p = pos([['invasor', 'D', 'b4'], ['rei', 'L', 'c4', 'e1'], ['rei', 'D', 'e8']], { turn: 'D' });
  const r = play(p, 0, push(1, 0, 1));
  assert.strictEqual(r.at(1), 'e1');
});

test('Rei que chega à última fileira adversária vence', () => {
  const p = pos([['rei', 'L', 'a7'], ['rei', 'D', 'h1', 'e8']]);
  const r = play(p, 0, m => m.mv && m.mv[0] === 0 && m.mv[1] === 0 && m.qid == null);
  assert.strictEqual(r.win, 0);
});

test('Mago (passos livres) pode jogar a peça inimiga no buraco', () => {
  const p = pos([['mago', 'L', 'b2'], ['invasor', 'D', 'c3'], ['rei', 'L', 'h1'], ['rei', 'D', 'h8']]);
  const r = play(p, 0, m => !m.mv && m.qid === 1 && m.md && m.md[2] === 'hole');
  assert.strictEqual(r.pos[1], -1);
  assert.strictEqual(r.last[0], 0, 'Mago entra em recarga');
});

test('busca encontra vitória imediata', () => {
  const p = pos([['rei', 'L', 'd7'], ['rei', 'D', 'h1', 'e8'], ['invasor', 'D', 'a5']]);
  const r = ENGINE.search({ ...p, time: 300 });
  assert.strictEqual(r.move.mv[0], 0);
});

let ok = 0;
for (const [n, f] of tests) {
  try { f(); ok++; console.log('  ✓ ' + n); } catch (e) { console.log('  ✗ ' + n + '\n    ' + e.message); process.exitCode = 1; }
}
console.log(`\n${ok}/${tests.length} testes passaram`);
