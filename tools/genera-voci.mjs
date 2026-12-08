// Registra con Amazon Polly tutte le frasi dette dall'app, con le voci
// Beatrice e Lorenzo (motore "generative"), in shared/audio/voce/<voce>/<id>.mp3.
//
// Uso:
//   npm run voci                  registra solo le frasi nuove, cancella quelle non più usate
//   node tools/genera-voci.mjs --elenco   mostra le frasi senza registrare niente
//   node tools/genera-voci.mjs --forza    registra di nuovo tutto
//
// Serve l'AWS CLI con il profilo "polly-voice-generation" (o AWS_PROFILE).
//
// Da dove vengono le frasi:
//   1. stringhe fisse nei file JS dei giochi (riconosciute come "frasi": iniziano
//      con la maiuscola e finiscono con . ! ?, oppure contengono uno spazio);
//   2. campi voce / istruzione / testo dei livelli.json;
//   3. frasi con i buchi di shared/js/frasi.js, provate con tutti i valori possibili.
// Se in locale la console dice "[voce] frase non registrata", basta rilanciare lo script
// (o, se la frase è dinamica, aggiungerla a shared/js/frasi.js e qui sotto).

import { readFileSync, writeFileSync, readdirSync, statSync, existsSync, mkdirSync, unlinkSync } from 'node:fs';
import { join, relative } from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import * as F from '../shared/js/frasi.js';
import { nomeConArticolo, VALORI, COLONNE } from '../shared/js/pezzi.js';

const esegui = promisify(execFile);
const radice = new URL('..', import.meta.url).pathname;
const CARTELLA = join(radice, 'shared/audio/voce');
const PROFILO = process.env.AWS_PROFILE ?? 'polly-voice-generation';
const PARALLELE = 4;
const args = new Set(process.argv.slice(2));

const frasi = new Map(); // id → testo
const aggiungi = (testo) => {
  const t = F.normalizza(testo);
  if (t) frasi.set(F.idFrase(t), t);
};
/** Per le combinazioni troppo numerose: si registrano le singole frasi. */
const aggiungiASpezzoni = (testo) => F.dividiFrasi(testo).forEach(aggiungi);

// ---------- 1. Stringhe fisse nei file JS ----------

function fileJs(cartella) {
  return readdirSync(cartella).flatMap((nome) => {
    const p = join(cartella, nome);
    return statSync(p).isDirectory() ? fileJs(p) : nome.endsWith('.js') ? [p] : [];
  });
}
const SORGENTI = [
  ...fileJs(join(radice, 'giochi')),
  ...['ui.js', 'gioco.js', 'regole.js'].map((f) => join(radice, 'shared/js', f)),
];
const LETTERALE = /'((?:[^'\\\n]|\\.)*)'|"((?:[^"\\\n]|\\.)*)"|`((?:[^`\\]|\\.)*)`/g;
const RIGA_DA_SALTARE = /^\s*(import|\/\/|\*)|aria-label|titolo:|mostraTesto\(|console\.|throw |new Error|className|querySelector/;
const SEMBRA_FRASE = (s) =>
  /^[A-ZÀ-Ý]/.test(s) && /[a-zà-ý]/.test(s) && !/[<>{}$\/=]/.test(s) && (/[.!?]$/.test(s) || s.includes(' '));

for (const file of SORGENTI) {
  for (const riga of readFileSync(file, 'utf8').split('\n')) {
    if (RIGA_DA_SALTARE.test(riga)) continue;
    // { testo: 'Mostrato', voce: 'Detto' }: conta solo quello che si dice
    const detta = /testo:.*voce:/.test(riga) ? riga.slice(riga.indexOf('voce:')) : riga;
    for (const m of detta.matchAll(LETTERALE)) {
      const s = (m[1] ?? m[2] ?? m[3]).replace(/\\(.)/g, '$1');
      if (SEMBRA_FRASE(s)) aggiungi(s);
    }
  }
}

// ---------- 2. livelli.json ----------

function visita(nodo) {
  if (Array.isArray(nodo)) return nodo.forEach(visita);
  if (!nodo || typeof nodo !== 'object') return;
  if (typeof nodo.voce === 'string') aggiungi(nodo.voce);
  else for (const campo of ['istruzione', 'testo']) if (typeof nodo[campo] === 'string') aggiungi(nodo[campo]);
  Object.values(nodo).forEach(visita);
}
for (const gioco of readdirSync(join(radice, 'giochi'))) {
  const f = join(radice, 'giochi', gioco, 'livelli.json');
  if (existsSync(f)) visita(JSON.parse(readFileSync(f, 'utf8')));
}

// ---------- 3. Frasi con i buchi (shared/js/frasi.js) ----------

const TIPI = ['K', 'Q', 'R', 'B', 'N', 'P'];
const CON_VALORE = Object.keys(VALORI);
const CASE = [...COLONNE].flatMap((l) => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => l + n));

