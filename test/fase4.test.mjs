// Test dei giochi della Fase 4 (regole complete con chess.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess, validateFen } from '../shared/vendor/chess.js';
import { daLan, casaDelRe } from '../shared/js/regole.js';

const leggi = (gioco) => JSON.parse(readFileSync(new URL(`../giochi/${gioco}/livelli.json`, import.meta.url)));
const partita = (fen) => {
  const v = validateFen(fen);
  assert.ok(v.ok, `${fen}: ${v.error}`);
  return new Chess(fen);
};

test('Scacco!: posizioni coerenti con il tipo di livello', () => {
  for (const [n, liv] of leggi('scacco').entries()) {
    for (const { fen } of liv.posizioni) {
      const p = partita(fen);
      const mosse = p.moves({ verbose: true });
      const dove = `livello ${n + 1}, ${fen}`;
      if (liv.tipo === 'riconosci') {
        assert.ok(p.inCheck(), `${dove}: il re non è sotto scacco`);
        assert.equal(p.attackers(casaDelRe(p, 'w'), 'b').length, 1, `${dove}: deve esserci un solo attaccante`);
      } else if (liv.tipo === 'dai-scacco') {
        assert.ok(!p.inCheck(), dove);
        assert.ok(mosse.some((m) => m.san.includes('+')), `${dove}: nessuna mossa dà scacco`);
      } else {
        assert.ok(p.inCheck(), `${dove}: il re non è sotto scacco`);
        const ok = {
          scappa: (m) => m.piece === 'k',
          mangia: (m) => !!m.captured,
          copri: (m) => m.piece !== 'k' && !m.captured,
          qualsiasi: () => true,
        }[liv.modo];
        assert.ok(mosse.some(ok), `${dove}: nessuna mossa per "${liv.modo}"`);
      }
    }
  }
});

test('Matto in 1: ogni posizione ha almeno un matto', () => {
  for (const liv of leggi('matto')) {
    for (const { fen } of liv.posizioni) {
      const p = partita(fen);
      assert.ok(!p.isGameOver() && !p.inCheck(), fen);
      assert.ok(p.moves().some((m) => m.endsWith('#')), `${fen}: nessun matto in 1`);
    }
  }
});

test('Mosse speciali: la mossa richiesta è possibile', () => {
  for (const liv of leggi('mosse-speciali')) {
    for (const pos of liv.posizioni) {
      const p = partita(pos.fen);
      if (pos.prima) p.move(daLan(pos.prima));
      const flags = p.moves({ verbose: true }).map((m) => m.flags).join(' ');
      const arrocchi = p.moves({ verbose: true }).filter((m) => /[kq]/.test(m.flags)).length;
      if (liv.tipo === 'arrocco-corto') assert.match(flags, /k/, pos.fen);
      if (liv.tipo === 'arrocco-lungo') assert.match(flags, /q/, pos.fen);
      if (liv.tipo === 'arrocco-quale') assert.equal(arrocchi, 1, `${pos.fen}: deve esserci un solo arrocco possibile`);
      if (liv.tipo === 'en-passant') assert.match(flags, /e/, pos.fen);
      if (liv.tipo === 'promozione') assert.ok(p.moves({ verbose: true }).some((m) => m.piece === 'p'), pos.fen);
    }
  }
});
