// ==========================================================
// Elementi di interfaccia comuni a tutti i giochi:
// barra in alto (menu, istruzione, riascolta), schermata iniziale,
// schermata di vittoria.
// ==========================================================

import { sbloccaAudio, parla, suona, zitto } from './audio.js';
import { coriandoli } from './feedback.js';
import { registraServiceWorker } from './pwa.js';

const URL_MENU = new URL('../../', import.meta.url).href;
const URL_STELLA = new URL('../img/icone/stella.svg', import.meta.url).href;

let fumetto = null;
let ultimaVoce = null;

/** Crea la barra in alto. Va chiamata una volta per pagina. */
export function creaBarra() {
  registraServiceWorker();
  const barra = document.createElement('header');
  barra.className = 'barra';
  barra.innerHTML = `
    <a class="pulsante pulsante--tondo" href="${URL_MENU}" aria-label="Torna al menu">🏠</a>
    <div class="fumetto" aria-live="polite"></div>
    <button class="pulsante pulsante--tondo" type="button" aria-label="Ascolta di nuovo">🔊</button>
  `;
  fumetto = barra.querySelector('.fumetto');
  barra.querySelector('a').addEventListener('click', () => zitto());
  barra.querySelector('button').addEventListener('click', () => {
    if (ultimaVoce) parla(ultimaVoce.testo, ultimaVoce);
  });
  document.body.prepend(barra);
  return barra;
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
export function schermataVittoria({ stelle = 3, testo = 'Bravissimo!', avanti = true } = {}) {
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
