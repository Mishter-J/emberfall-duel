// engine.js — Emberfall Duel rules: turns, lanes, chains, combat, and the
// Ash Warden's readable brain. Pure state in, events out; render.js draws it.
import { buildDeck, cardById } from './cards.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LANES = 3;
export const HERO_HP = 30;

function makeSide(rng) {
  return {
    hp: HERO_HP, maxHp: HERO_HP, energy: 0, maxEnergy: 0,
    deck: buildDeck(rng), hand: [], lanes: [null, null, null],
    fatigue: 0, cardsPlayed: 0, damageDealt: 0,
  };
}

export function newGame(seed) {
  const rng = mulberry32(seed);
  const state = {
    seed, rng, round: 1, phase: 'title', winner: null,
    you: makeSide(rng), warden: makeSide(rng),
    intentLane: 1, chainElement: null, chainCount: 0,
    log: [], events: [],
  };
  for (let i = 0; i < 5; i++) drawCard(state, 'you');
  for (let i = 0; i < 4; i++) drawCard(state, 'warden'); // the Warden strikes second but telegraphs +2
  startRound(state);
  return state;
}

export function drawCard(state, who) {
  const side = state[who];
  if (side.deck.length === 0) {
    side.fatigue += 1;
    side.hp -= side.fatigue;
    pushLog(state, `${who === 'you' ? 'You' : 'The Warden'} burn out for ${side.fatigue}.`);
    return null;
  }
  const id = side.deck.pop();
  if (side.hand.length < 7) side.hand.push(id);
  return id;
}

function pushLog(state, text) {
  state.log.push(text);
  if (state.log.length > 40) state.log.shift();
}

export function startRound(state) {
  state.chainElement = null;
  state.chainCount = 0;
  for (const who of ['you', 'warden']) {
    const side = state[who];
    side.maxEnergy = Math.min(2 + state.round, 8);
    side.energy = side.maxEnergy;
    for (const lane of side.lanes) if (lane) { lane.ready = true; lane.atkBonus = 0; }
  }
  // The Warden telegraphs: its strongest creature's lane strikes for +2.
  let best = -1; state.intentLane = Math.floor(state.rng() * LANES);
  state.warden.lanes.forEach((lane, i) => {
    if (lane && lane.atk + lane.atkBonus > best) { best = lane.atk + lane.atkBonus; state.intentLane = i; }
  });
}

function summon(card, chainBonus) {
  return {
    cardId: card.id, name: card.name, element: card.element, art: card.art,
    atk: card.atk + chainBonus, hp: card.hp + chainBonus, maxHp: card.hp + chainBonus,
    keywords: [...(card.keywords || [])], shieldUp: (card.keywords || []).includes('shield'),
    ready: (card.keywords || []).includes('swift'), atkBonus: 0, justPlayed: true,
  };
}

// Returns an error string, or null when the play was legal.
export function playCard(state, who, handIndex, laneIndex) {
  const side = state[who];
  const foe = state[who === 'you' ? 'warden' : 'you'];
  const card = cardById(side.hand[handIndex]);
  if (!card) return 'No such card.';
  if (card.cost > side.energy) return 'Not enough ember.';
  if (card.kind === 'creature' && side.lanes[laneIndex]) return 'That lane is taken.';
  if (card.kind === 'spell' && needsTarget(card) && laneIndex === -2) return 'Pick a target.';
  side.energy -= card.cost;
  side.hand.splice(handIndex, 1);
  side.cardsPlayed += 1;
  // Chain: the second card of one element in a turn comes in hotter.
  let chainBonus = 0;
  if (who === 'you') {
    if (state.chainElement === card.element) { state.chainCount += 1; chainBonus = 1; }
    else { state.chainElement = card.element; state.chainCount = 1; }
    if (chainBonus) state.events.push({ type: 'chain', element: card.element, count: state.chainCount });
  }
  if (card.kind === 'creature') {
    side.lanes[laneIndex] = summon(card, chainBonus);
    state.events.push({ type: 'summon', who, lane: laneIndex, name: card.name });
    pushLog(state, `${who === 'you' ? 'You play' : 'Warden plays'} ${card.name}${chainBonus ? ' (CHAIN +1/+1)' : ''}.`);
  } else {
    castSpell(state, who, card, laneIndex, chainBonus);
  }
  checkWinner(state);
  return null;
}

export function needsTarget(card) {
  return ['burn', 'burnDraw', 'burnHeal', 'buff'].includes(card.effect);
}

function damageCreature(state, ownerWho, laneIndex, amount, sourceWho) {
  const side = state[ownerWho];
  const creature = side.lanes[laneIndex];
  if (!creature || amount <= 0) return 0;
  if (creature.shieldUp) {
    creature.shieldUp = false;
    state.events.push({ type: 'shieldPop', who: ownerWho, lane: laneIndex });
    return 0;
  }
  creature.hp -= amount;
  if (sourceWho) state[sourceWho].damageDealt += amount;
  state.events.push({ type: 'hit', who: ownerWho, lane: laneIndex, amount });
  if (creature.hp <= 0) {
    const excess = -creature.hp;
    side.lanes[laneIndex] = null;
    state.events.push({ type: 'death', who: ownerWho, lane: laneIndex, name: creature.name });
    pushLog(state, `${creature.name} falls.`);
    return excess;
  }
  return 0;
}

function damageFace(state, who, amount, sourceWho) {
  state[who].hp -= amount;
  if (sourceWho) state[sourceWho].damageDealt += amount;
  state.events.push({ type: 'faceHit', who, amount });
}

