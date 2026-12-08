// ==========================================================
// Suoni ed istruzioni vocali.
//
// - Gli effetti sono sintetizzati con Web Audio: nessun file da scaricare,
//   funzionano offline.
// - La voce usa le frasi registrate con Amazon Polly (Beatrice o Lorenzo,
//   scelta nella schermata "Chi gioca?"), in shared/audio/voce/.
//   Se una frase non è registrata la si cerca frase per frase
//   ("Questa è la casa e, quattro." + "Cerca bi, due!"); se manca ancora
//   si usa la sintesi vocale del dispositivo in italiano.
//   Per registrare le frasi nuove: npm run voci
// - Su iPad/iPhone l'audio parte solo dopo un tocco: chiamare sbloccaAudio()
//   dentro un gestore di tocco (lo fa già ui.schermataInizio()).
// ==========================================================

import { impostazioni } from './impostazioni.js';
import { idFrase, dividiFrasi } from './frasi.js';

const IN_BROWSER = typeof window !== 'undefined';
let ctx = null;
let voceItaliana = null;
let audioCorrente = null;

function contesto() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (AC) ctx = new AC();
  }
  return ctx;
}

// iPad: dopo che l'app è andata in background il contesto audio resta
// "interrupted"/"suspended". Lo riattiviamo al primo tocco successivo.
function riattiva() {
  if (ctx && ctx.state !== 'running') ctx.resume().catch(() => {});
}
if (IN_BROWSER) {
  addEventListener('pointerdown', riattiva, { capture: true, passive: true });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) zitto();
    else riattiva();
  });
}

export function sbloccaAudio() {
  const c = contesto();
  if (c && c.state === 'suspended') c.resume();
  // Un suono muto "sblocca" l'audio su iOS
  if (c) nota(440, 0, 0.01, 'sine', 0.0001);
  if ('speechSynthesis' in window) {
    const u = new SpeechSynthesisUtterance('');
    speechSynthesis.speak(u);
  }
}

function nota(freq, inizio, durata, forma = 'sine', volume = 0.2) {
  const c = contesto();
  if (!c) return;
  const t = c.currentTime + inizio;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = forma;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(volume, t + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + durata);
  osc.connect(gain).connect(c.destination);
  osc.start(t);
  osc.stop(t + durata + 0.05);
}

const DO = 523.25, MI = 659.25, SOL = 783.99, DO2 = 1046.5;

const SUONI = {
  tocco:    () => nota(880, 0, 0.06, 'triangle', 0.08),
  mossa:    () => { nota(220, 0, 0.09, 'triangle', 0.3); nota(440, 0, 0.05, 'sine', 0.08); },
  cattura:  () => { nota(180, 0, 0.12, 'square', 0.12); nota(360, 0.03, 0.1, 'triangle', 0.2); },
  stella:   () => { nota(MI * 2, 0, 0.12, 'sine', 0.2); nota(SOL * 2, 0.08, 0.2, 'sine', 0.2); },
  giusto:   () => { nota(DO, 0, 0.15, 'sine', 0.2); nota(MI, 0.1, 0.15, 'sine', 0.2); nota(SOL, 0.2, 0.3, 'sine', 0.2); },
  errore:   () => { nota(330, 0, 0.15, 'sine', 0.15); nota(262, 0.14, 0.25, 'sine', 0.15); }, // gentile, non "punitivo"
  vittoria: () => [DO, MI, SOL, DO2, SOL, DO2].forEach((f, i) => nota(f, i * 0.12, i === 5 ? 0.6 : 0.18, 'triangle', 0.22)),
};

/** nome: tocco | mossa | cattura | stella | giusto | errore | vittoria */
export function suona(nome) {
  if (!impostazioni().suoni) return;
  SUONI[nome]?.();
}

function scegliVoce() {
  if (!('speechSynthesis' in window)) return null;
  const voci = speechSynthesis.getVoices().filter((v) => v.lang?.toLowerCase().startsWith('it'));
  return voci.find((v) => v.localService) ?? voci[0] ?? null;
}
if (IN_BROWSER && 'speechSynthesis' in window) {
  voceItaliana = scegliVoce();
  speechSynthesis.addEventListener?.('voiceschanged', () => { voceItaliana = scegliVoce(); });
}

