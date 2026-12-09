import { GIOCHI } from './giochi.js';
import { registraServiceWorker } from './pwa.js';
import { totaleStelle, azzeraProgressi } from './progressi.js';
import { impostazioni, cambiaImpostazione } from './impostazioni.js';
import { sbloccaAudio, parla, zitto, suona, preparaVoce } from './audio.js';
import { VOCI, saluto } from './frasi.js';

const griglia = document.querySelector('#giochi');

function disegnaSchede() {
  griglia.replaceChildren();
  GIOCHI.forEach((gioco, i) => {
    const scheda = document.createElement(gioco.pronto ? 'a' : 'div');
    scheda.className = 'scheda' + (gioco.pronto ? '' : ' scheda--bloccata');
    scheda.style.setProperty('--accento', `var(${gioco.colore})`);
    if (gioco.pronto) scheda.href = `giochi/${gioco.id}/`;
    else scheda.setAttribute('aria-disabled', 'true');

    scheda.innerHTML = `
      <span class="scheda__numero">${i + 1}</span>
      <img class="scheda__icona" src="${gioco.icona}" alt="">
      <span class="scheda__titolo">${gioco.titolo}</span>
      ${gioco.pronto ? '' : '<span class="scheda__lucchetto" aria-label="presto">🔒</span>'}
      ${totaleStelle(gioco.id) ? `<span class="scheda__stelle">★ ${totaleStelle(gioco.id)}</span>` : ''}
    `;
    griglia.append(scheda);
  });
}
disegnaSchede();

// ---------- Per i grandi ----------
// Il pannello si apre tenendo premuto il pulsante per 2 secondi,
// così un bambino non lo apre per sbaglio.
const TENUTA_MS = 2000;
const apriGrandi = document.querySelector('#per-i-grandi');
let timerTenuta = null;

function inizioTenuta(e) {
  e.preventDefault();
  apriGrandi.classList.add('per-i-grandi--carica');
  timerTenuta = setTimeout(() => { fineTenuta(); pannelloGrandi(); }, TENUTA_MS);
}
function fineTenuta() {
  clearTimeout(timerTenuta);
  apriGrandi.classList.remove('per-i-grandi--carica');
}
apriGrandi.addEventListener('pointerdown', inizioTenuta);
['pointerup', 'pointerleave', 'pointercancel'].forEach((ev) => apriGrandi.addEventListener(ev, fineTenuta));
apriGrandi.addEventListener('contextmenu', (e) => e.preventDefault());

function pannelloGrandi() {
  const imp = impostazioni();
  const el = document.createElement('div');
  el.className = 'pannello-grandi';
  el.innerHTML = `
    <div class="pannello-grandi__finestra" role="dialog" aria-label="Impostazioni per i grandi">
      <h2>Per i grandi</h2>
      <label class="interruttore"><input type="checkbox" name="voce" ${imp.voce ? 'checked' : ''}> <span>Voce che legge le istruzioni</span></label>
      <label class="interruttore"><input type="checkbox" name="suoni" ${imp.suoni ? 'checked' : ''}> <span>Effetti sonori</span></label>
      <button type="button" class="pulsante pannello-grandi__azzera" data-azione="azzera">Azzera i progressi</button>
      <p class="pannello-grandi__nota">Le stelle sono salvate solo su questo tablet.
        L'app funziona anche senza internet.</p>
      <button type="button" class="pulsante pulsante--verde" data-azione="chiudi">Chiudi</button>
    </div>`;
  document.body.append(el);
  el.querySelectorAll('input').forEach((inp) =>
    inp.addEventListener('change', () => cambiaImpostazione(inp.name, inp.checked)));
  const azzera = el.querySelector('[data-azione=azzera]');
  let conferma = false;
  azzera.addEventListener('click', () => {
    if (!conferma) {
      conferma = true;
      azzera.textContent = 'Sicuro? Tocca ancora per cancellare tutte le stelle';
      azzera.classList.add('pannello-grandi__azzera--conferma');
      return;
    }
    azzeraProgressi();
    disegnaSchede();
    azzera.textContent = 'Progressi azzerati ✓';
    azzera.disabled = true;
  });
  const chiudi = () => el.remove();
  el.querySelector('[data-azione=chiudi]').addEventListener('click', chiudi);
  el.addEventListener('click', (e) => { if (e.target === el) chiudi(); });
}

// ---------- Chi gioca? (bimbo/bimba e voce) ----------
const AVATAR = { bimbo: '👦', bimba: '👧' };
const VOLTO_VOCE = { Beatrice: '👩', Lorenzo: '👨' };
const apriChiGioca = document.querySelector('#chi-gioca');

function aggiornaAvatar() {
  apriChiGioca.textContent = AVATAR[impostazioni().giocatore] ?? '🙂';
}

function schermataChiGioca() {
  const el = document.createElement('div');
  el.className = 'chi-gioca';
  el.innerHTML = `
    <div class="chi-gioca__finestra" role="dialog" aria-label="Chi gioca?">
      <h2>Chi gioca?</h2>
      <div class="chi-gioca__scelte">
        <button type="button" class="scelta" data-giocatore="bimbo"><span class="scelta__faccia">${AVATAR.bimbo}</span>Bimbo</button>
        <button type="button" class="scelta" data-giocatore="bimba"><span class="scelta__faccia">${AVATAR.bimba}</span>Bimba</button>
      </div>
      <h2>Che voce ti piace?</h2>
      <div class="chi-gioca__scelte">
        ${VOCI.map((v) => `<button type="button" class="scelta" data-narratore="${v}"><span class="scelta__faccia">${VOLTO_VOCE[v] ?? '🙂'}</span>${v} <span aria-hidden="true">🔊</span></button>`).join('')}
      </div>
      <button type="button" class="pulsante pulsante--grande pulsante--verde chi-gioca__fatto" aria-label="Fatto">✓</button>
    </div>`;

  const segna = () => {
    const imp = impostazioni();
    el.querySelectorAll('[data-giocatore]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.giocatore === imp.giocatore));
    el.querySelectorAll('[data-narratore]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.narratore === imp.narratore));
    el.querySelector('.chi-gioca__fatto').disabled = !imp.giocatore;
  };
  // Ogni scelta fa sentire il saluto con la voce e il bimbo/bimba scelti
  const salutaCon = () => {
    const imp = impostazioni();
    parla(saluto(imp.narratore, imp.giocatore));
  };
  el.querySelectorAll('.scelta').forEach((b) => b.addEventListener('click', () => {
    sbloccaAudio();
    if (b.dataset.giocatore) cambiaImpostazione('giocatore', b.dataset.giocatore);
    if (b.dataset.narratore) cambiaImpostazione('narratore', b.dataset.narratore);
    segna();
    aggiornaAvatar();
    salutaCon();
  }));
  el.querySelector('.chi-gioca__fatto').addEventListener('click', () => {
    suona('tocco');
    zitto();
    el.remove();
  });
  segna();
  document.body.append(el);
  // Scarica in anticipo i saluti, così partono subito al tocco
  for (const v of VOCI) for (const g of ['bimbo', 'bimba']) preparaVoce(saluto(v, g), v);
}

apriChiGioca.addEventListener('click', () => { sbloccaAudio(); schermataChiGioca(); });
aggiornaAvatar();
// La prima volta si sceglie subito chi gioca
if (!impostazioni().giocatore) schermataChiGioca();

registraServiceWorker({ ricaricaSeAggiornato: true });
