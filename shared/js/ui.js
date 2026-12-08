// ==========================================================
// Elementi di interfaccia comuni a tutti i giochi:
// barra in alto (menu, istruzione, riascolta), schermata iniziale,
// schermata di vittoria.
// ==========================================================

import { sbloccaAudio, parla, suona, zitto } from './audio.js';
import { coriandoli } from './feedback.js';
import { registraServiceWorker } from './pwa.js';
import { stelleLivello, livelloSbloccato, prossimoLivello } from './progressi.js';

const URL_MENU = new URL('../../', import.meta.url).href;
const URL_STELLA = new URL('../img/icone/stella.svg', import.meta.url).href;

let fumetto = null;
let etichettaLivello = null;
let ultimaVoce = null;

/** Crea la barra in alto. Va chiamata una volta per pagina. */
export function creaBarra() {
  registraServiceWorker();
  const barra = document.createElement('header');
  barra.className = 'barra';
  barra.innerHTML = `
    <a class="pulsante pulsante--tondo" href="${URL_MENU}" aria-label="Torna al menu">🏠</a>
    <span class="barra__livello" hidden></span>
    <div class="fumetto" aria-live="polite"></div>
    <button class="pulsante pulsante--tondo" type="button" aria-label="Ascolta di nuovo">🔊</button>
  `;
  fumetto = barra.querySelector('.fumetto');
  etichettaLivello = barra.querySelector('.barra__livello');
  barra.querySelector('a').addEventListener('click', () => zitto());
  barra.querySelector('button').addEventListener('click', () => {
    if (ultimaVoce) parla(ultimaVoce.testo, ultimaVoce);
  });
  document.body.prepend(barra);
  return barra;
}

/** Mostra il numero del livello nella barra (n parte da 0). */
export function numeroLivello(n) {
  if (!etichettaLivello) return;
  etichettaLivello.textContent = n + 1;
  etichettaLivello.hidden = false;
}

/**
 * Mostra un'istruzione nel fumetto e la legge ad alta voce.
 * @param {string} testo  testo breve mostrato
 * @param {{voce?: string, file?: string}} opzioni  voce: testo letto (se diverso), file: registrazione
 */
export function istruzione(testo, { voce = testo, file } = {}) {
  if (fumetto) {
    fumetto.textContent = testo;
    fumetto.classList.remove('fumetto--nuovo');
    void fumetto.offsetWidth;
    fumetto.classList.add('fumetto--nuovo');
  }
  ultimaVoce = { testo: voce, file };
  parla(voce, { file });
}

/** Cambia il testo del fumetto senza leggerlo (es. "Tocca a te!"). */
export function mostraTesto(testo) {
  if (fumetto) fumetto.textContent = testo;
}

function sovrapposizione(html) {
  const el = document.createElement('div');
  el.className = 'sovrapposizione';
  el.innerHTML = `<div class="finestra">${html}</div>`;
  document.body.append(el);
  return el;
}

/**
 * Schermata "Tocca per iniziare": serve anche a sbloccare l'audio su iPad.
 * @returns {Promise<void>} si risolve al tocco
 */
export function schermataInizio({ titolo, icona }) {
  const el = sovrapposizione(`
    ${icona ? `<img class="finestra__icona" src="${icona}" alt="">` : ''}
    <h1 class="finestra__titolo">${titolo}</h1>
    <button class="pulsante pulsante--grande pulsante--verde" type="button" aria-label="Inizia">▶</button>
  `);
  return new Promise((ok) => {
    el.querySelector('button').addEventListener('click', () => {
      sbloccaAudio();
      suona('tocco');
      el.remove();
      ok();
    }, { once: true });
  });
}

/**
 * Schermata di vittoria con 1–3 stelle.
 * @returns {Promise<'ancora'|'avanti'>}
 */
export function schermataVittoria({ stelle = 3, testo = 'Fantastico!', avanti = true } = {}) {
  suona('vittoria');
  coriandoli();
  parla(testo);
  const icone = [1, 2, 3].map((n) =>
    `<img class="stella-vittoria ${n <= stelle ? '' : 'stella-vittoria--spenta'}" src="${URL_STELLA}" alt="">`
  ).join('');
  const el = sovrapposizione(`
    <div class="stelle-vittoria" aria-label="${stelle} stelle su 3">${icone}</div>
    <h1 class="finestra__titolo">${testo}</h1>
    <div class="finestra__pulsanti">
      <button class="pulsante pulsante--grande" type="button" data-scelta="ancora" aria-label="Gioca ancora">↻</button>
      ${avanti ? '<button class="pulsante pulsante--grande pulsante--verde" type="button" data-scelta="avanti" aria-label="Avanti">▶</button>' : ''}
    </div>
  `);
  return new Promise((ok) => {
    el.querySelectorAll('button').forEach((b) => b.addEventListener('click', () => {
      suona('tocco');
      el.remove();
      ok(b.dataset.scelta);
    }, { once: true }));
  });
}

