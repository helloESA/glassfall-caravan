// Glassfall Caravan — all content tables: 54 cards, 16 foes, 18 relics, 6 potions, 8 events.
// Card effect DSL (interpreted in combat.js):
//   dmg/hits, block, draw, energy, vuln, weak, poison, str, heal, gold, temper,
//   aoe (all foes), selfDmg, exhaust, retain, power (persistent flag in powers.js table below).

export const CARDS = [
  // --- starter deck pieces (also draftable) ---
  { id:'shard',   name:'Glass Shard',    cost:1, type:'attack', rarity:'starter', art:'shard',  fx:{dmg:6}, text:'Deal 6 damage.' },
  { id:'anneal',  name:'Anneal',         cost:1, type:'skill',  rarity:'starter', art:'shield', fx:{block:5}, text:'Gain 5 Block.' },
  { id:'stoke',   name:'Stoke Kiln', cost:0, type:'skill',  rarity:'starter', art:'flame',  fx:{temper:2}, text:'Gain 2 Temper.' },
  // --- common attacks ---
  { id:'cinder',  name:'Cinder Jab',     cost:0, type:'attack', rarity:'common', art:'flame',  fx:{dmg:4, temper:1}, text:'Deal 4 damage. Gain 1 Temper.' },
  { id:'sickle',  name:'Sand Sickle',    cost:1, type:'attack', rarity:'common', art:'sickle', fx:{dmg:8}, text:'Deal 8 damage.' },
  { id:'twin',    name:'Twin Shards',    cost:1, type:'attack', rarity:'common', art:'shard',  fx:{dmg:4, hits:2}, text:'Deal 4 damage twice.' },
  { id:'spray',   name:'Shard Spray',    cost:1, type:'attack', rarity:'common', art:'spray',  fx:{dmg:5, aoe:true}, text:'Deal 5 damage to ALL foes.' },
  { id:'hammer',  name:'Kiln Hammer',    cost:2, type:'attack', rarity:'common', art:'hammer', fx:{dmg:14}, text:'Deal 14 damage.' },
  { id:'venomtip',name:'Venom Tip',      cost:1, type:'attack', rarity:'common', art:'venom',  fx:{dmg:5, poison:3}, text:'Deal 5 damage. Apply 3 Poison.' },
  { id:'crack',   name:'Hairline', cost:1, type:'attack', rarity:'common', art:'crack',  fx:{dmg:6, vuln:1}, text:'Deal 6 damage. Apply 1 Vulnerable.' },
  { id:'sweep',   name:'Dune Sweep',     cost:1, type:'attack', rarity:'common', art:'wave',   fx:{dmg:7, weak:1}, text:'Deal 7 damage. Apply 1 Weak.' },
  { id:'lunge',   name:'Caravan Lunge',  cost:1, type:'attack', rarity:'common', art:'spear',  fx:{dmg:9, selfDmg:1}, text:'Deal 9 damage. Lose 1 HP.' },
  // --- common skills ---
  { id:'veil',    name:'Silica Veil',    cost:1, type:'skill', rarity:'common', art:'veil',   fx:{block:8}, text:'Gain 8 Block.' },
  { id:'breath',  name:'Bellows Breath', cost:1, type:'skill', rarity:'common', art:'wind',   fx:{draw:2}, text:'Draw 2 cards.' },
  { id:'glaze',   name:'Quick Glaze',    cost:0, type:'skill', rarity:'common', art:'drop',   fx:{block:4}, text:'Gain 4 Block.' },
  { id:'fumes',   name:'Kiln Fumes',     cost:1, type:'skill', rarity:'common', art:'fumes',  fx:{weak:2, aoe:true}, text:'Apply 2 Weak to ALL foes.' },
  { id:'etch',    name:'Acid Etch',      cost:1, type:'skill', rarity:'common', art:'venom',  fx:{vuln:2}, text:'Apply 2 Vulnerable.' },
  { id:'sift',    name:'Sift the Ash',   cost:1, type:'skill', rarity:'common', art:'sift',   fx:{draw:1, energy:1}, text:'Draw 1 card. Gain 1 Energy.' },
  { id:'snack',   name:'Trail Dates',    cost:0, type:'skill', rarity:'common', art:'fruit',  fx:{heal:4, exhaust:true}, text:'Heal 4 HP. Exhaust.' },
  { id:'barter',  name:'Sharp Barter',   cost:1, type:'skill', rarity:'common', art:'coin',   fx:{gold:18, draw:1}, text:'Gain 18 gold. Draw 1 card.' },
  // --- uncommon attacks ---
  { id:'molten',  name:'Molten Lance',   cost:2, type:'attack', rarity:'uncommon', art:'lance', fx:{dmg:11, vuln:2}, text:'Deal 11 damage. Apply 2 Vulnerable.' },
  { id:'shatter', name:'Shatterpoint',   cost:2, type:'attack', rarity:'uncommon', art:'crack', fx:{dmg:10, temper:3}, text:'Deal 10 damage. Gain 3 Temper.' },
  { id:'flurry',  name:'Prism Flurry',   cost:2, type:'attack', rarity:'uncommon', art:'prism', fx:{dmg:3, hits:4}, text:'Deal 3 damage 4 times.' },
  { id:'serpent', name:'Serpent Coil',   cost:1, type:'attack', rarity:'uncommon', art:'serpent', fx:{dmg:6, poison:5}, text:'Deal 6 damage. Apply 5 Poison.' },
  { id:'avalanche',name:'Avalanche',cost:2, type:'attack', rarity:'uncommon', art:'spray', fx:{dmg:9, aoe:true}, text:'Deal 9 damage to ALL foes.' },
  { id:'executioner',name:'Executioner',cost:2, type:'attack', rarity:'uncommon', art:'sickle', fx:{dmg:16, weak:1}, text:'Deal 16 damage. Apply 1 Weak.' },
  { id:'mirrorcut',name:'Mirror Cut',    cost:1, type:'attack', rarity:'uncommon', art:'mirror', fx:{dmg:7, block:6}, text:'Deal 7 damage. Gain 6 Block.' },
  { id:'emberarc',name:'Ember Arc',      cost:1, type:'attack', rarity:'uncommon', art:'flame', fx:{dmg:5, hits:2, temper:1}, text:'Deal 5 damage twice. Gain 1 Temper.' },
  // --- uncommon skills ---
  { id:'bulwark', name:'Obsidian Wall',cost:2, type:'skill', rarity:'uncommon', art:'shield', fx:{block:16}, text:'Gain 16 Block.' },
  { id:'secondwind',name:'Second Wind',  cost:1, type:'skill', rarity:'uncommon', art:'wind',   fx:{draw:3, exhaust:true}, text:'Draw 3 cards. Exhaust.' },
  { id:'overfire',name:'Overfire',       cost:0, type:'skill', rarity:'uncommon', art:'flame',  fx:{energy:2, selfDmg:2, exhaust:true}, text:'Gain 2 Energy. Lose 2 HP. Exhaust.' },
  { id:'tempering',name:'Tempering',cost:1, type:'skill', rarity:'uncommon', art:'anvil',  fx:{str:2}, text:'Gain 2 Strength.' },
  { id:'mirage',  name:'Mirage Step',    cost:1, type:'skill', rarity:'uncommon', art:'veil',   fx:{block:7, draw:1}, text:'Gain 7 Block. Draw 1 card.' },
  { id:'toxicbloom',name:'Toxic Bloom',  cost:2, type:'skill', rarity:'uncommon', art:'bloom',  fx:{poison:7, aoe:true}, text:'Apply 7 Poison to ALL foes.' },
  { id:'polish',  name:'Polish & Hold',  cost:1, type:'skill', rarity:'uncommon', art:'gem',    fx:{block:6, retain:true}, text:'Gain 6 Block. Retain your hand this turn.' },
  { id:'appraise',name:'Appraise',       cost:0, type:'skill', rarity:'uncommon', art:'coin',   fx:{gold:30, exhaust:true}, text:'Gain 30 gold. Exhaust.' },
  // --- powers ---
  { id:'kilnheart',name:'Kiln Heart',    cost:2, type:'power', rarity:'uncommon', art:'heart',  fx:{power:'kilnheart'}, text:'At the start of your turn, gain 1 Temper.' },
  { id:'glassskin',name:'Glass Skin',    cost:1, type:'power', rarity:'uncommon', art:'gem',    fx:{power:'glassskin'}, text:'At the start of your turn, gain 3 Block.' },
  { id:'sharpeye',name:'Shard Eye', cost:1, type:'power', rarity:'rare',     art:'eye',    fx:{power:'sharpeye'}, text:'Your first attack each turn deals +4 damage.' },
  { id:'echo',    name:'Echo Chamber',   cost:2, type:'power', rarity:'rare',     art:'echo',   fx:{power:'echo'}, text:'Whenever you Shatter, draw 2 cards.' },
  { id:'venomous',name:'Venom Glaze', cost:1, type:'power', rarity:'uncommon', art:'venom',  fx:{power:'venomous'}, text:'Your attacks apply 1 Poison.' },
  { id:'caravanbanner',name:'War Banner',cost:2,type:'power', rarity:'rare',    art:'banner', fx:{power:'banner'}, text:'Gain 1 extra Energy each turn.' },
  // --- rare attacks ---
  { id:'sunlance',name:'Sun Lance',      cost:3, type:'attack', rarity:'rare', art:'sun',    fx:{dmg:26, vuln:2}, text:'Deal 26 damage. Apply 2 Vulnerable.' },
  { id:'cataclysm',name:'Cataclysm',cost:3,type:'attack', rarity:'rare', art:'spray',  fx:{dmg:14, aoe:true, temper:2}, text:'Deal 14 damage to ALL foes. Gain 2 Temper.' },
  { id:'guillotine',name:'Guillotine',cost:2,type:'attack', rarity:'rare', art:'sickle', fx:{dmg:20}, text:'Deal 20 damage.' },
  { id:'phoenix', name:'Phoenix',cost:2, type:'attack', rarity:'rare', art:'phoenix',fx:{dmg:12, heal:6, exhaust:true}, text:'Deal 12 damage. Heal 6 HP. Exhaust.' },
  { id:'thousand',name:'Thousand Cuts',  cost:2, type:'attack', rarity:'rare', art:'prism',  fx:{dmg:2, hits:7}, text:'Deal 2 damage 7 times.' },
  { id:'voidshard',name:'Void Shard',    cost:1, type:'attack', rarity:'rare', art:'void',   fx:{dmg:13, selfDmg:3}, text:'Deal 13 damage. Lose 3 HP.' },
  // --- rare skills ---
  { id:'timeglass',name:'Timeglass',     cost:2, type:'skill', rarity:'rare', art:'hour',   fx:{energy:2, draw:2, exhaust:true}, text:'Gain 2 Energy. Draw 2 cards. Exhaust.' },
  { id:'aegis',   name:'Aegis of Dawn',  cost:2, type:'skill', rarity:'rare', art:'sun',    fx:{block:20, heal:4}, text:'Gain 20 Block. Heal 4 HP.' },
  { id:'masterwork',name:'Masterwork',   cost:1, type:'skill', rarity:'rare', art:'gem',    fx:{str:3, temper:2}, text:'Gain 3 Strength. Gain 2 Temper.' },
  { id:'plaguewind',name:'Plague Wind',  cost:2, type:'skill', rarity:'rare', art:'fumes',  fx:{poison:5, weak:2, aoe:true}, text:'Apply 5 Poison and 2 Weak to ALL foes.' },
  { id:'secondskin',name:'Second Skin',  cost:0, type:'skill', rarity:'rare', art:'veil',   fx:{block:10, exhaust:true}, text:'Gain 10 Block. Exhaust.' },
  { id:'kingsransom',name:"King's Ransom",cost:2, type:'skill', rarity:'rare', art:'coin',   fx:{gold:70, draw:1, exhaust:true}, text:'Gain 70 gold. Draw 1 card. Exhaust.' },
];

