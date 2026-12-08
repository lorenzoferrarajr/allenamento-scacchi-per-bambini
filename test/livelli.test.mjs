// Controlla che i livelli dei giochi siano validi e risolvibili.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tutteLeCase, coloreCasa } from '../shared/js/pezzi.js';
import { caseDellaZona } from '../giochi/scacchiera/zone.js';
import { mosseMinime } from '../giochi/come-si-muove/percorso.js';

const leggi = (gioco) => JSON.parse(readFileSync(new URL(`../giochi/${gioco}/livelli.json`, import.meta.url)));
const CASE = new Set(tutteLeCase());

test('La scacchiera: zone e bersagli', () => {
  for (const [i, liv] of leggi('scacchiera').entries()) {
    const zona = caseDellaZona(liv.zona);
    assert.ok(zona.length >= 2 && zona.every((c) => CASE.has(c)), `livello ${i + 1}: zona ${liv.zona}`);
    if (liv.filtro) {
      const colore = { chiare: 'chiara', scure: 'scura' }[liv.filtro];
      assert.ok(colore, `livello ${i + 1}: filtro ${liv.filtro}`);
      assert.ok(zona.some((c) => coloreCasa(c) === colore), `livello ${i + 1}: nessuna casa ${colore}`);
    }
    if (liv.segno) assert.ok(zona.includes(liv.segno), `livello ${i + 1}: il segno non è nella zona`);
    assert.ok(liv.aiuto || liv.segno, `livello ${i + 1}: senza aiuto serve un segno`);
    assert.ok(liv.istruzione, `livello ${i + 1}: manca l'istruzione`);
  }
});

test('I pezzi: codici validi', () => {
  for (const [i, liv] of leggi('pezzi').entries()) {
    const codici = liv.tipo === 'memory' ? liv.coppie.map((t) => 'w' + t) : liv.pezzi;
    for (const c of codici) assert.match(c, /^[wb][KQRBNP]$/, `livello ${i + 1}`);
    if (liv.tipo === 'chi-e') assert.ok(liv.turni >= liv.pezzi.length, `livello ${i + 1}: pochi turni`);
  }
});

test('Come si muove?: ogni livello è risolvibile', () => {
  for (const [i, liv] of leggi('come-si-muove').entries()) {
    assert.ok(CASE.has(liv.da), `livello ${i + 1}: casa di partenza`);
    for (const s of liv.stelle) {
      assert.ok(CASE.has(s) && s !== liv.da, `livello ${i + 1}: stella ${s}`);
      assert.ok(!(liv.altri ?? {})[s], `livello ${i + 1}: stella sotto un pezzo`);
    }
    const mosse = mosseMinime(liv);
    assert.ok(Number.isFinite(mosse), `livello ${i + 1} (${liv.pezzo} da ${liv.da}) non è risolvibile`);
  }
});

test('Come si muove?: mosse minime', () => {
  assert.equal(mosseMinime({ pezzo: 'R', da: 'a1', stelle: ['a6'] }), 1);
  assert.equal(mosseMinime({ pezzo: 'N', da: 'b1', stelle: ['c3', 'e4', 'f6', 'd7'] }), 4);
  assert.equal(mosseMinime({ pezzo: 'B', da: 'c1', stelle: ['c2'] }), Infinity);
  // la torre deve girare intorno al pedone
  assert.equal(mosseMinime({ pezzo: 'R', da: 'a1', stelle: ['a8'], altri: { a4: 'wP' } }), 3);
  assert.equal(mosseMinime({ pezzo: 'P', da: 'e2', stelle: ['e4', 'e6'] }), 3);
});
