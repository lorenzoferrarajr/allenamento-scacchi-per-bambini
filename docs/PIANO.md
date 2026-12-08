# Piano di sviluppo — Giochi di scacchi per bambini

## Contesto

- **Pubblico**: bambini di 6–7 anni (lettori principianti o non ancora lettori).
- **Uso**: a casa, un bambino per tablet → nessun profilo, progressi salvati localmente.
- **Offline**: obbligatorio fin dalla prima versione (PWA).
- **Distribuzione**: server locale per lo sviluppo, GitHub Pages per la pubblicazione.
- **Grafica**: pezzi classici.
- **Lingua**: italiano (interfaccia, audio, codice commentato in italiano).

## 1. Scelte tecniche

| Tema | Scelta | Motivo |
|---|---|---|
| Linguaggio | HTML + CSS + JavaScript vanilla, moduli ES | Niente build, niente dipendenze da aggiornare |
| Sviluppo locale | `python3 -m http.server` (o `npx serve`) | I moduli ES e il service worker non funzionano con `file://` |
| Pubblicazione | GitHub Pages (sito sotto `/<nome-repo>/`) | **Tutti i percorsi devono essere relativi**, mai `/shared/...` |
| Offline | PWA: `manifest.webmanifest` + `sw.js` con precache di tutti gli asset | Installabile sulla schermata home, funziona senza rete |
| Aggiornamenti | Versione nella cache del service worker (`CACHE_VERSION`) | A ogni rilascio si incrementa → il tablet scarica la nuova versione |
| Input | Pointer Events | Un'unica API per touch, mouse, penna |
| Pezzi | SVG classici "cburnett" (CC BY-SA 3.0, Wikimedia Commons) | Stile classico, nitidi a ogni dimensione; attribuzione in `CREDITS.md` |
| Regole | Modulo proprio per i movimenti base (`pezzi.js`); `chess.js` (BSD-2) incluso in `shared/vendor/` per scacco/matto (`regole.js`) | Nessuna dipendenza da CDN (serve l'offline) |
| Audio/voce | File audio registrati (mp3/ogg) nella cache; `speechSynthesis` it-IT solo come ripiego | Le voci di sistema offline non sono garantite su tutti i tablet |
| Progressi | `localStorage` | Un solo bambino, nessun account, nessun dato in rete |
| Test | Playwright con emulazione touch e viewport tablet (es. iPad 1024×768) + prova su tablet reale | |

## 2. Struttura del progetto

```
/
├── index.html                ← menu principale (griglia di giochi con icone)
├── manifest.webmanifest
├── sw.js                     ← service worker (precache di tutto)
├── icons/                    ← icone PWA (192, 512, maskable)
├── CREDITS.md                ← licenze degli asset
├── shared/
│   ├── css/base.css          ← palette, dimensioni touch, animazioni
│   ├── js/
│   │   ├── scacchiera.js     ← scacchiera: rendering, tocco/trascinamento, evidenziazioni
│   │   ├── pezzi.js          ← movimenti dei pezzi su scacchiera "libera"
│   │   ├── regole.js         ← wrapper di chess.js (scacco, matto, mosse legali)
│   │   ├── livelli.js        ← caricamento livelli da JSON (posizioni in FEN)
│   │   ├── audio.js          ← suoni ed istruzioni vocali
│   │   ├── feedback.js       ← stelle, coriandoli, animazioni di errore "gentile"
│   │   ├── progressi.js      ← stelle e livelli sbloccati
│   │   └── ui.js             ← pulsanti, schermata di vittoria, "torna al menu"
│   ├── vendor/chess.js
│   ├── img/pieces/*.svg
│   └── audio/{effetti,voce}/*
└── giochi/
    └── <nome-gioco>/
        ├── index.html
        ├── gioco.js
        └── livelli.json
```

## 3. Linee guida di design (6–7 anni, tablet)

- **Quasi niente testo**: ogni istruzione è anche (o solo) **vocale**, con un pulsante 🔊 per riascoltarla. Il testo, se presente, è breve, in stampatello maiuscolo, carattere grande.
- **Bersagli touch ≥ 64px**; la scacchiera occupa il massimo dello schermo disponibile.
- **Due modi di muovere**: trascinare *oppure* tocca pezzo → tocca casa (più facile per mani piccole).
- **Mostrare sempre le case possibili** quando un pezzo è selezionato (nei giochi introduttivi).
- **Errore gentile**: il pezzo torna indietro con un'animazione morbida e un suono neutro; nessun "hai perso".
- **Ricompense**: 1–3 stelle per livello, animazione di festa a fine livello, nuovi livelli che si sbloccano.
- **Sessioni brevi**: livelli da 1–3 minuti.
- **Orientamento**: funziona in orizzontale e verticale; disattivati zoom, selezione testo, menu contestuale (`touch-action`, `user-select`, `-webkit-touch-callout`).
- **Nessuna uscita accidentale**: nessun link esterno; pulsante "menu" sempre visibile ma non vicino alla scacchiera.
- **Accessibilità**: buon contrasto, colori non come unico indizio (forme/icone in aggiunta).

## 4. Percorso didattico (i giochi)

Ogni gioco introduce **un solo concetto**, in ordine di difficoltà.

| # | Gioco | Concetto | Note |
|---|---|---|---|
| 1 | La scacchiera | Case chiare/scure, traverse, colonne, diagonali | "Tocca tutte le case scure di questa riga" |
| 2 | I pezzi | Nome e aspetto dei pezzi | Abbinamento immagine ↔ voce, memory |
| 3 | Come si muove… | Movimento di ogni pezzo | Un pezzo da solo raccoglie stelle; un livello per pezzo (torre → alfiere → donna → re → cavallo → pedone) |
| 4 | Mangia! | Cattura | Catturare i pezzi avversari fermi; poi "senza farti mangiare" |
| 5 | Battaglia dei pedoni | Pedoni e promozione | Solo pedoni, vince chi arriva in fondo; avversario semplice |
| 6 | Quanto vale? | Valore dei pezzi | Scegliere lo scambio migliore |
| 7 | Scacco! | Riconoscere e parare lo scacco | Scappa / mangia / copri |
| 8 | Matto in 1 | Scacco matto | Problemi graduati |
| 9 | Mosse speciali | Arrocco, en passant | Ultimo livello |

Le coordinate (e4, a1…) vengono introdotte solo come gioco opzionale più avanti: a 6–7 anni non servono per iniziare.

## 5. Fasi di sviluppo

### Fase 0 — Fondamenta e offline
- Struttura cartelle, `README.md`, `CREDITS.md`, `.gitignore`.
- `base.css` (palette, tipografia, variabili, regole anti-zoom).
- Menu principale con le schede dei giochi (anche se vuote).
- **PWA**: manifest, icone, service worker con precache e gestione versioni.
- Istruzioni per server locale e deploy su GitHub Pages (workflow o branch `main` / cartella root).
- ✅ *Criterio di completamento*: l'app installata sul tablet si apre in modalità aereo.

### Fase 1 — Motore condiviso
- `scacchiera.js`: scacchiera responsiva, posizionamento pezzi da FEN, tocco + trascinamento, evidenziazioni, animazioni.
- `pezzi.js`: case raggiungibili da ogni pezzo (senza regole di scacco).
- `audio.js`, `feedback.js`, `progressi.js`, `ui.js`, `livelli.js`.
- Pagina di prova interna (`dev/prova-scacchiera.html`).
- Test automatici della logica dei pezzi (`npm test`); tocco, trascinamento e offline verificati con Playwright.

### Fase 2 — Primi giochi + prova sul campo
- Giochi 1, 2, 3.
- Registrazione delle istruzioni vocali.
- **Test con il bambino**: osservare cosa capisce senza aiuto, dove si blocca, quanto dura l'attenzione. Correggere il design prima di proseguire.

### Fase 3 — Cattura e pedoni
- Giochi 4, 5, 6 (servono attacchi/case protette e un avversario semplice).

### Fase 4 — Regole complete
- Integrazione `chess.js` in `regole.js`.
- Giochi 7, 8, 9.
- Formato livelli JSON con FEN per aggiungere facilmente nuovi problemi.

### Fase 5 — Rifinitura
- Revisione audio e animazioni, prestazioni su tablet economici.
  *Fatto:* audio riattivato dopo il background, voce affidabile su Chrome Android,
  niente `backdrop-filter` (dimezzava i fotogrammi della vittoria con CPU rallentata 6×).
- Pannello "Per i grandi" nel menu (tieni premuto): voce, suoni, azzera progressi.
- Test su iPad (Safari) e Android (Chrome): lista in [`PROVE-SU-TABLET.md`](PROVE-SU-TABLET.md).
- Gioco 10 "Dove si trova?" sulle coordinate (6 livelli).

## 6. Attenzioni particolari

- **Safari iOS**: l'audio parte solo dopo un tocco dell'utente → schermata iniziale "Tocca per iniziare" che sblocca l'audio.
- **Service worker e sviluppo**: durante lo sviluppo la cache può nascondere le modifiche → strategia "network first" in locale o pulsante/parametro per svuotare la cache.
- **GitHub Pages**: percorsi relativi ovunque, `start_url` e `scope` del manifest relativi.
- **Licenze**: i pezzi cburnett richiedono attribuzione e condivisione con la stessa licenza (CC BY-SA) per gli SVG modificati.