export const cardById = Object.fromEntries(CARDS.map(c => [c.id, c]));
export const DRAFT_POOL = CARDS.filter(c => c.rarity !== 'starter');

// Upgraded version: +numbers, derived generically so every card can be upgraded at a rest site.
export function upgraded(card) {
  if (card.up) return card;
  const fx = { ...card.fx };
  if (fx.dmg) fx.dmg += fx.hits && fx.hits > 2 ? 1 : 3;
  if (fx.block) fx.block += 4;
  if (fx.poison) fx.poison += 2;
  if (fx.vuln) fx.vuln += 1;
  if (fx.weak) fx.weak += 1;
  if (fx.draw) fx.draw += 1;
  if (fx.heal) fx.heal += 3;
  if (fx.str) fx.str += 1;
  if (fx.temper) fx.temper += 1;
  if (fx.gold) fx.gold += 15;
  const cost = card.type === 'power' && card.cost > 0 ? card.cost - 1 : card.cost;
  return { ...card, up: true, fx, cost, name: card.name + '+', text: describe(fx, card) };
}
export function describe(fx, card) {
  const p = [];
  if (fx.dmg) p.push(`Deal ${fx.dmg} damage${fx.hits ? ' ' + fx.hits + ' times' : ''}${fx.aoe ? ' to ALL foes' : ''}.`);
  if (fx.block) p.push(`Gain ${fx.block} Block.`);
  if (fx.poison) p.push(`Apply ${fx.poison} Poison${fx.aoe && !fx.dmg ? ' to ALL foes' : ''}.`);
  if (fx.vuln) p.push(`Apply ${fx.vuln} Vulnerable.`);
  if (fx.weak) p.push(`Apply ${fx.weak} Weak${fx.aoe && !fx.dmg && !fx.poison ? ' to ALL foes' : ''}.`);
  if (fx.str) p.push(`Gain ${fx.str} Strength.`);
  if (fx.temper) p.push(`Gain ${fx.temper} Temper.`);
  if (fx.energy) p.push(`Gain ${fx.energy} Energy.`);
  if (fx.draw) p.push(`Draw ${fx.draw} card${fx.draw > 1 ? 's' : ''}.`);
  if (fx.heal) p.push(`Heal ${fx.heal} HP.`);
  if (fx.gold) p.push(`Gain ${fx.gold} gold.`);
  if (fx.retain) p.push('Retain your hand this turn.');
  if (fx.selfDmg) p.push(`Lose ${fx.selfDmg} HP.`);
  if (fx.exhaust) p.push('Exhaust.');
  return p.length ? p.join(' ') : card.text;
}

