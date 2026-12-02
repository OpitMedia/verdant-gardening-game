// VERDANT — Seasons of the Hollow
// Procedural audio via the Web Audio API. No external files; everything is
// synthesized on the first user gesture so the game works offline.

import { AUDIO } from './config.js';

let audioCtx = null;

function ensureCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  return audioCtx;
}

function playTone(def, when, gainScale = 1) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const t = when === undefined ? ctx.currentTime : when;
  const freqs = Array.isArray(def.freq) ? def.freq : [def.freq];
  freqs.forEach((f, i) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = def.type || 'sine';
    osc.frequency.setValueAtTime(f, t + i * 0.05);
    gain.gain.setValueAtTime(0.11 * gainScale, t + i * 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.05 + def.dur);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t + i * 0.05);
    osc.stop(t + i * 0.05 + def.dur + 0.02);
  });
}

// A short filtered noise burst, used for the hoe and the watering can.
function playNoise(dur, freq, gainScale = 1) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const filter = ctx.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0.16 * gainScale, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filter); filter.connect(gain); gain.connect(ctx.destination);
  src.start(t);
}

export const Audio = {
  enabled: true,
  started: false,
  start() {
    ensureCtx();
    if (audioCtx && audioCtx.state === 'suspended') audioCtx.resume();
    this.started = true;
  },
  play(eventName) {
    if (!this.enabled || !this.started) return;
    const def = AUDIO[eventName];
    if (!def) return;
    if (eventName === 'till') playNoise(0.16, 900);
    else if (eventName === 'water') playNoise(0.24, 2600, 0.8);
    else playTone(def);
  },
  season() {
    if (!this.enabled || !this.started) return;
    playTone(AUDIO.season);
  },
  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  },
};
// end of audio.js