function castSpell(state, who, card, laneIndex, chainBonus) {
  const side = state[who];
  const foeWho = who === 'you' ? 'warden' : 'you';
  const foe = state[foeWho];
  const amount = (card.amount || 0) + chainBonus;
  pushLog(state, `${who === 'you' ? 'You cast' : 'Warden casts'} ${card.name}${chainBonus ? ' (CHAIN +1)' : ''}.`);
  state.events.push({ type: 'spell', who, name: card.name, element: card.element });
  switch (card.effect) {
    case 'burn': case 'burnDraw': case 'burnHeal': {
      if (laneIndex === -1) damageFace(state, foeWho, amount, who);
      else if (foe.lanes[laneIndex]) damageCreature(state, foeWho, laneIndex, amount, who);
      else damageFace(state, foeWho, amount, who);
      if (card.effect === 'burnDraw') drawCard(state, who);
      if (card.effect === 'burnHeal') side.hp = Math.min(side.maxHp, side.hp + 3);
      break;
    }
    case 'healDraw':
      side.hp = Math.min(side.maxHp, side.hp + amount);
      drawCard(state, who);
      break;
    case 'buff': {
      const target = side.lanes[laneIndex];
      if (target) { target.atk += 2; target.hp += 3; target.maxHp += 3; target.shieldUp = true; }
      else side.hp = Math.min(side.maxHp, side.hp + 3);
      break;
    }
    case 'growAll':
      side.hp = Math.min(side.maxHp, side.hp + amount);
      for (const lane of side.lanes) if (lane) { lane.atk += 1; lane.hp += 1; lane.maxHp += 1; }
      break;
    case 'burnAll':
      for (let i = 0; i < LANES; i++) {
        if (foe.lanes[i]) damageCreature(state, foeWho, i, amount, who);
        else damageFace(state, foeWho, 1, who);
      }
      break;
    case 'drawBuff':
      drawCard(state, who); drawCard(state, who);
      for (const lane of side.lanes) if (lane) lane.atkBonus += 1;
      break;
  }
}

// One side's ready creatures strike, lane by lane, left to right.
export function attackPhase(state, who) {
  const side = state[who];
  const foeWho = who === 'you' ? 'warden' : 'you';
  const foe = state[foeWho];
  for (let i = 0; i < LANES; i++) {
    const creature = side.lanes[i];
    if (!creature || !creature.ready) continue;
    let power = creature.atk + creature.atkBonus;
    if (who === 'warden' && i === state.intentLane) power += 2;
    state.events.push({ type: 'attack', who, lane: i, power });
    if (foe.lanes[i]) {
      const excess = damageCreature(state, foeWho, i, power, who);
      if (excess > 0 && creature.keywords.includes('pierce')) damageFace(state, foeWho, excess, who);
    } else {
      damageFace(state, foeWho, power, who);
    }
    if (creature.keywords.includes('drain')) {
      side.hp = Math.min(side.maxHp, side.hp + power);
      state.events.push({ type: 'drain', who, amount: power });
    }
    creature.ready = false;
    if (checkWinner(state)) return;
  }
}

// The Ash Warden: greedy, legible, and proud of it. It blocks your biggest
// lane, burns what it cannot block, and always feeds its intent lane.
export function wardenTurn(state) {
  const side = state.warden;
  drawCard(state, 'warden');
  let guard = 0;
  while (guard++ < 8) {
    const playable = side.hand
      .map((id, i) => ({ card: cardById(id), i }))
      .filter((p) => p.card.cost <= side.energy)
      .sort((a, b) => (b.card.cost - a.card.cost));
    if (!playable.length) break;
    const pick = playable[0];
    let lane = -1;
    if (pick.card.kind === 'creature') {
      const empty = [0, 1, 2].filter((i) => !side.lanes[i]);
      if (!empty.length) { side.energy = 0; break; }
      // Block your strongest ready creature; else take the intent lane.
      let threat = -1;
      for (const i of empty) {
        const yours = state.you.lanes[i];
        if (yours && yours.ready && yours.atk > threat) { threat = yours.atk; lane = i; }
      }
      if (lane === -1) lane = empty.includes(state.intentLane) ? state.intentLane : empty[0];
    } else if (needsTarget(pick.card)) {
      let bestHp = 99;
      state.you.lanes.forEach((c, i) => { if (c && c.hp < bestHp) { bestHp = c.hp; lane = i; } });
      if (lane === -1) lane = -1;
      if (pick.card.effect === 'buff') {
        lane = side.lanes.findIndex((c) => c);
        if (lane === -1 && playable.length > 1) { side.energy -= 0; break; }
      }
    }
    if (playCard(state, 'warden', pick.i, lane) !== null) break;
    if (state.winner) return;
  }
  attackPhase(state, 'warden');
}

export function endPlayerTurn(state) {
  attackPhase(state, 'you');
  if (state.winner) return;
  wardenTurn(state);
  if (state.winner) return;
  state.round += 1;
  drawCard(state, 'you');
  startRound(state);
  for (const who of ['you', 'warden']) {
    for (const lane of state[who].lanes) if (lane) lane.justPlayed = false;
  }
  pushLog(state, `— Round ${state.round}. The Warden will strike lane ${state.intentLane + 1} harder. —`);
}

export function checkWinner(state) {
  if (state.warden.hp <= 0 && state.you.hp > 0) state.winner = 'you';
  else if (state.you.hp <= 0) state.winner = 'warden';
  if (state.winner) state.phase = 'over';
  return state.winner;
}
