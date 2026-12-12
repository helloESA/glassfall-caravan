// Run state, seeded RNG and the branching 3-act map (48 floors, ~150 rooms).
import { cardById, DRAFT_POOL, RELICS, POTIONS } from './data.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  const next = () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  return {
    next,
    int: n => Math.floor(next() * n),
    range: (a, b) => a + Math.floor(next() * (b - a + 1)),
    pick: arr => arr[Math.floor(next() * arr.length)],
    shuffle(arr) { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
    chance: p => next() < p,
  };
}

export const NODE = { fight:'⚔', elite:'♛', shop:'◎', rest:'☾', event:'?', treasure:'◆', boss:'☀' };
export const NODE_NAME = { fight:'Battle', elite:'Elite', shop:'Merchant', rest:'Rest Site', event:'Mystery', treasure:'Treasure', boss:'THE SUN KILN' };

// One act = 16 floors. Floor 16 is the act boss; Vulkara waits at the end of act III.
export function genActMap(rng, act) {
  const floors = [];
  for (let f = 0; f < 16; f++) {
    if (f === 15) { floors.push([{ type: 'boss', col: 1.5, next: [] }]); continue; }
    const cols = f === 0 ? [0.5, 1.5, 2.5] : [0, 1, 2, 3].filter(() => rng.chance(0.82));
    if (cols.length < 2) cols.push(1, 2);
    const nodes = cols.map(col => ({ type: nodeType(rng, f), col, next: [] }));
    floors.push(nodes);
  }
  for (let f = 0; f < 15; f++) {
    for (const n of floors[f]) {
      const targets = floors[f + 1].filter(m => Math.abs(m.col - n.col) <= 1.6);
      const chosen = targets.length ? targets : floors[f + 1];
      n.next = chosen.filter(() => rng.chance(0.75)).map(m => floors[f + 1].indexOf(m));
      if (!n.next.length) n.next = [floors[f + 1].indexOf(rng.pick(chosen))];
    }
    // every node on the next floor must be reachable
    floors[f + 1].forEach((m, i) => {
      if (!floors[f].some(n => n.next.includes(i))) {
        const near = floors[f].reduce((a, b) => Math.abs(b.col - m.col) < Math.abs(a.col - m.col) ? b : a);
        near.next.push(i);
      }
    });
  }
  return floors;
}
function nodeType(rng, floor) {
  if (floor === 0) return 'fight';
  const r = rng.next();
  if (floor === 14 && r < 0.45) return 'rest';
  if (r < 0.42) return 'fight';
  if (r < 0.55) return 'event';
  if (r < 0.66) return 'elite';
  if (r < 0.77) return 'shop';
  if (r < 0.88) return 'rest';
  return 'treasure';
}

let uid = 1;
export const inst = id => ({ uid: uid++, id, up: false });
export const cardOf = c => { const base = cardById[c.id]; return c.up ? { ...base, up: true } : base; };

export function newRun(seed) {
  const rng = makeRng(seed);
  const deck = [
    ...Array(5).fill('shard'), ...Array(4).fill('anneal'), 'stoke', 'cinder', 'veil',
  ].map(inst);
  return {
    seed, rng, screen: 'title', act: 0, floor: -1, nodeIdx: -1,
    maps: [genActMap(rng, 0), genActMap(rng, 1), genActMap(rng, 2)],
    hp: 84, maxHp: 84, gold: 99, deck, relics: ['emberbead'], potions: ['fire'],
    kills: 0, elites: 0, cardsPlayed: 0, goldEarned: 0, turns: 0, shatters: 0,
    bonusStr: 0, log: [], startedAt: Date.now(),
  };
}

export const hasRelic = (run, id) => run.relics.includes(id);

export function draftChoices(run, n = 3) {
  if (hasRelic(run, 'crown') || hasRelic(run, 'suncrownr')) n += 1;
  const out = [], seen = new Set();
  let guard = 0;
  while (out.length < n && guard++ < 200) {
    const r = run.rng.next();
    const rarity = r < 0.55 ? 'common' : r < 0.87 ? 'uncommon' : 'rare';
    const pool = DRAFT_POOL.filter(c => c.rarity === rarity && !seen.has(c.id));
    if (!pool.length) continue;
    const c = run.rng.pick(pool); seen.add(c.id); out.push(c.id);
  }
  return out;
}

export function relicChoices(run, n = 3) {
  const pool = RELICS.filter(r => !run.relics.includes(r.id));
  return run.rng.shuffle(pool).slice(0, n).map(r => r.id);
}
export function gainRelic(run, id) {
  if (run.relics.includes(id)) { run.gold += 40; return; }
  run.relics.push(id);
  if (id === 'heart') { run.maxHp += 12; run.hp = Math.min(run.maxHp, run.hp + 12); }
  if (id === 'ashheart') { run.maxHp += 8; run.hp = Math.min(run.maxHp, run.hp + 8); }
}
export function gainPotion(run) {
  if (run.potions.length >= 3) return null;
  const p = run.rng.pick(POTIONS).id; run.potions.push(p); return p;
}
export function gainGold(run, n) {
  const total = Math.round(n * (hasRelic(run, 'coinpurse') ? 1.25 : hasRelic(run, 'guildseal') ? 1.15 : 1));
  run.gold += total; run.goldEarned += total; return total;
}
