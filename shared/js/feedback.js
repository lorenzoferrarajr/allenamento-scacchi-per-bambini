// Effetti visivi di ricompensa e di errore "gentile".

const COLORI = ['#3fb36b', '#3d8bfd', '#ff9b38', '#f2545b', '#9b6bf2', '#f7c531', '#f06aa8', '#22b8b0'];

/** Pioggia di coriandoli su tutto lo schermo. */
export function coriandoli(quanti = (navigator.hardwareConcurrency ?? 4) <= 4 ? 60 : 120) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const strato = document.createElement('div');
  strato.className = 'coriandoli';
  for (let i = 0; i < quanti; i++) {
    const c = document.createElement('i');
    c.style.left = Math.random() * 100 + 'vw';
    c.style.background = COLORI[i % COLORI.length];
    c.style.animationDelay = Math.random() * 0.6 + 's';
    c.style.animationDuration = 1.8 + Math.random() * 1.4 + 's';
    c.style.setProperty('--deriva', (Math.random() * 40 - 20) + 'vw');
    c.style.setProperty('--giro', Math.random() * 1080 + 'deg');
    strato.append(c);
  }
  document.body.append(strato);
  setTimeout(() => strato.remove(), 4000);
}

/** Fa tremare un elemento. */
export function scuoti(el) {
  el.classList.remove('scuoti');
  void el.offsetWidth;
  el.classList.add('scuoti');
  setTimeout(() => el.classList.remove('scuoti'), 500);
}

/** Fa "pulsare" un elemento (per attirare l'attenzione). */
export function pulsa(el) {
  el.classList.remove('pulsa');
  void el.offsetWidth;
  el.classList.add('pulsa');
  setTimeout(() => el.classList.remove('pulsa'), 700);
}
