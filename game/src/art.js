// Procedural volumetric art: gradient bodies, speckled glass texture, rim light,
// gradient irises. Every creature is drawn inside its own slot — halos and glows
// are clipped to the slot so nothing spills over neighbours (scale consistency).
import { ACTS } from './data.js';

export const W = 1280, H = 720;
const TAU = Math.PI * 2;
// deterministic speckle so texture does not crawl between frames
function speck(ctx, x, y, w, h, n, seed, color, aMax = 0.25) {
  let s = seed * 2654435761 >>> 0;
  const rnd = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  ctx.save();
  for (let i = 0; i < n; i++) {
    ctx.globalAlpha = 0.06 + rnd() * aMax;
    ctx.fillStyle = color;
    const r = 1 + rnd() * 3.2;
    ctx.beginPath(); ctx.ellipse(x + rnd() * w, y + rnd() * h, r, r * 0.6, rnd() * 3, 0, TAU); ctx.fill();
  }
  ctx.restore();
}
export function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function bodyGrad(ctx, x, y, r, hue, sat = 75) {
  const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r * 1.15);
  g.addColorStop(0, `hsl(${hue},${sat}%,66%)`);
  g.addColorStop(0.45, `hsl(${hue},${sat}%,44%)`);
  g.addColorStop(1, `hsl(${hue},${sat + 10}%,22%)`);
  return g;
}
function rimArc(ctx, x, y, r, a0, a1, hue) {
  ctx.save();
  ctx.strokeStyle = `hsla(${hue},100%,85%,0.9)`; ctx.lineWidth = Math.max(2, r * 0.045); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y, r * 0.97, a0, a1); ctx.stroke();
  ctx.restore();
}
function eye(ctx, x, y, r, hue) {
  const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
  g.addColorStop(0, '#fff'); g.addColorStop(0.55, `hsl(${hue},90%,62%)`); g.addColorStop(1, `hsl(${hue},90%,30%)`);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill();
  ctx.fillStyle = '#160b24'; ctx.beginPath(); ctx.arc(x, y, r * 0.45, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x - r * 0.32, y - r * 0.36, r * 0.22, 0, TAU); ctx.fill();
}
function shadow(ctx, x, y, w) {
  ctx.save(); ctx.fillStyle = 'rgba(10,4,24,0.4)';
  ctx.beginPath(); ctx.ellipse(x, y, w, w * 0.16, 0, 0, TAU); ctx.fill(); ctx.restore();
}

