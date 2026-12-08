// Gioco 1 — La scacchiera: traverse, colonne, diagonali, case chiare e scure.
import { Scacchiera } from '../../shared/js/scacchiera.js';
import { coloreCasa } from '../../shared/js/pezzi.js';
import { istruzione } from '../../shared/js/ui.js';
import { suona } from '../../shared/js/audio.js';
import { avviaGioco } from '../../shared/js/gioco.js';
import { caricaLivelli } from '../../shared/js/livelli.js';
import { stelleDaErrori } from '../../shared/js/progressi.js';
import { caseDellaZona } from './zone.js';

const URL_STELLA = new URL('../../shared/img/icone/stella.svg', import.meta.url).href;
const ERRORI_PRIMA_DELL_AIUTO = 3;

let suTocco = null;
const sc = new Scacchiera(document.querySelector('#tavolo'), {
  mostraMosse: false,
  suTocco: (c) => { suTocco?.(c); return true; },
});

function gioca(liv) {
  return new Promise((fine) => {
    sc.posizione('8/8/8/8/8/8/8/8');
    sc.togliSegni();
    sc.togliOggetti();

    const zona = caseDellaZona(liv.zona);
    const colore = { chiare: 'chiara', scure: 'scura' }[liv.filtro];
    const bersagli = new Set(zona.filter((c) => !colore || coloreCasa(c) === colore));
    const trovati = new Set();
    let errori = 0;
    let aiuto = !!liv.aiuto;

    if (aiuto) sc.segna(zona, 'evidenziata');
    if (liv.segno) sc.aggiungiOggetto(liv.segno, `<img src="${URL_STELLA}" alt="stella">`, 'oggetto--fluttua');
    istruzione(liv.istruzione, { voce: liv.voce });

    suTocco = (c) => {
      if (trovati.has(c)) return;
      if (bersagli.has(c)) {
        trovati.add(c);
        sc.segna(c, 'giusta');
        suona('stella');
        if (trovati.size === bersagli.size) {
          suTocco = null;
          setTimeout(() => suona('giusto'), 250);
          setTimeout(() => fine(stelleDaErrori(errori)), 900);
        }
        return;
      }
      errori++;
      suona('errore');
      sc.segna(c, 'sbagliata');
      setTimeout(() => sc.elementoCasa(c)?.classList.remove('casa--sbagliata'), 500);
      if (!aiuto && errori >= ERRORI_PRIMA_DELL_AIUTO) {
        aiuto = true;
        sc.segna(zona, 'evidenziata');
        istruzione(liv.istruzione, { voce: 'Ti aiuto io: tocca le case blu!' });
      }
    };
  });
}

avviaGioco({
  id: 'scacchiera',
  titolo: 'La scacchiera',
  icona: '../../shared/img/icone/scacchiera.svg',
  livelli: await caricaLivelli(),
  gioca,
});
