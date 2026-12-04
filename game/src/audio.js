// A tiny synthesized sound kit: no audio files, just WebAudio oscillators.
// The context starts on the first user gesture; silent until then.
let context = null;
let muted = false;

function ensureContext() {
  if (context) return context;
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    context = new AudioContextClass();
  } catch {
    context = null;
  }
  return context;
}

/** Unlock audio from a user gesture (call on keydown / mousedown). */
export function unlockAudio() {
  const ctx = ensureContext();
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
}

/** Toggle the mute; returns the new muted state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** One short tone: frequency slides from `from` to `to` over `seconds`. */
export function blip(from, to, seconds, gainValue = 0.08, type = 'sine') {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx) return;
  try {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, ctx.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, to), ctx.currentTime + seconds);
    gain.gain.setValueAtTime(gainValue, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + seconds);
  } catch {
    // Audio is decoration; a failure never stops the game.
  }
}

export const SOUNDS = {
  survey() { blip(520, 940, 0.35, 0.09, 'triangle'); setTimeout(() => blip(940, 1320, 0.3, 0.07, 'triangle'), 120); },
  anomaly() { blip(220, 660, 0.5, 0.07, 'sawtooth'); },
  cell() { blip(660, 880, 0.15, 0.08, 'square'); },
  dock() { blip(330, 495, 0.25, 0.07, 'sine'); },
  complete() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, f, 0.4, 0.08, 'triangle'), i * 140)); },
  stranded() { blip(300, 90, 0.9, 0.08, 'sawtooth'); },
  click() { blip(800, 800, 0.05, 0.04, 'square'); },
};
