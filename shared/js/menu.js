import { GIOCHI } from './giochi.js';
import { registraServiceWorker } from './pwa.js';

const griglia = document.querySelector('#giochi');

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
  `;
  griglia.append(scheda);
});

registraServiceWorker();
