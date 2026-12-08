// ==========================================================
// Impostazioni salvate sul tablet in localStorage:
// - dal pannello "Per i grandi": voce on/off, effetti sonori;
// - dalla schermata "Chi gioca?": voce registrata e bimbo/bimba.
// ==========================================================

const CHIAVE = 'scacchi:impostazioni';
const PREDEFINITE = {
  voce: true,
  suoni: true,
  narratore: 'Beatrice',  // voce registrata: 'Beatrice' | 'Lorenzo'
  giocatore: null,        // 'bimbo' | 'bimba' (null = non ancora scelto)
};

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

/** Sceglie la parola giusta per chi gioca: genere('Bravo!', 'Brava!'). */
export function genere(bimbo, bimba) {
  return impostazioni().giocatore === 'bimba' ? bimba : bimbo;
}
