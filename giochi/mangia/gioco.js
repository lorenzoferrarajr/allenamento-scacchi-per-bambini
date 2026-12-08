// Gioco 4 — Mangia! Catturare i pezzi; poi solo quelli che nessuno difende.
import { Scacchiera } from '../../shared/js/scacchiera.js';
import { nomeConArticolo, caseRaggiungibili, attaccanti, colore, tipo } from '../../shared/js/pezzi.js';
import { istruzione, schermataPresentazione } from '../../shared/js/ui.js';
import { suona, parla } from '../../shared/js/audio.js';
import { avviaGioco } from '../../shared/js/gioco.js';
import { caricaLivelli } from '../../shared/js/livelli.js';
import { stelleDaErrori } from '../../shared/js/progressi.js';
import { mosseMinime } from '../../shared/js/ricerca.js';

const immagine = (codice) => new URL(`../../shared/img/pezzi/${codice}.svg`, import.meta.url).href;
const attendi = (ms) => new Promise((ok) => setTimeout(ok, ms));
const RIFIUTI_PRIMA_DELL_AIUTO = 2;
const FEMMINILI = new Set(['Q', 'R']);

const INTRO = {
  mangiare: { immagine: 'bP', testo: 'Si MANGIA così!', voce: 'Per mangiare un pezzo nemico, vai sulla sua casa! Il pezzo mangiato esce dalla scacchiera.' },
  pedone: { immagine: 'wP', testo: 'Il PEDONE mangia in DIAGONALE', voce: 'Attenzione: il pedone cammina dritto, ma mangia in diagonale, un passo avanti di lato!' },
  difesi: { immagine: 'bN', testo: 'Attenzione ai pezzi DIFESI!', voce: "Un pezzo è difeso quando un suo amico lo protegge. Se lo mangi, l'amico mangia te! Mangia solo il pezzo che nessuno difende." },
};

let eroe = null;
let suDopoMossa = null;
let suRifiutoMossa = null;

const sc = new Scacchiera(document.querySelector('#tavolo'), {
  puoSelezionare: (c) => c === eroe,
  dopoMossa: (m, s) => { eroe = m.a; s.togliSegni('ultima'); s.segna([m.da, m.a], 'ultima'); suDopoMossa?.(m); },
  suRifiuto: () => { suona('errore'); suRifiutoMossa?.(); },
});

const neriRimasti = () => [...sc.mappa().values()].filter((c) => colore(c) === 'b').length;

async function gioca(liv) {
  sc.opz.interattiva = false;
  if (liv.intro) {
    const i = INTRO[liv.intro];
    await schermataPresentazione({ immagine: immagine(i.immagine), testo: i.testo, voce: i.voce });
  }
  sc.togliSegni();
  sc.opz.interattiva = true;
  return liv.tipo === 'sicuro' ? giocaSicuro(liv) : giocaTutti(liv);
}

// ---------- Mangia tutti i pezzi (fermi) ----------
function giocaTutti(liv) {
  sc.posizione('8/8/8/8/8/8/8/8');
  for (const [c, codice] of Object.entries(liv.nemici)) sc.metti(c, codice);
  sc.metti(liv.da, 'w' + liv.pezzo);
  eroe = liv.da;
  sc.opz.mossePossibili = (da, s) => caseRaggiungibili(da, s.mappa()).map((m) => m.casa);
  sc.opz.mostraMosse = !!liv.aiuto;
  const nome = nomeConArticolo(liv.pezzo);
  const testo = `Mangia tutti i pezzi NERI con ${nome.toUpperCase()}!`;
  istruzione(testo, { voce: `I pezzi neri dormono. Mangiali tutti con ${nome}!` });

  const ottimo = mosseMinime(liv);
  let mosse = 0, rifiuti = 0;
  return new Promise((fine) => {
    suDopoMossa = (m) => {
      mosse++;
      suona(m.cattura ? 'cattura' : 'mossa');
      if (neriRimasti() === 0) {
        suDopoMossa = null;
        sc.opz.interattiva = false;
        setTimeout(() => suona('giusto'), 300);
        setTimeout(() => fine(mosse <= ottimo ? 3 : mosse <= ottimo + 2 ? 2 : 1), 1000);
      }
    };
    suRifiutoMossa = () => {
      if (++rifiuti >= RIFIUTI_PRIMA_DELL_AIUTO && !sc.opz.mostraMosse) {
        sc.opz.mostraMosse = true;
        sc.seleziona(eroe);
        istruzione(testo, { voce: 'Ti aiuto io: guarda i pallini!' });
      }
    };
  });
}

// ---------- Mangia solo il pezzo non difeso ----------
function giocaSicuro(liv) {
  let indice = 0, errori = 0;
  sc.opz.mostraMosse = true;
  // si possono solo fare catture
  sc.opz.mossePossibili = (da, s) => caseRaggiungibili(da, s.mappa()).filter((m) => m.cattura).map((m) => m.casa);

  return new Promise((fine) => {
    function prepara() {
      sc.posizione(liv.posizioni[indice]);
      sc.togliSegni();
      eroe = [...sc.mappa()].find(([, c]) => colore(c) === 'w')[0];
      sc.opz.interattiva = true;
      istruzione('Mangia il pezzo che NESSUNO difende!', { voce: indice === 0 ? 'Mangia il pezzo che nessuno difende!' : 'Bene! Adesso un altro.' });
    }

    suDopoMossa = async (m) => {
      sc.opz.interattiva = false;
      suona('cattura');
      const difensori = attaccanti(m.a, 'b', sc.mappa());
      if (difensori.length) {
        // Il pezzo era difeso: un nero mangia il nostro pezzo
        errori++;
        await attendi(450);
        sc.segna(m.a, 'sbagliata');
        await sc.muovi(difensori[0], m.a);
        suona('cattura');
        const t = tipo(m.cattura);
        parla(`Ops! ${nomeConArticolo(t)} era ${FEMMINILI.has(t) ? 'difesa' : 'difeso'}!`);
        await attendi(1800);
        prepara();
        return;
      }
      sc.segna(m.a, 'giusta');
      suona('giusto');
      await attendi(1000);
      if (++indice < liv.posizioni.length) prepara();
      else fine(stelleDaErrori(errori, 1));
    };
    suRifiutoMossa = null;
    prepara();
  });
}

avviaGioco({
  id: 'mangia',
  titolo: 'Mangia!',
  icona: immagine('wR'),
  livelli: await caricaLivelli(),
  gioca,
});
