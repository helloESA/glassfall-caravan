// Glassfall Caravan — game flow, input, reward/shop/rest/event logic, screenshot scenes.
import { ACTS, cardById, relicById, potionById, EVENTS, DRAFT_POOL, foeById } from './data.js';
import { newRun, inst, draftChoices, relicChoices, gainRelic, gainPotion, gainGold, hasRelic } from './state.js';
import { startCombat, playCard, endTurn, usePotion, needsTarget, canPlay, effCard } from './combat.js';
import { Painter, drawTitle, drawLore, drawMap, drawCombat, drawReward, drawShop, drawChoice, drawCardGrid, drawSummary, drawHelp } from './render.js';
import { makeShader } from './shader.js';
import { initAudio, sfx } from './audio.js';
import { W, H } from './art.js';

const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || String(Math.floor(Math.random() * 900000) + 100000), 10);

const G = {
  run: newRun(seed), screen: 'title', combat: null, reward: null, shop: null, choice: null,
  mouse: { x: -99, y: -99 }, hoverCard: null, hoverFoe: null, selected: null,
  reachable: [], gridCards: [], gridTitle: '', gridSub: '', gridAction: null, gridBack: 'map',
  won: false, pendingAfterGrid: null, combatNode: null, lastScreen: 'title',
};
G.run.screen = 'title';

const scene = document.createElement('canvas'); scene.width = W; scene.height = H;
const sctx = scene.getContext('2d');
const glCanvas = document.getElementById('gl');
const textCanvas = document.getElementById('text');
const tctx = textCanvas.getContext('2d');
const shader = makeShader(glCanvas);
const fallback = shader ? null : glCanvas.getContext('2d');

function fit() {
  const s = Math.min(innerWidth / W, innerHeight / H);
  const stage = document.getElementById('stage');
  stage.style.width = W * s + 'px'; stage.style.height = H * s + 'px';
}
addEventListener('resize', fit); fit();

function setScreen(s) { G.screen = s; G.run.screen = s; G.selected = null; }
function toMap() {
  const run = G.run;
  if (run.floor >= 15) { // act boss felled
    if (run.act >= 2) return;
    run.act++; run.floor = -1; run.nodeIdx = -1;
    G.lorePage = 'act'; G.reachable = reachableNodes(); setScreen('lore'); return;
  }
  G.reachable = reachableNodes();
  setScreen('map');
}
function reachableNodes() {
  const run = G.run, floors = run.maps[run.act];
  if (run.floor < 0) return floors[0].map((_, i) => ({ floor: 0, idx: i }));
  const cur = floors[run.floor][run.nodeIdx];
  return cur.next.map(i => ({ floor: run.floor + 1, idx: i }));
}

function enterNode(floor, idx) {
  const run = G.run;
  run.floor = floor; run.nodeIdx = idx;
  const type = run.maps[run.act][floor][idx].type;
  G.combatNode = type;
  if (type === 'fight' || type === 'elite' || type === 'boss') {
    G.combat = startCombat(run, type);
    setScreen('combat');
  } else if (type === 'shop') { openShop(); }
  else if (type === 'rest') { openRest(); }
  else if (type === 'event') { openEvent(); }
  else if (type === 'treasure') { openTreasure(); }
}

