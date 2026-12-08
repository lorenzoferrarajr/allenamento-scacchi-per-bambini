// Registra il service worker per il funzionamento offline.
// Il percorso viene calcolato rispetto a questo file, così funziona
// sia in locale sia su GitHub Pages (sito sotto /<nome-repo>/).

export function registraServiceWorker() {
  if (!('serviceWorker' in navigator)) return;
  const url = new URL('../../sw.js', import.meta.url);
  const scope = new URL('../../', import.meta.url);
  navigator.serviceWorker.register(url, { scope: scope.pathname }).catch((err) => {
    console.warn('Service worker non registrato:', err);
  });
}
