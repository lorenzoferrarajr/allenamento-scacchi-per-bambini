// Gioco 3 — Come si muove? Raccogli le stelle con un pezzo alla volta.
import { Scacchiera } from '../../shared/js/scacchiera.js';
import { nomeConArticolo } from '../../shared/js/pezzi.js';
import { istruzione, schermataPresentazione } from '../../shared/js/ui.js';
import { suona } from '../../shared/js/audio.js';
import { avviaGioco } from '../../shared/js/gioco.js';
import { caricaLivelli } from '../../shared/js/livelli.js';
import { mosseMinime } from '../../shared/js/ricerca.js';
import { prendiStelle } from '../../shared/js/frasi.js';

const URL_STELLA = new URL('../../shared/img/icone/stella.svg', import.meta.url).href;
const immagine = (codice) => new URL(`../../shared/img/pezzi/${codice}.svg`, import.meta.url).href;
const RIFIUTI_PRIMA_DELL_AIUTO = 2;

const SPIEGAZIONI = {
  R: { testo: 'La TORRE va DRITTA', voce: 'La torre va dritta: avanti, indietro e di lato, di quante case vuole!' },
  B: { testo: "L'ALFIERE va in DIAGONALE", voce: "L'alfiere va in diagonale, di quante case vuole. Resta sempre sullo stesso colore!" },
  Q: { testo: 'La DONNA va dappertutto', voce: "La donna va dritta come la torre e in diagonale come l'alfiere. È fortissima!" },
  K: { testo: 'Il RE fa un passo', voce: 'Il re fa un passo alla volta, in tutte le direzioni.' },
  N: { testo: 'Il CAVALLO salta a L', voce: 'Il cavallo salta facendo una elle: due passi dritto e uno di lato. Può saltare sopra gli altri pezzi!' },
  P: { testo: 'Il PEDONE va avanti', voce: 'Il pedone va solo avanti, una casa alla volta. Dalla sua casa di partenza può fare due passi!' },
};

let eroe = null;    // casa del pezzo che si muove
let partita = null; // stato del livello in corso

const sc = new Scacchiera(document.querySelector('#tavolo'), {
  puoSelezionare: (c) => c === eroe,
  dopoMossa(mossa, s) {
    eroe = mossa.a;
    s.togliSegni('ultima');
    s.segna([mossa.da, mossa.a], 'ultima');
    if (!partita) return;
    partita.mosse++;
    if (s.oggettoIn(mossa.a)) {
      s.togliOggetto(mossa.a);
      suona('stella');
    } else {
      suona('mossa');
    }
    if (s.oggetti.size === 0) {
      const { mosse, ottimo, fine } = partita;
      partita = null;
      s.opz.interattiva = false;
      setTimeout(() => suona('giusto'), 300);
      setTimeout(() => fine(mosse <= ottimo ? 3 : mosse <= ottimo + 2 ? 2 : 1), 1000);
    }
  },
  suRifiuto(mossa, s) {
    suona('errore');
    if (!partita) return;
    partita.rifiuti++;
    if (!s.opz.mostraMosse && partita.rifiuti >= RIFIUTI_PRIMA_DELL_AIUTO) {
      s.opz.mostraMosse = true;
      s.seleziona(eroe);
      istruzione(partita.testo, { voce: 'Ti aiuto io: guarda i pallini!' });
    }
  },
});

async function gioca(liv) {
  const spiegazione = SPIEGAZIONI[liv.pezzo];
  if (liv.intro) {
    sc.opz.interattiva = false;
    await schermataPresentazione({ immagine: immagine('w' + liv.pezzo), testo: spiegazione.testo, voce: spiegazione.voce });
  }

  sc.posizione('8/8/8/8/8/8/8/8');
  sc.togliSegni();
  sc.togliOggetti();
  for (const [c, codice] of Object.entries(liv.altri ?? {})) sc.metti(c, codice);
  sc.metti(liv.da, 'w' + liv.pezzo);
  eroe = liv.da;
  sc.opz.mostraMosse = !!liv.aiuto;
  sc.opz.interattiva = true;
  liv.stelle.forEach((c, i) => setTimeout(() => sc.aggiungiOggetto(c, `<img src="${URL_STELLA}" alt="stella">`, 'oggetto--fluttua'), 200 + i * 150));

  const nome = nomeConArticolo(liv.pezzo);
  const testo = liv.istruzione ?? `Prendi le stelle con ${nome.toUpperCase()}!`;
  istruzione(testo, { voce: liv.voce ?? prendiStelle(liv.pezzo) });

  return new Promise((fine) => {
    partita = { mosse: 0, rifiuti: 0, ottimo: mosseMinime(liv), testo, fine };
  });
}

avviaGioco({
  id: 'come-si-muove',
  titolo: 'Come si muove?',
  icona: immagine('wN'),
  livelli: await caricaLivelli(),
  gioca,
});
