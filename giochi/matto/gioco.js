// Gioco 8 — Matto in 1: trova la mossa che dà scacco matto.
import { Scacchiera } from '../../shared/js/scacchiera.js';
import { schermataPresentazione } from '../../shared/js/ui.js';
import { avviaGioco } from '../../shared/js/gioco.js';
import { caricaLivelli } from '../../shared/js/livelli.js';
import { risolviPosizioni } from '../../shared/js/regole.js';

const immagine = (codice) => new URL(`../../shared/img/pezzi/${codice}.svg`, import.meta.url).href;
const sc = new Scacchiera(document.querySelector('#tavolo'));

async function gioca(liv) {
  sc.opz.interattiva = false;
  if (liv.intro) {
    await schermataPresentazione({
      immagine: immagine('bK'),
      testo: 'SCACCO MATTO!',
      voce: 'Scacco matto vuol dire: il re è sotto scacco e non può salvarsi in nessun modo. Chi fa scacco matto vince la partita!',
    });
  }
  return risolviPosizioni({
    sc,
    posizioni: liv.posizioni,
    aiuto: liv.aiuto ?? true,
    testi: (pos, i) => ({ testo: 'Fai SCACCO MATTO in una mossa!', voce: i === 0 ? 'Trova la mossa che fa scacco matto al re nero!' : 'Ancora uno!' }),
    accetta: (m) => (m.san.endsWith('#') ? true
      : m.san.endsWith('+') ? 'È scacco, ma il re può ancora salvarsi!'
      : 'Non è scacco matto. Prova ancora!'),
    suggerimento: (p) => p.moves({ verbose: true }).find((m) => m.san.endsWith('#')) ?? null,
  });
}

avviaGioco({
  id: 'matto',
  titolo: 'Matto in 1',
  icona: immagine('bQ'),
  livelli: await caricaLivelli(),
  gioca,
});
