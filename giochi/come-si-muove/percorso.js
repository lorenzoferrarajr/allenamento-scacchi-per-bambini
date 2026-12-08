// Numero minimo di mosse per raccogliere tutte le stelle (ricerca in ampiezza).
// Le stelle si raccolgono solo fermandosi sulla casa.
import { caseRaggiungibili } from '../../shared/js/pezzi.js';

/**
 * @param {{pezzo: string, da: string, stelle: string[], altri?: Record<string,string>}} livello
 * @returns {number} mosse minime, Infinity se impossibile
 */
export function mosseMinime({ pezzo, da, stelle, altri = {} }) {
  const tutte = (1 << stelle.length) - 1;
  const bit = (c) => { const i = stelle.indexOf(c); return i < 0 ? 0 : 1 << i; };
  const inizio = { casa: da, preso: bit(da) };
  const visti = new Set([da + ':' + inizio.preso]);
  let livello = [inizio];
  for (let mosse = 0; livello.length; mosse++) {
    const prossimo = [];
    for (const { casa, preso } of livello) {
      if (preso === tutte) return mosse;
      const pezzi = new Map(Object.entries(altri));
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
