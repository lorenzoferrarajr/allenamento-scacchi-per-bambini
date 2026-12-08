// ==========================================================
// Regole complete degli scacchi (chess.js) collegate alla scacchiera:
// mosse legali, scacco, matto, arrocco, en passant, promozione.
//
// La logica di gioco tiene una "partita" chess.js; la Scacchiera mostra.
// Dopo che la scacchiera ha animato il pezzo principale, completaMossa()
// sistema il resto (torre dell'arrocco, pedone preso en passant, promozione).
// ==========================================================

import { Chess } from '../vendor/chess.js';
import { suona, parla } from './audio.js';
import { istruzione } from './ui.js';
import { stelleDaErrori } from './progressi.js';

const attendi = (ms) => new Promise((ok) => setTimeout(ok, ms));

export function nuovaPartita(fen) {
  return new Chess(fen);
}

/** 'd7d5' oppure 'e7e8q' → { from, to, promotion } */
export function daLan(lan) {
  return { from: lan.slice(0, 2), to: lan.slice(2, 4), promotion: lan[4] };
}

export function casaDelRe(partita, colore) {
  for (const riga of partita.board()) for (const p of riga) if (p && p.type === 'k' && p.color === colore) return p.square;
  return null;
}

/** Colora di rosso il re di chi deve muovere, se è sotto scacco. */
export function segnaScacco(sc, partita) {
  sc.togliSegni('scacco');
  if (partita.inCheck()) sc.segna(casaDelRe(partita, partita.turn()), 'scacco');
}

/** Dopo l'animazione del pezzo principale: torre dell'arrocco, en passant, promozione. */
export async function completaMossa(sc, m) {
  if (m.flags.includes('k') || m.flags.includes('q')) {
    const r = m.color === 'w' ? '1' : '8';
    const [da, a] = m.flags.includes('k') ? ['h' + r, 'f' + r] : ['a' + r, 'd' + r];
    await sc.muovi(da, a);
  }
  if (m.flags.includes('e')) sc.togli(m.to[0] + m.from[1]);
  if (m.promotion) {
    sc.togli(m.to, { animazione: false });
    sc.metti(m.to, m.color + m.promotion.toUpperCase());
  }
}

/** Gioca una mossa (del computer o di una dimostrazione) sulla partita e sulla scacchiera. */
export async function giocaMossa(sc, partita, mossa) {
  const m = partita.move(typeof mossa === 'string' ? daLan(mossa) : mossa);
  await sc.muovi(m.from, m.to);
  await completaMossa(sc, m);
  return m;
}

/**
 * Serie di posizioni "trova la mossa giusta" con le regole complete.
 *
 * @param {object} o
 * @param {Scacchiera} o.sc
 * @param {{fen: string, prima?: string}[]} o.posizioni  prima: mossa giocata in automatico all'inizio (es. 'd7d5')
 * @param {(pos, i) => {testo: string, voce?: string}} o.testi  istruzione per ogni posizione
 * @param {(m, partita, pos) => true | string} o.accetta  true = giusta; stringa = frase gentile da dire (mossa rifiutata)
 * @param {(casa, codice, partita, pos) => boolean} [o.selezionabile]  quali pezzi si possono toccare
 * @param {(partita, pos) => {from: string} | null} [o.suggerimento]  aiuto dopo 2 errori sulla stessa posizione
 * @param {(partita) => string} [o.illegale]  frase per le mosse non permesse dalle regole
 * @param {boolean} [o.aiuto=true]  mostra le mosse possibili
 * @returns {Promise<number>} stelle
 */
export function risolviPosizioni({ sc, posizioni, testi, accetta, selezionabile, suggerimento, illegale, aiuto = true, perDue = 2 }) {
  return new Promise((fine) => {
    let i = 0, errori = 0, erroriQui = 0, partita = null, inCorso = null;

    function sbaglio(frase) {
      errori++;
      erroriQui++;
      suona('errore');
      if (frase) parla(frase);
      if (erroriQui >= 2 && suggerimento) {
        const s = suggerimento(partita, posizioni[i]);
        if (s) setTimeout(() => { sc.seleziona(s.from); sc.segna(s.from, 'evidenziata'); }, 500);
      }
    }

    sc.opz.mostraMosse = aiuto;
    sc.opz.suTocco = null;
    sc.opz.mossePossibili = (da) => partita.moves({ square: da, verbose: true }).map((m) => m.to);
    sc.opz.puoSelezionare = (c, codice) =>
      codice[0] === partita.turn() && (!selezionabile || selezionabile(c, codice, partita, posizioni[i]));
    sc.opz.suMossa = (mossa) => {
      const m = partita.moves({ verbose: true })
        .find((x) => x.from === mossa.da && x.to === mossa.a && (!x.promotion || x.promotion === 'q'));
      if (!m) return false;
      const esito = accetta(m, partita, posizioni[i]);
      if (esito !== true) { sbaglio(esito); return false; }
      inCorso = partita.move({ from: m.from, to: m.to, promotion: m.promotion });
      return true;
    };
    sc.opz.suRifiuto = (mossa, s, { valida }) => { if (!valida) sbaglio(illegale?.(partita)); };
    sc.opz.dopoMossa = async () => {
      sc.opz.interattiva = false;
      const m = inCorso;
      await completaMossa(sc, m);
      sc.togliSegni();
      sc.segna([m.from, m.to], 'ultima');
      sc.segna(m.to, 'giusta');
      segnaScacco(sc, partita);
      suona(m.captured ? 'cattura' : 'mossa');
      await attendi(250);
      suona('giusto');
      await attendi(1400);
      if (++i < posizioni.length) carica();
      else fine(stelleDaErrori(errori, perDue));
    };

    async function carica() {
      const pos = posizioni[i];
      erroriQui = 0;
      partita = new Chess(pos.fen);
      sc.opz.interattiva = false;
      sc.posizione(pos.fen);
      sc.togliSegni();
      const { testo, voce } = testi(pos, i);
      if (pos.prima) {
        await attendi(800);
        const m = await giocaMossa(sc, partita, pos.prima);
        sc.segna([m.from, m.to], 'ultima');
        suona('mossa');
      }
      segnaScacco(sc, partita);
      istruzione(testo, { voce });
      sc.opz.interattiva = true;
    }

    carica();
  });
}
