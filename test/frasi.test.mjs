import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as F from '../shared/js/frasi.js';

const indice = JSON.parse(readFileSync(new URL('../shared/audio/voce/indice.json', import.meta.url), 'utf8'));
const registrata = (testo) => F.idFrase(testo) in indice.frasi;
/** Come audio.js: la frase intera oppure tutte le sue frasi una per una. */
const siPuoDire = (testo) => registrata(testo) || F.dividiFrasi(testo).every(registrata);

test('idFrase ignora gli spazi in più ma non le maiuscole', () => {
  assert.equal(F.idFrase('Tocca  il re! '), F.idFrase('Tocca il re!'));
  assert.notEqual(F.idFrase('Tocca il re!'), F.idFrase('tocca il re!'));
});

test('dividiFrasi', () => {
  assert.deepEqual(F.dividiFrasi('Questa è la casa e, quattro. Cerca bi, due!'), ['Questa è la casa e, quattro.', 'Cerca bi, due!']);
  assert.deepEqual(F.dividiFrasi('Oh no!'), ['Oh no!']);
});

test('le frasi con i buchi sono tutte registrate', () => {
  const tipi = ['K', 'Q', 'R', 'B', 'N', 'P'];
  for (const t of tipi) {
    for (const frase of [F.toccaPezzo, F.duePezzi, F.mangialiTutti, F.eraDifeso, F.prendiStelle, F.daScacco, F.nonAttacca]) {
      assert.ok(siPuoDire(frase(t)), frase(t));
    }
  }
  for (const l of 'abcdefgh') for (const n of '12345678') {
    const c = l + n;
    for (const frase of [F.trovaCasa, F.aiutoCasa, F.altraCasa, F.detto]) assert.ok(siPuoDire(frase(c)), frase(c));
    assert.ok(siPuoDire(F.casaSbagliata(c, 'h' + (9 - Number(n)))), F.casaSbagliata(c, 'h1'));
  }
  for (const v of F.VOCI) for (const g of ['bimbo', 'bimba']) assert.ok(siPuoDire(F.saluto(v, g)));
});