// ---------- backgrounds per act ----------
export function drawBackground(ctx, act, t) {
  const A = ACTS[act];
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, A.sky[0]); sky.addColorStop(0.55, A.sky[1]); sky.addColorStop(1, A.sky[2]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
  // sun / kiln glow
  const sx = act === 2 ? 640 : 880, sy = act === 2 ? 98 : 130;
  const sun = ctx.createRadialGradient(sx, sy, 10, sx, sy, 300);
  sun.addColorStop(0, 'rgba(255,240,200,0.95)'); sun.addColorStop(0.25, 'rgba(255,190,90,0.55)'); sun.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = sun; ctx.fillRect(sx - 300, sy - 300, 600, 600);
  ctx.fillStyle = '#fff3d0'; ctx.beginPath(); ctx.arc(sx, sy, act === 2 ? 64 : 46, 0, TAU); ctx.fill();
  // distant dunes / reef spires / kiln towers (two parallax layers)
  for (const [layer, alpha, base, amp] of [[0, 0.35, 470, 90], [1, 0.55, 520, 70]]) {
    ctx.save(); ctx.globalAlpha = alpha; ctx.fillStyle = A.sky[0];
    ctx.beginPath(); ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 40) {
      const y = base - Math.abs(Math.sin(x * 0.006 + layer * 2.4 + act)) * amp - Math.sin(x * 0.017 + layer) * 18;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill(); ctx.restore();
  }
  if (act === 2) { // kilnspire silhouette
    ctx.save(); ctx.fillStyle = 'rgba(26,5,51,0.38)';
    ctx.beginPath(); ctx.moveTo(588, 520); ctx.lineTo(622, 240); ctx.lineTo(658, 240); ctx.lineTo(692, 520); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffb84d';
    for (let i = 0; i < 7; i++) { ctx.globalAlpha = 0.75; ctx.beginPath(); ctx.arc(640, 282 + i * 32, 6, 0, TAU); ctx.fill(); }
    ctx.restore();
  }
  // ground
  const gr = ctx.createLinearGradient(0, 500, 0, H);
  gr.addColorStop(0, A.ground); gr.addColorStop(1, '#14061f');
  ctx.fillStyle = gr; ctx.fillRect(0, 505, W, H - 505);
  speck(ctx, 0, 510, W, 200, 260, 7 + act, A.accent, 0.16);
  // drifting glass motes
  ctx.save();
  for (let i = 0; i < 42; i++) {
    const x = (i * 173 + t * (14 + i % 5 * 6)) % (W + 40) - 20;
    const y = 60 + (i * 97) % 440 + Math.sin(t * 1.3 + i) * 9;
    ctx.globalAlpha = 0.25 + 0.35 * Math.abs(Math.sin(t * 2 + i * 1.7));
    ctx.fillStyle = '#ffe9b8';
    ctx.beginPath(); ctx.arc(x, y, 1.6 + (i % 3), 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- hero: Sable the glassblower ----------
export function drawHero(ctx, x, y, s, t, hurt = 0) {
  const bob = Math.sin(t * 2.2) * 4;
  shadow(ctx, x, y + 8, 74 * s);
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(s, s);
  // cloak (layered teal glass-cloth)
  const cloak = ctx.createLinearGradient(0, -190, 0, 0);
  cloak.addColorStop(0, '#1fb6a6'); cloak.addColorStop(0.6, '#0e7d8c'); cloak.addColorStop(1, '#083b5c');
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(-16, -196); ctx.bezierCurveTo(-72, -160, -82, -60, -64, 0);
  ctx.quadraticCurveTo(0, 16, 58, 0); ctx.bezierCurveTo(70, -80, 52, -168, 14, -196);
  ctx.closePath(); ctx.fill();
  speck(ctx, -70, -190, 140, 190, 90, 31, '#b8fff2', 0.14);
  rimArc(ctx, 0, -100, 96, Math.PI * 1.05, Math.PI * 1.55, 170);
  // sash + belt gems (inside cloak bounds)
  ctx.fillStyle = '#ff8a3d'; rr(ctx, -52, -108, 104, 17, 8); ctx.fill();
  for (let i = -2; i <= 2; i++) { ctx.fillStyle = i % 2 ? '#ffd24d' : '#ff4d6d'; ctx.beginPath(); ctx.arc(i * 21, -99, 6, 0, TAU); ctx.fill(); }
  // head, hair, circlet
  ctx.fillStyle = '#3a1650';
  ctx.beginPath(); ctx.ellipse(0, -214, 40, 52, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = bodyGrad(ctx, 0, -222, 34, 28, 65);
  ctx.beginPath(); ctx.arc(0, -220, 32, 0, TAU); ctx.fill();
  ctx.fillStyle = '#3a1650';
  ctx.beginPath(); ctx.arc(0, -228, 33, Math.PI * 1.02, Math.PI * 1.98);
  ctx.quadraticCurveTo(16, -240, 0, -234); ctx.quadraticCurveTo(-16, -240, -33, -228); ctx.fill();
  ctx.strokeStyle = '#ffd24d'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, -230, 34, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.moveTo(0, -272); ctx.lineTo(9, -254); ctx.lineTo(0, -240); ctx.lineTo(-9, -254); ctx.closePath(); ctx.fill();
  eye(ctx, -12, -220, 6.5, 265); eye(ctx, 13, -220, 6.5, 265);
  ctx.strokeStyle = '#8a3b2e'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(1, -204, 8, 0.25, Math.PI - 0.6); ctx.stroke();
  // blowpipe with molten glass blob (the weapon)
  ctx.save(); ctx.rotate(-0.5 + Math.sin(t * 2.2) * 0.03);
  ctx.strokeStyle = '#5a3a22'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(18, -128); ctx.lineTo(150, -128); ctx.stroke();
  const blob = ctx.createRadialGradient(158, -140, 4, 166, -128, 34);
  blob.addColorStop(0, '#fff6d8'); blob.addColorStop(0.4, '#ffb84d'); blob.addColorStop(1, '#ff5a2f');
  ctx.fillStyle = blob;
  ctx.beginPath(); ctx.ellipse(166, -128, 30 + Math.sin(t * 3.4) * 3, 25, 0, 0, TAU); ctx.fill();
  speck(ctx, 142, -152, 48, 48, 26, 77, '#fff', 0.3);
  ctx.restore();
  // arm
  ctx.strokeStyle = '#0e7d8c'; ctx.lineWidth = 19; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(30, -160); ctx.quadraticCurveTo(66, -140, 74, -112); ctx.stroke();
  ctx.fillStyle = bodyGrad(ctx, 76, -108, 13, 28, 65);
  ctx.beginPath(); ctx.arc(76, -108, 13, 0, TAU); ctx.fill();
  if (hurt > 0) { ctx.globalAlpha = hurt * 0.55; ctx.fillStyle = '#ff2f4d'; ctx.beginPath(); ctx.ellipse(0, -130, 78, 140, 0, 0, TAU); ctx.fill(); }
  ctx.restore();
}

// ---------- foes: one silhouette family per kind ----------
export function drawFoe(ctx, foe, x, y, s, t) {
  const sc = s * (foe.scale || 1);
  const bob = Math.sin(t * 2 + x * 0.01) * 5;
  shadow(ctx, x, y + 10, 86 * sc);
  ctx.save(); ctx.translate(x, y + bob); ctx.scale(sc, sc);
  const hue = foe.hue;
  const K = foe.kind;
  if (K === 'scorpion') {
    for (let i = 0; i < 4; i++) for (const d of [-1, 1]) { // segmented legs
      ctx.strokeStyle = `hsl(${hue},70%,32%)`; ctx.lineWidth = 11; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(d * 34, -52 + i * 4); ctx.quadraticCurveTo(d * 92, -46 + i * 12, d * 104, -2); ctx.stroke();
    }
    for (let i = 0; i < 6; i++) { // tail segments curling over the back
      const a = i / 5, tx = 72 - a * 92, ty = -80 - Math.sin(a * Math.PI) * 74 - a * 22;
      ctx.fillStyle = bodyGrad(ctx, tx, ty, 25 - i * 2, hue);
      ctx.beginPath(); ctx.arc(tx, ty, 25 - i * 2.2, 0, TAU); ctx.fill();
    }
    ctx.fillStyle = '#fff3d0'; ctx.beginPath(); ctx.moveTo(-34, -188); ctx.lineTo(-12, -152); ctx.lineTo(-48, -150); ctx.closePath(); ctx.fill();
    ctx.fillStyle = bodyGrad(ctx, 0, -66, 76, hue);
    ctx.beginPath(); ctx.ellipse(0, -66, 82, 54, 0, 0, TAU); ctx.fill();
    speck(ctx, -80, -118, 160, 100, 110, 41, '#fff2cc', 0.18);
    for (const d of [-1, 1]) { // claws
      ctx.fillStyle = bodyGrad(ctx, d * 96, -96, 34, hue);
      ctx.beginPath(); ctx.ellipse(d * 96, -96, 36, 26, d * 0.5, 0, TAU); ctx.fill();
      ctx.fillStyle = `hsl(${hue},75%,24%)`;
      ctx.beginPath(); ctx.moveTo(d * 118, -116); ctx.lineTo(d * 142, -92); ctx.lineTo(d * 112, -84); ctx.closePath(); ctx.fill();
    }
    eye(ctx, -24, -88, 10, 0); eye(ctx, 24, -88, 10, 0); eye(ctx, 0, -104, 8, 0);
  } else if (K === 'beetle' || K === 'tortoise' || K === 'crab') {
    const legs = K === 'crab' ? 3 : 4;
    for (let i = 0; i < legs; i++) for (const d of [-1, 1]) {
      ctx.strokeStyle = `hsl(${hue},65%,28%)`; ctx.lineWidth = 12; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(d * 44, -40); ctx.quadraticCurveTo(d * 100, -34 + i * 8, d * 112, 0); ctx.stroke();
    }
    ctx.fillStyle = bodyGrad(ctx, 0, -78, 88, hue);
    ctx.beginPath(); ctx.ellipse(0, -78, 92, 72, 0, Math.PI, TAU); ctx.quadraticCurveTo(92, -6, 0, -2); ctx.quadraticCurveTo(-92, -6, -92, -78); ctx.fill();
    // shell plates
    ctx.strokeStyle = `hsla(${hue},80%,22%,0.65)`; ctx.lineWidth = 4;
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.ellipse(i * 34, -80, 30, 62, 0, Math.PI * 1.08, Math.PI * 1.92); ctx.stroke(); }
    speck(ctx, -90, -150, 180, 140, 130, 53, '#ffffff', 0.16);
    rimArc(ctx, 0, -78, 88, Math.PI * 1.1, Math.PI * 1.6, hue);
    if (K === 'crab') for (const d of [-1, 1]) {
      ctx.fillStyle = bodyGrad(ctx, d * 104, -128, 40, hue);
      ctx.beginPath(); ctx.ellipse(d * 104, -128, 42, 32, d * 0.6, 0, TAU); ctx.fill();
      ctx.fillStyle = `hsl(${hue},75%,24%)`;
      ctx.beginPath(); ctx.moveTo(d * 128, -152); ctx.lineTo(d * 158, -122); ctx.lineTo(d * 120, -112); ctx.closePath(); ctx.fill();
    }
    if (K === 'beetle') { // horn
      ctx.strokeStyle = '#fff3d0'; ctx.lineWidth = 13; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(0, -148); ctx.quadraticCurveTo(6, -196, 34, -214); ctx.stroke();
    }
    eye(ctx, -28, -66, 11, 45); eye(ctx, 28, -66, 11, 45);
  } else if (K === 'moth' || K === 'jelly') {
    for (const d of [-1, 1]) { // big veined wings / bell lobes
      const wg = ctx.createRadialGradient(d * 60, -150, 8, d * 84, -130, 110);
      wg.addColorStop(0, `hsla(${hue},95%,82%,0.95)`); wg.addColorStop(0.6, `hsla(${hue},85%,58%,0.8)`); wg.addColorStop(1, `hsla(${hue},85%,38%,0.55)`);
      ctx.fillStyle = wg;
      ctx.beginPath(); ctx.ellipse(d * 82, -138, 78, 52, d * -0.55, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(d * 66, -70, 56, 36, d * 0.5, 0, TAU); ctx.fill();
      ctx.strokeStyle = `hsla(${hue},90%,30%,0.5)`; ctx.lineWidth = 3;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(d * 18, -128); ctx.quadraticCurveTo(d * 80, -160 + i * 22, d * 146, -168 + i * 34); ctx.stroke(); }
      ctx.fillStyle = `hsl(${(hue + 140) % 360},90%,65%)`;
      ctx.beginPath(); ctx.arc(d * 96, -150, 15, 0, TAU); ctx.fill();
      ctx.fillStyle = '#160b24'; ctx.beginPath(); ctx.arc(d * 96, -150, 7, 0, TAU); ctx.fill();
    }
    if (K === 'jelly') for (let i = -3; i <= 3; i++) { // tentacles
      ctx.strokeStyle = `hsla(${hue},90%,70%,0.85)`; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(i * 17, -58);
      ctx.bezierCurveTo(i * 17 + Math.sin(t * 3 + i) * 14, -28, i * 17 - Math.sin(t * 3 + i) * 14, -6, i * 15, 14);
      ctx.stroke();
    }
    ctx.fillStyle = bodyGrad(ctx, 0, -112, 52, hue, 60);
    ctx.beginPath(); ctx.ellipse(0, -112, 40, 66, 0, 0, TAU); ctx.fill();
    speck(ctx, -38, -176, 76, 128, 70, 61, '#ffffff', 0.2);
    eye(ctx, -15, -140, 10, (hue + 180) % 360); eye(ctx, 15, -140, 10, (hue + 180) % 360);
    ctx.strokeStyle = '#3a1650'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, -112, 12, 0.3, Math.PI - 0.3); ctx.stroke();
  } else if (K === 'serpent' || K === 'wyvern' || K === 'dragon') {
    // coiled body
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = bodyGrad(ctx, 0, -26 - i * 8, 86 - i * 13, hue, 82);
      ctx.beginPath(); ctx.ellipse(0, -24 - i * 10, 88 - i * 14, 30 - i * 3, 0, 0, TAU); ctx.fill();
    }
    speck(ctx, -86, -84, 172, 80, 110, 71, '#eafff2', 0.16);
    if (K !== 'serpent') for (const d of [-1, 1]) { // wings
      const wg = ctx.createLinearGradient(0, -230, d * 170, -90);
      wg.addColorStop(0, `hsla(${hue},90%,66%,0.95)`); wg.addColorStop(1, `hsla(${hue},90%,34%,0.75)`);
      ctx.fillStyle = wg;
      ctx.beginPath();
      ctx.moveTo(d * 26, -168); ctx.quadraticCurveTo(d * 130, -262, d * 176, -238);
      ctx.quadraticCurveTo(d * 138, -196, d * 152, -150); ctx.quadraticCurveTo(d * 104, -176, d * 96, -122);
      ctx.quadraticCurveTo(d * 56, -150, d * 30, -116); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = `hsla(${hue},85%,24%,0.7)`; ctx.lineWidth = 5;
      ctx.beginPath(); ctx.moveTo(d * 26, -168); ctx.quadraticCurveTo(d * 130, -262, d * 176, -238); ctx.stroke();
    }
    // neck + head
    ctx.strokeStyle = `hsl(${hue},78%,38%)`; ctx.lineWidth = 40; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -60); ctx.quadraticCurveTo(-34, -150, 6, -206); ctx.stroke();
    ctx.strokeStyle = `hsla(${hue},100%,82%,0.8)`; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-20, -74); ctx.quadraticCurveTo(-48, -150, -8, -200); ctx.stroke();
    ctx.fillStyle = bodyGrad(ctx, 14, -218, 46, hue);
    ctx.beginPath(); ctx.ellipse(14, -218, 52, 38, -0.15, 0, TAU); ctx.fill();
    ctx.fillStyle = bodyGrad(ctx, 52, -204, 30, hue);
    ctx.beginPath(); ctx.ellipse(54, -204, 34, 22, 0.1, 0, TAU); ctx.fill();
    // horns / crest + fangs
    ctx.fillStyle = '#fff3d0';
    for (const [hx, hy, r] of [[-22, -248, 0.7], [2, -260, 0.25], [28, -254, -0.2]]) {
      ctx.save(); ctx.translate(hx, hy); ctx.rotate(r);
      ctx.beginPath(); ctx.moveTo(-9, 0); ctx.lineTo(0, -42); ctx.lineTo(10, 0); ctx.closePath(); ctx.fill(); ctx.restore();
    }
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(34 + i * 15, -188); ctx.lineTo(40 + i * 15, -172); ctx.lineTo(46 + i * 15, -188); ctx.closePath(); ctx.fill(); }
    eye(ctx, 2, -228, 11, 45); eye(ctx, 34, -232, 9, 45);
    if (K === 'dragon') { // kiln-fire throat glow, clipped inside head slot
      const fg = ctx.createRadialGradient(46, -196, 2, 46, -196, 30);
      fg.addColorStop(0, 'rgba(255,246,216,0.95)'); fg.addColorStop(1, 'rgba(255,90,47,0)');
      ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(46, -196, 30, 0, TAU); ctx.fill();
    }
  } else if (K === 'knight' || K === 'mirror' || K === 'golem') {
    // armoured bulk: pauldrons, torso plates, helm
    for (const d of [-1, 1]) {
      ctx.fillStyle = bodyGrad(ctx, d * 76, -168, 44, hue, 45);
      ctx.beginPath(); ctx.arc(d * 76, -168, 44, 0, TAU); ctx.fill();
      ctx.strokeStyle = `hsl(${hue},60%,30%)`; ctx.lineWidth = 20; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(d * 82, -140); ctx.quadraticCurveTo(d * 104, -84, d * 92, -34); ctx.stroke();
      ctx.fillStyle = bodyGrad(ctx, d * 92, -28, 20, hue, 45);
      ctx.beginPath(); ctx.arc(d * 92, -28, 20, 0, TAU); ctx.fill();
    }
    const torso = ctx.createLinearGradient(-70, -200, 70, 0);
    torso.addColorStop(0, `hsl(${hue},55%,64%)`); torso.addColorStop(0.55, `hsl(${hue},60%,40%)`); torso.addColorStop(1, `hsl(${hue},65%,22%)`);
    ctx.fillStyle = torso;
    ctx.beginPath(); ctx.moveTo(-64, -196); ctx.lineTo(64, -196); ctx.lineTo(52, -6); ctx.lineTo(-52, -6); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = `hsla(${hue},80%,20%,0.7)`; ctx.lineWidth = 4;
    for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-60 + i * 3, -158 + i * 40); ctx.lineTo(60 - i * 3, -158 + i * 40); ctx.stroke(); }
    speck(ctx, -62, -196, 124, 190, 120, 83, '#ffffff', 0.15);
    // chest core
    const core = ctx.createRadialGradient(0, -132, 2, 0, -132, 30);
    core.addColorStop(0, '#fff6d8'); core.addColorStop(0.5, `hsl(${(hue + 150) % 360},95%,62%)`); core.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = core; ctx.beginPath(); ctx.arc(0, -132, 30, 0, TAU); ctx.fill();
    ctx.fillStyle = `hsl(${(hue + 150) % 360},95%,70%)`;
    ctx.beginPath(); ctx.moveTo(0, -152); ctx.lineTo(14, -132); ctx.lineTo(0, -112); ctx.lineTo(-14, -132); ctx.closePath(); ctx.fill();
    // helm + plume / mirror face / golem cracks
    ctx.fillStyle = bodyGrad(ctx, 0, -238, 42, hue, 45);
    ctx.beginPath(); ctx.ellipse(0, -238, 40, 46, 0, 0, TAU); ctx.fill();
    if (K === 'knight') {
      ctx.fillStyle = `hsl(${(hue + 160) % 360},90%,60%)`;
      ctx.beginPath(); ctx.moveTo(-6, -282); ctx.quadraticCurveTo(46, -300, 58, -252); ctx.quadraticCurveTo(26, -262, 8, -252); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#160b24'; rr(ctx, -26, -246, 52, 10, 5); ctx.fill();
      ctx.fillStyle = '#ffe14d'; ctx.beginPath(); ctx.arc(-13, -241, 4.5, 0, TAU); ctx.arc(13, -241, 4.5, 0, TAU); ctx.fill();
    } else if (K === 'mirror') {
      const mg = ctx.createLinearGradient(-34, -278, 34, -198);
      mg.addColorStop(0, '#eaf6ff'); mg.addColorStop(0.5, '#8fd0ff'); mg.addColorStop(1, '#3a6bd8');
      ctx.fillStyle = mg; ctx.beginPath(); ctx.ellipse(0, -238, 30, 38, 0, 0, TAU); ctx.fill();
      eye(ctx, -11, -246, 7, 255); eye(ctx, 11, -246, 7, 255);
    } else {
      ctx.strokeStyle = '#ffb84d'; ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-24, -272); ctx.lineTo(-8, -244); ctx.lineTo(-20, -218); ctx.moveTo(18, -268); ctx.lineTo(8, -240); ctx.lineTo(24, -216); ctx.stroke();
      eye(ctx, -14, -240, 8, 30); eye(ctx, 14, -240, 8, 30);
    }
    // greatsword / shard blade
    ctx.save(); ctx.translate(96, -40); ctx.rotate(0.5);
    const bg = ctx.createLinearGradient(0, 0, 0, -190);
    bg.addColorStop(0, '#9adfff'); bg.addColorStop(1, '#ffffff');
    ctx.fillStyle = bg;
    ctx.beginPath(); ctx.moveTo(-11, 0); ctx.lineTo(0, -196); ctx.lineTo(11, 0); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#ffd24d'; rr(ctx, -26, -6, 52, 11, 5); ctx.fill();
    ctx.restore();
  } else if (K === 'shroom') {
    for (const [mx, ms] of [[-58, 0.62], [54, 0.78], [0, 1]]) {
      ctx.fillStyle = bodyGrad(ctx, mx, -70 * ms, 40 * ms, 36, 55);
      ctx.beginPath(); ctx.ellipse(mx, -64 * ms, 30 * ms, 66 * ms, 0, 0, TAU); ctx.fill();
      const cap = ctx.createRadialGradient(mx - 30 * ms, -150 * ms, 8, mx, -128 * ms, 96 * ms);
      cap.addColorStop(0, `hsl(${hue},92%,76%)`); cap.addColorStop(0.6, `hsl(${hue},88%,52%)`); cap.addColorStop(1, `hsl(${hue},88%,30%)`);
      ctx.fillStyle = cap;
      ctx.beginPath(); ctx.ellipse(mx, -126 * ms, 88 * ms, 52 * ms, 0, Math.PI, TAU); ctx.quadraticCurveTo(mx, -104 * ms, mx - 88 * ms, -126 * ms); ctx.fill();
      speck(ctx, mx - 80 * ms, -176 * ms, 160 * ms, 60 * ms, 40, 97 + mx, '#fff6d8', 0.35);
      eye(ctx, mx - 13 * ms, -78 * ms, 8 * ms, 120); eye(ctx, mx + 13 * ms, -78 * ms, 8 * ms, 120);
    }
  }
  if (foe.flash > 0.02) {
    ctx.globalAlpha = foe.flash * 0.35; ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(0, -120, 105, 135, 0, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

// ---------- card art motifs (drawn inside the card's art window, clipped) ----------
export function drawMotif(ctx, art, x, y, w, h, hue) {
  ctx.save(); rr(ctx, x, y, w, h, 10); ctx.clip();
  const g = ctx.createLinearGradient(x, y, x, y + h);
  g.addColorStop(0, `hsl(${hue},80%,30%)`); g.addColorStop(1, `hsl(${(hue + 50) % 360},85%,16%)`);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  speck(ctx, x, y, w, h, 46, hue + 5, '#ffffff', 0.16);
  const cx = x + w / 2, cy = y + h / 2, r = Math.min(w, h) * 0.34;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * 1.7);
  glow.addColorStop(0, `hsla(${hue},100%,78%,0.85)`); glow.addColorStop(1, 'hsla(0,0%,0%,0)');
  ctx.fillStyle = glow; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = bodyGrad(ctx, cx, cy, r, hue, 88);
  ctx.strokeStyle = `hsl(${hue},95%,80%)`; ctx.lineWidth = 4; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const shard = (dx, dy, s, rot) => {
    ctx.save(); ctx.translate(cx + dx, cy + dy); ctx.rotate(rot); ctx.scale(s, s);
    ctx.beginPath(); ctx.moveTo(0, -r); ctx.lineTo(r * 0.42, 0); ctx.lineTo(0, r); ctx.lineTo(-r * 0.42, 0); ctx.closePath(); ctx.fill(); ctx.restore();
  };
  switch (art) {
    case 'shard': shard(0, 0, 1, 0.3); shard(-r * 0.8, r * 0.4, 0.55, -0.5); shard(r * 0.85, r * 0.45, 0.45, 0.9); break;
    case 'flame': case 'phoenix': case 'heart':
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 1.25);
      ctx.bezierCurveTo(cx + r * 0.95, cy - r * 0.3, cx + r * 0.7, cy + r * 0.75, cx, cy + r);
      ctx.bezierCurveTo(cx - r * 0.7, cy + r * 0.75, cx - r * 0.95, cy - r * 0.3, cx, cy - r * 1.25); ctx.fill();
      ctx.fillStyle = '#fff6d8'; ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.42, r * 0.34, r * 0.5, 0, 0, TAU); ctx.fill(); break;
    case 'shield': case 'veil': case 'banner':
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 1.15); ctx.lineTo(cx + r * 0.9, cy - r * 0.7);
      ctx.bezierCurveTo(cx + r * 0.9, cy + r * 0.5, cx + r * 0.4, cy + r * 0.95, cx, cy + r * 1.2);
      ctx.bezierCurveTo(cx - r * 0.4, cy + r * 0.95, cx - r * 0.9, cy + r * 0.5, cx - r * 0.9, cy - r * 0.7);
      ctx.closePath(); ctx.fill(); shard(0, 0, 0.5, 0); break;
    case 'sun':
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * r * 0.72, cy + Math.sin(a) * r * 0.72); ctx.lineTo(cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r * 1.3); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.68, 0, TAU); ctx.fill(); eye(ctx, cx, cy, r * 0.3, hue); break;
    case 'eye': ctx.beginPath(); ctx.ellipse(cx, cy, r * 1.25, r * 0.72, 0, 0, TAU); ctx.fillStyle = '#f4faff'; ctx.fill(); eye(ctx, cx, cy, r * 0.52, hue); break;
    case 'coin':
      ctx.beginPath(); ctx.arc(cx, cy, r * 0.95, 0, TAU); ctx.fill();
      ctx.strokeStyle = `hsl(${hue},90%,34%)`; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(cx, cy, r * 0.72, 0, TAU); ctx.stroke();
      shard(0, 0, 0.55, 0); break;
    case 'venom': case 'bloom': case 'drop':
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 1.2);
      ctx.bezierCurveTo(cx + r * 0.85, cy - r * 0.1, cx + r * 0.75, cy + r * 0.8, cx, cy + r);
      ctx.bezierCurveTo(cx - r * 0.75, cy + r * 0.8, cx - r * 0.85, cy - r * 0.1, cx, cy - r * 1.2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.beginPath(); ctx.ellipse(cx - r * 0.3, cy + r * 0.1, r * 0.16, r * 0.34, 0.4, 0, TAU); ctx.fill(); break;
    case 'sickle': case 'spear': case 'lance': case 'hammer': case 'anvil':
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(0.7);
      ctx.fillStyle = '#8a5a33'; rr(ctx, -6, -r * 0.2, 12, r * 1.5, 6); ctx.fill();
      ctx.fillStyle = bodyGrad(ctx, 0, -r * 0.7, r, hue, 88);
      ctx.beginPath(); ctx.moveTo(0, -r * 1.5); ctx.quadraticCurveTo(r * 1.15, -r * 0.9, r * 0.75, -r * 0.05);
      ctx.quadraticCurveTo(r * 0.35, -r * 0.55, 0, -r * 0.35); ctx.closePath(); ctx.fill(); ctx.restore(); break;
    case 'prism': case 'gem': case 'mirror': case 'void': case 'echo': case 'hour':
      shard(0, 0, 1.15, 0); shard(-r * 1.05, r * 0.35, 0.6, -0.4); shard(r * 1.05, r * 0.35, 0.6, 0.4);
      ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 1.3); ctx.lineTo(cx, cy + r * 1.3); ctx.stroke(); break;
    case 'serpent': case 'wave': case 'wind': case 'fumes':
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        for (let px = -r * 1.4; px <= r * 1.4; px += 6) {
          const py = cy - r * 0.6 + i * r * 0.6 + Math.sin(px / r * 2.4 + i) * r * 0.28;
          px === -r * 1.4 ? ctx.moveTo(cx + px, py) : ctx.lineTo(cx + px, py);
        }
        ctx.lineWidth = 9 - i * 2; ctx.stroke();
      }
      eye(ctx, cx + r * 1.15, cy - r * 0.85, r * 0.3, hue); break;
    case 'spray': case 'crack':
      for (let i = 0; i < 9; i++) { const a = i / 9 * TAU; shard(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.8, 0.42, a + 1.2); }
      shard(0, 0, 0.7, 0.2); break;
    case 'fruit':
      ctx.beginPath(); ctx.ellipse(cx, cy + r * 0.25, r * 0.8, r * 0.95, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#3f9e4d'; ctx.lineWidth = 7;
      ctx.beginPath(); ctx.moveTo(cx, cy - r * 0.65); ctx.quadraticCurveTo(cx + r * 0.5, cy - r * 1.25, cx + r * 0.95, cy - r * 1.05); ctx.stroke(); break;
    default: shard(0, 0, 1, 0.2);
  }
  ctx.restore();
}
export const RARITY_HUE = { starter: 200, common: 190, uncommon: 150, rare: 42 };
export const TYPE_HUE = { attack: 8, skill: 195, power: 275 };