function combatWon() {
  const run = G.run, type = G.combatNode;
  sfx.win();
  if (hasRelic(run, 'waterskin')) run.hp = Math.min(run.maxHp, run.hp + 6);
  if (hasRelic(run, 'dunefangr')) run.hp = Math.min(run.maxHp, run.hp + 4);
  if (type === 'boss' && run.act >= 2) { G.won = true; setScreen('summary'); return; }
  const gold = gainGold(run, type === 'elite' ? run.rng.range(38, 58) : run.rng.range(14, 30));
  const lines = ['+◎ ' + gold + ' gold'];
  const pot = run.rng.chance(type === 'elite' ? 0.8 : 0.35) ? gainPotion(run) : null;
  if (pot) lines.push('+⚗ ' + potionById[pot].name);
  if (type === 'elite' || type === 'boss') {
    const choices = relicChoices(run, (hasRelic(run, 'banner') || hasRelic(run, 'kilnhorn')) ? 4 : 3);
    G.reward = { title: '♛ ELITE FELLED', sub: 'Choose a relic, then draft a card.', cards: [], lines, relicFirst: choices };
    setScreen('relicpick');
    return;
  }
  G.reward = { title: '⚔ VICTORY', sub: 'Draft 1 card into your deck — or skip to keep it lean.', cards: draftChoices(run), lines };
  setScreen('reward');
}

function openShop() {
  const run = G.run, disc = hasRelic(run, 'bell') ? 0.8 : 1;
  const price = base => Math.round(base * disc);
  const cards = draftChoices(run, 5).map(id => ({
    id, sold: false,
    price: price(cardById[id].rarity === 'rare' ? 150 : cardById[id].rarity === 'uncommon' ? 85 : 50),
  }));
  const relic = relicChoices(run, 1)[0] || null;
  G.shop = { cards, relic, relicPrice: price(160), relicSold: false,
             potionPrice: price(48), potionSold: false, removePrice: price(75), removed: false };
  setScreen('shop');
}
function openRest() {
  const run = G.run;
  const healAmt = Math.round(run.maxHp * 0.3 * (hasRelic(run, 'boots') ? 1.5 : hasRelic(run, 'ashcloak') ? 1.25 : 1));
  G.choice = { art: 'veil', title: '☾ Rest Site', body: 'The caravan circles the wagons. Sable banks the kiln and breathes.',
    options: [
      { label: 'Rest — heal ' + healAmt + ' HP', act: () => { run.hp = Math.min(run.maxHp, run.hp + healAmt); sfx.heal(); toMap(); } },
      { label: 'Upgrade a card (+)', act: () => openGrid('Upgrade a card', 'Choose a card to forge into its stronger + form.', run.deck.filter(c => !c.up), c => { c.up = true; sfx.gold(); toMap(); }) },
      { label: 'Move on', act: () => toMap() },
    ] };
  setScreen('choice');
}
function openTreasure() {
  G.reward = { title: '◆ TREASURE', sub: 'A strongbox of fused glass. Choose a relic.', cards: [], lines: [], relicFirst: relicChoices(G.run, 3), treasure: true };
  setScreen('relicpick');
}
function openEvent() {
  const run = G.run;
  const ev = run.rng.pick(EVENTS);
  const opts = ev.options.map(([label, code]) => ({ label, act: () => resolveEvent(code) }));
  if (hasRelic(run, 'map') || hasRelic(run, 'dunemap')) opts.splice(2, 0, { label: '✧ Star Map: gain 50 gold', act: () => { gainGold(run, 50); sfx.gold(); toMap(); } });
  G.choice = { art: ev.art, title: '? ' + ev.title, body: ev.body, options: opts };
  setScreen('choice');
}
function resolveEvent(code) {
  const run = G.run;
  const done = () => toMap();
  switch (code) {
    case 'gold40relic': if (run.gold >= 40) { run.gold -= 40; G.reward = { title: '◆ SHRINE GIFT', sub: 'Choose a relic.', cards: [], lines: [], relicFirst: relicChoices(run, 3), treasure: true }; setScreen('relicpick'); } else done(); break;
    case 'heal14': run.hp = Math.min(run.maxHp, run.hp + 14); sfx.heal(); done(); break;
    case 'tradeRare': { const i = run.rng.int(run.deck.length); const rare = run.rng.pick(DRAFT_POOL.filter(c => c.rarity === 'rare')); run.deck[i] = inst(rare.id); sfx.card(); done(); break; }
    case 'buyPotion': if (run.gold >= 35) { run.gold -= 35; gainPotion(run); } done(); break;
    case 'stormRun': run.hp = Math.max(1, run.hp - 8); gainGold(run, 60); sfx.hurt(); done(); break;
    case 'upgrade': openGrid('Upgrade a card', 'Shelter from the storm and forge.', run.deck.filter(c => !c.up), c => { c.up = true; done(); }); break;
    case 'wellDrink': run.hp = Math.min(run.maxHp, run.hp + 22); run.deck.push(inst('anneal')); sfx.heal(); done(); break;
    case 'wellPotions': gainPotion(run); gainPotion(run); done(); break;
    case 'upgrade2': openGrid('Upgrade a card (1 of 2)', 'The forge still remembers heat.', run.deck.filter(c => !c.up), c => { c.up = true; openGrid('Upgrade a card (2 of 2)', 'Once more.', run.deck.filter(x => !x.up), c2 => { c2.up = true; done(); }); }); break;
    case 'gold55': gainGold(run, 55); sfx.gold(); done(); break;
    case 'heal10': run.hp = Math.min(run.maxHp, run.hp + 10); sfx.heal(); done(); break;
    case 'oracleStr': run.bonusStr += 2; done(); break;
    case 'gold80': gainGold(run, 80); sfx.gold(); done(); break;
    case 'heal16': run.hp = Math.min(run.maxHp, run.hp + 16); sfx.heal(); done(); break;
    case 'caravanBox': gainGold(run, 90); run.hp = Math.max(1, run.hp - 6); sfx.gold(); done(); break;
    case 'caravanSupplies': run.hp = Math.min(run.maxHp, run.hp + 12); gainPotion(run); sfx.heal(); done(); break;
    case 'mirrorCard': { const rare = run.rng.pick(DRAFT_POOL.filter(c => c.rarity === 'rare')); run.deck.push(inst(rare.id)); run.maxHp -= 5; run.hp = Math.min(run.hp, run.maxHp); sfx.card(); done(); break; }
    case 'gold45': gainGold(run, 45); sfx.gold(); done(); break;
    default: done();
  }
}
function openGrid(title, sub, cards, action, backLabel) {
  G.gridTitle = title; G.gridSub = sub; G.gridCards = cards; G.gridAction = action;
  G.gridBackLabel = backLabel || 'Back';
  G.gridBackScreen = G.screen === 'grid' ? G.gridBackScreen : G.screen;
  setScreen('grid');
}

