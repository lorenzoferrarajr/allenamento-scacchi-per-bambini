// Caricamento dei livelli di un gioco da un file JSON.
// Formato consigliato: [{ "fen": "...", "istruzione": "...", ...dati specifici del gioco }]

export async function caricaLivelli(url = 'livelli.json') {
  const risposta = await fetch(url);
  if (!risposta.ok) throw new Error(`Impossibile caricare ${url} (${risposta.status})`);
  return risposta.json();
}
