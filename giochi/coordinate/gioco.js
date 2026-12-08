// Gioco 10 — Dove si trova? Ogni casa ha un nome: una lettera (colonna) e un numero (traversa).
import { Scacchiera } from '../../shared/js/scacchiera.js';
import { COLONNE as LETTERE } from '../../shared/js/pezzi.js';
import { istruzione, schermataPresentazione } from '../../shared/js/ui.js';
import { suona, parla } from '../../shared/js/audio.js';
import { scuoti } from '../../shared/js/feedback.js';
import { avviaGioco } from '../../shared/js/gioco.js';
import { caricaLivelli } from '../../shared/js/livelli.js';
import { stelleDaErrori } from '../../shared/js/progressi.js';

const COLONNE = [...LETTERE]; // 'abcdefgh' → ['a', …, 'h']
const ICONA = '../../shared/img/icone/coordinate.svg';
const URL_STELLA = new URL('../../shared/img/icone/stella.svg', import.meta.url).href;
const attendi = (ms) => new Promise((ok) => setTimeout(ok, ms));
const mescola = (lista) => {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};

// Come si pronunciano le lettere (la sintesi vocale leggerebbe "e" come congiunzione, "h" muta…)
const LETTERA_VOCE = { a: 'a', b: 'bi', c: 'ci', d: 'di', e: 'e', f: 'effe', g: 'gi', h: 'acca' };
const NUMERO_VOCE = ['', 'uno', 'due', 'tre', 'quattro', 'cinque', 'sei', 'sette', 'otto'];
const scritto = (c) => c.toUpperCase();
const detto = (c) => `${LETTERA_VOCE[c[0]]}, ${NUMERO_VOCE[c[1]]}`;

// Spiegazioni mostrate la prima volta che si incontra un tipo di livello
const PRESENTAZIONI = {
  colonna: {
    testo: 'Ogni COLONNA ha una LETTERA',
    voce: 'Guarda sotto la scacchiera: ogni colonna ha una lettera. A, bi, ci, di, e, effe, gi, acca.',
  },
  traversa: {
    testo: 'Ogni TRAVERSA ha un NUMERO',
    voce: 'Guarda a sinistra: ogni traversa ha un numero, da uno a otto. Il bianco parte dalle traverse uno e due.',
  },
  casa: {
    testo: 'Ogni casa ha un NOME: lettera + numero',
    voce: 'Ogni casa ha un nome: prima la lettera della colonna, poi il numero della traversa. Per esempio, e, quattro!',
  },
  nome: {
    testo: 'Come si chiama la casa della stella?',
    voce: 'Adesso guarda la stella e trova il nome della sua casa: prima la lettera sotto, poi il numero a sinistra.',
  },
};

// ---------- Costruzione della scena ----------
const area = document.querySelector('#tavolo');
let sc = null, numeri = null, lettere = null, nomi = null;
let suTocco = null;

function preparaScena(conCarte) {
  area.replaceChildren();
  const box = document.createElement('div');
  box.className = 'coordinate' + (conCarte ? ' con-carte' : '');
  const tavola = document.createElement('div');
  tavola.className = 'tavola-coordinate';
  numeri = document.createElement('div');
  numeri.className = 'etichette etichette--numeri';
  numeri.innerHTML = [8, 7, 6, 5, 4, 3, 2, 1].map((n) => `<span data-traversa="${n}">${n}</span>`).join('');
  lettere = document.createElement('div');
  lettere.className = 'etichette etichette--lettere';
  lettere.innerHTML = COLONNE.map((l) => `<span data-colonna="${l}">${l.toUpperCase()}</span>`).join('');
  tavola.append(numeri, lettere);
  box.append(tavola);
  if (conCarte) {
    nomi = document.createElement('div');
    nomi.className = 'nomi';
    box.append(nomi);
  } else nomi = null;
  area.append(box);
  sc = new Scacchiera(tavola, {
    mostraMosse: false,
    suTocco: (c) => { suTocco?.(c); return true; },
  });
}

function accendi({ colonna, traversa } = {}) {
  lettere.querySelectorAll('span').forEach((s) => s.classList.toggle('accesa', s.dataset.colonna === colonna));
  numeri.querySelectorAll('span').forEach((s) => s.classList.toggle('accesa', s.dataset.traversa === traversa));
}

const caseColonna = (l) => [1, 2, 3, 4, 5, 6, 7, 8].map((n) => l + n);
const caseTraversa = (n) => COLONNE.map((l) => l + n);

function lampeggiaSbagliata(c) {
  sc.segna(c, 'sbagliata');
  setTimeout(() => sc.elementoCasa(c)?.classList.remove('casa--sbagliata'), 600);
}