// ---------- input ----------
let buttons = [];
function click(x, y) {
  initAudio();
  const b = [...buttons].reverse().find(b => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h);
  if (G.screen === 'combat' && G.combat && !G.combat.over) {
    // hand cards first (they overlap the foe hitboxes at the bottom)
    const hi = (G.handRects || []).findIndex(r => x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h);
    if (hi >= 0) return tryPlay(hi);
  }
  if (!b) { if (G.screen === 'combat') G.selected = null; return; }
  handle(b.id);
}
function tryPlay(i) {
  const cbt = G.combat, instCard = cbt.hand[i];
  if (!instCard || !canPlay(cbt, instCard)) { sfx.click(); return; }
  if (needsTarget(instCard) && cbt.foes.filter(f => !f.dead).length > 1) {
    G.selected = G.selected === i ? null : i; sfx.click(); return;
  }
  const target = cbt.foes.find(f => !f.dead);
  const before = G.run.hp;
  playCard(G.run, cbt, instCard, target);
  sfx.card(); if (effCard(instCard).fx.dmg) sfx.hit();
  if (G.run.hp < before) sfx.hurt();
  G.selected = null; afterCombatAction();
}
function afterCombatAction() {
  const cbt = G.combat;
  if (!cbt || !cbt.over) return;
  setTimeout(() => {
    if (G.combat !== cbt) return;
    if (cbt.won) combatWon();
    else { G.won = false; sfx.lose(); setScreen('summary'); }
  }, 900);
}
function handle(id) {
  const run = G.run;
  if (id === 'start') { sfx.turn(); G.lorePage = 'intro'; setScreen('lore'); }
  else if (id === 'lorego') { sfx.turn(); G.reachable = reachableNodes(); setScreen('map'); }
  else if (id === 'help') { G.lastScreen = G.screen; setScreen('help'); }
  else if (id === 'helpback') setScreen(G.lastScreen === 'help' ? 'title' : G.lastScreen);
  else if (id === 'again') { G.run = newRun(Math.floor(Math.random() * 900000) + 100000); G.combat = null; setScreen('title'); }
  else if (id === 'deck') openGrid('Your Deck (' + run.deck.length + ')', 'Relics: ' + (run.relics.map(r => relicById[r].name).join(', ') || 'none yet'), [...run.deck].sort((a, b) => cardById[a.id].cost - cardById[b.id].cost), null, 'Close');
  else if (id === 'gridback') setScreen(G.gridBackScreen && G.gridBackScreen !== 'grid' ? G.gridBackScreen : 'map');
  else if (id.startsWith('grid:')) { const c = G.gridCards[+id.slice(5)]; if (c && G.gridAction) G.gridAction(c); }
  else if (id.startsWith('node:')) { const [, f, i] = id.split(':'); sfx.click(); enterNode(+f, +i); }
  else if (id === 'endturn') {
    const before = run.hp;
    endTurn(run, G.combat); sfx.turn();
    if (run.hp < before) sfx.hurt();
    G.selected = null; afterCombatAction();
  }
  else if (id.startsWith('foe:')) {
    const foe = G.combat.foes[+id.slice(4)];
    if (G.selected !== null && foe && !foe.dead) {
      const instCard = G.combat.hand[G.selected];
      playCard(run, G.combat, instCard, foe);
      sfx.card(); sfx.hit(); G.selected = null; afterCombatAction();
    }
  }
  else if (id.startsWith('potion:')) {
    const idx = +id.slice(7);
    const target = G.combat.foes.filter(f => !f.dead).sort((a, b) => a.hp - b.hp)[0];
    if (usePotion(run, G.combat, idx, target)) { sfx.heal(); afterCombatAction(); }
  }
  else if (id.startsWith('draft:')) {
    const cardId = G.reward.cards[+id.slice(6)];
    run.deck.push(inst(cardId)); sfx.card(); toMap();
  }
  else if (id === 'skipdraft') toMap();
  else if (id.startsWith('relic:')) {
    const rid = G.reward.relicFirst[+id.slice(6)];
    gainRelic(run, rid); sfx.gold();
    if (G.reward.treasure) toMap();
    else { G.reward = { ...G.reward, title: '⚔ DRAFT A CARD', sub: relicById[rid].name + ' claimed. Now draft 1 card.', cards: draftChoices(run), relicFirst: null }; setScreen('reward'); }
  }
  else if (id.startsWith('buy:')) {
    const item = G.shop.cards[+id.slice(4)];
    if (!item.sold && run.gold >= item.price) { run.gold -= item.price; item.sold = true; run.deck.push(inst(item.id)); sfx.gold(); }
  }
  else if (id === 'buypotion') { if (run.gold >= G.shop.potionPrice && gainPotion(run)) { run.gold -= G.shop.potionPrice; G.shop.potionSold = true; sfx.gold(); } }
  else if (id === 'buyrelic') { if (run.gold >= G.shop.relicPrice && G.shop.relic) { run.gold -= G.shop.relicPrice; gainRelic(run, G.shop.relic); G.shop.relicSold = true; sfx.gold(); } }
  else if (id === 'removecard') openGrid('Remove a card', 'The merchant melts it down. ◎ ' + G.shop.removePrice, run.deck, c => {
    run.deck = run.deck.filter(x => x !== c); run.gold -= G.shop.removePrice; G.shop.removed = true; sfx.gold(); setScreen('shop');
  });
  else if (id === 'leave') toMap();
  else if (id.startsWith('choice:')) { const o = G.choice.options[+id.slice(7)]; if (o && !o.disabled) { sfx.click(); o.act(); } }
}

