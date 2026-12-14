// Lantern Lake — tiny WebAudio synth: no audio files, everything is generated.
let ctx = null, master = null, reelOsc = null, reelGain = null;

export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    // gentle lake ambience: filtered noise, slow swell
    const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0); let last = 0;
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 420;
    const g = ctx.createGain(); g.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.13;
    const lfoG = ctx.createGain(); lfoG.gain.value = 0.025;
    lfo.connect(lfoG); lfoG.connect(g.gain);
    src.connect(lp); lp.connect(g); g.connect(master); src.start(); lfo.start();
  } catch (e) { /* audio is a garnish, never a blocker */ }
}

function tone(freq, dur, type = 'sine', vol = 0.2, slideTo = null, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noiseBurst(dur, freq, vol, delay = 0) {
  if (!ctx) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(bp); bp.connect(g); g.connect(master); src.start(t0);
}

export const sfx = {
  cast() { noiseBurst(0.35, 1400, 0.12); tone(700, 0.3, 'sine', 0.05, 240); },
  plop() { tone(320, 0.16, 'sine', 0.22, 90); noiseBurst(0.12, 700, 0.1); },
  nibble() { tone(880, 0.07, 'triangle', 0.12); },
  bite() { tone(1180, 0.12, 'triangle', 0.25); tone(1560, 0.16, 'triangle', 0.25, null, 0.09); noiseBurst(0.2, 900, 0.16); },
  hook() { noiseBurst(0.15, 2000, 0.18); tone(520, 0.14, 'square', 0.08, 900); },
  splash() { noiseBurst(0.4, 650, 0.22); noiseBurst(0.25, 1100, 0.12, 0.06); },
  snap() { noiseBurst(0.08, 2600, 0.3); tone(180, 0.3, 'sawtooth', 0.1, 60); },
  catchJingle(rare) {
    const base = rare ? [659, 880, 1175, 1568] : [523, 659, 784];
    base.forEach((f, i) => tone(f, 0.34, 'triangle', 0.2, null, i * 0.11));
  },
  coin() { tone(1568, 0.1, 'square', 0.07); tone(2093, 0.22, 'square', 0.07, null, 0.07); },
  buy() { tone(784, 0.12, 'triangle', 0.18); tone(1047, 0.2, 'triangle', 0.18, null, 0.09); },
  denied() { tone(220, 0.18, 'square', 0.1); tone(196, 0.22, 'square', 0.1, null, 0.12); },
  reelStart() {
    if (!ctx || reelOsc) return;
    reelOsc = ctx.createOscillator(); reelOsc.type = 'sawtooth'; reelOsc.frequency.value = 90;
    reelGain = ctx.createGain(); reelGain.gain.value = 0.0;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    reelOsc.connect(lp); lp.connect(reelGain); reelGain.connect(master); reelOsc.start();
  },
  reelSet(tension, pulling) {
    if (!ctx || !reelOsc) return;
    reelOsc.frequency.value = 80 + tension * 160;
    reelGain.gain.value = pulling ? 0.035 : 0.012;
  },
  reelStop() { if (reelOsc) { try { reelOsc.stop(); } catch (e) {} reelOsc = null; reelGain = null; } },
};
