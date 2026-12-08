// ==========================================================
// Ciclo comune dei giochi a livelli:
// scelta livello → gioca → vittoria → ancora / avanti.
//
//   avviaGioco({
//     id: 'mio-gioco', titolo: 'Il mio gioco', icona: '...svg',
//     livelli,                               // array (es. da livelli.json)
//     gioca: async (livello, indice) => 3,   // stelle 1–3; 0 = non riuscito (si riprova)
//                                            // oppure { stelle, testo } per una frase su misura
//   });
// ==========================================================

import { creaBarra, schermataLivelli, schermataVittoria, schermataRiprova, numeroLivello } from './ui.js';
import { salvaLivello } from './progressi.js';
import { genere } from './impostazioni.js';

// Funzione e non costante: bimbo/bimba si può cambiare in ogni momento.
const FRASI = () => ({
  3: ['Fantastico!', 'Super!', 'Evviva!', 'Perfetto!', genere('Bravissimo!', 'Bravissima!'), genere('Sei un campione!', 'Sei una campionessa!')],
  2: ['Molto bene!', 'Ottimo lavoro!', genere('Bravo!', 'Brava!')],
  1: ["Ce l'hai fatta!", 'Ben fatto!', genere('Bravo, continua così!', 'Brava, continua così!')],
});
const aCaso = (lista) => lista[Math.floor(Math.random() * lista.length)];

export async function avviaGioco({ id, titolo, icona, livelli, gioca }) {
  creaBarra();
  const scegli = () => schermataLivelli({ titolo, icona, gioco: id, totale: livelli.length });
  let n = await scegli();
  for (;;) {
    numeroLivello(n);
    const esito = await gioca(livelli[n], n);
    const { stelle, testo } = typeof esito === 'number' ? { stelle: esito } : esito;
    if (!stelle) {
      await schermataRiprova({ testo });
      continue;
    }
    salvaLivello(id, n, stelle);
    const scelta = await schermataVittoria({ stelle, testo: testo ?? aCaso(FRASI()[stelle]) });
    if (scelta === 'avanti') n = n + 1 < livelli.length ? n + 1 : await scegli();
  }
}
