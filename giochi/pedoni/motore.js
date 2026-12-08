// ==========================================================
// Battaglia dei pedoni: regole e avversario del computer.
// Vince chi porta per primo un pedone in fondo alla scacchiera,
// oppure chi mangia tutti i pedoni avversari. Se chi deve muovere
// non ha mosse, è pareggio. (Niente en passant per ora.)
// ==========================================================
import { caseRaggiungibili, colore, coordinate, avversario } from '../../shared/js/pezzi.js';

export function mosse(pezzi, col) {
  const elenco = [];
  for (const [da, codice] of pezzi) {
    if (colore(codice) !== col) continue;
    for (const m of caseRaggiungibili(da, pezzi)) elenco.push({ da, a: m.casa, cattura: m.cattura });
  }
  return elenco;
}

export function applica(pezzi, m) {
  const nuovo = new Map(pezzi);
  nuovo.set(m.a, nuovo.get(m.da));
  nuovo.delete(m.da);
  return nuovo;
}

/** 'w' | 'b' se qualcuno ha vinto, 'patta' se `turno` non può muovere, altrimenti null. */
export function esito(pezzi, turno) {
  let bianchi = 0, neri = 0;
  for (const [c, codice] of pezzi) {
    const { r } = coordinate(c);
    if (codice === 'wQ') return 'w'; // pedone già promosso
    if (codice === 'bQ') return 'b';
    if (codice === 'wP') { bianchi++; if (r === 7) return 'w'; }
    if (codice === 'bP') { neri++; if (r === 0) return 'b'; }
  }
  if (!bianchi) return 'b';
  if (!neri) return 'w';
  if (!mosse(pezzi, turno).length) return 'patta';
  return null;
}

/** Valutazione dal punto di vista di `col`: pedoni, avanzamento, pedoni passati. */
function valuta(pezzi, col) {
  let punti = 0;
  for (const [c, codice] of pezzi) {
    const mio = colore(codice) === col;
    const { c: f, r } = coordinate(c);
    const avanzamento = colore(codice) === 'w' ? r - 1 : 6 - r;
    let v = 100 + avanzamento * avanzamento * 4;
    // pedone passato: nessun pedone avversario davanti sulla stessa colonna o accanto
    const davanti = [...pezzi].some(([c2, k2]) => {
      if (colore(k2) === colore(codice)) return false;
      const p = coordinate(c2);
      return Math.abs(p.c - f) <= 1 && (colore(codice) === 'w' ? p.r > r : p.r < r);
    });
    if (!davanti) v += 20 + avanzamento * 15;
    punti += mio ? v : -v;
  }
  return punti;
}

function negamax(pezzi, turno, profondita, alfa, beta) {
  const e = esito(pezzi, turno);
  if (e === 'patta') return 0;
  if (e) return (e === turno ? 1 : -1) * (10000 + profondita);
  if (profondita === 0) return valuta(pezzi, turno);
  const lista = mosse(pezzi, turno).sort((x, y) => y.cattura - x.cattura);
  let migliore = -Infinity;
  for (const m of lista) {
    const v = -negamax(applica(pezzi, m), avversario(turno), profondita - 1, -beta, -alfa);
    if (v > migliore) migliore = v;
    if (v > alfa) alfa = v;
    if (alfa >= beta) break;
  }
  return migliore;
}

/**
 * Mossa del computer (nero).
 * forza 0: quasi a caso (ma promuove se può); 1–3: guarda avanti 1, 2, 4 mezze mosse.
 */
export function mossaComputer(pezzi, forza = 1) {
  const lista = mosse(pezzi, 'b');
  if (!lista.length) return null;
  const vincente = lista.find((m) => coordinate(m.a).r === 0);
  if (vincente) return vincente;
  if (forza === 0) {
    const catture = lista.filter((m) => m.cattura);
    const scelta = catture.length && Math.random() < 0.5 ? catture : lista;
    return scelta[Math.floor(Math.random() * scelta.length)];
  }
  const profondita = [0, 1, 2, 4][forza] ?? 2;
  let migliori = [], punteggio = -Infinity;
  for (const m of lista) {
    const v = -negamax(applica(pezzi, m), 'w', profondita - 1, -Infinity, Infinity);
    if (v > punteggio) { punteggio = v; migliori = [m]; }
    else if (v === punteggio) migliori.push(m);
  }
  return migliori[Math.floor(Math.random() * migliori.length)];
}