// 12 regular foes + 3 elites + 1 boss. moves: [kind, amount, hits?] cycled with intent shown.
export const FOES = [
  { id:'scorpion', name:'Amber Scorpion', kind:'scorpion', hp:34, act:1, hue:32,  moves:[['attack',7],['attack',5,2],['debuff',1],['attack',9]] },
  { id:'beetle',   name:'Cinder Beetle',  kind:'beetle',   hp:42, act:1, hue:14,  moves:[['attack',8],['defend',10],['attack',11]] },
  { id:'moth',     name:'Dust Moth',      kind:'moth',     hp:28, act:1, hue:46,  moves:[['debuff',1],['attack',6,2],['attack',8]] },
  { id:'tortoise', name:'Basalt Tortoise',kind:'tortoise', hp:55, act:1, hue:95,  moves:[['defend',12],['attack',10],['attack',7,2]] },
  { id:'serpent',  name:'Verdigris Serpent',kind:'serpent',hp:48, act:2, hue:160, moves:[['attack',9],['poison',3],['attack',7,2],['buff',2]] },
  { id:'crab',     name:'Reefglass Crab', kind:'crab',     hp:58, act:2, hue:190, moves:[['attack',12],['defend',14],['attack',8,2]] },
  { id:'jelly',    name:'Lantern Jelly',  kind:'jelly',    hp:40, act:2, hue:285, moves:[['debuff',2],['attack',10],['attack',6,3]] },
  { id:'knight',   name:'Sunken Knight',  kind:'knight',   hp:66, act:2, hue:215, moves:[['attack',13],['buff',2],['attack',9,2],['defend',12]] },
  { id:'wyvern',   name:'Ash Wyvern',     kind:'wyvern',   hp:72, act:3, hue:8,   moves:[['attack',15],['attack',8,3],['debuff',1],['attack',18]] },
  { id:'mirror',   name:'Mirror Revenant',kind:'mirror',   hp:60, act:3, hue:255, moves:[['attack',11,2],['defend',16],['buff',3],['attack',16]] },
  { id:'golem',    name:'Kiln Golem',     kind:'golem',    hp:88, act:3, hue:24,  moves:[['attack',17],['defend',18],['attack',11,2]] },
  { id:'shroom',   name:'Embercap Colony',kind:'shroom',   hp:52, act:3, hue:350, moves:[['poison',4],['attack',9,2],['buff',2],['attack',13]] },
  { id:'elite1',   name:'Dune Tyrant',    kind:'scorpion', hp:105, act:1, hue:0, elite:true, scale:1.35, moves:[['attack',13],['attack',8,3],['buff',3],['attack',18]] },
  { id:'elite2',   name:'The Drowned Abbess',kind:'jelly', hp:125, act:2, hue:300, elite:true, scale:1.35, moves:[['debuff',2],['attack',12,2],['poison',5],['attack',20]] },
  { id:'elite3',   name:'Crown of Cinders',kind:'knight',  hp:150, act:3, hue:40, elite:true, scale:1.4, moves:[['buff',3],['attack',14,2],['defend',20],['attack',24]] },
  { id:'boss',     name:'VULKARA, THE SUN KILN', kind:'dragon', hp:235, act:3, hue:18, boss:true, scale:1.7,
    moves:[['attack',18],['debuff',2],['attack',11,3],['buff',3],['attack',26],['poison',6]] },
];
export const foeById = Object.fromEntries(FOES.map(f => [f.id, f]));

