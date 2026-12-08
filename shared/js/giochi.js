// Elenco dei giochi mostrati nel menu principale, in ordine didattico.
// "pronto: false" → la scheda appare ma non si può ancora aprire.

export const GIOCHI = [
  { id: 'scacchiera',     titolo: 'La scacchiera',      icona: 'shared/img/icone/scacchiera.svg', colore: '--c-verde',   pronto: false },
  { id: 'pezzi',          titolo: 'I pezzi',            icona: 'shared/img/pezzi/wK.svg',         colore: '--c-blu',     pronto: false },
  { id: 'come-si-muove',  titolo: 'Come si muove?',     icona: 'shared/img/pezzi/wN.svg',         colore: '--c-arancio', pronto: false },
  { id: 'mangia',         titolo: 'Mangia!',            icona: 'shared/img/pezzi/wR.svg',         colore: '--c-rosso',   pronto: false },
  { id: 'pedoni',         titolo: 'Battaglia dei pedoni', icona: 'shared/img/pezzi/wP.svg',       colore: '--c-viola',   pronto: false },
  { id: 'quanto-vale',    titolo: 'Quanto vale?',       icona: 'shared/img/pezzi/wQ.svg',         colore: '--c-giallo',  pronto: false },
  { id: 'scacco',         titolo: 'Scacco!',            icona: 'shared/img/pezzi/bK.svg',         colore: '--c-rosa',    pronto: false },
  { id: 'matto',          titolo: 'Matto in 1',         icona: 'shared/img/pezzi/bQ.svg',         colore: '--c-turchese', pronto: false },
  { id: 'mosse-speciali', titolo: 'Mosse speciali',     icona: 'shared/img/pezzi/bR.svg',         colore: '--c-blu',     pronto: false },
];
