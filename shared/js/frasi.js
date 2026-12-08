// ==========================================================
// Frasi "con i buchi" dette dalla voce (nomi dei pezzi, case, punti…).
//
// Stanno qui, e non nei giochi, perché tools/genera-voci.mjs le usa per
// elencare TUTTE le frasi possibili e registrarle con Amazon Polly.
// Le frasi fisse invece le trova da solo nei file dei giochi.
// Dopo aver cambiato una frase: npm run voci
// ==========================================================

import { nomeConArticolo, VALORI } from './pezzi.js';

// ---------- Identificativo di una frase (nome del file audio) ----------

export function normalizza(testo) {
  return String(testo).trim().replace(/\s+/g, ' ');
}

/** Hash cyrb53 del testo normalizzato, in base 36: è il nome del file mp3. */
export function idFrase(testo) {
  const s = normalizza(testo);
  let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const ch = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

/** "Questa è la casa e, quattro. Cerca bi, due!" → ["Questa è la casa e, quattro.", "Cerca bi, due!"] */
export function dividiFrasi(testo) {
  return (normalizza(testo).match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? []).map((f) => f.trim()).filter(Boolean);
}

// ---------- Pezzi ----------

export const PLURALI = { K: 're', Q: 'donne', R: 'torri', B: 'alfieri', N: 'cavalli', P: 'pedoni' };
export const FEMMINILI = new Set(['Q', 'R']);
export const PUNTI = (n) => (n === 1 ? '1 punto' : `${n} punti`);

export const toccaPezzo = (t) => `Tocca ${nomeConArticolo(t)}!`;
export const nonQuestoPezzo = (t, cercato) =>
  `No, ${FEMMINILI.has(t) ? 'questa' : 'questo'} è ${nomeConArticolo(t)}. Cerca ${nomeConArticolo(cercato)}!`;
export const duePezzi = (t) => `Due ${PLURALI[t]}!`;

// Quanto vale?
export const valoriDiversi = (t, altro) =>
  `${nomeConArticolo(t)} vale ${VALORI[t]}, ${nomeConArticolo(altro)} vale ${VALORI[altro]}!`;
export const sommaPunti = (gruppo) => gruppo.map((t) => VALORI[t]).join(' più ') + ` fa ${gruppo.reduce((s, t) => s + VALORI[t], 0)}!`;
export const catturaMigliore = (t) => `Sì! ${nomeConArticolo(t)} vale ${PUNTI(VALORI[t])}!`;
export const catturaPeggiore = (t) => `${nomeConArticolo(t)} vale solo ${PUNTI(VALORI[t])}. C'è di meglio!`;

// Mangia!
export const mangialiTutti = (t) => `I pezzi neri dormono. Mangiali tutti con ${nomeConArticolo(t)}!`;
export const eraDifeso = (t) => `Ops! ${nomeConArticolo(t)} era ${FEMMINILI.has(t) ? 'difesa' : 'difeso'}!`;

// Come si muove?
export const prendiStelle = (t) => `Prendi tutte le stelle con ${nomeConArticolo(t)}!`;

// Scacco!
export const daScacco = (t) => `Sì! ${nomeConArticolo(t)} dà scacco al re!`;
export const nonAttacca = (t) => `No, ${nomeConArticolo(t)} non attacca il re.`;

// ---------- Case (gioco "Dove si trova?") ----------

// Come si pronunciano le lettere ("e" sembrerebbe una congiunzione, "h" è muta…)
export const LETTERA_VOCE = { a: 'a', b: 'bi', c: 'ci', d: 'di', e: 'e', f: 'effe', g: 'gi', h: 'acca' };
export const NUMERO_VOCE = ['', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto'];
/** 'e4' → 'e, quattro' */
export const detto = (c) => `${LETTERA_VOCE[c[0]]}, ${NUMERO_VOCE[c[1]]}`;

export const toccaColonna = (l) => `Tocca una casa della colonna ${LETTERA_VOCE[l]}!`;
export const toccaTraversa = (n) => `Tocca una casa della traversa ${NUMERO_VOCE[n]}!`;
export const trovaCasa = (c) => `Trova la casa ${detto(c)}!`;
export const aiutoCasa = (c) => `Ti aiuto io: la casa ${detto(c)} è dove si incrociano le case blu!`;
/** Due frasi: vengono registrate separatamente (64 × 64 combinazioni). */
export const casaSbagliata = (toccata, cercata) => `Questa è la casa ${detto(toccata)}. Cerca ${detto(cercata)}!`;
export const altraCasa = (c) => `No, ${detto(c)} è un'altra casa. Guarda la lettera sotto e il numero a sinistra!`;

// ---------- Schermata "Chi gioca?" ----------

export const VOCI = ['Beatrice', 'Lorenzo'];
export const saluto = (voce, giocatore) =>
  `Ciao! Sono ${voce}. Sei ${giocatore === 'bimba' ? 'pronta' : 'pronto'} a giocare a scacchi?`;