export const RELICS = [
  { id:'emberbead', name:'Ember Bead',     icon:'◆', text:'Start each combat with 2 Temper.' },
  { id:'sandals',   name:'Dune Sandals',   icon:'▲', text:'Draw 1 extra card on turn 1.' },
  { id:'waterskin', name:'Full Waterskin', icon:'●', text:'Heal 6 HP after each combat.' },
  { id:'lens',      name:'Prism Lens',     icon:'◇', text:'Your Shatters deal +50% more.' },
  { id:'anvil',     name:'Pocket Anvil',   icon:'■', text:'Start each combat with 1 Strength.' },
  { id:'coinpurse', name:'Heavy Coin Purse',icon:'◎',text:'Gain 25% more gold.' },
  { id:'shell',     name:'Tortoise Shell', icon:'⬢', text:'Gain 4 Block at the start of each turn.' },
  { id:'fang',      name:'Serpent Fang',   icon:'▼', text:'Your attacks apply +1 Poison.' },
  { id:'hourglass', name:'Cracked Hourglass',icon:'⌛',text:'Gain 1 Energy on turn 1.' },
  { id:'banner',    name:'Torn Banner',    icon:'⚑', text:'Elites drop an extra relic choice.' },
  { id:'heart',     name:'Glass Heart',    icon:'♥', text:'+12 Max HP. Heal 12 now.' },
  { id:'boots',     name:'Ash Boots',      icon:'✦', text:'Rest sites heal 50% more.' },
  { id:'mirror',    name:'Pocket Mirror',  icon:'◐', text:'The first debuff each combat is negated.' },
  { id:'bell',      name:'Caravan Bell',   icon:'♪', text:'Shop prices are 20% lower.' },
  { id:'crown',     name:'Shard Crown',    icon:'♛', text:'Drafts offer 4 cards instead of 3.' },
  { id:'vial',      name:'Endless Vial',   icon:'⚗', text:'Potions are 50% stronger.' },
  { id:'map',       name:'Star Map',       icon:'✧', text:'Events always offer a bonus option.' },
  { id:'kilnkey',   name:'Kiln Key',       icon:'⚿', text:'Boss takes 20 damage at combat start.' },
];
export const relicById = Object.fromEntries(RELICS.map(r => [r.id, r]));