/**
 * Scelta del livello: bolle numerate con le stelle ottenute.
 * Il primo tocco sblocca anche l'audio (come schermataInizio).
 * @returns {Promise<number>} indice del livello scelto (da 0)
 */
export function schermataLivelli({ titolo, icona, gioco, totale }) {
  const prossimo = prossimoLivello(gioco, totale);
  const bolle = Array.from({ length: totale }, (_, i) => {
    const aperto = livelloSbloccato(gioco, i);
    const stelle = stelleLivello(gioco, i);
    const segni = '<span class="piena">★</span>'.repeat(stelle) + '<span>★</span>'.repeat(3 - stelle);
    return `<button class="bolla-livello${i === prossimo ? ' bolla-livello--prossimo' : ''}" type="button" data-n="${i}" ${aperto ? '' : 'disabled'}
      aria-label="Livello ${i + 1}${aperto ? '' : ', chiuso'}">
      <span class="bolla-livello__numero">${aperto ? i + 1 : '🔒'}</span>
      <span class="bolla-livello__stelle">${segni}</span>
    </button>`;
  }).join('');
  const el = sovrapposizione(`
    <div class="finestra__intestazione">
      <a class="pulsante pulsante--tondo finestra__casa" href="${URL_MENU}" aria-label="Torna al menu">🏠</a>
      ${icona ? `<img class="finestra__icona finestra__icona--piccola" src="${icona}" alt="">` : ''}
      <h1 class="finestra__titolo">${titolo}</h1>
    </div>
    <div class="griglia-livelli">${bolle}</div>
  `);
  el.querySelector('.finestra').classList.add('finestra--livelli');
  el.querySelector('.bolla-livello--prossimo')?.scrollIntoView({ block: 'center' });
  el.querySelector('.finestra__casa').addEventListener('click', () => zitto());
  return new Promise((ok) => {
    el.querySelectorAll('.bolla-livello:not([disabled])').forEach((b) => b.addEventListener('click', () => {
      sbloccaAudio();
      suona('tocco');
      el.remove();
      ok(Number(b.dataset.n));
    }));
  });
}

/**
 * Presenta qualcosa di nuovo (un pezzo, una regola) con immagine grande e voce.
 * @returns {Promise<void>} al tocco di ▶
 */
export function schermataPresentazione({ immagine, testo, voce = testo }) {
  const el = sovrapposizione(`
    ${immagine ? `<img class="finestra__immagine" src="${immagine}" alt="">` : ''}
    <h1 class="finestra__titolo">${testo}</h1>
    <div class="finestra__pulsanti">
      <button class="pulsante pulsante--grande" type="button" data-azione="ascolta" aria-label="Ascolta di nuovo">🔊</button>
      <button class="pulsante pulsante--grande pulsante--verde" type="button" data-azione="avanti" aria-label="Avanti">▶</button>
    </div>
  `);
  parla(voce);
  el.querySelector('[data-azione=ascolta]').addEventListener('click', () => parla(voce));
  return new Promise((ok) => {
    el.querySelector('[data-azione=avanti]').addEventListener('click', () => {
      suona('tocco');
      zitto();
      el.remove();
      ok();
    }, { once: true });
  });
}

/**
 * Schermata gentile quando un livello non è riuscito (es. partita persa).
 * @returns {Promise<void>} al tocco di ↻
 */
export function schermataRiprova({ testo = 'Riprova!' } = {}) {
  parla(testo);
  const el = sovrapposizione(`
    <div class="finestra__emoji" aria-hidden="true">💪</div>
    <h1 class="finestra__titolo">${testo}</h1>
    <div class="finestra__pulsanti">
      <button class="pulsante pulsante--grande pulsante--verde" type="button" aria-label="Riprova">↻</button>
    </div>
  `);
  return new Promise((ok) => {
    el.querySelector('button').addEventListener('click', () => {
      suona('tocco');
      el.remove();
      ok();
    }, { once: true });
  });
}
