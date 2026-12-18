// audio.js — synthesized sound only: no audio files, no network.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + dur);
    amp.gain.setValueAtTime(gain, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + dur);
  } catch (e) { /* sound is decoration; never break the game for it */ }
}

export const sfx = {
  draw: () => tone(660, 0.08, 'triangle', 0.05, 880),
  play: () => { tone(220, 0.12, 'triangle', 0.09, 440); tone(880, 0.1, 'sine', 0.04); },
  spell: () => tone(1200, 0.25, 'sine', 0.06, 300),
  hit: () => tone(140, 0.15, 'square', 0.07, 70),
  face: () => { tone(90, 0.3, 'square', 0.1, 45); tone(520, 0.2, 'sawtooth', 0.03, 260); },
  death: () => tone(400, 0.35, 'sawtooth', 0.05, 60),
  chain: () => { tone(784, 0.1, 'triangle', 0.07); setTimeout(() => tone(1175, 0.14, 'triangle', 0.07), 70); },
  shield: () => tone(1560, 0.12, 'sine', 0.05, 1040),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.08), i * 130)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.08), i * 160)),
};
