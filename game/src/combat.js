// Combat engine: turns, intents, statuses, Temper/Shatter, powers, potions.
import { cardById, FOES, foeById, potionById, upgraded } from './data.js';
import { hasRelic } from './state.js';

export function startCombat(run, nodeType) {
  const act = run.act;
  let foes;
  if (nodeType === 'boss') foes = [spawn(run, ['boss1','boss2','boss'][act])];
  else if (nodeType === 'elite') foes = [spawn(run, run.rng.pick(FOES.filter(f => f.elite && f.act === act + 1)).id)];
  else {
    const pool = FOES.filter(f => !f.elite && !f.boss && f.act === act + 1);
    const count = run.floor <= 1 ? run.rng.pick([1, 2, 2]) : run.rng.pick([2, 2, 2, 3]);
    foes = Array.from({ length: count }, () => spawn(run, run.rng.pick(pool).id));
  }
  const c = {
    foes, nodeType, turn: 0, energy: 3, maxEnergy: 3, block: 0, str: 0,
    vuln: 0, weak: 0, poison: 0, temper: 0, powers: {}, retain: false,
    drawPile: run.rng.shuffle(run.deck), hand: [], discard: [], exhaustPile: [],
    fx: [], floaters: [], over: false, won: false, firstAttack: true, mirrorUsed: false,
    msg: nodeType === 'boss' ? (act === 2 ? 'VULKARA stirs. Relight the Sun Kiln — or become glass.' : foes[0].name + ' bars the road!')
      : nodeType === 'elite' ? 'An elite bars the road!' : 'The caravan is ambushed!',
  };
  if (hasRelic(run, 'emberbead')) c.temper += 2;
  if (hasRelic(run, 'kilncoal')) c.temper += 1;
  if (hasRelic(run, 'anvil')) c.str += 1;
  if (hasRelic(run, 'guildanvil')) c.str += 1;
  if (run.bonusStr) { c.str += run.bonusStr; run.bonusStr = 0; }
  if (hasRelic(run, 'kilnkey')) for (const f of foes) if (f.boss) damageFoe(run, c, f, 20, true);
  if (hasRelic(run, 'kilnshard')) for (const f of foes) if (f.boss) damageFoe(run, c, f, 15, true);
  beginTurn(run, c, true);
  return c;
}

function spawn(run, id) {
  const base = foeById[id];
  const hpScale = base.boss ? 0.8 : base.elite ? [0.72, 0.78, 0.85][run.act] : [0.68, 0.72, 0.78][run.act];
  const hp = Math.round(base.hp * (0.92 + run.rng.next() * 0.16) * hpScale);
  return { ...base, hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, poison: 0,
           moveIdx: run.rng.int(base.moves.length), flash: 0, shake: 0, dead: false, born: 0 };
}
export const intentOf = f => f.moves[f.moveIdx % f.moves.length];
// enemy damage scales by act so act I teaches instead of executing
export const intentDamage = (run, f) => Math.max(1, Math.round((intentOf(f)[1] + f.str) * [0.65, 0.72, 0.82][run.act]));

export function beginTurn(run, c, first = false) {
  c.turn++; run.turns++;
  c.block = 0; c.firstAttack = true;
  c.maxEnergy = 3 + (c.powers.banner ? 1 : 0);
  c.energy = c.maxEnergy + (first && (hasRelic(run, 'hourglass') || hasRelic(run, 'sunhour')) ? 1 : 0);
  if (c.powers.kilnheart) c.temper = Math.min(9, c.temper + 1);
  if (c.powers.glassskin) c.block += 3;
  if (hasRelic(run, 'shell')) c.block += 4;
  if (hasRelic(run, 'sunplate')) c.block += 3;
  drawCards(run, c, 5 + (first && (hasRelic(run, 'sandals') || hasRelic(run, 'glassboot')) ? 1 : 0));
}

export function drawCards(run, c, n) {
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = run.rng.shuffle(c.discard); c.discard = [];
    }
    if (c.hand.length < 10) c.hand.push(c.drawPile.pop());
  }
}

const effCard = inst => inst.up ? upgraded(cardById[inst.id]) : cardById[inst.id];
export { effCard };
export const needsTarget = inst => { const f = effCard(inst).fx; return !!(f.dmg || f.vuln || f.poison) && !f.aoe && effCard(inst).type !== 'power' && !(f.weak && !f.dmg && f.aoe); };

