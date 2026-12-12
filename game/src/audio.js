// WebAudio synth: glassy plinks, kiln rumble, a slow caravan pad. No audio files.
let ctx = null, master = null, padTimer = null;
export function initAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
    startPad();
  } catch { /* silent */ }
}
function tone(freq, dur, type = 'sine', vol = 0.2, slide = 0, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.15, freq = 1800, delay = 0) {
  if (!ctx) return;
  const t = ctx.currentTime + delay;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = vol;
  src.connect(f); f.connect(g); g.connect(master); src.start(t);
}
export const sfx = {
  card() { tone(880, 0.12, 'triangle', 0.12, 440); noise(0.06, 0.05, 3200); },
  hit() { noise(0.14, 0.22, 2400); tone(190, 0.16, 'square', 0.10, -90); },
  shatter() { for (let i = 0; i < 7; i++) tone(1400 + Math.random() * 2200, 0.35, 'sine', 0.10, -600, i * 0.03); noise(0.4, 0.18, 4200); },
  block() { tone(420, 0.14, 'triangle', 0.14, -120); },
  hurt() { tone(140, 0.25, 'sawtooth', 0.14, -60); noise(0.18, 0.12, 700); },
  gold() { tone(1320, 0.1, 'sine', 0.10); tone(1760, 0.16, 'sine', 0.10, 0, 0.07); },
  heal() { [523, 659, 784].forEach((f, i) => tone(f, 0.3, 'sine', 0.10, 0, i * 0.09)); },
  turn() { tone(392, 0.12, 'triangle', 0.10); tone(587, 0.18, 'triangle', 0.10, 0, 0.08); },
  win() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.45, 'triangle', 0.14, 0, i * 0.13)); },
  lose() { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.13, 0, i * 0.17)); },
  click() { tone(700, 0.06, 'triangle', 0.07, 150); },
};
const CHORDS = [[220, 277, 330], [175, 220, 262], [196, 247, 294], [165, 208, 247]];
let chord = 0;
function startPad() {
  const play = () => {
    if (!ctx) return;
    for (const f of CHORDS[chord % CHORDS.length]) tone(f, 4.2, 'sine', 0.028);
    tone(CHORDS[chord % CHORDS.length][0] / 2, 4.2, 'triangle', 0.035);
    chord++;
    padTimer = setTimeout(play, 4000);
  };
  play();
}
