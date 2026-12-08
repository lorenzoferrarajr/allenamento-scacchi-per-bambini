// Test della logica dei pezzi. Uso: node --test   (oppure npm test)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  leggiFen, scriviFen, caseRaggiungibili, caseAttaccate, eAttaccata,
  coloreCasa, nomeConArticolo, POSIZIONE_INIZIALE,
} from '../shared/js/pezzi.js';

const mosse = (fen, da) => caseRaggiungibili(da, leggiFen(fen)).map((m) => m.casa).sort();

test('FEN: lettura e scrittura', () => {
  const p = leggiFen(POSIZIONE_INIZIALE + ' w KQkq - 0 1');
  assert.equal(p.size, 32);
  assert.equal(p.get('e1'), 'wK');
  assert.equal(p.get('d8'), 'bQ');
  assert.equal(scriviFen(p), POSIZIONE_INIZIALE);
  assert.equal(scriviFen(leggiFen('8/8/8/3N4/8/8/8/8')), '8/8/8/3N4/8/8/8/8');
});

test('colore delle case', () => {
  assert.equal(coloreCasa('a1'), 'scura');
  assert.equal(coloreCasa('h1'), 'chiara');
  assert.equal(coloreCasa('d1'), 'chiara');
  assert.equal(coloreCasa('e1'), 'scura');
});

test('cavallo nell\'angolo e al centro', () => {
  assert.deepEqual(mosse('8/8/8/8/8/8/8/N7', 'a1'), ['b3', 'c2']);
  assert.equal(mosse('8/8/8/3N4/8/8/8/8', 'd5').length, 8);
});

test('torre bloccata dai propri pezzi, cattura gli avversari', () => {
  // Torre a1, pedone bianco a3, alfiere nero d1
  const m = mosse('8/8/8/8/8/P7/8/R2b4', 'a1');
  assert.deepEqual(m, ['a2', 'b1', 'c1', 'd1']);
  const cattura = caseRaggiungibili('a1', leggiFen('8/8/8/8/8/P7/8/R2b4')).find((x) => x.casa === 'd1');
  assert.equal(cattura.cattura, true);
});

test('alfiere e donna su scacchiera vuota', () => {
  assert.equal(mosse('8/8/8/8/3B4/8/8/8', 'd4').length, 13);
  assert.equal(mosse('8/8/8/8/3Q4/8/8/8', 'd4').length, 27);
});

test('re', () => {
  assert.deepEqual(mosse('8/8/8/8/8/8/8/K7', 'a1'), ['a2', 'b1', 'b2']);
});

test('pedone: passo doppio, blocco, catture, direzione del nero', () => {
  assert.deepEqual(mosse('8/8/8/8/8/8/4P3/8', 'e2'), ['e3', 'e4']);
  assert.deepEqual(mosse('8/8/8/8/4p3/8/4P3/8', 'e2'), ['e3']);
  assert.deepEqual(mosse('8/8/8/8/8/4p3/4P3/8', 'e2'), []);
  assert.deepEqual(mosse('8/8/8/8/8/3pNp2/4P3/8', 'e2'), ['d3', 'f3']);
  assert.deepEqual(mosse('8/4p3/8/8/8/8/8/8', 'e7'), ['e5', 'e6']);
  assert.deepEqual(mosse('8/8/8/8/8/4P3/8/8', 'e3'), ['e4']);
});

test('case attaccate e difese', () => {
  const p = leggiFen('8/8/8/8/8/8/1P6/R7'); // torre a1, pedone b2
  assert.ok(caseAttaccate('a1', p).includes('a8'));
  assert.deepEqual(caseAttaccate('b2', p).sort(), ['a3', 'c3']);
  // Il pedone b2 non è difeso dalla torre a1 (non sono sulla stessa linea)
  assert.equal(eAttaccata('b2', 'w', p), false);
  // Torre a1 difende il pedone a2
  assert.equal(eAttaccata('a2', 'w', leggiFen('8/8/8/8/8/8/P7/R7')), true);
  assert.equal(eAttaccata('c3', 'w', p), true);
  assert.equal(eAttaccata('c3', 'b', p), false);
});

test('nomi con articolo', () => {
  assert.equal(nomeConArticolo('B'), "l'alfiere");
  assert.equal(nomeConArticolo('R'), 'la torre');
  assert.equal(nomeConArticolo('N'), 'il cavallo');
});
