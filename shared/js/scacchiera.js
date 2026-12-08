// ==========================================================
// Scacchiera interattiva per touch (Pointer Events).
//
// Due modi di muovere un pezzo:
//   1. trascinarlo sulla casa di arrivo;
//   2. toccarlo (si evidenziano le mosse possibili) e poi toccare la casa.
//
// Tutte le misure sono in percentuale: la scacchiera si adatta da sola
// alla dimensione del contenitore (CSS: --lato).
//
// Esempio:
//   const sc = new Scacchiera(document.querySelector('#area'), {
//     suMossa: (mossa) => mossa.a !== 'e4',       // false = mossa rifiutata
//     dopoMossa: (mossa) => console.log('mosso', mossa),
//   });
//   sc.posizione('8/8/8/8/8/8/8/R7');
// Vedi docs/MOTORE.md per l'elenco completo delle opzioni.
// ==========================================================

import { COLONNE, leggiFen, scriviFen, caseRaggiungibili, nomeConArticolo, tipo, casa, coordinate } from './pezzi.js';

const URL_PEZZI = new URL('../img/pezzi/', import.meta.url);
const SOGLIA_TRASCINAMENTO = 8; // px prima che un tocco diventi trascinamento
const SOLLEVAMENTO = 0.25;      // il pezzo trascinato sta un po' sopra il dito (in case)

const attendi = (ms) => new Promise((ok) => setTimeout(ok, ms));

