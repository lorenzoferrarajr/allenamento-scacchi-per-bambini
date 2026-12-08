// Gioco 6 — Quanto vale? Il valore dei pezzi: confronti, somme, la cattura migliore.
import { Scacchiera } from '../../shared/js/scacchiera.js';
import { VALORI, NOMI, nomeConArticolo, caseRaggiungibili, leggiFen, colore, tipo } from '../../shared/js/pezzi.js';
import { istruzione } from '../../shared/js/ui.js';
import { suona, parla } from '../../shared/js/audio.js';
import { scuoti } from '../../shared/js/feedback.js';
import { avviaGioco } from '../../shared/js/gioco.js';
import { caricaLivelli } from '../../shared/js/livelli.js';
import { stelleDaErrori } from '../../shared/js/progressi.js';

const area = document.querySelector('#tavolo');
const immagine = (codice) => new URL(`../../shared/img/pezzi/${codice}.svg`, import.meta.url).href;
const attendi = (ms) => new Promise((ok) => setTimeout(ok, ms));
const ORDINE = ['P', 'N', 'B', 'R', 'Q'];
const PUNTI = (n) => (n === 1 ? '1 punto' : `${n} punti`);
const aCaso = (lista) => lista[Math.floor(Math.random() * lista.length)];
const mescola = (lista) => {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// Contenitore: legenda (facoltativa) + zona di gioco
let zona, scacchiera = null;
function preparaArea(liv) {
  area.replaceChildren();
  const box = document.createElement('div');
  box.className = 'quanto-vale' + (liv.legenda ? ' con-legenda' : '');
  if (liv.legenda) {
    const leg = document.createElement('div');
    leg.className = 'legenda';
    leg.setAttribute('aria-label', 'Valori dei pezzi');
    leg.innerHTML = ORDINE.map((t) => `<div class="legenda__voce"><img src="${immagine('w' + t)}" alt="${NOMI[t]}"><span>${VALORI[t]}</span></div>`).join('');
    box.append(leg);
  }
  zona = document.createElement('div');
  zona.className = 'zona-carte';
  box.append(zona);
  area.append(box);
}

/** Presentazione dei valori: tutti i pezzi con il loro numero. */
function tabella() {
  return new Promise((ok) => {
    const el = document.createElement('div');
    el.className = 'sovrapposizione';
    el.innerHTML = `<div class="finestra">
      <h1 class="finestra__titolo">Quanto VALE?</h1>
      <div class="tabella-valori">${ORDINE.map((t) => `<figure><img src="${immagine('w' + t)}" alt="${NOMI[t]}"><figcaption>${VALORI[t]}</figcaption></figure>`).join('')}</div>
      <div class="finestra__pulsanti">
        <button class="pulsante pulsante--grande" type="button" data-azione="ascolta" aria-label="Ascolta di nuovo">🔊</button>
        <button class="pulsante pulsante--grande pulsante--verde" type="button" data-azione="avanti" aria-label="Avanti">▶</button>
      </div>
    </div>`;
    document.body.append(el);
    const voce = 'Ogni pezzo vale dei punti. Il pedone vale 1. Il cavallo e l\'alfiere valgono 3. La torre vale 5. La donna vale 9: è la più forte! Il re non ha prezzo: è il pezzo più importante.';
    parla(voce);
    el.querySelector('[data-azione=ascolta]').addEventListener('click', () => parla(voce));
    el.querySelector('[data-azione=avanti]').addEventListener('click', () => { suona('tocco'); el.remove(); ok(); }, { once: true });
  });
}

async function gioca(liv) {
  if (scacchiera) { scacchiera.el.remove(); scacchiera = null; }
  preparaArea(liv);
  if (liv.tabella) await tabella();
  if (liv.tipo === 'somma') return somma(liv);
  if (liv.tipo === 'cattura') return cattura(liv);
  return confronta(liv);
}

// ---------- Quale vale di più? ----------
function confronta(liv) {
  const coppie = [];
  for (const a of liv.pezzi) for (const b of liv.pezzi) if (a < b && VALORI[a] !== VALORI[b]) coppie.push([a, b]);
  const domande = [];
  while (domande.length < liv.turni) domande.push(...mescola(coppie));
  domande.length = liv.turni;

  return new Promise((fine) => {
    let turno = 0, errori = 0, bloccato = false;
    const avanzamento = document.createElement('div');
    avanzamento.className = 'avanzamento';
    avanzamento.innerHTML = '<i></i>'.repeat(liv.turni);
    const griglia = document.createElement('div');
    griglia.className = 'carte';
    griglia.style.setProperty('--colonne', 2);
    griglia.style.setProperty('--righe', 1);
    zona.append(avanzamento, griglia);

    function nuovoTurno() {
      bloccato = false;
      const [a, b] = mescola(domande[turno]);
      const colori = aCaso(['w', 'b']);
      griglia.replaceChildren(...[a, b].map((t) => {
        const el = document.createElement('button');
        el.type = 'button';
        el.className = 'carta carta--entra';
        el.dataset.tipo = t;
        el.innerHTML = `<img src="${immagine(colori + t)}" alt="${NOMI[t]}">`;
        el.addEventListener('click', () => tocca(el, t, a === t ? b : a));
        return el;
      }));
      istruzione('Quale vale DI PIÙ?', { voce: turno === 0 ? 'Quale pezzo vale di più? Toccalo!' : 'E adesso?' });
    }

    function mostraValori() {
      for (const el of griglia.children) el.insertAdjacentHTML('beforeend', `<span class="carta__valore">${VALORI[el.dataset.tipo]}</span>`);
    }

    function tocca(el, t, altro) {
      if (bloccato) return;
      bloccato = true;
      mostraValori();
      if (VALORI[t] > VALORI[altro]) {
        el.classList.add('carta--giusta');
        suona('giusto');
        avanzamento.children[turno].classList.add('fatto');
        turno++;
        setTimeout(() => (turno < liv.turni ? nuovoTurno() : fine(stelleDaErrori(errori))), 1100);
      } else {
        errori++;
        suona('errore');
        scuoti(el);
        parla(`${nomeConArticolo(t)} vale ${VALORI[t]}, ${nomeConArticolo(altro)} vale ${VALORI[altro]}!`);
        setTimeout(() => { griglia.querySelectorAll('.carta__valore').forEach((v) => v.remove()); bloccato = false; }, 2200);
      }
    }

    nuovoTurno();
  });
}

// ---------- Quanti punti? ----------
function somma(liv) {
  return new Promise((fine) => {
    let turno = 0, errori = 0, bloccato = false;
    const avanzamento = document.createElement('div');
    avanzamento.className = 'avanzamento';
    avanzamento.innerHTML = '<i></i>'.repeat(liv.gruppi.length);
    const box = document.createElement('div');
    box.className = 'somma';
    zona.append(avanzamento, box);

    function nuovoTurno() {
      bloccato = false;
      const gruppo = liv.gruppi[turno];
      const totale = gruppo.reduce((s, t) => s + VALORI[t], 0);
      const risposte = new Set([totale]);
      while (risposte.size < 3) {
        const r = totale + aCaso([-3, -2, -1, 1, 2, 3]);
        if (r > 0) risposte.add(r);
      }
      box.innerHTML = `
        <div class="somma__pezzi">${gruppo.map((t) => `<img src="${immagine('w' + t)}" alt="${NOMI[t]}">`).join('<span class="somma__piu">+</span>')}</div>
        <div class="somma__risposte">${mescola([...risposte]).map((n) => `<button class="numero" type="button" data-n="${n}">${n}</button>`).join('')}</div>`;
      box.querySelectorAll('.numero').forEach((b) => b.addEventListener('click', () => tocca(b, Number(b.dataset.n), totale, gruppo)));
      istruzione('Quanti PUNTI in tutto?', { voce: turno === 0 ? 'Conta i punti di tutti i pezzi. Quanti sono in tutto?' : 'Quanti punti?' });
    }

    function tocca(b, n, totale, gruppo) {
      if (bloccato) return;
      if (n === totale) {
        bloccato = true;
        b.classList.add('numero--giusto');
        suona('giusto');
        parla(gruppo.map((t) => VALORI[t]).join(' più ') + ` fa ${totale}!`);
        avanzamento.children[turno].classList.add('fatto');
        turno++;
        setTimeout(() => (turno < liv.gruppi.length ? nuovoTurno() : fine(stelleDaErrori(errori))), 1800);
      } else {
        errori++;
        suona('errore');
        scuoti(b);
        b.disabled = true;
        b.style.opacity = 0.35;
      }
    }

    nuovoTurno();
  });
}

// ---------- Mangia il pezzo che vale di più ----------
function cattura(liv) {
  let eroe = null;
  scacchiera = new Scacchiera(zona, {
    puoSelezionare: (c) => c === eroe,
    mossePossibili: (da, s) => caseRaggiungibili(da, s.mappa()).filter((m) => m.cattura).map((m) => m.casa),
    suRifiuto: () => suona('errore'),
  });
  const sc = scacchiera;

  return new Promise((fine) => {
    let indice = 0, errori = 0, massimo = 0;
    function prepara() {
      const pezzi = leggiFen(liv.posizioni[indice]);
      sc.posizione(liv.posizioni[indice]);
      sc.togliSegni();
      eroe = [...pezzi].find(([, c]) => colore(c) === 'w')[0];
      massimo = Math.max(...caseRaggiungibili(eroe, pezzi).filter((x) => x.cattura).map((x) => VALORI[tipo(pezzi.get(x.casa))]));
      sc.opz.interattiva = true;
      istruzione('Mangia il pezzo che vale DI PIÙ!', { voce: indice === 0 ? 'Puoi mangiare più pezzi: scegli quello che vale di più!' : 'E adesso?' });
    }
    sc.opz.dopoMossa = async (m) => {
      sc.opz.interattiva = false;
      suona('cattura');
      if (VALORI[tipo(m.cattura)] === massimo) {
        sc.segna(m.a, 'giusta');
        suona('giusto');
        parla(`Sì! ${nomeConArticolo(tipo(m.cattura))} vale ${PUNTI(massimo)}!`);
        await attendi(1600);
        if (++indice < liv.posizioni.length) prepara();
        else fine(stelleDaErrori(errori, 1));
      } else {
        errori++;
        sc.segna(m.a, 'sbagliata');
        parla(`${nomeConArticolo(tipo(m.cattura))} vale solo ${PUNTI(VALORI[tipo(m.cattura)])}. C'è di meglio!`);
        await attendi(2200);
        prepara();
      }
    };
    prepara();
  });
}

avviaGioco({
  id: 'quanto-vale',
  titolo: 'Quanto vale?',
  icona: immagine('wQ'),
  livelli: await caricaLivelli(),
  gioca,
});