export function canPlay(c, inst) { return !c.over && c.energy >= effCard(inst).cost; }

export function playCard(run, c, inst, target) {
  const card = effCard(inst), fx = card.fx;
  if (!canPlay(c, inst)) return false;
  c.energy -= card.cost; run.cardsPlayed++;
  c.hand = c.hand.filter(h => h !== inst);
  const living = c.foes.filter(f => !f.dead);
  const targets = fx.aoe ? living : [target && !target.dead ? target : living[0]].filter(Boolean);

  // TEMPER / SHATTER: at 5+ Temper an attack Shatters — bonus damage, splash, gauge resets.
  let shatter = false;
  if (card.type === 'attack' && c.temper >= 5) {
    shatter = true; c.temper = 0; run.shatters++;
    c.msg = 'SHATTER! The kiln roars — glass sings!';
    c.fx.push({ kind: 'shatter', t: 0 });
    if (c.powers.echo) drawCards(run, c, 2);
  }
  if (fx.dmg) {
    const hits = fx.hits || 1;
    for (const f of targets) {
      for (let h = 0; h < hits; h++) {
        let dmg = fx.dmg + c.str;
        if (c.firstAttack && c.powers.sharpeye) dmg += 4;
        if (f.vuln > 0) dmg = Math.floor(dmg * 1.5);
        if (c.weak > 0) dmg = Math.floor(dmg * 0.75);
        if (shatter) dmg = Math.floor(dmg * (hasRelic(run, 'lens') ? 2.0 : hasRelic(run, 'prismeye') ? 1.75 : 1.5));
        damageFoe(run, c, f, dmg);
      }
      if (shatter && !fx.aoe) for (const o of living) if (o !== f && !o.dead) damageFoe(run, c, o, Math.ceil(fx.dmg / 2), true);
      if (c.powers.venomous) f.poison += 1;
      if (hasRelic(run, 'fang')) f.poison += 1;
      if (hasRelic(run, 'venomring')) f.poison += 1;
    }
    c.firstAttack = false;
  }
  for (const f of targets) {
    if (fx.vuln) f.vuln += fx.vuln;
    if (fx.weak) f.weak += fx.weak;
    if (fx.poison) f.poison += fx.poison;
  }
  if (fx.block) c.block += fx.block;
  if (fx.str) c.str += fx.str;
  if (fx.temper) c.temper = Math.min(9, c.temper + fx.temper);
  if (fx.energy) c.energy += fx.energy;
  if (fx.draw) drawCards(run, c, fx.draw);
  if (fx.heal) run.hp = Math.min(run.maxHp, run.hp + fx.heal);
  if (fx.gold) { run.gold += fx.gold; run.goldEarned += fx.gold; }
  if (fx.retain) c.retain = true;
  if (fx.selfDmg) hurtHero(run, c, fx.selfDmg, true);
  if (fx.power) { c.powers[fx.power] = true; c.msg = card.name + ' takes hold.'; }
  (fx.exhaust || card.type === 'power' ? c.exhaustPile : c.discard).push(inst);
  checkEnd(run, c);
  return true;
}

export function damageFoe(run, c, f, dmg, silent = false) {
  if (f.dead) return;
  const absorbed = Math.min(f.block, dmg);
  f.block -= absorbed;
  const dealt = dmg - absorbed;
  f.hp -= dealt; f.flash = 1; f.shake = 1;
  c.floaters.push({ foe: f, text: absorbed && !dealt ? 'Blocked' : '-' + dealt, color: dealt ? '#ffe14d' : '#9adfff', t: 0, dx: (Math.random() - 0.5) * 40 });
  c.fx.push({ kind: 'hit', foe: f, t: 0 });
  if (f.hp <= 0) {
    f.dead = true; run.kills++; if (f.elite) run.elites++;
    c.floaters.push({ foe: f, text: 'SHATTERED!', color: '#ff9a3d', t: 0, dx: 0, big: true });
    c.fx.push({ kind: 'burst', foe: f, t: 0 });
  }
}

