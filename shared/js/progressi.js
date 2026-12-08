// ==========================================================
// Progressi salvati sul tablet (localStorage).
// Struttura: { giochi: { <idGioco>: { livelli: { <n>: stelle } } } }
// I livelli sono numerati da 0.
// ==========================================================

const CHIAVE = 'scacchi:progressi';

function leggi() {
  try {
    return JSON.parse(localStorage.getItem(CHIAVE)) ?? { giochi: {} };
  } catch {
    return { giochi: {} };
  }
}

function salva(dati) {
  try { localStorage.setItem(CHIAVE, JSON.stringify(dati)); } catch { /* spazio pieno o storage disattivato */ }
}

/** Stelle ottenute in un livello (0 se mai completato). */
export function stelleLivello(gioco, livello) {
  return leggi().giochi[gioco]?.livelli?.[livello] ?? 0;
}

/** Registra il risultato: tiene il migliore. */
export function salvaLivello(gioco, livello, stelle) {
  const dati = leggi();
  const g = (dati.giochi[gioco] ??= { livelli: {} });
  g.livelli[livello] = Math.max(g.livelli[livello] ?? 0, stelle);
  salva(dati);
}

/** Il primo livello è sempre aperto; gli altri quando il precedente è completato. */
export function livelloSbloccato(gioco, livello) {
  return livello === 0 || stelleLivello(gioco, livello - 1) > 0;
}

/** Il primo livello non ancora completato (per riprendere da lì). */
export function prossimoLivello(gioco, totaleLivelli) {
  for (let i = 0; i < totaleLivelli; i++) if (stelleLivello(gioco, i) === 0) return i;
  return 0;
}

export function totaleStelle(gioco) {
  return Object.values(leggi().giochi[gioco]?.livelli ?? {}).reduce((a, b) => a + b, 0);
}

/** Stelle da numero di errori: 0 → 3 stelle, fino a `perDue` → 2, altrimenti 1. */
export function stelleDaErrori(errori, perDue = 2) {
  return errori === 0 ? 3 : errori <= perDue ? 2 : 1;
}

export function azzeraProgressi(gioco) {
  const dati = leggi();
  if (gioco) delete dati.giochi[gioco]; else dati.giochi = {};
  salva(dati);
}
