// audio.js — every sound is synthesized with WebAudio. No audio files,
// no network. The context is created on the first user gesture.
let ctx = null;
let muted = false;
let noiseBuf = null;

export function ensureAudio() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      ctx = new AC();
      const len = ctx.sampleRate * 0.5;
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { /* audio unavailable: game plays silent */ }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }

function tone(freq, dur, type, vol, slideTo) {
  if (!ctx || muted) return;
  try {
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(ctx.destination);
    o.start(t); o.stop(t + dur + 0.02);
  } catch (e) { /* ignore */ }
}
function noise(dur, vol, freq) {
  if (!ctx || muted || !noiseBuf) return;
  try {
    const t = ctx.currentTime;
    const s = ctx.createBufferSource();
    s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = freq || 1200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(ctx.destination);
    s.start(t); s.stop(t + dur + 0.02);
  } catch (e) { /* ignore */ }
}

export const sfx = {
  plant()   { tone(420, 0.12, 'triangle', 0.14, 300); },
  water()   { noise(0.35, 0.16, 900); tone(300, 0.2, 'sine', 0.05, 180); },
  harvest() { tone(660, 0.1, 'triangle', 0.14); setTimeout(() => tone(880, 0.14, 'triangle', 0.14), 70); setTimeout(() => tone(990, 0.18, 'triangle', 0.12), 140); },
  coin()    { tone(1180, 0.1, 'square', 0.06); setTimeout(() => tone(1560, 0.16, 'square', 0.05), 60); },
  error()   { tone(160, 0.18, 'sawtooth', 0.08, 110); },
  spray()   { noise(0.25, 0.12, 2600); },
  shoo()    { tone(700, 0.09, 'square', 0.08, 1400); tone(500, 0.12, 'square', 0.07, 900); },
  shovel()  { noise(0.15, 0.14, 500); tone(220, 0.1, 'triangle', 0.08, 140); },
  refill()  { noise(0.4, 0.12, 700); tone(240, 0.3, 'sine', 0.06, 420); },
  bee()     { tone(190, 0.25, 'sawtooth', 0.03, 240); },
  dayEnd()  { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.1), i * 110)); },
  season()  { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.11), i * 130)); },
  festival(){ [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.35, 'triangle', 0.12), i * 140)); },
};