for (const t of TIPI) {
  [nomeConArticolo, F.toccaPezzo, F.duePezzi, F.mangialiTutti, F.eraDifeso, F.prendiStelle, F.daScacco, F.nonAttacca]
    .forEach((frase) => aggiungi(frase(t)));
  for (const cercato of TIPI) if (cercato !== t) aggiungi(F.nonQuestoPezzo(t, cercato));
}
for (const t of CON_VALORE) {
  aggiungi(F.catturaMigliore(t));
  aggiungi(F.catturaPeggiore(t));
  for (const altro of CON_VALORE) if (VALORI[t] !== VALORI[altro]) aggiungi(F.valoriDiversi(t, altro));
}
const quantoVale = JSON.parse(readFileSync(join(radice, 'giochi/quanto-vale/livelli.json'), 'utf8'));
quantoVale.flatMap((l) => l.gruppi ?? []).forEach((g) => aggiungi(F.sommaPunti(g)));

[...COLONNE].forEach((l) => aggiungi(F.toccaColonna(l)));
[1, 2, 3, 4, 5, 6, 7, 8].forEach((n) => aggiungi(F.toccaTraversa(String(n))));
for (const c of CASE) {
  [F.detto, F.trovaCasa, F.aiutoCasa, F.altraCasa].forEach((frase) => aggiungi(frase(c)));
  aggiungiASpezzoni(F.casaSbagliata(c, c === 'a1' ? 'h8' : 'a1'));
  aggiungiASpezzoni(F.casaSbagliata(c === 'a1' ? 'h8' : 'a1', c));
}

for (const voce of F.VOCI) for (const g of ['bimbo', 'bimba']) aggiungi(F.saluto(voce, g));

// ---------- Elenco ----------

const ordinate = [...frasi].sort((a, b) => a[1].localeCompare(b[1], 'it'));
if (args.has('--elenco')) {
  ordinate.forEach(([id, t]) => console.log(`${id.padEnd(12)} ${t}`));
  console.log(`\n${ordinate.length} frasi`);
  process.exit(0);
}

mkdirSync(CARTELLA, { recursive: true });
writeFileSync(join(CARTELLA, 'indice.json'),
  JSON.stringify({ voci: F.VOCI, frasi: Object.fromEntries(ordinate) }, null, 1) + '\n');

// ---------- Registrazione ----------

/** Le parole in MAIUSCOLO (enfasi sullo schermo) verrebbero lette lettera per lettera. */
const perPolly = (t) => t.replace(/\b[A-ZÀ-Ý]{2,}\b/g, (p) => p.toLowerCase());

async function registra(voce, id, testo) {
  const uscita = join(CARTELLA, voce.toLowerCase(), `${id}.mp3`);
  await esegui('aws', ['--profile', PROFILO, 'polly', 'synthesize-speech',
    '--engine', 'generative', '--voice-id', voce, '--language-code', 'it-IT',
    '--output-format', 'mp3', '--sample-rate', '22050',
    '--text', perPolly(testo), uscita]);
}

let fatte = 0, errori = 0;
const lavori = [];
for (const voce of F.VOCI) {
  const dir = join(CARTELLA, voce.toLowerCase());
  mkdirSync(dir, { recursive: true });
  for (const [id, testo] of ordinate) {
    if (args.has('--forza') || !existsSync(join(dir, `${id}.mp3`))) lavori.push([voce, id, testo]);
  }
  // Registrazioni di frasi non più usate
  for (const f of readdirSync(dir)) {
    if (f.endsWith('.mp3') && !frasi.has(f.slice(0, -4))) {
      unlinkSync(join(dir, f));
      console.log(`cancellata ${relative(radice, join(dir, f))}`);
    }
  }
}

console.log(`${ordinate.length} frasi × ${F.VOCI.length} voci, da registrare: ${lavori.length}`);
await Promise.all(Array.from({ length: PARALLELE }, async () => {
  while (lavori.length) {
    const [voce, id, testo] = lavori.shift();
    try {
      await registra(voce, id, testo);
      fatte++;
      if (fatte % 50 === 0) console.log(`  ${fatte} registrate…`);
    } catch (e) {
      errori++;
      console.error(`ERRORE ${voce} "${testo}": ${e.stderr || e.message}`);
    }
  }
}));
console.log(`Fatto: ${fatte} registrate${errori ? `, ${errori} errori` : ''}.`);
if (errori) process.exit(1);