function toLocal(e) {
  const r = textCanvas.getBoundingClientRect();
  return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H };
}
textCanvas.addEventListener('pointermove', e => {
  G.mouse = toLocal(e);
  G.hoverCard = null; G.hoverFoe = null;
  if (G.screen === 'combat' && G.handRects) {
    const i = G.handRects.findIndex(r => G.mouse.x >= r.x && G.mouse.x <= r.x + r.w && G.mouse.y >= r.y && G.mouse.y <= r.y + r.h);
    if (i >= 0) G.hoverCard = i;
    const fb = buttons.find(b => b.id.startsWith('foe:') && G.mouse.x >= b.x && G.mouse.x <= b.x + b.w && G.mouse.y >= b.y && G.mouse.y <= b.y + b.h);
    if (fb) G.hoverFoe = +fb.id.slice(4);
  }
});
textCanvas.addEventListener('pointerdown', e => { const p = toLocal(e); click(p.x, p.y); });
addEventListener('keydown', e => {
  initAudio();
  if (e.key === 'Escape') { G.selected = null; if (G.screen === 'grid' || G.screen === 'help') handle(G.screen === 'grid' ? 'gridback' : 'helpback'); }
  else if (G.screen === 'combat' && (e.key === 'e' || e.key === 'E' || e.key === ' ')) handle('endturn');
  else if (G.screen === 'combat' && /^[1-9]$/.test(e.key)) tryPlay(+e.key - 1);
  else if (e.key === 'd' || e.key === 'D') { if (G.screen !== 'title') handle('deck'); }
  else if (e.key === 'Enter' && G.screen === 'title') handle('start');
  else if (e.key === 'Enter' && G.screen === 'lore') handle('lorego');
});