export const POTIONS = [
  { id:'fire',    name:'Liquid Fire',  color:'#ff7a2f', text:'Deal 20 damage to a foe.' },
  { id:'frost',   name:'Frost Draught',color:'#5fd4ff', text:'Gain 14 Block.' },
  { id:'swift',   name:'Swiftwater',   color:'#7dff9a', text:'Gain 2 Energy. Draw 2.' },
  { id:'venom',   name:'Widow Venom',  color:'#b6ff4d', text:'Apply 10 Poison to a foe.' },
  { id:'might',   name:'Might Tonic',  color:'#ff4d6d', text:'Gain 3 Strength.' },
  { id:'heal',    name:'Dawn Elixir',  color:'#ffd24d', text:'Heal 18 HP.' },
];
export const potionById = Object.fromEntries(POTIONS.map(p => [p.id, p]));

export const EVENTS = [
  { id:'shrine', title:'The Sunken Shrine', art:'sun',
    body:'A shrine of fused glass hums under the sand. An offering bowl waits, still warm.',
    options:[['Offer 40 gold — gain a relic','gold40relic'],['Pray — heal 14 HP','heal14'],['Walk on','none']] },
  { id:'merchant', title:'The One-Eyed Merchant', art:'coin',
    body:'"A card for a card, glassblower. The desert keeps the difference."',
    options:[['Trade a random card for a rare','tradeRare'],['Buy a potion — 35 gold','buyPotion'],['Decline','none']] },
  { id:'storm', title:'Glass Storm', art:'wind',
    body:'Shards sing past on a hot wind. Shelter costs time; running costs blood.',
    options:[['Run through — lose 8 HP, gain 60 gold','stormRun'],['Shelter — upgrade a card','upgrade'],['Wait it out','none']] },
  { id:'well', title:'The Singing Well', art:'drop',
    body:'The water below reflects a sky that is not this one. It looks drinkable. Probably.',
    options:[['Drink deep — heal 22, gain a curse card','wellDrink'],['Fill bottles — gain 2 potions','wellPotions'],['Leave it','none']] },
  { id:'forge', title:'Abandoned Forge', art:'hammer',
    body:'The coals are cold but the tools are true. Someone left in a hurry.',
    options:[['Reforge — upgrade 2 cards','upgrade2'],['Melt scrap — gain 55 gold','gold55'],['Rest — heal 10 HP','heal10']] },
  { id:'oracle', title:'The Ash Oracle', art:'eye',
    body:'She reads your future in cooling glass and laughs, kindly. "Pick a thread."',
    options:[['Thread of might — gain 2 Strength next combat','oracleStr'],['Thread of wealth — gain 80 gold','gold80'],['Thread of mercy — heal 16 HP','heal16']] },
  { id:'caravan', title:'Lost Caravan', art:'banner',
    body:'Carts half-buried, bells still. The cargo is yours if you can carry it.',
    options:[['Take the strongbox — gain 90 gold, lose 6 HP','caravanBox'],['Take supplies — heal 12, gain a potion','caravanSupplies'],['Bury the bells','none']] },
  { id:'mirrorpool', title:'Mirror Pool', art:'mirror',
    body:'Your reflection is holding a card you do not own. It offers it, smiling your smile.',
    options:[['Take the card — gain a rare, lose 5 Max HP','mirrorCard'],['Shatter the pool — gain 45 gold','gold45'],['Bow and leave','none']] },
];

