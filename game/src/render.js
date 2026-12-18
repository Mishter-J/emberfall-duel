// render.js — draws the table: heroes, lanes, hands, and cards with huge
// readable cost / attack / health numerals and element shape + colour.
import { ELEMENTS, cardById } from './cards.js';

const ART_GLYPH = {
  imp: '♟', hound: '♞', brute: '♜', bird: '☀', meteor: '☄', flame: '♨',
  sprite: '☾', knight: '♞', whale: '⚓', eel: '∿', wave: '≈', vortex: '◎',
  cub: '♟', turtle: '⬟', tree: '♣', lancer: '⚔', flower: '❀', forest: '♣',
  dancer: '✦', roc: '♝', shepherd: '☁', fox: '♟', sky: '☄', wind: '≋',
};

export function artSvg(card) {
  const el = ELEMENTS[card.element];
  const glyph = ART_GLYPH[card.art] || el.shape;
  return `<svg viewBox="0 0 100 84" role="img" aria-label="${card.name}">
    <circle cx="50" cy="40" r="30" fill="#ffffff22"/>
    <circle cx="50" cy="40" r="30" fill="none" stroke="${el.glow}" stroke-width="2" stroke-dasharray="5 6"/>
    <text x="50" y="58" text-anchor="middle" font-size="46" fill="#fff8ec"
      style="text-shadow:none">${glyph}</text>
    <text x="16" y="20" font-size="15" fill="${el.glow}">${el.shape}</text>
    <text x="76" y="74" font-size="15" fill="${el.glow}">${el.shape}</text>
  </svg>`;
}

export function cardHtml(card, opts = {}) {
  const el = ELEMENTS[card.element];
  const classes = ['card', card.kind, opts.mini ? 'mini' : '', opts.extraClass || ''].join(' ');
  const stats = card.kind === 'creature'
    ? `<div class="atk" title="Attack">${opts.atk ?? card.atk}</div>
       <div class="kw">${(card.keywords || []).join(' · ')}</div>
       <div class="hp" title="Health">${opts.hp ?? card.hp}</div>`
    : `<div class="spell-tag">✦ SPELL ✦</div>`;
  return `<div class="${classes}" style="--el:${el.color};--deep:${el.deep};${opts.style || ''}"
      ${opts.data || ''} title="${card.name} — ${card.text}">
    <div class="cost" title="Ember cost">${card.cost}</div>
    <div class="el-shape" title="${el.name}">${el.shape}</div>
    <div class="card-name">${card.name}</div>
    <div class="art">${artSvg(card)}</div>
    <div class="card-text">${card.text}</div>
    <div class="stats">${stats}</div>
    ${opts.badge || ''}
  </div>`;
}

export function creatureHtml(creature, who) {
  const card = cardById(creature.cardId);
  const badge = `${creature.shieldUp ? '<div class="shield-badge" title="Shield up">⛨</div>' : ''}
    ${who === 'you' && creature.ready ? '<div class="ready-dot">READY ⚔</div>' : ''}`;
  return cardHtml(card, {
    mini: true, atk: creature.atk + creature.atkBonus, hp: creature.hp, badge,
    extraClass: `creature ${creature.ready ? '' : 'tired'}`,
  });
}

function pips(energy, maxEnergy) {
  let out = '';
  for (let i = 0; i < maxEnergy; i++) out += `<span class="pip ${i < energy ? 'on' : ''}"></span>`;
  return `<span class="pips" title="Ember">${out} ${energy}/${maxEnergy}</span>`;
}

export function heroBarHtml(state, who) {
  const side = state[who];
  const isYou = who === 'you';
  const oppHand = isYou ? '' :
    `<div class="opp-hand" title="Warden's hand">${'<div class="card back"></div>'.repeat(side.hand.length)}</div>`;
  return `
    <div class="portrait" ${isYou ? '' : 'id="warden-portrait"'}>${isYou ? '♛' : '♚'}</div>
    <div>
      <div class="hero-name">${isYou ? 'YOU — Ember Duelist' : 'THE ASH WARDEN'}</div>
      <div class="hero-sub">${isYou ? `Round ${state.round} · deck ${side.deck.length} · hand ${side.hand.length}` :
        `deck ${side.deck.length} · hand ${side.hand.length} cards`}</div>
    </div>
    ${oppHand}
    ${pips(side.energy, side.maxEnergy)}
    <div class="life">
      <div class="life-bar"><div class="life-fill" style="width:${Math.max(0, side.hp / side.maxHp * 100)}%"></div></div>
      <div class="life-num">♥ ${Math.max(0, side.hp)}<small>/${side.maxHp}</small></div>
    </div>`;
}

