// ==========================================================
// Pezzi e case: coordinate, FEN, movimenti su scacchiera "libera".
// "Libera" = nessuna regola di scacco: il re può andare in una casa attaccata,
// niente arrocco, en passant o promozione (arriveranno con rules.js).
//
// Convenzioni:
//   casa   → stringa algebrica 'a1'..'h8'
//   codice → colore + tipo, es. 'wN' (cavallo bianco), 'bP' (pedone nero)
//   pezzi  → Map casa → codice
// ==========================================================

export const COLONNE = 'abcdefgh';

export const NOMI = { K: 're', Q: 'donna', R: 'torre', B: 'alfiere', N: 'cavallo', P: 'pedone' };
const ARTICOLI = { K: 'il', Q: 'la', R: 'la', B: "l'", N: 'il', P: 'il' };

/** 'il cavallo', "l'alfiere", 'la torre'… */
export function nomeConArticolo(tipo) {
  const art = ARTICOLI[tipo];
  return art.endsWith("'") ? art + NOMI[tipo] : `${art} ${NOMI[tipo]}`;
}

export const colore = (codice) => codice[0];
export const tipo = (codice) => codice[1];
export const avversario = (col) => (col === 'w' ? 'b' : 'w');

/** colonna 0–7, traversa 0–7 → 'a1'. Restituisce null fuori dalla scacchiera. */
export function casa(c, r) {
  if (c < 0 || c > 7 || r < 0 || r > 7) return null;
  return COLONNE[c] + (r + 1);
}

/** 'e4' → { c: 4, r: 3 } */
export function coordinate(nome) {
  return { c: COLONNE.indexOf(nome[0]), r: Number(nome[1]) - 1 };
}

export function tutteLeCase() {
  const elenco = [];
  for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) elenco.push(casa(c, r));
  return elenco;
}

/** a1 è scura, h1 è chiara. */
export function coloreCasa(nome) {
  const { c, r } = coordinate(nome);
  return (c + r) % 2 === 0 ? 'scura' : 'chiara';
}

export const POSIZIONE_INIZIALE = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';

/** Legge la parte "posizione" di una FEN (il resto viene ignorato). */
export function leggiFen(fen) {
  const pezzi = new Map();
  const righe = fen.trim().split(/\s+/)[0].split('/');
  if (righe.length !== 8) throw new Error('FEN non valida: ' + fen);
  righe.forEach((riga, i) => {
    const r = 7 - i;
    let c = 0;
    for (const ch of riga) {
      if (/\d/.test(ch)) { c += Number(ch); continue; }
      const col = ch === ch.toUpperCase() ? 'w' : 'b';
      pezzi.set(casa(c, r), col + ch.toUpperCase());
      c++;
    }
  });
  return pezzi;
}

export function scriviFen(pezzi) {
  const righe = [];
  for (let r = 7; r >= 0; r--) {
    let riga = '', vuote = 0;
    for (let c = 0; c < 8; c++) {
      const codice = pezzi.get(casa(c, r));
      if (!codice) { vuote++; continue; }
      if (vuote) { riga += vuote; vuote = 0; }
      riga += colore(codice) === 'w' ? tipo(codice) : tipo(codice).toLowerCase();
    }
    righe.push(riga + (vuote || ''));
  }
  return righe.join('/');
}

const DIREZIONI = {
  R: [[1, 0], [-1, 0], [0, 1], [0, -1]],
  B: [[1, 1], [1, -1], [-1, 1], [-1, -1]],
};
DIREZIONI.Q = [...DIREZIONI.R, ...DIREZIONI.B];
const SALTI = {
  N: [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]],
  K: DIREZIONI.Q,
};

/**
 * Case in cui il pezzo su `da` può andare.
 * @returns {{casa: string, cattura: boolean}[]}
 */
export function caseRaggiungibili(da, pezzi) {
  const codice = pezzi.get(da);
  if (!codice) return [];
  const col = colore(codice), t = tipo(codice);
  const { c, r } = coordinate(da);
  const risultato = [];
  const prova = (dest) => {
    if (!dest) return false;
    const occupante = pezzi.get(dest);
    if (!occupante) { risultato.push({ casa: dest, cattura: false }); return true; }
    if (colore(occupante) !== col) risultato.push({ casa: dest, cattura: true });
    return false; // bloccato
  };

  if (t === 'P') {
    const avanti = col === 'w' ? 1 : -1;
    const partenza = col === 'w' ? 1 : 6;
    const uno = casa(c, r + avanti);
    if (uno && !pezzi.has(uno)) {
      risultato.push({ casa: uno, cattura: false });
      const due = casa(c, r + 2 * avanti);
      if (r === partenza && due && !pezzi.has(due)) risultato.push({ casa: due, cattura: false });
    }
    for (const dc of [-1, 1]) {
      const diag = casa(c + dc, r + avanti);
      if (diag && pezzi.has(diag) && colore(pezzi.get(diag)) !== col) risultato.push({ casa: diag, cattura: true });
    }
  } else if (SALTI[t]) {
    for (const [dc, dr] of SALTI[t]) prova(casa(c + dc, r + dr));
  } else {
    for (const [dc, dr] of DIREZIONI[t]) {
      for (let k = 1; prova(casa(c + dc * k, r + dr * k)); k++);
    }
  }
  return risultato;
}

/** Case controllate (attaccate) dal pezzo su `da`. Per il pedone sono le diagonali in avanti. */
export function caseAttaccate(da, pezzi) {
  const codice = pezzi.get(da);
  if (!codice) return [];
  if (tipo(codice) !== 'P') {
    // Come le mosse, ma conta anche le case occupate da pezzi dello stesso colore (li "difende").
    const col = colore(codice);
    const finto = new Map(pezzi);
    for (const [k, v] of pezzi) if (k !== da && colore(v) === col) finto.set(k, avversario(col) + tipo(v));
    return caseRaggiungibili(da, finto).map((m) => m.casa);
  }
  const { c, r } = coordinate(da);
  const avanti = colore(codice) === 'w' ? 1 : -1;
  return [casa(c - 1, r + avanti), casa(c + 1, r + avanti)].filter(Boolean);
}

/** Case dei pezzi del colore `daColore` che attaccano (o difendono) la casa. */
export function attaccanti(nomeCasa, daColore, pezzi) {
  const elenco = [];
  for (const [da, codice] of pezzi) {
    if (colore(codice) === daColore && caseAttaccate(da, pezzi).includes(nomeCasa)) elenco.push(da);
  }
  return elenco;
}

/** La casa è attaccata da almeno un pezzo del colore `daColore`? */
export function eAttaccata(nomeCasa, daColore, pezzi) {
  return attaccanti(nomeCasa, daColore, pezzi).length > 0;
}

/** Valore dei pezzi in punti (il re non ha prezzo). */
export const VALORI = { P: 1, N: 3, B: 3, R: 5, Q: 9 };