export const ACTS = [
  { name:'ACT I — THE AMBER DUNES', sky:['#3a1160','#b13a6b','#ff9a3d'], ground:'#7a2e4d', accent:'#ffb84d' },
  { name:'ACT II — THE VERDIGRIS REEF', sky:['#062a4a','#0e6b7a','#37d0a5'], ground:'#0b3d4a', accent:'#5ff2c8' },
  { name:'ACT III — THE KILNSPIRE', sky:['#1a0533','#6b1040','#ff5a2f'], ground:'#40102a', accent:'#ff8a4d' },
];

// The world of the Shattered Dunes, told between roads.
export const LORE = {
  intro: {
    title: 'THE GLASSFALL',
    body: [
      'A hundred years ago the sky broke. Not fell — broke, the way a blown vessel breaks when the kiln runs too hot, and the shards rained down as the first Glassfall. Where they landed, the sand fused into dunes of amber and green, and the creatures that drank from the meltwater came up changed: moths with eyes in their wings, beetles with candles for horns.',
      'At the heart of the dunes stands the Sun Kiln, the furnace that once kept the desert warm and the caravans safe. Its keeper, Vulkara, fed it too much of the fallen sky, and the kiln swallowed her — then went dark. Without its light the Glassfall creeps closer every winter, turning roads, then villages, then people, to glass.',
      'Sable is the last glassblower of the caravan guild, and the only one who still knows the tempering songs. She carries a travelling kiln on her back and a deck of blown-glass charms at her hip. If she can cross the dunes, climb the Kilnspire, and sing the Sun Kiln awake, the desert blooms again. If she cannot — somewhere in the dunes, a new statue will catch the light.',
    ],
  },
  acts: [
    'The Amber Dunes are the kindest part of the crossing, which is to say the glass here only cuts. Dust moths nest in the fused crests, and every caravan bell buried in the sand still rings when the wind is right. Sable walks at dawn, when the shards are cool enough to touch.',
    'Beyond the dunes the meltwater pooled and never cooled: the Verdigris Reef, a sea of green glass where copper ships sail themselves and the tide is made of light. The guild forbade this road a generation ago. The reef remembers why, even if no one else does.',
    'The Kilnspire is not a mountain. It is the Sun Kiln\'s chimney, grown tall on a century of smoke and prayer, and Vulkara still tends it from inside. Every step up, the glass underfoot is warmer. Every song Sable sings, something above sings back — a half-step off.',
  ],
};
