// ==========================================================
// Numero minimo di mosse di un pezzo (ricerca in ampiezza) per:
//   - raccogliere stelle (si prendono fermandosi sulla casa);
//   - mangiare pezzi nemici fermi (bloccano il passaggio finché non sono mangiati).
// ==========================================================
import { caseRaggiungibili } from './pezzi.js';

/**
 * @param {{pezzo: string, da: string, stelle?: string[], nemici?: Record<string,string>, altri?: Record<string,string>}} p
 *   pezzo: tipo del pezzo bianco ('R', 'N'…); nemici: pezzi neri da mangiare; altri: ostacoli bianchi
 * @returns {number} mosse minime, Infinity se impossibile
 */
export function mosseMinime({ pezzo, da, stelle = [], nemici = {}, altri = {} }) {
  const obiettivi = [...stelle, ...Object.keys(nemici)];
  const tutti = (1 << obiettivi.length) - 1;
  const bit = (c) => { const i = obiettivi.indexOf(c); return i < 0 ? 0 : 1 << i; };
  const inizio = { casa: da, preso: bit(da) };
  const visti = new Set([da + ':' + inizio.preso]);
  let livello = [inizio];
  for (let mosse = 0; livello.length; mosse++) {
    const prossimo = [];
    for (const { casa, preso } of livello) {
      if (preso === tutti) return mosse;
      const pezzi = new Map(Object.entries(altri));
      for (const [c, codice] of Object.entries(nemici)) if (!(preso & bit(c))) pezzi.set(c, codice);
      pezzi.set(casa, 'w' + pezzo);
      for (const { casa: dest } of caseRaggiungibili(casa, pezzi)) {
        const nuovo = preso | bit(dest);
        const chiave = dest + ':' + nuovo;
        if (!visti.has(chiave)) { visti.add(chiave); prossimo.push({ casa: dest, preso: nuovo }); }
      }
    }
    livello = prossimo;
  }
  return Infinity;
}
