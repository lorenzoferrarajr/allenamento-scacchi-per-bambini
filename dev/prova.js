// Pagina di prova del motore condiviso (non fa parte dell'app pubblicata in cache).
import { Scacchiera } from '../shared/js/scacchiera.js';
import { POSIZIONE_INIZIALE, nomeConArticolo } from '../shared/js/pezzi.js';
import { suona } from '../shared/js/audio.js';
import { creaBarra, istruzione, schermataInizio, schermataVittoria } from '../shared/js/ui.js';
import { salvaLivello, totaleStelle } from '../shared/js/progressi.js';

const URL_STELLA = new URL('../shared/img/icone/stella.svg', import.meta.url).href;
const stato = document.querySelector('#stato');

// Livelli di prova "raccogli le stelle"
const STELLE = {
  R: { da: 'a1', stelle: ['a5', 'e5', 'e8', 'h8'] },
  B: { da: 'c1', stelle: ['e3', 'g5', 'd8', 'a5'] },
  N: { da: 'b1', stelle: ['c3', 'e4', 'f6', 'd7'] },
};

let modo = 'libero';
let mosse = 0;
let pezzoStelle = null;

creaBarra();

const sc = new Scacchiera(document.querySelector('#tavolo'), {
  colori: ['w', 'b'],
  dopoMossa(mossa, s) {
    suona(mossa.cattura ? 'cattura' : 'mossa');
    s.togliSegni('ultima');
    s.segna([mossa.da, mossa.a], 'ultima');
    stato.textContent = `${mossa.pezzo} ${mossa.da}→${mossa.a}  |  ${s.fen()}`;
    if (modo === 'stelle') raccogli(mossa.a);
  },
  suRifiuto() { suona('errore'); },
});

function libero() {
  modo = 'libero';
  sc.opz.colori = ['w', 'b'];
  sc.togliOggetti();
  sc.togliSegni();
  sc.posizione(POSIZIONE_INIZIALE);
  istruzione('Muovi i pezzi come vuoi!');
}

function stelle(tipo) {
  modo = 'stelle';
  pezzoStelle = tipo;
  mosse = 0;
  const liv = STELLE[tipo];
  sc.opz.colori = ['w'];
  sc.togliSegni();
  sc.posizione('8/8/8/8/8/8/8/8');
  sc.metti(liv.da, 'w' + tipo);
  sc.togliOggetti();
  liv.stelle.forEach((c, i) => setTimeout(() => sc.aggiungiOggetto(c, `<img src="${URL_STELLA}" alt="stella">`, 'oggetto--fluttua'), i * 120));
  istruzione(`Prendi tutte le stelle con ${nomeConArticolo(tipo)}!`);
}

async function raccogli(c) {
  mosse++;
  if (sc.oggettoIn(c)) {
    sc.togliOggetto(c);
    suona('stella');
  }
  if (sc.oggetti.size === 0) {
    const ottimo = STELLE[pezzoStelle].stelle.length;
    const voto = mosse <= ottimo ? 3 : mosse <= ottimo + 2 ? 2 : 1;
    salvaLivello('prova', pezzoStelle, voto);
    stato.textContent += `  |  mosse: ${mosse}, stelle totali prova: ${totaleStelle('prova')}`;
    const scelta = await schermataVittoria({ stelle: voto });
    if (scelta === 'ancora') stelle(pezzoStelle);
    else stelle({ R: 'B', B: 'N', N: 'R' }[pezzoStelle]);
  }
}

document.querySelector('.comandi').addEventListener('click', async (e) => {
  const azione = e.target.closest('button')?.dataset.azione;
  if (!azione) return;
  if (azione === 'libero') libero();
  else if (azione.startsWith('stelle-')) stelle(azione.slice(-1));
  else if (azione === 'gira') sc.gira();
  else if (azione === 'coord') sc.mostraCoordinate(!sc.opz.coordinate);
  else if (azione === 'vittoria') await schermataVittoria({ stelle: 2, testo: 'Prova vittoria!' });
});

await schermataInizio({ titolo: 'Prova scacchiera', icona: '../shared/img/pezzi/wN.svg' });
stelle('R');
