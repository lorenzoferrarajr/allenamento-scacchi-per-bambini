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

Per un gioco a livelli (il caso normale) basta `avviaGioco`, che gestisce barra, scelta del livello,
salvataggio delle stelle e schermata di vittoria:

```js
import { Scacchiera } from '../../shared/js/scacchiera.js';
import { istruzione } from '../../shared/js/ui.js';
import { avviaGioco } from '../../shared/js/gioco.js';
import { caricaLivelli } from '../../shared/js/livelli.js';

const sc = new Scacchiera(document.querySelector('#tavolo'), { /* opzioni */ });

function gioca(livello, indice) {
  return new Promise((fine) => {
    // prepara la scacchiera, istruzione('…'), e quando il bambino ha finito: fine(stelle 1–3)
  });
}

avviaGioco({ id: 'mio-gioco', titolo: 'Il mio gioco', icona: '…svg', livelli: await caricaLivelli(), gioca });
```

Esempi completi: `giochi/scacchiera/` (tocchi sulle case), `giochi/pezzi/` (carte, senza scacchiera),
`giochi/come-si-muove/` (mosse dei pezzi), `giochi/pedoni/` (partita contro il computer, può finire con "Riprova").

`gioca` può restituire un numero di stelle oppure `{ stelle, testo }`; con 0 stelle si mostra "Riprova" e si rigioca.
Le carte grandi da toccare stanno in `shared/css/carte.css`.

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
| `sciaCavallo` | `true` | durante la L le case attraversate si colorano di arancione per un attimo |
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

Classi per `segna`: `selezionata`, `possibile`, `cattura`, `sopra`, `ultima`, `giusta`, `sbagliata`, `evidenziata`, `scia`, `scacco`.

Dopo una mossa rifiutata il pezzo viene deselezionato: il tocco successivo lo riseleziona.
Classe per oggetti animati: `oggetto--fluttua`.

## `pezzi.js`

Case `'a1'`…`'h8'`, codici `'wK'`, `'bP'`…, posizioni come `Map casa → codice`.

`leggiFen`, `scriviFen`, `POSIZIONE_INIZIALE`, `caseRaggiungibili(da, pezzi)` → `[{casa, cattura}]`,
`caseAttaccate(da, pezzi)`, `attaccanti(casa, daColore, pezzi)`, `eAttaccata(casa, daColore, pezzi)`, `VALORI`, `coloreCasa(casa)` → `'chiara'|'scura'`,
`casa(c, r)`, `coordinate(casa)`, `tutteLeCase()`, `NOMI`, `nomeConArticolo(tipo)`, `colore`, `tipo`, `avversario`.

Regole "libere": niente scacco, arrocco, en passant, promozione.

## `gioco.js`

`avviaGioco({ id, titolo, icona, livelli, gioca })` — ciclo scelta livello → `gioca(livello, indice)` (Promise di 1–3 stelle)
→ salvataggio → vittoria → ancora / avanti.

## `impostazioni.js`

`impostazioni()` → `{ voce, suoni }` scelte nel pannello "Per i grandi";
`audio.js` le rispetta da solo (`suona` e `parla` non fanno nulla se spenti).

## `regole.js` (regole complete, con `shared/vendor/chess.js`)

- `nuovaPartita(fen)` → partita chess.js (la FEN deve avere entrambi i re).
- `risolviPosizioni({ sc, posizioni, testi, accetta, selezionabile?, suggerimento?, illegale?, aiuto? })` → Promise di stelle.
  Serie di posizioni "trova la mossa giusta": solo mosse legali, `accetta(m)` restituisce `true` o la frase da dire;
  `posizioni[i].prima` (es. `'d7d5'`) viene giocata in automatico prima del turno del bambino.
  Esempi: `giochi/scacco/`, `giochi/matto/`, `giochi/mosse-speciali/`.
- `giocaMossa(sc, partita, mossa)` — gioca e anima una mossa (anche arrocco, en passant, promozione).
- `completaMossa(sc, m)` — dopo l'animazione del pezzo: torre dell'arrocco, pedone preso en passant, promozione.
- `segnaScacco(sc, partita)`, `casaDelRe(partita, colore)`, `daLan('e7e8q')`.

## `ricerca.js`

`mosseMinime({ pezzo, da, stelle?, nemici?, altri? })` — mosse minime di un pezzo bianco per raccogliere le stelle
e/o mangiare i pezzi neri fermi (`Infinity` se impossibile). Usata per le stelle di "Come si muove?" e "Mangia!".

## `ui.js`

- `creaBarra()` — barra con 🏠 menu, numero del livello, fumetto, 🔊 riascolta.
- `numeroLivello(n)` — mostra il numero del livello (n da 0).
- `schermataLivelli({titolo, icona, gioco, totale})` → Promise dell'indice scelto (sblocca l'audio).
- `mostraTesto(testo)` — cambia il fumetto senza voce (es. "Tocca a te!").
- `schermataRiprova({testo})` → Promise al tocco di ↻ (usata da `avviaGioco` quando `gioca` restituisce 0 stelle).
- `schermataPresentazione({immagine, testo, voce})` → Promise al tocco di ▶ (per presentare un pezzo o una regola).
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
`prossimoLivello(gioco, totale)`, `totaleStelle(gioco)`, `azzeraProgressi(gioco?)`,
`stelleDaErrori(errori, perDue = 2)` (0 errori → 3, fino a `perDue` → 2, altrimenti 1).

## `livelli.js`

`caricaLivelli(url = 'livelli.json')`.

## Pagina di prova

`dev/prova-scacchiera.html` (non pubblicata in cache): gioco libero, "raccogli le stelle" con torre/alfiere/cavallo,
gira, coordinate, schermata di vittoria.
