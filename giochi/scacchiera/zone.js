// Zone della scacchiera usate nei livelli: "traversa:5", "colonna:d", "diagonale:a1-h8".
import { COLONNE, casa, coordinate } from '../../shared/js/pezzi.js';

export function caseDellaZona(zona) {
  const [tipo, valore] = zona.split(':');
  if (tipo === 'traversa') return [...COLONNE].map((c) => c + valore);
  if (tipo === 'colonna') return [1, 2, 3, 4, 5, 6, 7, 8].map((r) => valore + r);
  if (tipo === 'diagonale') {
    const [da, a] = valore.split('-').map(coordinate);
    const dc = Math.sign(a.c - da.c), dr = Math.sign(a.r - da.r);
    if (Math.abs(a.c - da.c) !== Math.abs(a.r - da.r)) throw new Error('Diagonale non valida: ' + zona);
    const elenco = [];
    for (let c = da.c, r = da.r; ; c += dc, r += dr) {
      elenco.push(casa(c, r));
      if (c === a.c) break;
    }
    return elenco;
  }
  throw new Error('Zona sconosciuta: ' + zona);
}
