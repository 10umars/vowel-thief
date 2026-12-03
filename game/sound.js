// sound.js — every sound in Vowel Thief is synthesised live with WebAudio.
// No audio files, no network: a correct blip, a wrong buzz, a little arpeggio
// when a saying is restored, and a low thud when the thief slips away.

let ctx = null;
let muted = false;

function ac() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, t0, dur, type = 'sine', gain = 0.16, slideTo = null) {
  const a = ac();
  if (!a || muted) return;
  const osc = a.createOscillator();
  const g = a.createGain();
  const start = a.currentTime + t0;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, start + dur);
  g.gain.setValueAtTime(0.0001, start);
  g.gain.exponentialRampToValueAtTime(gain, start + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
  osc.connect(g).connect(a.destination);
  osc.start(start);
  osc.stop(start + dur + 0.05);
}

export const sound = {
  /** A key click as the detective's pen scratches the case file. */
  tap() {
    tone(1400, 0, 0.05, 'triangle', 0.05);
  },
  /** Correct letter: a bright two-note chime, rising with the combo. */
  correct(combo = 1) {
    const base = 520 * Math.pow(1.059, Math.min(combo, 10));
    tone(base, 0, 0.12, 'sine', 0.16);
    tone(base * 1.5, 0.06, 0.16, 'sine', 0.14);
  },
  /** Wrong letter: a dull buzz as a lantern flickers. */
  wrong() {
    tone(150, 0, 0.22, 'sawtooth', 0.1, 90);
    tone(110, 0.02, 0.2, 'square', 0.05, 70);
  },
  /** Saying restored: a small triumphant arpeggio. */
  solved() {
    [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.09, 0.24, 'triangle', 0.15));
  },
  /** The thief slips away: a descending slide into the night. */
  escaped() {
    tone(392, 0, 0.5, 'sine', 0.14, 130);
  },
  /** Case closed: the full fanfare for the end screen. */
  fanfare() {
    [392, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => tone(f, i * 0.11, 0.3, 'triangle', 0.14));
  },
  isMuted() {
    return muted;
  },
  toggleMute() {
    muted = !muted;
    return muted;
  },
};
