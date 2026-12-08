// Test dei giochi della Fase 3: livelli validi, regole della battaglia dei pedoni.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { leggiFen, caseRaggiungibili, attaccanti, VALORI, colore, tipo } from '../shared/js/pezzi.js';
import { mosseMinime } from '../shared/js/ricerca.js';
import { mosse, esito, mossaComputer, applica } from '../giochi/pedoni/motore.js';

const leggi = (gioco) => JSON.parse(readFileSync(new URL(`../giochi/${gioco}/livelli.json`, import.meta.url)));

/** Catture possibili dell'unico pezzo bianco, con "difeso" e valore. */
function catture(fen) {
  const p = leggiFen(fen);
  const bianchi = [...p].filter(([, c]) => colore(c) === 'w');
  assert.equal(bianchi.length, 1, `${fen}: serve un solo pezzo bianco`);
  const [da, codice] = bianchi[0];
  return caseRaggiungibili(da, p).filter((m) => m.cattura).map((m) => {
    const dopo = new Map(p);
    dopo.delete(da);
    dopo.set(m.casa, codice);
    return { casa: m.casa, difeso: attaccanti(m.casa, 'b', dopo).length > 0, valore: VALORI[tipo(p.get(m.casa))] };
  });
}

test('Mangia!: livelli risolvibili, una sola cattura sicura', () => {
  for (const [i, liv] of leggi('mangia').entries()) {
    if (liv.tipo === 'tutti') {
      assert.ok(Number.isFinite(mosseMinime(liv)), `livello ${i + 1} non risolvibile`);
    } else {
      for (const fen of liv.posizioni) {
        const c = catture(fen);
        assert.ok(c.length >= 2, `${fen}: servono almeno 2 catture possibili`);
        assert.equal(c.filter((x) => !x.difeso).length, 1, `${fen}: deve esserci una sola cattura sicura`);
      }
    }
  }
});

test('Quanto vale?: la cattura migliore è unica e nessun bersaglio è difeso', () => {
  for (const liv of leggi('quanto-vale')) {
    if (liv.tipo === 'cattura') {
      for (const fen of liv.posizioni) {
        const c = catture(fen);
        assert.ok(c.length >= 2, fen);
        const max = Math.max(...c.map((x) => x.valore));
        assert.equal(c.filter((x) => x.valore === max).length, 1, `${fen}: massimo non unico`);
        assert.ok(c.every((x) => !x.difeso), `${fen}: un bersaglio è difeso`);
      }
    }
    if (liv.tipo === 'confronta') for (const t of liv.pezzi) assert.ok(VALORI[t], t);
    if (liv.tipo === 'somma') for (const g of liv.gruppi) assert.ok(g.every((t) => VALORI[t]), g.join());
  }
});

test('Pedoni: esito della partita', () => {
  assert.equal(esito(leggiFen('P7/8/8/8/8/8/7p/8'), 'b'), 'w');
  assert.equal(esito(leggiFen('Q7/8/8/8/8/8/8/7p'), 'b'), 'w'); // promosso
  assert.equal(esito(leggiFen('8/8/8/8/8/8/8/p6P'), 'w'), 'b');
  assert.equal(esito(leggiFen('8/8/8/4p3/4P3/8/8/8'), 'w'), 'patta'); // bloccati
  assert.equal(esito(leggiFen('8/8/8/8/8/8/4P3/8'), 'w'), 'w'); // nessun pedone nero
  assert.equal(esito(leggiFen('8/3p4/8/8/8/8/4P3/8'), 'w'), null);
});

test('Pedoni: il computer prende la vittoria e para la promozione', () => {
  // il nero può promuovere subito
  const m1 = mossaComputer(leggiFen('8/8/8/8/8/8/p7/7P'), 2);
  assert.equal(m1.a, 'a1');
  // il pedone bianco in b6 sta per promuovere: il nero lo deve mangiare
  const m2 = mossaComputer(leggiFen('8/2p5/1P6/8/8/8/8/8'), 2);
  assert.equal(m2.a, 'b6', 'il nero deve mangiare il pedone in b6');
});

test('Pedoni: tutti i livelli hanno mosse e il computer risponde in fretta', () => {
  for (const liv of leggi('pedoni')) {
    const pezzi = leggiFen(liv.fen);
    assert.ok(mosse(pezzi, 'w').length > 0);
    const dopo = applica(pezzi, mosse(pezzi, 'w')[0]);
    const t0 = Date.now();
    assert.ok(mossaComputer(dopo, liv.forza));
    assert.ok(Date.now() - t0 < 1500, 'il computer ci mette troppo');
  }
});