// ---------- screenshot scenes (?shot=...) — real renders of real states ----------
function shotScene(name) {
  const run = G.run;
  run.relics = ['emberbead', 'lens', 'shell', 'fang', 'heart'];
  run.potions = ['fire', 'swift', 'heal'];
  run.gold = 187; run.hp = 58; run.maxHp = 84;
  if (name === 'lore') { G.lorePage = 'intro'; setScreen('lore'); }
  else if (name === 'map') {
    run.act = 1; run.floor = 2; run.nodeIdx = 1; run.kills = 14; run.shatters = 6;
    run.deck.push(inst('molten'), inst('bulwark'), inst('kilnheart'), inst('serpent'));
    G.reachable = reachableNodes(); setScreen('map');
  } else if (name === 'shop') {
    run.act = 1; run.floor = 3; run.nodeIdx = 0; run.potions = ['fire', 'heal'];
    run.deck.push(inst('molten'), inst('shatter'), inst('bulwark'));
    openShop();
    G.shop.cards = ['sunlance', 'prismflurry' in cardById ? 'prismflurry' : 'flurry', 'aegis', 'toxicbloom', 'masterwork']
      .map((id, i) => ({ id, sold: false, price: [150, 85, 150, 85, 150][i] }));
  } else if (name === 'boss' || name === 'combat') {
    run.act = name === 'boss' ? 2 : 0;
    run.floor = name === 'boss' ? 5 : 2; run.nodeIdx = 0;
    run.deck.push(inst('molten'), inst('shatter'), inst('bulwark'), inst('serpent'), inst('flurry'));
    G.combatNode = name === 'boss' ? 'boss' : 'fight';
    G.combat = startCombat(run, G.combatNode);
    const cbt = G.combat;
    if (name === 'combat') {
      // stage a rich mid-fight: 3 foes, statuses, temper ready, varied hand
      const kinds = ['moth', 'beetle', 'scorpion'];
      cbt.foes = kinds.map(id => { const b = foeById[id]; return { ...b, hp: b.hp, maxHp: b.hp, block: 0, str: 0, vuln: 0, weak: 0, poison: 0, moveIdx: 0, flash: 0, shake: 0, dead: false }; });
      cbt.foes.forEach((f, i) => { f.hp = Math.round(f.maxHp * [0.62, 0.85, 0.45][i % 3]); f.vuln = i === 0 ? 2 : 0; f.poison = i === 2 ? 6 : 0; f.weak = i === 1 ? 1 : 0; f.block = i === 1 ? 10 : 0; });
      cbt.msg = 'SHATTER READY — the kiln roars!';
    } else {
      cbt.foes[0].hp = 168; cbt.foes[0].moveIdx = 0; cbt.foes[0].vuln = 2; cbt.foes[0].poison = 8;
      cbt.msg = 'VULKARA stirs. Relight the Sun Kiln — or become glass.';
    }
    cbt.temper = 6; cbt.block = 12; cbt.str = 2; cbt.energy = 3;
    cbt.powers = { kilnheart: true, sharpeye: true };
    cbt.hand = ['shatter', 'molten', 'bulwark', 'serpent', 'cinder'].map(id => inst(id));
    cbt.hand[1].up = true;
    setScreen('combat');
  }
}
if (params.get('shot')) shotScene(params.get('shot'));

