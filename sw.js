// ==========================================================
// Service worker: rende l'app utilizzabile offline.
//
// - All'installazione scarica in cache TUTTI i file elencati in FILE_DA_CACHARE.
// - In produzione risponde dalla cache (veloce e offline).
// - In locale (localhost) prova prima la rete, così le modifiche si vedono subito.
//
// IMPORTANTE: a ogni rilascio incrementare VERSIONE, altrimenti i tablet
// continueranno a usare i file vecchi. Dopo aver aggiunto un file al progetto
// aggiungerlo anche qui (lo controlla: node tools/verifica-precache.mjs).
//
// Le frasi registrate (shared/audio/voce/<voce>/<id>.mp3) non sono elencate qui:
// si leggono da shared/audio/voce/indice.json. Il nome di ogni file dipende dal
// testo della frase, quindi quelle già scaricate si riprendono dalla cache vecchia.
// ==========================================================

const VERSIONE = 'v8';
const NOME_CACHE = `scacchi-${VERSIONE}`;

const FILE_DA_CACHARE = [
  './',
  'index.html',
  'manifest.webmanifest',
  'icons/icona.svg',
  'icons/icona-192.png',
  'icons/icona-512.png',
  'icons/icona-maskable-512.png',
  'icons/apple-touch-icon.png',
  'shared/css/base.css',
  'shared/css/carte.css',
  'shared/css/gioco.css',
  'shared/css/scacchiera.css',
  'shared/js/audio.js',
  'shared/js/feedback.js',
  'shared/js/frasi.js',
  'shared/js/gioco.js',
  'shared/js/impostazioni.js',
  'shared/js/giochi.js',
  'shared/js/livelli.js',
  'shared/js/menu.js',
  'shared/js/pezzi.js',
  'shared/js/progressi.js',
  'shared/js/regole.js',
  'shared/js/ricerca.js',
  'shared/js/pwa.js',
  'shared/js/scacchiera.js',
  'shared/js/ui.js',
  'shared/vendor/chess.js',
  'shared/audio/voce/indice.json',
  'shared/img/icone/coordinate.svg',
  'shared/img/icone/scacchiera.svg',
  'shared/img/icone/stella.svg',
  'shared/img/pezzi/wK.svg',
  'shared/img/pezzi/wQ.svg',
  'shared/img/pezzi/wR.svg',
  'shared/img/pezzi/wB.svg',
  'shared/img/pezzi/wN.svg',
  'shared/img/pezzi/wP.svg',
  'shared/img/pezzi/bK.svg',
  'shared/img/pezzi/bQ.svg',
  'shared/img/pezzi/bR.svg',
  'shared/img/pezzi/bB.svg',
  'shared/img/pezzi/bN.svg',
  'shared/img/pezzi/bP.svg',
  // Gioco 1 — La scacchiera
  'giochi/scacchiera/index.html',
  'giochi/scacchiera/gioco.js',
  'giochi/scacchiera/zone.js',
  'giochi/scacchiera/livelli.json',
  // Gioco 2 — I pezzi
  'giochi/pezzi/index.html',
  'giochi/pezzi/gioco.js',
  'giochi/pezzi/stile.css',
  'giochi/pezzi/livelli.json',
  // Gioco 3 — Come si muove?
  'giochi/come-si-muove/index.html',
  'giochi/come-si-muove/gioco.js',
  'giochi/come-si-muove/livelli.json',
  // Gioco 4 — Mangia!
  'giochi/mangia/index.html',
  'giochi/mangia/gioco.js',
  'giochi/mangia/livelli.json',
  // Gioco 5 — Battaglia dei pedoni
  'giochi/pedoni/index.html',
  'giochi/pedoni/gioco.js',
  'giochi/pedoni/motore.js',
  'giochi/pedoni/livelli.json',
  // Gioco 6 — Quanto vale?
  'giochi/quanto-vale/index.html',
  'giochi/quanto-vale/gioco.js',
  'giochi/quanto-vale/stile.css',
  'giochi/quanto-vale/livelli.json',
  // Gioco 7 — Scacco!
  'giochi/scacco/index.html',
  'giochi/scacco/gioco.js',
  'giochi/scacco/livelli.json',
  // Gioco 8 — Matto in 1
  'giochi/matto/index.html',
  'giochi/matto/gioco.js',
  'giochi/matto/livelli.json',
  // Gioco 9 — Mosse speciali
  'giochi/mosse-speciali/index.html',
  'giochi/mosse-speciali/gioco.js',
  'giochi/mosse-speciali/livelli.json',
  // Gioco 10 — Dove si trova?
  'giochi/coordinate/index.html',
  'giochi/coordinate/gioco.js',
  'giochi/coordinate/stile.css',
  'giochi/coordinate/livelli.json',
];

const IN_SVILUPPO = ['localhost', '127.0.0.1'].includes(self.location.hostname);

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(NOME_CACHE)
      .then(async (cache) => {
        await cache.addAll(FILE_DA_CACHARE.map((f) => new Request(f, { cache: 'reload' })));
        await salvaVoci(cache);
      })
      .then(() => self.skipWaiting())
  );
});

async function salvaVoci(cache) {
  const indice = await (await cache.match('shared/audio/voce/indice.json')).json();
  const ids = Object.keys(indice.frasi);
  const urls = indice.voci.flatMap((v) => ids.map((id) => new URL(`shared/audio/voce/${v.toLowerCase()}/${id}.mp3`, self.location).href));
  const daScaricare = [];
  for (const url of urls) {
    const vecchia = await caches.match(url); // da una versione precedente della cache
    if (vecchia) await cache.put(url, vecchia);
    else daScaricare.push(url);
  }
  for (let i = 0; i < daScaricare.length; i += 40) await cache.addAll(daScaricare.slice(i, i + 40));
}

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nomi) => Promise.all(
        nomi.filter((n) => n.startsWith('scacchi-') && n !== NOME_CACHE).map((n) => caches.delete(n))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (evento) => {
  const richiesta = evento.request;
  if (richiesta.method !== 'GET' || new URL(richiesta.url).origin !== self.location.origin) return;

  evento.respondWith(IN_SVILUPPO ? primaRete(richiesta) : primaCache(richiesta));
});

async function primaCache(richiesta) {
  const inCache = await caches.match(richiesta, { ignoreSearch: true });
  if (inCache) return inCache;
  // "giochi/x/" è salvato in cache come "giochi/x/index.html"
  if (richiesta.mode === 'navigate' && new URL(richiesta.url).pathname.endsWith('/')) {
    const indice = await caches.match(new URL('index.html', richiesta.url).href);
    if (indice) return indice;
  }
  try {
    return await fetch(richiesta);
  } catch {
    // Offline e file non in cache: per le pagine mostriamo il menu.
    if (richiesta.mode === 'navigate') return caches.match('./');
    throw new Error('Offline e risorsa non in cache: ' + richiesta.url);
  }
}

async function primaRete(richiesta) {
  try {
    // no-cache: in sviluppo si vuole sempre la versione aggiornata dei file
    const risposta = await fetch(richiesta.url, { cache: 'no-cache', credentials: 'same-origin' });
    if (risposta.ok) {
      const cache = await caches.open(NOME_CACHE);
      cache.put(richiesta, risposta.clone());
    }
    return risposta;
  } catch {
    return primaCache(richiesta);
  }
}