// ---------- Un turno: tocca la colonna / la traversa / la casa ----------
function trovaSullaScacchiera(tipo, bersaglio, { aiuto }) {
  return new Promise((fine) => {
    let errori = 0;
    let testo, voce, giusta, zona, luci;
    if (tipo === 'colonna') {
      testo = `Tocca la colonna ${bersaglio.toUpperCase()}!`;
      voce = `Tocca una casa della colonna ${LETTERA_VOCE[bersaglio]}!`;
      giusta = (c) => c[0] === bersaglio;
      zona = caseColonna(bersaglio);
      luci = { colonna: bersaglio };
    } else if (tipo === 'traversa') {
      testo = `Tocca la traversa ${bersaglio}!`;
      voce = `Tocca una casa della traversa ${NUMERO_VOCE[bersaglio]}!`;
      giusta = (c) => c[1] === bersaglio;
      zona = caseTraversa(bersaglio);
      luci = { traversa: bersaglio };
    } else {
      testo = `Trova la casa ${scritto(bersaglio)}!`;
      voce = `Trova la casa ${detto(bersaglio)}!`;
      giusta = (c) => c === bersaglio;
      zona = [bersaglio];
      luci = { colonna: bersaglio[0], traversa: bersaglio[1] };
    }
    accendi(aiuto ? luci : {});
    istruzione(testo, { voce });

    suTocco = async (c) => {
      if (giusta(c)) {
        suTocco = null;
        accendi(luci);
        sc.segna(zona, 'giusta');
        if (tipo === 'casa') sc.aggiungiOggetto(c, `<img src="${URL_STELLA}" alt="stella">`, 'oggetto--fluttua');
        suona('stella');
        await attendi(1000);
        sc.togliSegni();
        sc.togliOggetti();
        accendi({});
        fine(errori);
        return;
      }
      errori++;
      suona('errore');
      lampeggiaSbagliata(c);
      // Dire il nome della casa toccata aiuta a capire dove si è sbagliato
      if (tipo === 'casa') parla(`Questa è la casa ${detto(c)}. Cerca ${detto(bersaglio)}!`);
      if (errori === 2) {
        accendi(luci);
        sc.segna(tipo === 'casa' ? [...caseColonna(bersaglio[0]), ...caseTraversa(bersaglio[1])] : zona, 'evidenziata');
        istruzione(testo, { voce: tipo === 'casa'
          ? `Ti aiuto io: la casa ${detto(bersaglio)} è dove si incrociano le case blu!`
          : 'Ti aiuto io: tocca una casa blu!' });
      }
    };
  });
}

// ---------- Un turno: come si chiama la casa della stella? ----------
function nomeDellaCasa(bersaglio) {
  return new Promise((fine) => {
    let errori = 0;
    // Distrattori simili: stessa lettera o stesso numero, così bisogna guardare entrambi
    const simili = mescola([
      ...COLONNE.filter((l) => l !== bersaglio[0]).map((l) => l + bersaglio[1]),
      ...[1, 2, 3, 4, 5, 6, 7, 8].filter((n) => String(n) !== bersaglio[1]).map((n) => bersaglio[0] + n),
    ]).slice(0, 2);
    const scelte = mescola([bersaglio, ...simili]);
    sc.aggiungiOggetto(bersaglio, `<img src="${URL_STELLA}" alt="stella">`, 'oggetto--fluttua');
    istruzione('Come si chiama la casa della STELLA?');
    nomi.replaceChildren(...scelte.map((c) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'pulsante nome-casa';
      b.textContent = scritto(c);
      b.addEventListener('click', async () => {
        if (b.disabled) return;
        if (c === bersaglio) {
          nomi.querySelectorAll('button').forEach((x) => { x.disabled = true; });
          b.classList.add('nome-casa--giusta');
          accendi({ colonna: c[0], traversa: c[1] });
          sc.segna(c, 'giusta');
          suona('stella');
          parla(detto(c));
          await attendi(1200);
          sc.togliSegni();
          sc.togliOggetti();
          accendi({});
          nomi.replaceChildren();
          fine(errori);
          return;
        }
        errori++;
        b.disabled = true;
        b.classList.add('nome-casa--sbagliata');
        suona('errore');
        scuoti(b);
        parla(`No, ${detto(c)} è un'altra casa. Guarda la lettera sotto e il numero a sinistra!`);
        accendi({ colonna: bersaglio[0], traversa: bersaglio[1] });
      });
      return b;
    }));
  });
}

// ---------- Livello ----------
async function gioca(liv) {
  const turni = liv.bersagli.map((b) => (b.startsWith('nome:') ? { tipo: 'nome', casa: b.slice(5) } : { tipo: liv.tipo === 'misto' ? 'casa' : liv.tipo, casa: b }));
  preparaScena(turni.some((t) => t.tipo === 'nome'));
  if (liv.presentazione) {
    const p = PRESENTAZIONI[liv.presentazione];
    await schermataPresentazione({ immagine: ICONA, testo: p.testo, voce: p.voce });
  }
  let errori = 0;
  for (const t of turni) {
    errori += t.tipo === 'nome'
      ? await nomeDellaCasa(t.casa)
      : await trovaSullaScacchiera(t.tipo, t.casa, { aiuto: liv.aiuto });
  }
  suona('giusto');
  return stelleDaErrori(errori, Math.ceil(turni.length / 2));
}

avviaGioco({
  id: 'coordinate',
  titolo: 'Dove si trova?',
  icona: ICONA,
  livelli: await caricaLivelli(),
  gioca,
});
