// Gioco 9 — Mosse speciali: arrocco, promozione, en passant.
import { Scacchiera } from '../../shared/js/scacchiera.js';
import { tipo } from '../../shared/js/pezzi.js';
import { istruzione, schermataPresentazione } from '../../shared/js/ui.js';
import { suona } from '../../shared/js/audio.js';
import { avviaGioco } from '../../shared/js/gioco.js';
import { caricaLivelli } from '../../shared/js/livelli.js';
import { stelleDaErrori } from '../../shared/js/progressi.js';
import { nuovaPartita, completaMossa, risolviPosizioni } from '../../shared/js/regole.js';

const immagine = (codice) => new URL(`../../shared/img/pezzi/${codice}.svg`, import.meta.url).href;
const attendi = (ms) => new Promise((ok) => setTimeout(ok, ms));
const arrocco = (m) => m.flags.includes('k') || m.flags.includes('q');

const INTRO = {
  arrocco: { immagine: 'wK', testo: "L'ARROCCO", voce: "L'arrocco è una mossa speciale: il re fa due passi verso la torre, e la torre salta dall'altra parte del re. Così il re è al sicuro!" },
  'arrocco-regole': { immagine: 'wR', testo: 'Quando si può ARROCCARE?', voce: "Si può arroccare solo se il re e la torre non si sono mai mossi, se in mezzo non c'è nessun pezzo, e se il re non passa su una casa attaccata." },
  promozione: { immagine: 'wQ', testo: 'La PROMOZIONE', voce: 'Quando un pedone arriva in fondo alla scacchiera, si trasforma! Di solito diventa una donna, il pezzo più forte.' },
  'en-passant': { immagine: 'wP', testo: 'EN PASSANT', voce: 'Se un pedone nemico fa due passi e arriva proprio accanto al tuo pedone, puoi mangiarlo come se avesse fatto un passo solo. Ma solo subito!' },
};

const LIVELLI = {
  'arrocco-corto': {
    testi: (pos, i) => ({ testo: "Fai l'ARROCCO CORTO!", voce: i === 0 ? 'Tocca il re e fallo andare di due case verso la torre vicina!' : "Ancora l'arrocco corto!" }),
    selezionabile: (c, codice) => tipo(codice) === 'K',
    accetta: (m) => (m.flags.includes('k') ? true : 'Il re deve fare due passi verso la torre!'),
  },
  'arrocco-lungo': {
    testi: (pos, i) => ({ testo: "Fai l'ARROCCO LUNGO!", voce: i === 0 ? "Adesso arrocca dalla parte della torre lontana: il re fa due passi verso di lei!" : "Ancora l'arrocco lungo!" }),
    selezionabile: (c, codice) => tipo(codice) === 'K',
    accetta: (m) => (m.flags.includes('q') ? true : 'Il re deve fare due passi verso la torre lontana!'),
  },
  'arrocco-quale': {
    testi: (pos, i) => ({ testo: "Quale ARROCCO si può fare?", voce: i === 0 ? "Da una parte non si può arroccare. Trova l'arrocco giusto!" : 'E qui?' }),
    selezionabile: (c, codice) => tipo(codice) === 'K',
    accetta: (m) => (arrocco(m) ? true : 'Fai un arrocco!'),
    illegale: () => 'Da quella parte non si può arroccare!',
  },
  'en-passant': {
    testi: (pos, i) => ({ testo: 'Mangia EN PASSANT!', voce: i === 0 ? 'Il pedone nero ha fatto due passi! Mangialo en passant, andando dietro di lui.' : 'Di nuovo! Mangialo en passant!' }),
    selezionabile: (c, codice) => tipo(codice) === 'P',
    accetta: (m) => (m.flags.includes('e') ? true : 'Mangia il pedone nero andando dietro di lui!'),
  },
};

const sc = new Scacchiera(document.querySelector('#tavolo'));

async function gioca(liv) {
  sc.opz.interattiva = false;
  if (liv.intro) {
    const i = INTRO[liv.intro];
    await schermataPresentazione({ immagine: immagine(i.immagine), testo: i.testo, voce: i.voce });
  }
  if (liv.tipo === 'promozione') return promozione(liv);
  const l = LIVELLI[liv.tipo];
  return risolviPosizioni({
    sc,
    posizioni: liv.posizioni,
    testi: l.testi,
    selezionabile: l.selezionabile,
    accetta: l.accetta,
    illegale: l.illegale,
    suggerimento: (p) => p.moves({ verbose: true }).find((m) => l.accetta(m) === true) ?? null,
  });
}

/** Porta il pedone in fondo (anche con più mosse, il nero sta fermo). */
function promozione(liv) {
  return new Promise((fine) => {
    let i = 0, errori = 0, partita, inCorso;
    sc.opz.mostraMosse = true;
    sc.opz.suTocco = null;
    sc.opz.puoSelezionare = (c, codice) => tipo(codice) === 'P' && codice[0] === 'w';
    sc.opz.mossePossibili = (da) => partita.moves({ square: da, verbose: true }).map((m) => m.to);
    sc.opz.suRifiuto = (m, s, { valida }) => { if (!valida) { errori++; suona('errore'); } };
    sc.opz.suMossa = (mossa) => {
      inCorso = partita.move({ from: mossa.da, to: mossa.a, promotion: 'q' });
      // il nero "passa": rimetto il turno al bianco
      const fen = partita.fen().split(' ');
      fen[1] = 'w';
      fen[3] = '-';
      partita.load(fen.join(' '));
      return true;
    };
    sc.opz.dopoMossa = async () => {
      sc.togliSegni('ultima');
      sc.segna([inCorso.from, inCorso.to], 'ultima');
      if (!inCorso.promotion) { suona(inCorso.captured ? 'cattura' : 'mossa'); return; }
      sc.opz.interattiva = false;
      await completaMossa(sc, inCorso);
      sc.segna(inCorso.to, 'giusta');
      suona('vittoria');
      istruzione('Il pedone è diventato una DONNA!');
      await attendi(2200);
      if (++i < liv.posizioni.length) carica();
      else fine(stelleDaErrori(errori));
    };
    function carica() {
      const pos = liv.posizioni[i];
      partita = nuovaPartita(pos.fen);
      sc.posizione(pos.fen);
      sc.togliSegni();
      istruzione('Porta il pedone IN FONDO!', { voce: i === 0 ? 'Porta il pedone fino in fondo alla scacchiera!' : pos.mosse ? 'Questo pedone è lontano: portalo in fondo un passo alla volta!' : 'Ancora!' });
      sc.opz.interattiva = true;
    }
    carica();
  });
}

avviaGioco({
  id: 'mosse-speciali',
  titolo: 'Mosse speciali',
  icona: immagine('wR'),
  livelli: await caricaLivelli(),
  gioca,
});
