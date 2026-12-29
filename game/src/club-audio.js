// Every sound is synthesized with WebAudio: granite clacks, brush swishes,
// the low rumble of a sliding stone, and a small crowd that gasps and cheers.
// No audio files, no network. Starts on the first user gesture.

let ctx = null;
let master = null;
let slideNodes = null;
let muted = false;

export function ensureAudio() {
  if (ctx) { if (ctx.state === "suspended") ctx.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = muted ? 0 : 0.85;
  master.connect(ctx.destination);
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.85;
  return muted;
}
export function isMuted() { return muted; }

function noiseBuffer(seconds) {
  const buf = ctx.createBuffer(1, Math.max(1, ctx.sampleRate * seconds), ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

function burst({ freq = 800, q = 1, dur = 0.15, gain = 0.2, type = "bandpass", sweepTo = null }) {
  if (!ctx) return;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(dur + 0.05);
  const filter = ctx.createBiquadFilter();
  filter.type = type; filter.frequency.value = freq; filter.Q.value = q;
  if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, ctx.currentTime + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(filter).connect(g).connect(master);
  src.start();
  src.stop(ctx.currentTime + dur + 0.05);
}

function tone({ freq = 440, dur = 0.2, gain = 0.12, type = "sine", slideTo = null, delay = 0 }) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  osc.type = type; osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(g).connect(master);
  osc.start(t); osc.stop(t + dur + 0.05);
}

// Granite meeting granite: a short bright clack with a stone-body thock.
export function stoneClack(power) {
  burst({ freq: 2400, q: 6, dur: 0.07, gain: 0.28 * power });
  tone({ freq: 190, dur: 0.12, gain: 0.22 * power, type: "triangle", slideTo: 120 });
}

export function brushSwish(strength) {
  burst({ freq: 1500, q: 0.7, dur: 0.16, gain: 0.05 + 0.1 * strength, sweepTo: 2400 });
}

export function deliveryWhoosh() {
  burst({ freq: 420, q: 1.2, dur: 0.5, gain: 0.12, sweepTo: 900 });
}

export function skipShout() {
  tone({ freq: 620, dur: 0.16, gain: 0.07, type: "square", slideTo: 880 });
  tone({ freq: 880, dur: 0.22, gain: 0.07, type: "square", slideTo: 1180, delay: 0.13 });
}

// Continuous rumble while a stone slides; level follows its speed.
export function setSlideRumble(level) {
  if (!ctx) return;
  if (level <= 0.01) {
    if (slideNodes) {
      slideNodes.gain.gain.linearRampToValueAtTime(0.0001, ctx.currentTime + 0.15);
      const old = slideNodes;
      setTimeout(() => { try { old.src.stop(); } catch { /* already stopped */ } }, 250);
      slideNodes = null;
    }
    return;
  }
  if (!slideNodes) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer(2);
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass"; filter.frequency.value = 320;
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    src.connect(filter).connect(gain).connect(master);
    src.start();
    slideNodes = { src, gain, filter };
  }
  slideNodes.gain.gain.linearRampToValueAtTime(0.02 + level * 0.1, ctx.currentTime + 0.08);
  slideNodes.filter.frequency.linearRampToValueAtTime(240 + level * 520, ctx.currentTime + 0.08);
}

export function crowdCheer(big) {
  burst({ freq: 900, q: 0.4, dur: big ? 1.5 : 0.8, gain: big ? 0.22 : 0.12, sweepTo: 1400 });
  if (big) [523, 659, 784].forEach((f, i) => tone({ freq: f, dur: 0.5, gain: 0.06, delay: i * 0.12 }));
}

export function crowdGasp() {
  burst({ freq: 1100, q: 2, dur: 0.4, gain: 0.1, sweepTo: 700 });
}

export function uiClick() { tone({ freq: 740, dur: 0.06, gain: 0.05, type: "triangle" }); }
export function endBell() {
  tone({ freq: 988, dur: 0.7, gain: 0.09 });
  tone({ freq: 1319, dur: 0.9, gain: 0.07, delay: 0.18 });
}
