// All screens. Scene shapes go to the offscreen canvas (then through the WebGL
// volume shader); every glyph is recorded and replayed FLAT on the top canvas.
import { ACTS, LORE, cardById, relicById, potionById, upgraded } from './data.js';
import { drawBackground, drawHero, drawFoe, drawMotif, rr, W, H, RARITY_HUE, TYPE_HUE } from './art.js';
import { NODE, NODE_NAME } from './state.js';
import { intentOf, intentDamage, effCard } from './combat.js';

export class Painter {
  constructor(ctx) { this.ctx = ctx; this.texts = []; this.buttons = []; }
  txt(s, x, y, size = 20, color = '#fff', align = 'center', weight = 600, outline = true) {
    this.texts.push({ s: String(s), x, y, size, color, align, weight, outline });
  }
  measure(s, size, weight = 500) {
    this.ctx.font = `${weight} ${size}px Fredoka, sans-serif`;
    return this.ctx.measureText(String(s)).width;
  }
  wrapLines(s, maxW, size, weight = 500) {
    const lines = []; let line = '';
    for (const w of String(s).split(' ')) {
      if (line && this.measure(line + ' ' + w, size, weight) > maxW) { lines.push(line); line = w; }
      else line = line ? line + ' ' + w : w;
    }
    if (line) lines.push(line);
    return lines;
  }
  wrap(s, x, y, maxW, size, color, lh = size * 1.18, align = 'center', weight = 500, outline = true) {
    let yy = y;
    for (const line of this.wrapLines(s, maxW, size, weight)) { this.txt(line, x, yy, size, color, align, weight, outline); yy += lh; }
    return yy - lh;
  }
  button(id, x, y, w, h, label, opts = {}) {
    const { fill = '#7a2e6b', edge = '#ffb84d', size = 22, disabled = false, mouse } = opts;
    const hot = mouse && mouse.x >= x && mouse.x <= x + w && mouse.y >= y && mouse.y <= y + h && !disabled;
    const c = this.ctx;
    c.save();
    if (hot) { c.shadowColor = edge; c.shadowBlur = 18; }
    const g = c.createLinearGradient(x, y, x, y + h);
    g.addColorStop(0, disabled ? '#3a3348' : fill); g.addColorStop(1, disabled ? '#241f33' : shade(fill, -38));
    c.fillStyle = g; rr(c, x, y, w, h, 14); c.fill();
    c.strokeStyle = disabled ? '#554d6b' : edge; c.lineWidth = hot ? 4 : 3; rr(c, x, y, w, h, 14); c.stroke();
    c.restore();
    this.txt(label, x + w / 2, y + h / 2 + size * 0.36, size, disabled ? '#8b84a3' : '#fff8ea');
    if (!disabled) this.buttons.push({ id, x, y, w, h });
    return hot;
  }
  panel(x, y, w, h, fill = 'rgba(24,10,44,0.88)', edge = 'rgba(255,184,77,0.75)') {
    const c = this.ctx;
    c.save(); c.fillStyle = fill; rr(c, x, y, w, h, 18); c.fill();
    c.strokeStyle = edge; c.lineWidth = 3; rr(c, x, y, w, h, 18); c.stroke(); c.restore();
  }
  bar(x, y, w, h, frac, color, back = 'rgba(10,4,24,0.75)') {
    const c = this.ctx;
    c.save(); c.fillStyle = back; rr(c, x, y, w, h, h / 2); c.fill();
    if (frac > 0) {
      const g = c.createLinearGradient(x, y, x, y + h);
      g.addColorStop(0, shade(color, 45)); g.addColorStop(1, color);
      c.fillStyle = g; rr(c, x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); c.fill();
    }
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2; rr(c, x, y, w, h, h / 2); c.stroke(); c.restore();
  }
  chip(x, y, label, color) {
    const c = this.ctx, w = label.length * 11 + 22;
    c.save(); c.fillStyle = 'rgba(16,6,34,0.85)'; rr(c, x, y, w, 28, 14); c.fill();
    c.strokeStyle = color; c.lineWidth = 2; rr(c, x, y, w, 28, 14); c.stroke(); c.restore();
    this.txt(label, x + w / 2, y + 20, 16, color);
    return w;
  }
  replay(tctx) {
    tctx.clearRect(0, 0, W, H);
    for (const t of this.texts) {
      tctx.font = `${t.weight} ${t.size}px Fredoka, sans-serif`;
      tctx.textAlign = t.align; tctx.textBaseline = 'alphabetic';
      if (t.outline) {
        // Thin halo only, so glyphs stay crisp instead of looking shadowed.
        tctx.lineWidth = Math.max(2, t.size / 10); tctx.strokeStyle = 'rgba(18,6,36,0.55)';
        tctx.lineJoin = 'round'; tctx.strokeText(t.s, t.x, t.y);
      }
      tctx.fillStyle = t.color; tctx.fillText(t.s, t.x, t.y);
    }
  }
}
export function shade(hex, amt) {
  const n = parseInt(hex.slice(1), 16);
  const f = v => Math.max(0, Math.min(255, v + amt));
  return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`;
}

// ---------- cards ----------
export function drawCard(p, inst, x, y, w, h, opts = {}) {
  const card = inst.up ? upgraded(cardById[inst.id]) : cardById[inst.id];
  const c = p.ctx, hue = TYPE_HUE[card.type], rh = RARITY_HUE[card.rarity];
  c.save();
  if (opts.glow) { c.shadowColor = opts.glow; c.shadowBlur = 22; }
  const frame = c.createLinearGradient(x, y, x, y + h);
  frame.addColorStop(0, `hsl(${hue},72%,42%)`); frame.addColorStop(0.5, `hsl(${hue},78%,26%)`); frame.addColorStop(1, `hsl(${hue},82%,15%)`);
  c.fillStyle = frame; rr(c, x, y, w, h, 16); c.fill();
  c.shadowBlur = 0;
  c.strokeStyle = `hsl(${rh},95%,${card.rarity === 'rare' ? 68 : 55}%)`; c.lineWidth = card.rarity === 'rare' ? 5 : 3.5;
  rr(c, x, y, w, h, 16); c.stroke();
  // inner plate
  c.fillStyle = 'rgba(255,248,234,0.96)'; rr(c, x + 8, y + 8, w - 16, h - 16, 12); c.fill();
  drawMotif(c, card.art, x + 14, y + h * 0.20, w - 28, h * 0.36, hue);
  // cost orb (inside card bounds)
  const orb = c.createRadialGradient(x + 21, y + 18, 3, x + 27, y + 26, 22);
  orb.addColorStop(0, '#fff6d8'); orb.addColorStop(0.55, '#ffb84d'); orb.addColorStop(1, '#e05a1f');
  c.fillStyle = orb; c.beginPath(); c.arc(x + 27, y + 27, 19, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#7a2e0d'; c.lineWidth = 3; c.beginPath(); c.arc(x + 27, y + 27, 19, 0, Math.PI * 2); c.stroke();
  if (opts.dim) { c.fillStyle = 'rgba(20,10,40,0.45)'; rr(c, x, y, w, h, 16); c.fill(); }
  c.restore();
  // Card text sits on a pale plate: no outline at all, flat and crisp.
  p.txt(card.cost, x + 27, y + 36, 25, '#4a1c05', 'center', 700, false);
  // Name shrinks until it truly fits between the cost orb and the card edge.
  let nameSize = Math.min(17, w / 7.6);
  while (nameSize > 10 && p.measure(card.name, nameSize, 700) > w - 66) nameSize -= 0.5;
  p.txt(card.name, x + 50 + (w - 66) / 2, y + 37, nameSize, '#2a1450', 'center', 700, false);
  p.txt(card.type.toUpperCase() + ' · ' + card.rarity.toUpperCase(), x + w / 2, y + h * 0.615, 12, `hsl(${hue},75%,34%)`, 'center', 700, false);
  // Body text auto-fits: largest size whose wrapped lines stay inside the plate.
  const bodyTop = y + h * 0.70, bodyBottom = y + h - 14;
  let bodySize = Math.min(16, w / 8.6), bodyLines = p.wrapLines(card.text, w - 30, bodySize, 500);
  while (bodySize > 11 && bodyTop + (bodyLines.length - 1) * bodySize * 1.16 > bodyBottom) {
    bodySize -= 0.5; bodyLines = p.wrapLines(card.text, w - 30, bodySize, 500);
  }
  bodyLines.forEach((line, i) => p.txt(line, x + w / 2, bodyTop + i * bodySize * 1.16, bodySize, '#33204d', 'center', 500, false));
  if (opts.price !== undefined) {
    p.chip(x + w / 2 - 42, y + h + 8, '◎ ' + opts.price + ' gold', '#ffd24d');
  }
}

// ---------- shared HUD ----------
function topBar(p, G, t) {
  const run = G.run, c = p.ctx;
  c.save(); c.fillStyle = 'rgba(16,6,34,0.82)'; c.fillRect(0, 0, W, 58);
  c.fillStyle = ACTS[run.act].accent; c.fillRect(0, 58, W, 3); c.restore();
  p.txt('♥ ' + run.hp + ' / ' + run.maxHp, 26, 39, 25, '#ff8fa3', 'left');
  p.bar(178, 18, 150, 20, run.hp / run.maxHp, '#e83a5a');
  p.txt('◎ ' + run.gold, 356, 39, 25, '#ffd24d', 'left');
  p.txt(ACTS[run.act].name + (run.floor >= 0 ? '  ·  Floor ' + (run.act * 16 + run.floor + 1) + ' / 48' : ''), 640, 38, 21, '#fff3d0');
  p.txt('Deck ' + run.deck.length, 1052, 39, 21, '#9adfff', 'left');
  p.button('deck', 1146, 9, 118, 40, '▦ Deck', { size: 19, fill: '#2a4a7a', mouse: G.mouse });
  // relics + potions row under bar (icons stay inside their 40px slots)
  run.relics.slice(0, 14).forEach((id, i) => {
    const x = 18 + i * 46, y = 68;
    c.save(); c.fillStyle = 'rgba(24,10,44,0.85)'; rr(c, x, y, 40, 40, 10); c.fill();
    c.strokeStyle = '#ffb84d'; c.lineWidth = 2; rr(c, x, y, 40, 40, 10); c.stroke(); c.restore();
    p.txt(relicById[id].icon, x + 20, y + 29, 21, '#ffd24d');
    if (G.mouse && G.mouse.x >= x && G.mouse.x <= x + 40 && G.mouse.y >= y && G.mouse.y <= y + 40)
      p.txt(relicById[id].name + ' — ' + relicById[id].text, 24, 132, 17, '#fff3d0', 'left');
  });
  run.potions.forEach((id, i) => {
    const x = 1150 - i * 52, y = 68, pot = potionById[id];
    c.save();
    const g = c.createRadialGradient(x + 16, y + 14, 3, x + 22, y + 24, 26);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, pot.color); g.addColorStop(1, shade(pot.color, -70));
    c.fillStyle = g;
    c.beginPath(); c.moveTo(x + 17, y + 2); c.lineTo(x + 27, y + 2); c.lineTo(x + 30, y + 14);
    c.bezierCurveTo(x + 44, y + 24, x + 42, y + 44, x + 22, y + 44);
    c.bezierCurveTo(x + 2, y + 44, x, y + 24, x + 14, y + 14); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 2; c.stroke(); c.restore();
    if (G.screen === 'combat') p.buttons.push({ id: 'potion:' + i, x, y, w: 44, h: 46 });
    if (G.mouse && G.mouse.x >= x && G.mouse.x <= x + 44 && G.mouse.y >= y && G.mouse.y <= y + 46)
      p.txt(pot.name + ' — ' + pot.text + (G.screen === 'combat' ? ' (click to use)' : ''), 1256, 132, 17, '#fff3d0', 'right');
  });
}

const foeSlots = n => n === 1 ? [[880, 1.12]] : n === 2 ? [[740, 0.98], [1030, 0.98]] : [[640, 0.86], [870, 0.86], [1100, 0.86]];
export const INTENT_LABEL = (run, f) => {
  const [kind, amt, hits] = intentOf(f);
  if (kind === 'attack') return ['⚔', intentDamage(run, f) + (hits ? '×' + hits : ''), '#ff5a6e'];
  if (kind === 'defend') return ['⛨', '' + amt, '#9adfff'];
  if (kind === 'buff') return ['⬆', '+' + amt + ' STR', '#ffb84d'];
  if (kind === 'debuff') return ['☠', 'Curse', '#c89aff'];
  return ['☣', amt + ' Poison', '#b6ff4d'];
};

export function drawCombat(p, G, t) {
  const run = G.run, cbt = G.combat, c = p.ctx;
  drawBackground(c, run.act, t);
  topBar(p, G, t);
  // hero + status
  const heroHurt = cbt.fx.some(f => f.kind === 'heroHit' && f.t < 0.35) ? 1 : 0;
  drawHero(c, 205, 478, 0.96, t, heroHurt);
  p.txt('SABLE', 205, 510, 20, '#b8fff2');
  p.bar(120, 518, 170, 17, run.hp / run.maxHp, '#e83a5a');
  p.txt(run.hp + ' / ' + run.maxHp, 205, 532, 16, '#fff');
  let chipX = 84;
  if (cbt.block > 0) chipX += p.chip(chipX, 542, '⛨ ' + cbt.block + ' Block', '#9adfff') + 8;
  if (cbt.str) chipX += p.chip(chipX, 542, '⬆ ' + cbt.str + ' Str', '#ffb84d') + 8;
  if (cbt.weak) chipX += p.chip(chipX, 542, 'Weak ' + cbt.weak, '#c89aff') + 8;
  if (cbt.vuln) chipX += p.chip(chipX, 542, 'Vuln ' + cbt.vuln, '#ff8fa3') + 8;
  if (cbt.poison) p.chip(chipX, 542, '☣ ' + cbt.poison, '#b6ff4d');
  // powers
  Object.keys(cbt.powers).forEach((k, i) => p.chip(18, 122 + i * 34, '✦ ' + k, '#e6c8ff'));
  // foes
  const slots = foeSlots(cbt.foes.length);
  cbt.foes.forEach((f, i) => {
    if (f.dead) return;
    const [fx, fs0] = slots[i]; const fs = f.boss ? 0.70 : fs0;
    const shake = f.shake > 0 ? Math.sin(t * 55) * 7 * f.shake : 0;
    const targeted = G.selected !== null && G.hoverFoe === i;
    if (targeted) { // target ring stays inside the foe slot
      c.save(); c.strokeStyle = '#ffe14d'; c.lineWidth = 5; c.setLineDash([14, 10]); c.lineDashOffset = -t * 60;
      c.beginPath(); c.ellipse(fx, 368, 128 * fs, 140 * fs, 0, 0, Math.PI * 2); c.stroke(); c.restore();
    }
    drawFoe(c, f, fx + shake, 478, fs, t + i * 1.7);
    // intent bubble
    const [icon, label, col] = INTENT_LABEL(run, f);
    const iy = f.boss ? 238 : Math.max(216, 478 - 302 * fs * (f.scale || 1) - 30); const ix = f.boss ? fx + 168 : fx;
    c.save(); c.fillStyle = 'rgba(16,6,34,0.9)'; rr(c, ix - 62, iy, 124, 44, 22); c.fill();
    c.strokeStyle = col; c.lineWidth = 3; rr(c, ix - 62, iy, 124, 44, 22); c.stroke(); c.restore();
    p.txt(icon + ' ' + label, ix, iy + 31, 24, col);
    p.txt(f.name, fx, 490, f.boss ? 21 : 18, f.elite || f.boss ? '#ffd24d' : '#fff3d0');
    p.bar(fx - 85, 498, 170, 17, f.hp / f.maxHp, f.boss ? '#ff5a2f' : '#e83a5a');
    p.txt(f.hp + ' / ' + f.maxHp, fx, 512, 16, '#fff');
    let cx2 = fx - 85;
    if (f.block > 0) cx2 += p.chip(cx2, 456, '⛨ ' + f.block, '#9adfff') + 6;
    if (f.vuln) cx2 += p.chip(cx2, 456, 'Vuln ' + f.vuln, '#ff8fa3') + 6;
    if (f.weak) cx2 += p.chip(cx2, 456, 'Weak ' + f.weak, '#c89aff') + 6;
    if (f.poison) cx2 += p.chip(cx2, 456, '☣ ' + f.poison, '#b6ff4d') + 6;
    if (f.str) p.chip(cx2, 456, '⬆ ' + f.str, '#ffb84d');
    p.buttons.push({ id: 'foe:' + i, x: fx - 115 * fs, y: 220, w: 230 * fs, h: 290 });
  });
  // message banner
  if (cbt.msg) {
    c.save(); c.fillStyle = 'rgba(16,6,34,0.78)'; rr(c, 340, 118, 600, 40, 20); c.fill(); c.restore();
    p.txt(cbt.msg, 640, 146, 20, '#fff3d0');
  }
  // Temper gauge — the signature mechanic, always visible
  const tx = 559, ty = 166;
  p.txt('TEMPER', tx - 14, ty + 20, 16, cbt.temper >= 5 ? '#ffe14d' : '#ffb84d', 'right');
  for (let i = 0; i < 9; i++) {
    c.save();
    c.fillStyle = i < cbt.temper ? (i >= 4 ? '#ffe14d' : '#ff8a3d') : 'rgba(255,255,255,0.16)';
    if (cbt.temper >= 5 && i < 5) { c.shadowColor = '#ffe14d'; c.shadowBlur = 12; }
    rr(c, tx + i * 18, ty, 14, 26, 5); c.fill(); c.restore();
  }
  p.txt(cbt.temper >= 5 ? 'SHATTER READY!' : 'at 5, attacks SHATTER', tx + 176, ty + 20, 15, cbt.temper >= 5 ? '#ffe14d' : '#d8c8ff', 'left');
  // energy orb + piles
  const eg = c.createRadialGradient(66, 646, 6, 78, 660, 52);
  eg.addColorStop(0, '#fff6d8'); eg.addColorStop(0.5, '#ffb84d'); eg.addColorStop(1, '#e05a1f');
  c.fillStyle = eg; c.beginPath(); c.arc(78, 660, 46, 0, Math.PI * 2); c.fill();
  c.strokeStyle = '#7a2e0d'; c.lineWidth = 4; c.beginPath(); c.arc(78, 660, 46, 0, Math.PI * 2); c.stroke();
  p.txt(cbt.energy + '/' + cbt.maxEnergy, 78, 672, 30, '#4a1c05');
  p.txt('ENERGY', 78, 622, 15, '#ffd24d');
  p.chip(140, 676, 'Draw ' + cbt.drawPile.length, '#9adfff');
  p.chip(140, 640, 'Discard ' + cbt.discard.length, '#d8c8ff');
  // hand fan
  const n = cbt.hand.length, cw = 134, ch = 196;
  const spread = Math.min(132, 780 / Math.max(1, n));
  const startX = 640 - spread * (n - 1) / 2;
  G.handRects = [];
  cbt.hand.forEach((inst, i) => {
    const card = effCard(inst);
    const hot = G.hoverCard === i || G.selected === i;
    const x = startX + i * spread - cw / 2;
    const y = (hot ? 464 : 510) + Math.abs(i - (n - 1) / 2) * 5;
    G.handRects.push({ x, y, w: cw, h: ch });
    drawCard(p, inst, x, y, cw, ch, {
      dim: cbt.energy < card.cost,
      glow: G.selected === i ? '#ffe14d' : hot ? 'rgba(255,184,77,0.9)' : null,
    });
    p.txt('' + (i + 1), x + cw - 15, y + ch - 9, 15, '#8a7ab8');
  });
  if (G.selected !== null) p.txt('Choose a target — click a foe (Esc to cancel)', 640, 462, 21, '#ffe14d');
  p.button('endturn', 1082, 622, 182, 62, 'END TURN ▸', { size: 25, fill: '#b13a6b', mouse: G.mouse, disabled: cbt.over });
  p.txt('Turn ' + cbt.turn, 1173, 612, 17, '#d8c8ff');
  drawFx(p, G, t);
}

function drawFx(p, G, t) {
  const c = p.ctx, cbt = G.combat;
  if (!cbt) return;
  const slots = foeSlots(cbt.foes.length);
  for (const f of cbt.fx) {
    if (f.kind === 'hit' || f.kind === 'burst') {
      const i = cbt.foes.indexOf(f.foe); if (i < 0) continue;
      const [fx] = slots[i];
      const n = f.kind === 'burst' ? 26 : 12;
      for (let k = 0; k < n; k++) {
        const a = k / n * Math.PI * 2 + f.t * 3, d = f.t * (f.kind === 'burst' ? 190 : 110);
        c.save(); c.globalAlpha = Math.max(0, 1 - f.t * 1.6);
        c.fillStyle = k % 3 ? '#ffd24d' : '#ff8a3d';
        c.beginPath(); c.ellipse(fx + Math.cos(a) * d, 400 + Math.sin(a) * d * 0.8, 7 - f.t * 4, 3.5, a, 0, Math.PI * 2); c.fill();
        c.restore();
      }
    } else if (f.kind === 'shatter') {
      c.save(); c.globalAlpha = Math.max(0, 0.5 - f.t);
      c.fillStyle = '#ffe9b8'; c.fillRect(0, 0, W, H); c.restore();
    }
  }
  for (const fl of cbt.floaters) {
    let x = 205, y = 300;
    if (fl.foe) { const i = cbt.foes.indexOf(fl.foe); if (i >= 0) x = slots[i][0]; y = 300; }
    p.txt(fl.text, x + (fl.dx || 0), y - fl.t * 74, fl.big ? 34 : 27, fl.color);
  }
}

// ---------- title ----------
export function drawTitle(p, G, t) {
  const c = p.ctx;
  drawBackground(c, 0, t);
  drawFoe(c, { kind: 'dragon', hue: 18, scale: 0.78, flash: 0 }, 1010, 540, 1.0, t);
  drawHero(c, 250, 548, 1.18, t);
  p.txt('GLASSFALL', 640, 148, 96, '#fff3d0');
  p.txt('C A R A V A N', 640, 208, 54, '#ffb84d');
  p.txt('A roguelike deckbuilder — blow glass, build a deck, relight the Sun Kiln.', 640, 248, 22, '#e6dcff');
  p.button('start', 490, 286, 300, 66, '▶  BEGIN THE RUN', { size: 27, fill: '#b13a6b', mouse: G.mouse });
  p.button('help', 490, 366, 300, 54, 'How to play', { size: 22, fill: '#2a4a7a', mouse: G.mouse });
  p.panel(330, 448, 620, 118);
  p.txt('120 cards · 36 relics · 36 foes · 9 elites · 3 bosses · 24 events · 48 floors', 640, 488, 22, '#ffd24d');
  p.txt('Heat the kiln to 5 Temper and your next attack SHATTERS:', 640, 520, 19, '#fff3d0');
  p.txt('bonus damage that splashes every other foe. Draft, shop, rest, ascend.', 640, 546, 19, '#fff3d0');
  p.txt('Mouse or keys 1–9 · E ends turn · seed #' + G.run.seed, 640, 692, 17, '#b8a8e0');
}

// ---------- lore ----------
export function drawLore(p, G, t) {
  const c = p.ctx, run = G.run, intro = G.lorePage === 'intro';
  drawBackground(c, run.act, t);
  drawHero(c, 205, 560, 1.25, t);
  p.panel(330, 64, 820, 492);
  p.txt(intro ? LORE.intro.title : ACTS[run.act].name, 740, 124, 38, '#fff3d0');
  let y = intro ? 172 : 230;
  const paras = intro ? LORE.intro.body : [LORE.acts[run.act]];
  for (const para of paras) y = p.wrap(para, 740, y, 740, 19, '#f3e9ff', 26, 'center', 500) + 44;
  p.button('lorego', 565, 580, 350, 60, intro ? '▶  SET OUT ACROSS THE DUNES' : '▶  WALK ON', { size: 22, fill: '#b13a6b', mouse: G.mouse });
  p.txt('Enter also walks on', 740, 680, 16, '#b8a8e0');
}

// ---------- map ----------
export function drawMap(p, G, t) {
  const run = G.run, c = p.ctx;
  drawBackground(c, run.act, t);
  topBar(p, G, t);
  p.txt(ACTS[run.act].name, 640, 108, 34, '#fff3d0');
  p.txt(run.floor < 0 ? 'Choose your first road.' : 'Choose the next road.', 640, 138, 20, '#e6dcff');
  const floors = run.maps[run.act];
  const pos = (f, n) => [430 + n.col * 150, 662 - f * 33];
  // paths
  floors.forEach((nodes, f) => {
    if (f >= 15) return;
    for (const n of nodes) for (const ni of n.next) {
      const [x1, y1] = pos(f, n), [x2, y2] = pos(f + 1, floors[f + 1][ni]);
      const live = f === run.floor && run.nodeIdx >= 0 && floors[f][run.nodeIdx] === n || (run.floor < 0 && f === 0);
      c.save(); c.strokeStyle = live ? 'rgba(255,225,77,0.95)' : 'rgba(255,255,255,0.34)';
      c.lineWidth = live ? 5 : 3; c.setLineDash([9, 8]); c.lineDashOffset = -t * 30;
      c.beginPath(); c.moveTo(x1, y1); c.quadraticCurveTo((x1 + x2) / 2, (y1 + y2) / 2 - 16, x2, y2); c.stroke(); c.restore();
    }
  });
  const reachable = G.reachable || [];
  floors.forEach((nodes, f) => nodes.forEach((n, i) => {
    const [x, y] = pos(f, n);
    const isReach = reachable.some(r => r.floor === f && r.idx === i);
    const isHere = f === run.floor && i === run.nodeIdx;
    const done = f < run.floor || (f === run.floor && !isHere);
    const R = n.type === 'boss' ? 27 : n.type === 'elite' ? 21 : 17;
    c.save();
    if (isReach) { c.shadowColor = '#ffe14d'; c.shadowBlur = 20 + Math.sin(t * 5) * 8; }
    const g = c.createRadialGradient(x - R * 0.35, y - R * 0.4, 4, x, y, R * 1.1);
    const hue = { fight: 8, elite: 42, shop: 150, rest: 220, event: 275, treasure: 48, boss: 18 }[n.type];
    g.addColorStop(0, `hsl(${hue},90%,${done ? 34 : 72}%)`); g.addColorStop(1, `hsl(${hue},85%,${done ? 16 : 34}%)`);
    c.fillStyle = g; c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.fill();
    c.strokeStyle = isHere ? '#fff' : isReach ? '#ffe14d' : 'rgba(255,255,255,0.6)';
    c.lineWidth = isHere || isReach ? 5 : 3; c.beginPath(); c.arc(x, y, R, 0, Math.PI * 2); c.stroke();
    c.restore();
    p.txt(NODE[n.type], x, y + R * 0.38, R * 0.95, done ? '#a89cc8' : '#fff8ea');
    if (n.type === 'boss') p.txt('ACT BOSS', x, y - R - 12, 15, '#ffd24d');
    else if (isReach) p.txt(NODE_NAME[n.type], x, y + R + 18, 15, '#fff3d0');
    if (isReach) p.buttons.push({ id: 'node:' + f + ':' + i, x: x - R, y: y - R, w: R * 2, h: R * 2 });
  }));
  // legend
  p.panel(28, 170, 212, 300);
  p.txt('THE ROAD', 134, 204, 20, '#ffd24d');
  Object.keys(NODE).forEach((k, i) => {
    p.txt(NODE[k] + '  ' + NODE_NAME[k], 52, 242 + i * 33, 18, '#fff3d0', 'left');
  });
  p.txt('Relics ' + run.relics.length + ' · Potions ' + run.potions.length + '/3', 1040, 200, 19, '#e6dcff');
  p.txt('Kills ' + run.kills + ' · Shatters ' + run.shatters, 1040, 230, 19, '#e6dcff');
}

// ---------- reward / draft ----------
export function drawReward(p, G, t) {
  const run = G.run, c = p.ctx, r = G.reward;
  drawBackground(c, run.act, t); topBar(p, G, t);
  p.txt(r.title, 640, 128, 44, '#fff3d0');
  p.txt(r.sub, 640, 164, 21, '#e6dcff');
  const n = r.cards.length, cw = 196, ch = 276, gap = 26;
  const x0 = 640 - (n * cw + (n - 1) * gap) / 2;
  r.cards.forEach((id, i) => {
    const x = x0 + i * (cw + gap), y = 196 + Math.sin(t * 2 + i * 1.4) * 5;
    const hot = G.mouse && G.mouse.x >= x && G.mouse.x <= x + cw && G.mouse.y >= y && G.mouse.y <= y + ch;
    drawCard(p, { id, up: false }, x, hot ? y - 14 : y, cw, ch, { glow: hot ? '#ffe14d' : null });
    p.buttons.push({ id: 'draft:' + i, x, y: y - 14, w: cw, h: ch + 14 });
  });
  p.button('skipdraft', 540, 540, 200, 54, 'Skip ▸', { size: 22, fill: '#2a4a7a', mouse: G.mouse });
  if (r.lines) r.lines.forEach((ln, i) => p.txt(ln, 640, 636 + i * 28, 20, '#ffd24d'));
}

// ---------- shop / rest / event / treasure / summary ----------
export function drawShop(p, G, t) {
  const run = G.run, c = p.ctx, s = G.shop;
  drawBackground(c, run.act, t); topBar(p, G, t);
  p.txt('◎ THE GLASS MERCHANT', 640, 116, 40, '#fff3d0');
  p.txt('"Fine wares, glassblower. The desert provides — for a price."   You have ◎ ' + run.gold, 640, 150, 20, '#e6dcff');
  s.cards.forEach((item, i) => {
    const x = 92 + i * 228, y = 182;
    if (item.sold) { p.panel(x, y, 196, 276); p.txt('SOLD', x + 98, y + 148, 30, '#8b84a3'); return; }
    drawCard(p, { id: item.id, up: false }, x, y, 196, 276, { price: item.price, dim: run.gold < item.price });
    p.buttons.push({ id: 'buy:' + i, x, y, w: 196, h: 320 });
  });
  const bx = 92;
  p.button('buypotion', bx, 548, 300, 56, s.potionSold ? 'Potion — SOLD' : '⚗ Random potion — ◎ ' + s.potionPrice, { size: 20, fill: '#0e7d8c', mouse: G.mouse, disabled: s.potionSold || run.gold < s.potionPrice || run.potions.length >= 3 });
  p.button('buyrelic', bx + 330, 548, 340, 56, s.relicSold ? 'Relic — SOLD' : '◆ ' + (s.relic ? relicById[s.relic].name : 'Relic') + ' — ◎ ' + s.relicPrice, { size: 20, fill: '#7a2e6b', mouse: G.mouse, disabled: s.relicSold || run.gold < s.relicPrice });
  p.button('removecard', bx + 700, 548, 300, 56, s.removed ? 'Removal used' : '✂ Remove a card — ◎ ' + s.removePrice, { size: 20, fill: '#5c2e1a', mouse: G.mouse, disabled: s.removed || run.gold < s.removePrice });
  if (s.relic && !s.relicSold) p.txt(relicById[s.relic].text, 640, 640, 18, '#ffd24d');
  p.button('leave', 540, 652, 200, 52, 'Leave ▸', { size: 22, fill: '#2a4a7a', mouse: G.mouse });
}

export function drawChoice(p, G, t) {
  const run = G.run, c = p.ctx, ch = G.choice;
  drawBackground(c, run.act, t); topBar(p, G, t);
  p.panel(290, 120, 700, 470);
  drawMotif(c, ch.art || 'sun', 540, 148, 200, 130, 42);
  p.txt(ch.title, 640, 330, 38, '#fff3d0');
  p.wrap(ch.body, 640, 368, 620, 20, '#e6dcff', 26);
  ch.options.forEach((o, i) => {
    p.button('choice:' + i, 390, 428 + i * 62, 500, 50, o.label, { size: 20, fill: i === 0 ? '#b13a6b' : '#2a4a7a', mouse: G.mouse, disabled: o.disabled });
  });
}

export function drawCardGrid(p, G, t) {
  const run = G.run, c = p.ctx;
  drawBackground(c, run.act, t); topBar(p, G, t);
  p.txt(G.gridTitle, 640, 116, 36, '#fff3d0');
  p.txt(G.gridSub || '', 640, 148, 19, '#e6dcff');
  const cards = G.gridCards, cw = 138, chh = 194, per = 8;
  cards.forEach((inst, i) => {
    const x = 96 + (i % per) * 140, y = 172 + Math.floor(i / per) * 212;
    if (y + chh > 700) return;
    drawCard(p, inst, x, y, cw, chh, {});
    if (G.gridAction) p.buttons.push({ id: 'grid:' + i, x, y, w: cw, h: chh });
  });
  p.button('gridback', 540, 652, 200, 52, G.gridBackLabel || 'Back', { size: 22, fill: '#2a4a7a', mouse: G.mouse });
}

export function drawSummary(p, G, t) {
  const run = G.run, c = p.ctx, won = G.won;
  drawBackground(c, won ? 0 : 2, t);
  if (won) { drawHero(c, 300, 560, 1.25, t); drawFoe(c, { kind: 'moth', hue: 46, flash: 0 }, 980, 520, 0.9, t); }
  else drawFoe(c, { kind: 'dragon', hue: 18, scale: 0.8, flash: 0 }, 980, 560, 1.0, t);
  p.txt(won ? '☀ THE SUN KILN BURNS AGAIN' : 'THE CARAVAN TURNS TO GLASS', 640, 130, won ? 52 : 46, won ? '#ffe14d' : '#ff8fa3');
  p.txt(won ? 'Sable relights the kiln. The desert blooms with colour once more.'
            : 'Somewhere in the dunes, a new statue catches the light. Run again, glassblower.', 640, 172, 21, '#fff3d0');
  p.panel(390, 210, 500, 330);
  const rows = [
    ['Floors climbed', (run.act * 16 + run.floor + 1) + ' / 48'],
    ['Foes shattered', run.kills], ['Elites felled', run.elites],
    ['Cards in deck', run.deck.length], ['Relics carried', run.relics.length],
    ['Shatters unleashed', run.shatters], ['Gold earned', '◎ ' + run.goldEarned],
    ['Turns fought', run.turns], ['Seed', '#' + run.seed],
  ];
  rows.forEach(([k, v], i) => {
    p.txt(k, 440, 256 + i * 33, 21, '#d8c8ff', 'left');
    p.txt(v, 840, 256 + i * 33, 21, '#ffd24d', 'right');
  });
  p.button('again', 490, 574, 300, 62, '↻  NEW RUN', { size: 26, fill: '#b13a6b', mouse: G.mouse });
}

export function drawHelp(p, G, t) {
  const c = p.ctx;
  drawBackground(c, 1, t);
  p.panel(240, 84, 800, 552);
  p.txt('HOW TO PLAY', 640, 140, 40, '#fff3d0');
  const lines = [
    '⚔  Climb 18 floors across 3 acts. Pick a road on the map each floor.',
    '🂠  Each turn: 3 Energy, draw 5. Click a card, then click a foe to target it.',
    '👁  Foe intent bubbles show exactly what they will do next — plan around them.',
    '🔥  TEMPER: stoke the kiln to 5 and your next attack SHATTERS for bonus',
    '      damage that splashes every other foe. The gauge is under your hand.',
    '☣  Poison ticks each turn · Vulnerable = +50% damage taken · Weak = −25% dealt.',
    '◆  Draft 1 of 3 cards after fights. Elites and treasure grant relics.',
    '◎  Spend gold at merchants. Rest to heal or upgrade a card (+).',
    '☀  Floor 18: VULKARA, THE SUN KILN. Shatter her, relight the world.',
    'Keys: 1–9 play cards · E end turn · D deck · Esc cancel / close.',
  ];
  lines.forEach((ln, i) => p.txt(ln, 300, 196 + i * 40, 20.5, '#fff3d0', 'left', 500));
  p.button('helpback', 540, 652, 200, 52, 'Back', { size: 22, fill: '#2a4a7a', mouse: G.mouse });
}
