import { GIOCHI } from './giochi.js';
import { registraServiceWorker } from './pwa.js';
import { totaleStelle, azzeraProgressi } from './progressi.js';
import { impostazioni, cambiaImpostazione } from './impostazioni.js';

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

registraServiceWorker();