// ---------- main loop ----------
let last = performance.now();
function frame(now) {
  const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)); last = now;
  const t = now / 1000;
  if (G.combat) {
    for (const f of G.combat.foes) { f.flash = Math.max(0, f.flash - dt * 3); f.shake = Math.max(0, f.shake - dt * 2.4); }
    G.combat.fx = G.combat.fx.filter(f => (f.t += dt) < 0.8);
    G.combat.floaters = G.combat.floaters.filter(f => (f.t += dt) < 1.25);
  }
  const p = new Painter(sctx);
  if (G.screen === 'title') drawTitle(p, G, t);
  else if (G.screen === 'lore') drawLore(p, G, t);
  else if (G.screen === 'map') drawMap(p, G, t);
  else if (G.screen === 'combat') drawCombat(p, G, t);
  else if (G.screen === 'reward') drawReward(p, G, t);
  else if (G.screen === 'relicpick') drawRelicPick(p, t);
  else if (G.screen === 'shop') drawShop(p, G, t);
  else if (G.screen === 'choice') drawChoice(p, G, t);
  else if (G.screen === 'grid') drawCardGrid(p, G, t);
  else if (G.screen === 'summary') drawSummary(p, G, t);
  else if (G.screen === 'help') drawHelp(p, G, t);
  buttons = p.buttons;
  if (shader) shader.draw(scene, t);
  else fallback.drawImage(scene, 0, 0);
  p.replay(tctx);
  requestAnimationFrame(frame);
}
function drawRelicPick(p, t) {
  const run = G.run;
  drawReward(p, { ...G, reward: { ...G.reward, cards: [] } }, t);
  const list = G.reward.relicFirst || [];
  const w = 250, gap = 28, x0 = 640 - (list.length * w + (list.length - 1) * gap) / 2;
  list.forEach((id, i) => {
    const x = x0 + i * (w + gap), y = 210 + Math.sin(t * 2 + i) * 5;
    p.panel(x, y, w, 250);
    p.txt(relicById[id].icon, x + w / 2, y + 92, 72, '#ffd24d');
    p.txt(relicById[id].name, x + w / 2, y + 140, 24, '#fff3d0');
    p.wrap(relicById[id].text, x + w / 2, y + 176, w - 36, 18, '#e6dcff', 23);
    p.buttons.push({ id: 'relic:' + i, x, y, w, h: 250 });
  });
}
requestAnimationFrame(frame);
