// Registra il service worker per il funzionamento offline.
// Il percorso viene calcolato rispetto a questo file, così funziona
// sia in locale sia su GitHub Pages (sito sotto /<nome-repo>/).

/**
 * @param {{ ricaricaSeAggiornato?: boolean }} opzioni
 *   ricaricaSeAggiornato: quando una nuova versione dell'app prende il controllo,
 *   ricarica la pagina (si usa solo nel menu, mai durante una partita).
 */
export function registraServiceWorker({ ricaricaSeAggiornato = false } = {}) {
  if (!('serviceWorker' in navigator)) return;
  const url = new URL('../../sw.js', import.meta.url);
  const scope = new URL('../../', import.meta.url);
  // Senza un service worker già attivo è la prima installazione: niente da ricaricare.
  const avevaVersione = Boolean(navigator.serviceWorker.controller);
  navigator.serviceWorker.register(url, { scope: scope.pathname })
    .then((reg) => {
      if (!ricaricaSeAggiornato) return;
      // Un'app aperta dalla schermata Home torna in primo piano senza ricaricarsi:
      // controlliamo noi se c'è una versione nuova.
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') reg.update().catch(() => {});
      });
    })
    .catch((err) => {
      console.warn('Service worker non registrato:', err);
    });

  if (ricaricaSeAggiornato && avevaVersione) {
    navigator.serviceWorker.addEventListener('controllerchange', ricaricaQuandoLibero, { once: true });
  }
}

// Non ricarichiamo mentre è aperta una finestra (Chi gioca?, Per i grandi):
// aspettiamo che venga chiusa.
function ricaricaQuandoLibero() {
  const finestraAperta = () => document.querySelector('.chi-gioca, .pannello-grandi');
  if (!finestraAperta()) return location.reload();
  const osserva = new MutationObserver(() => {
    if (finestraAperta()) return;
    osserva.disconnect();
    location.reload();
  });
  osserva.observe(document.body, { childList: true });
}