export function hurtHero(run, c, dmg, pierce = false) {
  let dealt = dmg;
  if (!pierce) { const a = Math.min(c.block, dmg); c.block -= a; dealt = dmg - a; }
  run.hp -= dealt;
  c.floaters.push({ hero: true, text: dealt ? '-' + dealt : 'Blocked', color: dealt ? '#ff5a6e' : '#9adfff', t: 0, dx: 0 });
  c.fx.push({ kind: 'heroHit', t: 0 });
  if (run.hp <= 0) { run.hp = 0; c.over = true; c.won = false; }
  return dealt;
}

export function endTurn(run, c) {
  if (c.over) return;
  if (!c.retain) { c.discard.push(...c.hand); c.hand = []; }
  c.retain = false;
  // poison ticks on foes, then foes act on their shown intent
  for (const f of c.foes) {
    if (f.dead) continue;
    if (f.poison > 0) { damageFoe(run, c, f, f.poison, true); f.poison = Math.max(0, f.poison - 1); }
  }
  checkEnd(run, c); if (c.over) return;
  for (const f of c.foes) {
    if (f.dead || c.over) continue;
    const [kind, amt, hits] = intentOf(f);
    f.block = 0;
    if (kind === 'attack') {
      let dmg = intentDamage(run, f);
      if (f.weak > 0) dmg = Math.floor(dmg * 0.75);
      if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
      for (let h = 0; h < (hits || 1); h++) hurtHero(run, c, dmg);
    } else if (kind === 'defend') f.block += amt;
    else if (kind === 'buff') { f.str += amt; c.floaters.push({ foe: f, text: '+' + amt + ' STR', color: '#ff8a4d', t: 0, dx: 0 }); }
    else if (kind === 'debuff') {
      if ((hasRelic(run, 'mirror') || hasRelic(run, 'mirrorcoin')) && !c.mirrorUsed) { c.mirrorUsed = true; c.msg = 'Pocket Mirror negates the curse!'; }
      else { c.weak += amt; c.vuln += amt; c.floaters.push({ hero: true, text: 'Cursed!', color: '#c89aff', t: 0, dx: 0 }); }
    } else if (kind === 'poison') { c.poison += amt; c.floaters.push({ hero: true, text: '+' + amt + ' Poison', color: '#b6ff4d', t: 0, dx: 0 }); }
    f.moveIdx++;
    if (f.vuln > 0) f.vuln--;
    if (f.weak > 0) f.weak--;
  }
  if (c.vuln > 0) c.vuln--;
  if (c.weak > 0) c.weak--;
  if (c.poison > 0 && !c.over) { hurtHero(run, c, c.poison, true); c.poison = Math.max(0, c.poison - 1); }
  if (!c.over) beginTurn(run, c);
}

export function usePotion(run, c, idx, target) {
  const id = run.potions[idx]; if (!id || c.over) return false;
  const strong = (hasRelic(run, 'vial') || hasRelic(run, 'emberflask')) ? 1.5 : 1;
  const living = c.foes.filter(f => !f.dead);
  const t = target && !target.dead ? target : living[0];
  if (id === 'fire' && t) damageFoe(run, c, t, Math.round(20 * strong));
  else if (id === 'frost') c.block += Math.round(14 * strong);
  else if (id === 'swift') { c.energy += 2; drawCards(run, c, 2); }
  else if (id === 'venom' && t) t.poison += Math.round(10 * strong);
  else if (id === 'might') c.str += Math.round(3 * strong);
  else if (id === 'heal') run.hp = Math.min(run.maxHp, run.hp + Math.round(18 * strong));
  else if (id === 'storm') for (const f of living) damageFoe(run, c, f, Math.round(12 * strong));
  else if (id === 'glass') { c.block += Math.round(10 * strong); drawCards(run, c, 2); }
  else if (id === 'ember') c.temper = Math.min(9, c.temper + Math.round(5 * strong));
  else if (id === 'weak') for (const f of living) f.weak += 3;
  else if (id === 'vuln' && t) t.vuln += 3;
  else if (id === 'gold') { run.gold += 60; run.goldEarned += 60; }
  else return false;
  run.potions.splice(idx, 1);
  c.msg = potionById[id].name + ' used!';
  checkEnd(run, c);
  return true;
}

function checkEnd(run, c) {
  if (!c.over && c.foes.every(f => f.dead)) { c.over = true; c.won = true; }
}
