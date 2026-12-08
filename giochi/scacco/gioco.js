// Gioco 7 — Scacco! Riconoscere lo scacco, darlo, e salvare il re.
import { Scacchiera } from '../../shared/js/scacchiera.js';
import { nomeConArticolo, tipo } from '../../shared/js/pezzi.js';
import { istruzione, schermataPresentazione } from '../../shared/js/ui.js';
import { suona, parla } from '../../shared/js/audio.js';
import { avviaGioco } from '../../shared/js/gioco.js';
import { caricaLivelli } from '../../shared/js/livelli.js';
import { stelleDaErrori } from '../../shared/js/progressi.js';
import { nuovaPartita, casaDelRe, segnaScacco, risolviPosizioni } from '../../shared/js/regole.js';

const immagine = (codice) => new URL(`../../shared/img/pezzi/${codice}.svg`, import.meta.url).href;
const attendi = (ms) => new Promise((ok) => setTimeout(ok, ms));

const INTRO = {
  scacco: { immagine: 'wK', testo: 'SCACCO! Il re è attaccato', voce: 'Quando un pezzo attacca il re, si dice scacco! Il re non può mai restare sotto scacco.' },
  'tre-modi': { immagine: 'wK', testo: 'Come si SALVA il re?', voce: 'Ci sono tre modi per salvare il re dallo scacco: scappare, mangiare il pezzo che attacca, oppure mettere un pezzo in mezzo.' },
};

const MODI = {
  scappa: {
    testo: 'Fai SCAPPARE il re!',
    voce: 'Il re è sotto scacco! Fallo scappare in una casa sicura.',
    selezionabile: (c, codice) => tipo(codice) === 'K',
    accetta: (m) => m.piece === 'k' || 'Fai scappare il re!',
  },
  mangia: {
    testo: 'MANGIA il pezzo che dà scacco!',
    voce: 'Salva il re mangiando il pezzo che lo attacca!',
    accetta: (m) => (m.captured ? true : 'Devi mangiare il pezzo che dà scacco!'),
  },
  copri: {
    testo: 'Metti un pezzo IN MEZZO!',
    voce: 'Salva il re mettendo un tuo pezzo in mezzo, tra il re e il nemico!',
    accetta: (m) => (m.piece === 'k' ? 'Non far scappare il re: metti un pezzo in mezzo!'
      : m.captured ? 'Non mangiare: metti un pezzo in mezzo!' : true),
  },
  qualsiasi: {
    testo: 'SALVA il re!',
    voce: 'Il re è sotto scacco! Salvalo come vuoi: scappa, mangia o metti un pezzo in mezzo.',
    accetta: () => true,
  },
};

const sc = new Scacchiera(document.querySelector('#tavolo'));

async function gioca(liv) {
  sc.opz.interattiva = false;
  if (liv.intro) {
    const i = INTRO[liv.intro];
    await schermataPresentazione({ immagine: immagine(i.immagine), testo: i.testo, voce: i.voce });
  }
  if (liv.tipo === 'riconosci') return riconosci(liv);
  if (liv.tipo === 'dai-scacco') {
    return risolviPosizioni({
      sc,
      posizioni: liv.posizioni,
      testi: (pos, i) => ({ testo: 'Dai SCACCO al re nero!', voce: i === 0 ? 'Muovi un pezzo bianco in modo che attacchi il re nero!' : 'Ancora scacco!' }),
      accetta: (m) => (/[+#]/.test(m.san) ? true : 'Non è scacco. Prova un\'altra mossa!'),
      suggerimento: (p) => p.moves({ verbose: true }).find((m) => /[+#]/.test(m.san)) ?? null,
    });
  }
  const modo = MODI[liv.modo];
  return risolviPosizioni({
    sc,
    posizioni: liv.posizioni,
    aiuto: liv.aiuto ?? true,
    testi: (pos, i) => ({ testo: modo.testo, voce: i === 0 ? modo.voce : 'Il re è di nuovo sotto scacco!' }),
    selezionabile: modo.selezionabile,
    accetta: modo.accetta,
    illegale: () => 'Il re è ancora sotto scacco!',
    suggerimento: (p) => p.moves({ verbose: true }).find((m) => modo.accetta(m) === true) ?? null,
  });
}

/** Tocca il pezzo nero che dà scacco al re bianco. */
function riconosci(liv) {
  return new Promise((fine) => {
    let i = 0, errori = 0, bloccato = false, partita, attaccante;
    sc.opz.puoSelezionare = () => false;

    function carica() {
      bloccato = false;
      const pos = liv.posizioni[i];
      partita = nuovaPartita(pos.fen);
      sc.posizione(pos.fen);
      sc.togliSegni();
      segnaScacco(sc, partita);
      attaccante = partita.attackers(casaDelRe(partita, 'w'), 'b')[0];
      istruzione('Chi dà SCACCO al re? Toccalo!', { voce: i === 0 ? 'Il re bianco è sotto scacco! Tocca il pezzo nero che lo attacca.' : 'E adesso, chi dà scacco?' });
      sc.opz.interattiva = true;
    }

    sc.opz.suTocco = (c) => {
      if (bloccato) return true;
      const codice = sc.pezzoIn(c);
      if (c === attaccante) {
        bloccato = true;
        sc.segna(c, 'giusta');
        suona('giusto');
        parla(`Sì! ${nomeConArticolo(tipo(codice))} dà scacco al re!`);
        setTimeout(() => (++i < liv.posizioni.length ? carica() : (sc.opz.suTocco = null, fine(stelleDaErrori(errori)))), 1800);
      } else if (codice && codice[0] === 'b') {
        errori++;
        suona('errore');
        sc.segna(c, 'sbagliata');
        setTimeout(() => sc.elementoCasa(c)?.classList.remove('casa--sbagliata'), 600);
        parla(`No, ${nomeConArticolo(tipo(codice))} non attacca il re.`);
      }
      return true;
    };

    carica();
  });
}

avviaGioco({
  id: 'scacco',
  titolo: 'Scacco!',
  icona: immagine('bK'),
  livelli: await caricaLivelli(),
  gioca,
});
