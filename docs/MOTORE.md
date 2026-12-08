# Motore condiviso (`shared/`)

Riferimento rapido per scrivere un nuovo gioco. Tutti i moduli sono ES modules senza dipendenze.

## Pagina di un gioco: scheletro

```html
<!doctype html>
<html lang="it">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover">
  <title>Nome del gioco</title>
  <link rel="icon" href="../../icons/icona.svg" type="image/svg+xml">
  <link rel="stylesheet" href="../../shared/css/base.css">
  <link rel="stylesheet" href="../../shared/css/gioco.css">
  <link rel="stylesheet" href="../../shared/css/scacchiera.css">
</head>
<body class="pagina-gioco">
  <main class="area-gioco" id="tavolo"></main>
  <script type="module" src="gioco.js"></script>
</body>
</html>
```

```js
import { Scacchiera } from '../../shared/js/scacchiera.js';
import { creaBarra, istruzione, schermataInizio, schermataVittoria } from '../../shared/js/ui.js';
import { suona } from '../../shared/js/audio.js';

creaBarra();                                   // registra anche il service worker
const sc = new Scacchiera(document.querySelector('#tavolo'), { /* opzioni */ });
await schermataInizio({ titolo: 'Nome del gioco', icona: '../../shared/img/pezzi/wN.svg' });
istruzione('Muovi il cavallo!');
```

Ricordarsi poi di: aggiungere i file in `sw.js` (`npm run verifica`), mettere `pronto: true` in `shared/js/giochi.js`.

## `scacchiera.js` — classe `Scacchiera`

Opzioni del costruttore:

| Opzione | Default | Significato |
|---|---|---|
| `orientamento` | `'w'` | `'w'` bianco in basso, `'b'` nero in basso |
| `coordinate` | `false` | lettere e numeri sui bordi |
| `interattiva` | `true` | i pezzi si possono muovere |
| `mostraMosse` | `true` | pallini sulle case raggiungibili del pezzo selezionato |
| `cavalloAElle` | `true` | il cavallo si sposta disegnando la L (prima 2 case, poi 1); non quando è trascinato |
| `colori` | `['w']` | colori che il bambino può muovere |
| `mossePossibili(da, sc)` | movimenti di `pezzi.js` | array di case consentite, o `null` = qualunque casa |
| `puoSelezionare(casa, codice, sc)` | — | sostituisce `colori` |
| `suMossa(mossa, sc)` | — | prima di muovere; `false` (anche async) = rifiutata |
| `dopoMossa(mossa, sc)` | — | dopo l'animazione |
| `suRifiuto(mossa, sc, {valida})` | — | mossa non consentita o rifiutata (il pezzo torna indietro e trema) |
| `suTocco(casa, sc)` | — | ogni tocco semplice; restituire `true` per gestirlo da soli |
| `suSelezione(casa\|null, sc)` | — | selezione cambiata |

`mossa` = `{ da, a, pezzo, cattura }` (`cattura` è il codice del pezzo catturato o `null`).

Metodi principali: `posizione(fen)`, `mappa()`, `fen()`, `pezzoIn(casa)`, `metti(casa, codice)`, `togli(casa)`,
`muovi(da, a, {diretto?})` (async, non controlla regole), `gira()`, `mostraCoordinate(bool)`,
`segna(case, classe)` / `togliSegni(classe?)`, `aggiungiOggetto(casa, html, classe)` / `togliOggetto(casa)` /
`oggettoIn(casa)` / `togliOggetti()`, `seleziona(casa)` / `deseleziona()`, `scuoti(casa)`, `elementoCasa(casa)`.

Classi per `segna`: `selezionata`, `possibile`, `cattura`, `sopra`, `ultima`, `giusta`, `sbagliata`, `evidenziata`.
Classe per oggetti animati: `oggetto--fluttua`.

## `pezzi.js`

Case `'a1'`…`'h8'`, codici `'wK'`, `'bP'`…, posizioni come `Map casa → codice`.

`leggiFen`, `scriviFen`, `POSIZIONE_INIZIALE`, `caseRaggiungibili(da, pezzi)` → `[{casa, cattura}]`,
`caseAttaccate(da, pezzi)`, `eAttaccata(casa, daColore, pezzi)`, `coloreCasa(casa)` → `'chiara'|'scura'`,
`casa(c, r)`, `coordinate(casa)`, `tutteLeCase()`, `NOMI`, `nomeConArticolo(tipo)`, `colore`, `tipo`, `avversario`.

Regole "libere": niente scacco, arrocco, en passant, promozione.

## `ui.js`

- `creaBarra()` — barra con 🏠 menu, fumetto, 🔊 riascolta.
- `istruzione(testo, {voce?, file?})` — mostra e legge l'istruzione.
- `schermataInizio({titolo, icona})` → Promise al tocco (sblocca l'audio su iPad).
- `schermataVittoria({stelle, testo, avanti})` → Promise `'ancora' | 'avanti'`.

## `audio.js`

- `suona(nome)`: `tocco`, `mossa`, `cattura`, `stella`, `giusto`, `errore`, `vittoria` (sintetizzati, nessun file).
- `parla(testo, {file?})`, `zitto()`, `sbloccaAudio()`.

## `feedback.js`

`coriandoli()`, `scuoti(el)`, `pulsa(el)`.

## `progressi.js`

`stelleLivello(gioco, n)`, `salvaLivello(gioco, n, stelle)` (tiene il migliore), `livelloSbloccato(gioco, n)`,
`prossimoLivello(gioco, totale)`, `totaleStelle(gioco)`, `azzeraProgressi(gioco?)`.

## `livelli.js`

`caricaLivelli(url = 'livelli.json')`.

## Pagina di prova

`dev/prova-scacchiera.html` (non pubblicata in cache): gioco libero, "raccogli le stelle" con torre/alfiere/cavallo,
gira, coordinate, schermata di vittoria.
