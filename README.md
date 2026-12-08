# Giochiamo a scacchi!

**Prova online:** https://lorenzoferrarajr.github.io/allenamento-scacchi-per-bambini/

Giochi per insegnare gli scacchi ai bambini di 6–7 anni, da usare su tablet.
Pagine HTML + JavaScript senza dipendenze né build, funzionanti offline (PWA).

Il piano di sviluppo è in [`docs/PIANO.md`](docs/PIANO.md).

## Avviare in locale

Serve un server web (i moduli ES e il service worker non funzionano aprendo i file con `file://`):

```sh
python3 -m http.server 8000
```

e aprire http://localhost:8000

Su `localhost` il service worker usa la strategia "prima la rete", quindi le modifiche
si vedono subito ricaricando la pagina.

Pagina di prova del motore condiviso: http://localhost:8000/dev/prova-scacchiera.html
(documentazione in [`docs/MOTORE.md`](docs/MOTORE.md)).

### Test

```sh
npm test          # logica dei pezzi e validità dei livelli (node --test, nessuna dipendenza)
npm run verifica  # tutti i file sono nella cache offline?
```

### Voci (Amazon Polly)

Le istruzioni sono frasi registrate con Amazon Polly, voci **Beatrice** e **Lorenzo**
(motore *generative*), in `shared/audio/voce/<voce>/<id>.mp3`; `indice.json` elenca le
frasi. Il bambino sceglie la voce, e se è un bimbo o una bimba, nella schermata
"Chi gioca?" della home (si apre da sola la prima volta, poi col pulsante in alto a destra).
Le frasi per bimbo/bimba si scrivono con `genere('Bravo!', 'Brava!')` (`shared/js/impostazioni.js`).

Dopo aver aggiunto o cambiato una frase:

```sh
npm run voci   # registra le frasi nuove e cancella quelle non più usate
```

Serve l'AWS CLI con il profilo `polly-voice-generation`. Lo script trova da solo le frasi
fisse nei giochi e nei `livelli.json`; quelle "con i buchi" (nomi dei pezzi, case, punti)
stanno in `shared/js/frasi.js` e vengono provate con tutti i valori. Se una frase non è
registrata l'app usa la sintesi vocale del dispositivo e, in locale, lo segnala nella console
(`[voce] frase non registrata`).

### Provare su un tablet nella rete di casa

Il tablet può aprire `http://<ip-del-computer>:8000` per provare l'interfaccia, ma
**l'offline non funziona** su un indirizzo IP senza HTTPS (il browser non registra il
service worker). Per provare l'installazione e l'offline usare la versione su GitHub Pages.

## Pubblicare su GitHub Pages

1. Creare il repository su GitHub e fare push del branch `main`.
2. *Settings → Pages → Build and deployment*: Source "Deploy from a branch",
   branch `main`, cartella `/ (root)`.
3. Il sito sarà su `https://<utente>.github.io/<nome-repo>/`.

Tutti i percorsi nel progetto sono **relativi**, per funzionare sotto `/<nome-repo>/`.

### Ad ogni rilascio

1. `node tools/verifica-precache.mjs` — controlla che tutti i file siano nella cache offline.
2. Incrementare `VERSIONE` in `sw.js`.
3. Push su `main`.

Il tablet scarica la nuova versione la prima volta che apre l'app con la rete disponibile
e la usa dall'apertura successiva.

## Per i grandi

Nel menu, **tenendo premuto per 2 secondi** "⚙️ Per i grandi" si apre un pannello per
spegnere voce o effetti sonori e per azzerare le stelle. Prima di consegnare il tablet
al bambino conviene seguire [`docs/PROVE-SU-TABLET.md`](docs/PROVE-SU-TABLET.md).

## Installare sul tablet

- **iPad (Safari)**: Condividi → "Aggiungi a Home".
- **Android (Chrome)**: menu ⋮ → "Installa app" / "Aggiungi a schermata Home".

## Struttura

```
index.html            menu principale
sw.js                 service worker (offline)
manifest.webmanifest  dati dell'app installabile
icons/                icone dell'app
shared/               asset e codice condivisi da tutti i giochi
giochi/<nome>/        un gioco per cartella
tools/                script di supporto allo sviluppo (non pubblicati in cache)
dev/                  pagine di prova (non pubblicate in cache)
test/                 test automatici
docs/                 documentazione
```

## Crediti

Vedi [`CREDITS.md`](CREDITS.md).
