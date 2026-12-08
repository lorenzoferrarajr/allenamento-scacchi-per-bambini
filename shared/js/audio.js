// ==========================================================
// Suoni ed istruzioni vocali.
//
// - Gli effetti sono sintetizzati con Web Audio: nessun file da scaricare,
//   funzionano offline.
// - La voce usa un file registrato se indicato (opzione "file"), altrimenti
//   la sintesi vocale del dispositivo in italiano.
// - Su iPad/iPhone l'audio parte solo dopo un tocco: chiamare sbloccaAudio()
//   dentro un gestore di tocco (lo fa già ui.schermataInizio()).
// ==========================================================

import { impostazioni } from './impostazioni.js';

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

/**
 * Legge un testo ad alta voce.
 * @param {string} testo
 * @param {{file?: string}} opzioni  file: URL di una registrazione (preferita alla sintesi)
 */
export function parla(testo, { file } = {}) {
  zitto();
  if (!impostazioni().voce) return;
  if (file) {
    audioCorrente = new Audio(file);
    audioCorrente.play().catch(() => sintetizza(testo));
    return;
  }
  sintetizza(testo);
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
  clearTimeout(attesaVoce);
  if (audioCorrente) { audioCorrente.pause(); audioCorrente = null; }
  if ('speechSynthesis' in window) speechSynthesis.cancel();
}