export function laneHtml(state, who, laneIndex, ui) {
  const creature = state[who].lanes[laneIndex];
  const intent = who === 'warden' && laneIndex === state.intentLane;
  const targetable = ui.targetLanes && ui.targetLanes.includes(`${who}:${laneIndex}`);
  const focused = ui.focusLane === laneIndex && who === 'you';
  const inner = creature ? creatureHtml(creature, who)
    : `<div class="empty-hint">${who === 'you' ? 'EMPTY LANE' : 'OPEN — STRIKE THE FACE'}</div>`;
  return `<div class="lane ${intent ? 'intent' : ''} ${targetable ? 'targetable' : ''} ${focused ? 'focused' : ''}"
    data-lane="${who}:${laneIndex}">${inner}</div>`;
}

export function renderTable(state, ui) {
  document.getElementById('warden-bar').innerHTML = heroBarHtml(state, 'warden');
  document.getElementById('your-bar').innerHTML = heroBarHtml(state, 'you');
  const intentName = ['LEFT', 'MIDDLE', 'RIGHT'][state.intentLane];
  document.getElementById('intent-banner').innerHTML =
    `⚠ THE WARDEN TELEGRAPHS: its <b>${intentName} lane</b> strikes for <b>+2</b> — block it, burn it, or race it.`;
  document.getElementById('warden-lanes').innerHTML =
    [0, 1, 2].map((i) => laneHtml(state, 'warden', i, ui)).join('');
  document.getElementById('your-lanes').innerHTML =
    [0, 1, 2].map((i) => laneHtml(state, 'you', i, ui)).join('');
  document.getElementById('lane-labels').innerHTML = [0, 1, 2].map((i) =>
    `<span class="${i === state.intentLane ? 'intent-tag' : ''}">${['◀ LEFT', '◆ MIDDLE', 'RIGHT ▶'][i]}${i === state.intentLane ? ' ⚠ +2' : ''}</span>`).join('');
  const hand = document.getElementById('hand');
  hand.innerHTML = state.you.hand.map((id, i) => {
    const card = cardById(id);
    const playable = card.cost <= state.you.energy && !ui.busy;
    const tilt = (i - (state.you.hand.length - 1) / 2) * 2.4;
    return cardHtml(card, {
      data: `data-hand="${i}"`,
      style: `transform:rotate(${tilt}deg)`,
      extraClass: `${playable ? 'playable' : 'unaffordable'} ${ui.selected === i ? 'selected' : ''}`,
      badge: `<div class="key-hint">${i + 1}</div>`,
    });
  }).join('') || '<div class="empty-hint" style="color:#ffffff55;letter-spacing:.25em">HAND EMPTY — END THE TURN</div>';
  document.getElementById('log-line').textContent = state.log[state.log.length - 1] || '';
  document.getElementById('btn-end').disabled = !!ui.busy;
  document.getElementById('hint-line').textContent = ui.hint ||
    'Click a card, then a glowing lane · Chain one element for +1/+1 · Space = end turn · H = help · M = mute';
}

export function floatNumber(anchorSelector, text, kind = '') {
  const anchor = document.querySelector(anchorSelector);
  if (!anchor) return;
  const el = document.createElement('div');
  el.className = `float-num ${kind}`;
  el.textContent = text;
  anchor.style.position = anchor.style.position || 'relative';
  anchor.appendChild(el);
  setTimeout(() => el.remove(), 1100);
}

export function renderOver(state) {
  const won = state.winner === 'you';
  document.getElementById('over-card').innerHTML = `
    <div class="over-title ${won ? 'win' : 'lose'}">${won ? '🏆 VICTORY' : '💀 DEFEAT'}</div>
    <p class="over-sub">${won
      ? 'The Ash Warden crumbles into embers. The three lanes are yours, duelist.'
      : 'The Warden keeps its throne of ash. Shuffle up — the next duel is already burning.'}</p>
    <div class="over-stats">
      <div><b>${state.round}</b><span>ROUNDS</span></div>
      <div><b>${Math.max(0, state.you.hp)}</b><span>YOUR LIFE LEFT</span></div>
      <div><b>${state.you.cardsPlayed}</b><span>CARDS PLAYED</span></div>
      <div><b>${state.you.damageDealt}</b><span>DAMAGE DEALT</span></div>
    </div>
    <button id="btn-again" class="big-btn">↻ &nbsp;DUEL AGAIN</button>`;
}
