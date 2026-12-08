// Gioco 5 — Battaglia dei pedoni contro il computer.
import { Scacchiera } from '../../shared/js/scacchiera.js';
import { coordinate } from '../../shared/js/pezzi.js';
import { istruzione, mostraTesto, schermataPresentazione } from '../../shared/js/ui.js';
import { suona, parla } from '../../shared/js/audio.js';
import { avviaGioco } from '../../shared/js/gioco.js';
import { caricaLivelli } from '../../shared/js/livelli.js';
import { esito, mossaComputer } from './motore.js';

const immagine = (codice) => new URL(`../../shared/img/pezzi/${codice}.svg`, import.meta.url).href;
const attendi = (ms) => new Promise((ok) => setTimeout(ok, ms));

let suDopoMossa = null;
const sc = new Scacchiera(document.querySelector('#tavolo'), {
  colori: ['w'],
  dopoMossa: (m) => suDopoMossa?.(m),
  suRifiuto: () => suona('errore'),
});

const contaBianchi = () => [...sc.mappa().values()].filter((c) => c === 'wP').length;

/** Il pedone arrivato in fondo diventa una donna (festa!). */
function promuovi(casa, codice) {
  sc.togli(casa, { animazione: false });
  sc.metti(casa, codice);
  sc.segna(casa, 'giusta');
}

async function gioca(liv) {
  sc.opz.interattiva = false;
  if (liv.intro) {
    await schermataPresentazione({
      immagine: immagine('wP'),
      testo: 'Porta un pedone IN FONDO!',
      voce: 'Battaglia dei pedoni! Vince chi porta per primo un pedone fino in fondo alla scacchiera, oppure chi mangia tutti i pedoni dell\'altro. Ricorda: il pedone mangia in diagonale!',
    });
  }
  sc.posizione(liv.fen);
  sc.togliSegni();
  const iniziali = contaBianchi();
  istruzione('Tocca a TE!', { voce: liv.intro ? 'Tu hai i pedoni bianchi. Tocca a te!' : 'Tocca a te!' });
  sc.opz.interattiva = true;

  return new Promise((fine) => {
    const termina = async (risultato) => {
      sc.opz.interattiva = false;
      suDopoMossa = null;
      await attendi(1200);
      if (risultato === 'w') {
        const persi = iniziali - contaBianchi();
        fine({ stelle: persi <= iniziali / 4 ? 3 : persi <= iniziali / 2 ? 2 : 1, testo: 'Hai vinto!' });
      } else if (risultato === 'b') {
        fine({ stelle: 0, testo: 'Ha vinto il computer. Riprova!' });
      } else {
        fine({ stelle: 0, testo: 'Pareggio! Riprova!' });
      }
    };

    suDopoMossa = async (m) => {
      sc.togliSegni('ultima');
      sc.segna([m.da, m.a], 'ultima');
      suona(m.cattura ? 'cattura' : 'mossa');
      if (coordinate(m.a).r === 7) { promuovi(m.a, 'wQ'); suona('vittoria'); }
      let e = esito(sc.mappa(), 'b');
      if (e) return termina(e);

      // turno del computer
      sc.opz.interattiva = false;
      mostraTesto('Tocca al computer…');
      await attendi(700);
      const risposta = mossaComputer(sc.mappa(), liv.forza);
      await sc.muovi(risposta.da, risposta.a);
      sc.togliSegni('ultima');
      sc.segna([risposta.da, risposta.a], 'ultima');
      suona(risposta.cattura ? 'cattura' : 'mossa');
      if (coordinate(risposta.a).r === 0) promuovi(risposta.a, 'bQ');
      e = esito(sc.mappa(), 'w');
      if (e) {
        if (e === 'b') parla('Oh no!');
        return termina(e);
      }
      mostraTesto('Tocca a TE!');
      sc.opz.interattiva = true;
    };
  });
}

avviaGioco({
  id: 'pedoni',
  titolo: 'Battaglia dei pedoni',
  icona: immagine('wP'),
  livelli: await caricaLivelli(),
  gioca,
});
