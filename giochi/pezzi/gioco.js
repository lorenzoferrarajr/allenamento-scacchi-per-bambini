// Gioco 2 — I pezzi: riconoscere e nominare i pezzi.
import { NOMI, nomeConArticolo, tipo } from '../../shared/js/pezzi.js';
import { istruzione, schermataPresentazione } from '../../shared/js/ui.js';
import { suona, parla } from '../../shared/js/audio.js';
import { scuoti } from '../../shared/js/feedback.js';
import { avviaGioco } from '../../shared/js/gioco.js';
import { caricaLivelli } from '../../shared/js/livelli.js';
import { stelleDaErrori } from '../../shared/js/progressi.js';

const area = document.querySelector('#tavolo');
const immagine = (codice) => new URL(`../../shared/img/pezzi/${codice}.svg`, import.meta.url).href;

const PRESENTAZIONI = {
  K: 'Questo è il re: è il pezzo più importante di tutti!',
  Q: 'Questa è la donna: è il pezzo più forte! Qualcuno la chiama regina.',
  R: 'Questa è la torre: sembra un castello!',
  B: "Questo è l'alfiere: ha un cappello a punta!",
  N: 'Questo è il cavallo: salta sopra gli altri pezzi!',
  P: 'Questo è il pedone: è piccolo, ma è coraggioso!',
};
const PLURALI = { K: 're', Q: 'donne', R: 'torri', B: 'alfieri', N: 'cavalli', P: 'pedoni' };
const FEMMINILI = new Set(['Q', 'R']);

const maiuscolo = (s) => s.toUpperCase();
const primaMaiuscola = (s) => s[0].toUpperCase() + s.slice(1);
const mescola = (lista) => {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
const attendi = (ms) => new Promise((ok) => setTimeout(ok, ms));

async function gioca(liv) {
  area.replaceChildren();
  for (const t of liv.nuovi ?? []) {
    await schermataPresentazione({ immagine: immagine('w' + t), testo: maiuscolo(nomeConArticolo(t)), voce: PRESENTAZIONI[t] });
  }
  if (liv.intro) {
    await schermataPresentazione({ immagine: immagine(liv.intro.immagine), testo: liv.intro.testo, voce: liv.intro.voce });
  }
  return liv.tipo === 'memory' ? memory(liv) : chiE(liv);
}

/** Sequenza di domande: tutti i pezzi compaiono, mai lo stesso due volte di fila. */
function sequenzaDomande(pezzi, turni) {
  const seq = [];
  while (seq.length < turni) {
    for (const p of mescola(pezzi)) {
      if (seq.length < turni && p !== seq[seq.length - 1]) seq.push(p);
    }
  }
  return seq;
}

function impostaGriglia(griglia, quante) {
  const colonne = quante <= 4 ? quante : quante <= 6 ? 3 : 4;
  griglia.style.setProperty('--colonne', colonne);
  griglia.style.setProperty('--righe', Math.ceil(quante / colonne));
}

// ---------- "Dov'è…?" ----------
function chiE(liv) {
  return new Promise((fine) => {
    const domande = sequenzaDomande(liv.pezzi, liv.turni);
    let turno = 0, errori = 0, bloccato = false;

    const zona = document.createElement('div');
    zona.className = 'zona-carte';
    const avanzamento = document.createElement('div');
    avanzamento.className = 'avanzamento';
    avanzamento.innerHTML = '<i></i>'.repeat(domande.length);
    const griglia = document.createElement('div');
    griglia.className = 'carte';
    impostaGriglia(griglia, liv.pezzi.length);
    zona.append(avanzamento, griglia);
    area.append(zona);

    function nuovoTurno() {
      bloccato = false;
      const bersaglio = domande[turno];
      griglia.replaceChildren(...mescola(liv.pezzi).map((codice, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'carta carta--entra';
        b.style.animationDelay = i * 60 + 'ms';
        b.dataset.codice = codice;
        b.innerHTML = `<img src="${immagine(codice)}" alt="">`;
        b.addEventListener('click', () => tocca(b, codice, bersaglio));
        return b;
      }));
      const nome = nomeConArticolo(tipo(bersaglio));
      istruzione(`Dov'è ${maiuscolo(nome)}?`, { voce: `Tocca ${nome}!` });
    }

    function tocca(carta, codice, bersaglio) {
      if (bloccato) return;
      if (codice === bersaglio) {
        bloccato = true;
        carta.classList.add('carta--giusta');
        suona('giusto');
        avanzamento.children[turno].classList.add('fatto');
        turno++;
        setTimeout(() => (turno < domande.length ? nuovoTurno() : fine(stelleDaErrori(errori))), 900);
      } else {
        errori++;
        suona('errore');
        scuoti(carta);
        const t = tipo(codice);
        parla(`No, ${FEMMINILI.has(t) ? 'questa' : 'questo'} è ${nomeConArticolo(t)}. Cerca ${nomeConArticolo(tipo(bersaglio))}!`);
      }
    }

    nuovoTurno();
  });
}

// ---------- Memory ----------
function memory(liv) {
  return new Promise((fine) => {
    const codici = mescola(liv.coppie.flatMap((t) => ['w' + t, 'b' + t]));
    let girate = [], trovate = 0, errori = 0, bloccato = false;

    const griglia = document.createElement('div');
    griglia.className = 'carte';
    impostaGriglia(griglia, codici.length);
    area.append(griglia);
    istruzione('Trova le COPPIE!', { voce: 'Gira due carte alla volta e trova i pezzi uguali!' });

    griglia.append(...codici.map((codice, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'carta carta--memory carta--entra';
      b.style.animationDelay = i * 50 + 'ms';
      b.innerHTML = `<span class="carta__interno">
        <span class="carta__faccia carta__dorso">?</span>
        <span class="carta__faccia carta__fronte"><img src="${immagine(codice)}" alt=""></span>
      </span>`;
      b.addEventListener('click', () => gira(b, codice));
      return b;
    }));

    async function gira(carta, codice) {
      if (bloccato || carta.classList.contains('carta--girata')) return;
      carta.classList.add('carta--girata');
      suona('tocco');
      parla(nomeConArticolo(tipo(codice)));
      girate.push({ carta, codice });
      if (girate.length < 2) return;

      const [a, b] = girate;
      girate = [];
      if (tipo(a.codice) === tipo(b.codice)) {
        a.carta.classList.add('carta--trovata');
        b.carta.classList.add('carta--trovata');
        trovate++;
        await attendi(500);
        suona('giusto');
        parla(`Due ${PLURALI[tipo(a.codice)]}!`);
        if (trovate === liv.coppie.length) {
          await attendi(1200);
          const n = liv.coppie.length;
          fine(errori <= n ? 3 : errori <= 2 * n ? 2 : 1);
        }
      } else {
        errori++;
        bloccato = true;
        await attendi(1100);
        a.carta.classList.remove('carta--girata');
        b.carta.classList.remove('carta--girata');
        bloccato = false;
      }
    }
  });
}

avviaGioco({
  id: 'pezzi',
  titolo: 'I pezzi',
  icona: immagine('wK'),
  livelli: await caricaLivelli(),
  gioca,
});