// ---------- Frasi registrate ----------

const URL_VOCI = typeof window !== 'undefined' ? new URL('../audio/voce/', import.meta.url) : null;
const IN_SVILUPPO = IN_BROWSER && ['localhost', '127.0.0.1'].includes(location.hostname);
let indice = null;           // Promise<Set<id>>
const clip = new Map();      // 'beatrice/id' → Promise<AudioBuffer>
let sorgenti = [];           // clip in riproduzione
let turnoVoce = 0;           // cambia a ogni parla()/zitto(): le frasi vecchie non partono più

function frasiRegistrate() {
  indice ??= fetch(new URL('indice.json', URL_VOCI))
    .then((r) => (r.ok ? r.json() : { frasi: {} }))
    .then((d) => new Set(Object.keys(d.frasi)))
    .catch(() => new Set());
  return indice;
}

/** Le clip con cui dire il testo, oppure null se manca una registrazione. */
async function clipPer(testo) {
  const registrate = await frasiRegistrate();
  const intero = idFrase(testo);
  if (registrate.has(intero)) return [intero];
  const pezzi = dividiFrasi(testo).map(idFrase);
  if (pezzi.length > 1 && pezzi.every((id) => registrate.has(id))) return pezzi;
  if (IN_SVILUPPO) console.warn('[voce] frase non registrata (npm run voci):', testo);
  return null;
}

function caricaClip(narratore, id) {
  const chiave = `${narratore.toLowerCase()}/${id}`;
  if (!clip.has(chiave)) {
    const promessa = fetch(new URL(`${chiave}.mp3`, URL_VOCI))
      .then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      // forma con callback: Safari vecchi non restituiscono una Promise
      .then((dati) => new Promise((ok, ko) => contesto().decodeAudioData(dati, ok, ko)));
    promessa.catch(() => clip.delete(chiave));
    clip.set(chiave, promessa);
  }
  return clip.get(chiave);
}

async function diRegistrato(testo, turno) {
  const c = contesto();
  const ids = c && await clipPer(testo);
  if (turno !== turnoVoce) return;
  if (!ids) { sintetizza(testo); return; }
  try {
    const buffer = await Promise.all(ids.map((id) => caricaClip(impostazioni().narratore, id)));
    if (turno !== turnoVoce) return;
    let t = c.currentTime + 0.03;
    sorgenti = buffer.map((b) => {
      const s = c.createBufferSource();
      s.buffer = b;
      s.connect(c.destination);
      s.start(t);
      t += b.duration + 0.12;
      return s;
    });
  } catch {
    if (turno === turnoVoce) sintetizza(testo);
  }
}

/** Scarica in anticipo la registrazione (es. il saluto nella schermata "Chi gioca?"). */
export async function preparaVoce(testo, narratore = impostazioni().narratore) {
  if (!contesto()) return;
  const ids = await clipPer(testo);
  ids?.forEach((id) => caricaClip(narratore, id).catch(() => {}));
}

/**
 * Legge un testo ad alta voce.
 * @param {string} testo
 * @param {{file?: string}} opzioni  file: URL di una registrazione specifica
 */
export function parla(testo, { file } = {}) {
  zitto();
  if (!impostazioni().voce || !testo) return;
  if (file) {
    audioCorrente = new Audio(file);
    audioCorrente.play().catch(() => sintetizza(testo));
    return;
  }
  diRegistrato(testo, turnoVoce);
}

let attesaVoce = null;
function sintetizza(testo) {
  if (!('speechSynthesis' in window) || !testo) return;
  const u = new SpeechSynthesisUtterance(testo);
  u.lang = 'it-IT';
  if (voceItaliana) u.voice = voceItaliana;
  u.rate = 0.9;
  u.pitch = 1.1;
  // Chrome per Android a volte ignora una frase pronunciata subito dopo cancel():
  // un piccolo ritardo la rende affidabile.
  clearTimeout(attesaVoce);
  attesaVoce = setTimeout(() => speechSynthesis.speak(u), 60);
}

export function zitto() {
  turnoVoce++;
  sorgenti.forEach((s) => { try { s.stop(); } catch { /* già finita */ } });
  sorgenti = [];
  clearTimeout(attesaVoce);
  if (audioCorrente) { audioCorrente.pause(); audioCorrente = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
