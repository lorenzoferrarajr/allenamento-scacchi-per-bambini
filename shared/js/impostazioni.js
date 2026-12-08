// ==========================================================
// Impostazioni scelte dai genitori (pannello "Per i grandi" nel menu).
// Salvate sul tablet in localStorage.
// ==========================================================

const CHIAVE = 'scacchi:impostazioni';
const PREDEFINITE = { voce: true, suoni: true };

export function impostazioni() {
  try {
    return { ...PREDEFINITE, ...JSON.parse(localStorage.getItem(CHIAVE)) };
  } catch {
    return { ...PREDEFINITE };
  }
}

export function cambiaImpostazione(nome, valore) {
  const dati = { ...impostazioni(), [nome]: valore };
  try { localStorage.setItem(CHIAVE, JSON.stringify(dati)); } catch { /* storage non disponibile */ }
  return dati;
}
