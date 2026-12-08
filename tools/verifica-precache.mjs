// Controlla che ogni file dell'app sia elencato in FILE_DA_CACHARE di sw.js
// (e che ogni voce elencata esista davvero).
// Uso: node tools/verifica-precache.mjs

import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';

const radice = new URL('..', import.meta.url).pathname;

// File e cartelle che NON fanno parte dell'app pubblicata in cache
const ESCLUSI = new Set([
  '.git', '.github', '.gitignore', '.nojekyll', '.playwright-cli', 'node_modules',
  'docs', 'tools', 'test', 'dev', 'README.md', 'CREDITS.md', 'sw.js',
  'package.json', 'package-lock.json', 'icons/icona-maskable.svg',
  'shared/vendor/chess.js.LICENSE',
]);

function elenca(cartella) {
  return readdirSync(cartella).flatMap((nome) => {
    const percorso = join(cartella, nome);
    const rel = relative(radice, percorso);
    if (ESCLUSI.has(rel) || ESCLUSI.has(nome)) return [];
    return statSync(percorso).isDirectory() ? elenca(percorso) : [rel];
  });
}

const sw = readFileSync(join(radice, 'sw.js'), 'utf8');
const blocco = sw.match(/FILE_DA_CACHARE = \[([\s\S]*?)\];/)[1];
const inCache = new Set([...blocco.matchAll(/'([^']+)'/g)].map((m) => m[1]).filter((f) => f !== './'));

const presenti = elenca(radice);
const mancanti = presenti.filter((f) => !inCache.has(f));
const inesistenti = [...inCache].filter((f) => !existsSync(join(radice, f)));

if (mancanti.length) console.error('File NON in cache (aggiungili a sw.js):\n  ' + mancanti.join('\n  '));
if (inesistenti.length) console.error('Voci in sw.js che non esistono:\n  ' + inesistenti.join('\n  '));
if (mancanti.length || inesistenti.length) process.exit(1);
console.log(`OK: ${inCache.size} file in cache, tutti presenti.`);
