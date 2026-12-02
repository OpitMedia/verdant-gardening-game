// VERDANT — Seasons of the Hollow
// Procedural audio via the Web Audio API. No external files; everything is
// synthesized on first user gesture so it works offline.

let audioCtx = null;

function ensureCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  return audioCtx;
}

function playTone(def, when) {
  const ctx = ensureCtx();
  if (!ctx) return;
  const t = when === undefined ? ctx.currentTime : when;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  const freq = Array.isArray(def.freq) ? def.freq[Math.floor(Math.random() * def.freq.length)] : def.freq;
  osc.type = def.type || 'sine';
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(0.12, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + def.dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(t);
  osc.stop(t + def.dur);
}

export const Audio = {
  enabled: true,
  started: false,
  start() {
    ensureCtx();
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    this.started = true;
  },
  play(eventName) {
    if (!this.enabled || !this.started) return;
    const def = {
      plant: { type: 'triangle', freq: 520, dur: 0.12 },
      water: { type: 'sine', freq: 330, dur: 0.09 },
      harvest: { type: 'square', freq: [660, 880], dur: 0.15 },
      till: { type: 'sawtooth', freq: 220, dur: 0.1 },
      day: { type: 'triangle', freq: [520, 660, 780], dur: 0.2 },
      season: { type: 'triangle', freq: [440, 550, 660, 880], dur: 0.4 },
      ui: { type: 'sine', freq: 700, dur: 0.06 },
      error: { type: 'sawtooth', freq: 110, dur: 0.15 },
    }[eventName];
    if (def) playTone(def);
  },
  season() {
    if (!this.enabled || !this.started) return;
    const ctx = ensureCtx();
    const t = ctx.currentTime;
    [440, 550, 660, 880].forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.10, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.5);
    });
  },
  toggle() {
    this.enabled = !this.enabled;
    return this.enabled;
  },
};