export class Scacchiera {
  constructor(contenitore, opzioni = {}) {
    this.opz = {
      orientamento: 'w',      // 'w' = bianco in basso, 'b' = nero in basso
      coordinate: false,      // mostra lettere e numeri ai bordi
      interattiva: true,      // si possono muovere i pezzi
      mostraMosse: true,      // evidenzia le case raggiungibili del pezzo selezionato
      colori: ['w'],          // colori dei pezzi che il bambino può muovere
      durata: 250,            // ms delle animazioni
      cavalloAElle: true,     // il cavallo si muove disegnando la L (prima 2 case, poi 1)
      sciaCavallo: true,      // colora per un attimo le case della L mentre il cavallo passa
      // (casa, scacchiera) → array di case consentite, oppure null = qualunque casa
      mossePossibili: (da, sc) => caseRaggiungibili(da, sc.mappa()).map((m) => m.casa),
      puoSelezionare: null,   // (casa, codice, sc) → boolean; sostituisce "colori"
      suMossa: null,          // (mossa, sc) → false per rifiutare (anche async)
      dopoMossa: null,        // (mossa, sc) dopo l'animazione
      suRifiuto: null,        // (mossa, sc, {valida}) mossa non consentita o rifiutata
      suTocco: null,          // (casa, sc) → true per "consumare" il tocco
      suSelezione: null,      // (casa | null, sc)
      ...opzioni,
    };

    this.pezzi = new Map();   // casa → { codice, el }
    this.oggetti = new Map(); // casa → el
    this.caseEl = new Map();  // casa → el
    this.selezionata = null;
    this.premuto = null;
    this.occupata = false;

    this.el = document.createElement('div');
    this.el.className = 'scacchiera';
    this.el.style.setProperty('--durata', this.opz.durata + 'ms');
    this.griglia = Object.assign(document.createElement('div'), { className: 'scacchiera__case' });
    this.livelloOggetti = Object.assign(document.createElement('div'), { className: 'scacchiera__oggetti' });
    this.livelloPezzi = Object.assign(document.createElement('div'), { className: 'scacchiera__pezzi' });
    this.el.append(this.griglia, this.livelloOggetti, this.livelloPezzi);
    contenitore.append(this.el);

    this._disegnaCase();

    this.el.addEventListener('pointerdown', (e) => this._giu(e));
    this.el.addEventListener('pointermove', (e) => this._sposta(e));
    this.el.addEventListener('pointerup', (e) => this._su(e));
    this.el.addEventListener('pointercancel', (e) => this._annulla(e));
    this.el.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // ---------------------------------------------------------- posizione

  /** Imposta la posizione da FEN (solo la prima parte serve). */
  posizione(fen) {
    this.deseleziona();
    for (const p of this.pezzi.values()) p.el.remove();
    this.pezzi.clear();
    for (const [c, codice] of leggiFen(fen)) this.metti(c, codice, { animazione: false });
  }

  /** Map casa → codice della posizione attuale. */
  mappa() {
    return new Map([...this.pezzi].map(([c, p]) => [c, p.codice]));
  }

  fen() { return scriviFen(this.mappa()); }

  pezzoIn(c) { return this.pezzi.get(c)?.codice ?? null; }

  metti(c, codice, { animazione = true } = {}) {
    this.togli(c, { animazione: false });
    const el = document.createElement('div');
    el.className = 'pezzo' + (animazione ? ' pezzo--entra' : '');
    el.dataset.codice = codice;
    const img = document.createElement('img');
    img.src = new URL(codice + '.svg', URL_PEZZI).href;
    img.alt = nomeConArticolo(tipo(codice));
    img.draggable = false;
    el.append(img);
    this._posiziona(el, c);
    this.livelloPezzi.append(el);
    this.pezzi.set(c, { codice, el });
  }

  togli(c, { animazione = true } = {}) {
    const p = this.pezzi.get(c);
    if (!p) return;
    this.pezzi.delete(c);
    this._eliminaPezzo(p.el, animazione);
  }

  /**
   * Sposta un pezzo (con eventuale cattura). Non controlla le regole.
   * diretto: true = niente percorso a L per il cavallo (es. dopo un trascinamento).
   */
  async muovi(da, a, { animazione = true, diretto = false } = {}) {
    const p = this.pezzi.get(da);
    if (!p || da === a) return;
    const catturato = this.pezzi.get(a);
    this.pezzi.delete(da);
    this.pezzi.set(a, p);
    if (!animazione) {
      if (catturato) this._eliminaPezzo(catturato.el, false);
      this._posizionaSubito(p.el, a);
      return;
    }
    const tappe = !diretto && this.opz.cavalloAElle && tipo(p.codice) === 'N' ? this._percorsoCavallo(da, a) : [a];
    const scia = tappe.length > 1 && this.opz.sciaCavallo;
    if (scia) { clearTimeout(this._timerScia); this.togliSegni('scia'); this.segna(da, 'scia'); }
    p.el.classList.add('pezzo--in-movimento');
    let partenza = da;
    for (const tappa of tappe) {
      if (scia) this.segna(this._caseTra(partenza, tappa), 'scia');
      this._posiziona(p.el, tappa);
      await attendi(this.opz.durata);
      partenza = tappa;
    }
    p.el.classList.remove('pezzo--in-movimento');
    if (scia) this._timerScia = setTimeout(() => this.togliSegni('scia'), 700);
    if (catturato) this._eliminaPezzo(catturato.el, true); // viene "mangiato" quando l'altro arriva
  }

  /** Gira la scacchiera. */
  gira(orientamento = this.opz.orientamento === 'w' ? 'b' : 'w') {
    this.opz.orientamento = orientamento;
    this._disegnaCase();
    for (const [c, p] of this.pezzi) this._posizionaSubito(p.el, c);
    for (const [c, el] of this.oggetti) this._posizionaSubito(el, c);
  }

  mostraCoordinate(si = true) {
    this.opz.coordinate = si;
    this._disegnaCase();
  }

  // ---------------------------------------------------------- segni sulle case

  /**
   * Aggiunge un segno colorato alle case. Classi disponibili (scacchiera.css):
   * selezionata, possibile, cattura, sopra, ultima, giusta, sbagliata, evidenziata.
   */
  segna(caseDaSegnare, classe) {
    for (const c of [].concat(caseDaSegnare)) this.caseEl.get(c)?.classList.add('casa--' + classe);
  }

  togliSegni(classe) {
    for (const el of this.caseEl.values()) {
      if (classe) el.classList.remove('casa--' + classe);
      else el.className = el.className.split(' ').filter((k) => !k.startsWith('casa--') || k === 'casa--chiara' || k === 'casa--scura').join(' ');
    }
  }

  elementoCasa(c) { return this.caseEl.get(c); }

  // ---------------------------------------------------------- oggetti sulle case (stelle, bersagli…)

  /** contenuto: stringa HTML oppure elemento. */
  aggiungiOggetto(c, contenuto, classe = '') {
    this.togliOggetto(c, { animazione: false });
    const el = document.createElement('div');
    el.className = 'oggetto oggetto--entra ' + classe;
    if (typeof contenuto === 'string') el.innerHTML = contenuto; else el.append(contenuto);
    this._posiziona(el, c);
    this.livelloOggetti.append(el);
    this.oggetti.set(c, el);
    return el;
  }

  togliOggetto(c, { animazione = true } = {}) {
    const el = this.oggetti.get(c);
    if (!el) return;
    this.oggetti.delete(c);
    if (!animazione) { el.remove(); return; }
    el.classList.add('oggetto--esce');
    setTimeout(() => el.remove(), 400);
  }

  oggettoIn(c) { return this.oggetti.get(c) ?? null; }

  togliOggetti() { for (const c of [...this.oggetti.keys()]) this.togliOggetto(c, { animazione: false }); }

  // ---------------------------------------------------------- selezione

  seleziona(c) {
    this.deseleziona();
    if (!c) return;
    this.selezionata = c;
    this.segna(c, 'selezionata');
    if (this.opz.mostraMosse) {
      for (const dest of this._mosse(c) ?? []) this.segna(dest, this.pezzi.has(dest) || this.oggetti.has(dest) ? 'cattura' : 'possibile');
    }
    this.opz.suSelezione?.(c, this);
  }

  deseleziona() {
    if (!this.selezionata) return;
    this.selezionata = null;
    this.togliSegni('selezionata');
    this.togliSegni('possibile');
    this.togliSegni('cattura');
    this.opz.suSelezione?.(null, this);
  }

  /** Fa "tremare" un pezzo (per dire gentilmente "no"). */
  scuoti(c) {
    const el = this.pezzi.get(c)?.el;
    if (!el) return;
    el.classList.remove('pezzo--no');
    void el.offsetWidth;
    el.classList.add('pezzo--no');
    setTimeout(() => el.classList.remove('pezzo--no'), 450);
  }

  // ---------------------------------------------------------- interni

  _casaDaGriglia(col, riga) {
    return this.opz.orientamento === 'w' ? COLONNE[col] + (8 - riga) : COLONNE[7 - col] + (riga + 1);
  }

  _grigliaDaCasa(c) {
    const f = COLONNE.indexOf(c[0]), t = Number(c[1]);
    return this.opz.orientamento === 'w' ? { col: f, riga: 8 - t } : { col: 7 - f, riga: t - 1 };
  }

  _disegnaCase() {
    this.griglia.replaceChildren();
    this.caseEl.clear();
    for (let riga = 0; riga < 8; riga++) {
      for (let col = 0; col < 8; col++) {
        const c = this._casaDaGriglia(col, riga);
        const el = document.createElement('div');
        el.className = 'casa ' + ((col + riga) % 2 === 0 ? 'casa--chiara' : 'casa--scura');
        el.dataset.casa = c;
        if (this.opz.coordinate) {
          if (riga === 7) el.insertAdjacentHTML('beforeend', `<span class="coord coord--colonna">${c[0]}</span>`);
          if (col === 0) el.insertAdjacentHTML('beforeend', `<span class="coord coord--traversa">${c[1]}</span>`);
        }
        this.griglia.append(el);
        this.caseEl.set(c, el);
      }
    }
  }

  _posiziona(el, c) {
    const { col, riga } = this._grigliaDaCasa(c);
    el.style.transform = `translate(${col * 100}%, ${riga * 100}%)`;
  }

  /** Case toccate dal cavallo: prima il tratto lungo (2 case), poi quello corto. */
  _percorsoCavallo(da, a) {
    const p = coordinate(da), q = coordinate(a);
    const dc = q.c - p.c, dr = q.r - p.r;
    if (Math.abs(dc * dr) !== 2) return [a]; // non è un salto a L
    const angolo = Math.abs(dc) === 2 ? casa(q.c, p.r) : casa(p.c, q.r);
    return [angolo, a];
  }

  /** Case in linea retta da `da` (esclusa) ad `a` (inclusa). */
  _caseTra(da, a) {
    const p = coordinate(da), q = coordinate(a);
    const dc = Math.sign(q.c - p.c), dr = Math.sign(q.r - p.r);
    const elenco = [];
    for (let c = p.c + dc, r = p.r + dr; ; c += dc, r += dr) {
      elenco.push(casa(c, r));
      if (c === q.c && r === q.r) break;
    }
    return elenco;
  }

  _eliminaPezzo(el, animazione) {
    if (!animazione) { el.remove(); return; }
    el.classList.add('pezzo--esce');
    setTimeout(() => el.remove(), this.opz.durata);
  }

  _posizionaSubito(el, c) {
    el.style.transition = 'none';
    this._posiziona(el, c);
    void el.offsetWidth;
    el.style.transition = '';
  }

  _casaDaPunto(x, y, rect = this.el.getBoundingClientRect()) {
    const col = Math.floor(((x - rect.left) / rect.width) * 8);
    const riga = Math.floor(((y - rect.top) / rect.height) * 8);
    if (col < 0 || col > 7 || riga < 0 || riga > 7) return null;
    return this._casaDaGriglia(col, riga);
  }

  _mosse(da) {
    return this.opz.mossePossibili ? this.opz.mossePossibili(da, this) : null;
  }

  _puoSelezionare(c) {
    const p = this.pezzi.get(c);
    if (!p) return false;
    if (this.opz.puoSelezionare) return this.opz.puoSelezionare(c, p.codice, this);
    return this.opz.colori.includes(p.codice[0]);
  }

  _giu(e) {
    if (!this.opz.interattiva || this.occupata || this.premuto) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const rect = this.el.getBoundingClientRect();
    const c = this._casaDaPunto(e.clientX, e.clientY, rect);
    if (!c) return;
    e.preventDefault();
    this.el.setPointerCapture(e.pointerId);
    this.premuto = { id: e.pointerId, casa: c, x0: e.clientX, y0: e.clientY, rect, trascina: false, eraSelezionata: this.selezionata === c };
    if (this._puoSelezionare(c) && this.selezionata !== c) this.seleziona(c);
  }

  _sposta(e) {
    const pr = this.premuto;
    if (!pr || e.pointerId !== pr.id || !this.selezionata || pr.casa !== this.selezionata) return;
    const p = this.pezzi.get(this.selezionata);
    if (!pr.trascina) {
      if (Math.hypot(e.clientX - pr.x0, e.clientY - pr.y0) < SOGLIA_TRASCINAMENTO) return;
      pr.trascina = true;
      p.el.classList.add('pezzo--trascinato');
    }
    const lato = pr.rect.width / 8;
    const x = e.clientX - pr.rect.left - lato / 2;
    const y = e.clientY - pr.rect.top - lato / 2 - lato * SOLLEVAMENTO;
    p.el.style.transform = `translate(${(x / lato) * 100}%, ${(y / lato) * 100}%)`;
    const sopra = this._casaDaPunto(e.clientX, e.clientY - lato * SOLLEVAMENTO, pr.rect);
    if (sopra !== pr.sopra) {
      this.togliSegni('sopra');
      if (sopra) this.segna(sopra, 'sopra');
      pr.sopra = sopra;
    }
  }

  _su(e) {
    const pr = this.premuto;
    if (!pr || e.pointerId !== pr.id) return;
    this.premuto = null;
    this.togliSegni('sopra');

    if (pr.trascina) {
      const da = this.selezionata;
      const p = this.pezzi.get(da);
      p.el.classList.remove('pezzo--trascinato');
      const lato = pr.rect.width / 8;
      const a = this._casaDaPunto(e.clientX, e.clientY - lato * SOLLEVAMENTO, pr.rect);
      if (a && a !== da) this._tenta(da, a, { trascinato: true });
      else this._posiziona(p.el, da); // torna al suo posto
      return;
    }

    // Tocco semplice
    const c = pr.casa;
    if (this.opz.suTocco?.(c, this) === true) return;
    if (this.selezionata && c !== this.selezionata && !this._puoSelezionare(c)) {
      this._tenta(this.selezionata, c);
    } else if (c === this.selezionata && pr.eraSelezionata) {
      this.deseleziona();
    }
  }

  _annulla(e) {
    const pr = this.premuto;
    if (!pr || e.pointerId !== pr.id) return;
    this.premuto = null;
    this.togliSegni('sopra');
    if (pr.trascina && this.selezionata) {
      const p = this.pezzi.get(this.selezionata);
      p.el.classList.remove('pezzo--trascinato');
      this._posiziona(p.el, this.selezionata);
    }
  }

  async _tenta(da, a, { trascinato = false } = {}) {
    const p = this.pezzi.get(da);
    if (!p) return;
    const mossa = { da, a, pezzo: p.codice, cattura: this.pezzoIn(a) };
    const consentite = this._mosse(da);
    const valida = !consentite || consentite.includes(a);
    this.occupata = true;
    let ok = valida;
    if (ok && this.opz.suMossa) ok = (await this.opz.suMossa(mossa, this)) !== false;

    if (!ok) {
      this._posiziona(p.el, da);
      this.deseleziona(); // il prossimo tocco sul pezzo lo riseleziona
      this.occupata = false;
      this.opz.suRifiuto?.(mossa, this, { valida });
      await attendi(this.opz.durata);
      this.scuoti(da);
      return;
    }

    this.deseleziona();
    await this.muovi(da, a, { diretto: trascinato });
    this.occupata = false;
    this.opz.dopoMossa?.(mossa, this);
  }
}
