// main.js — screens, mouse + keyboard input, event animation, ember backdrop,
// and the ?shot= staging used to photograph real game states for screenshots/.
import { cardById } from './cards.js';
import { newGame, playCard, endPlayerTurn, needsTarget, checkWinner } from './engine.js';
import { cardHtml, renderTable, renderOver, floatNumber } from './render.js';
import { sfx, setMuted, isMuted } from './audio.js';

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || (Date.now() % 1000000000));
let state = newGame(seed);
const ui = { selected: null, busy: false, hint: '', targetLanes: [], focusLane: 1 };

function show(id) {
  for (const s of ['title-screen', 'table-screen', 'over-screen']) {
    document.getElementById(s).classList.toggle('hidden', s !== id);
  }
}

function titleFan() {
  const ids = ['magma-brute', 'abyss-leviathan', 'elder-oak', 'storm-roc'];
  document.getElementById('title-fan').innerHTML = ids.map((id, i) =>
    cardHtml(cardById(id), {
      mini: true,
      style: `--tilt:${(i - 1.5) * 5}deg;--delay:${i * 0.35}s`,
    })).join('');
}

function targetsFor(card) {
  if (card.kind === 'creature') {
    return [0, 1, 2].filter((i) => !state.you.lanes[i]).map((i) => `you:${i}`);
  }
  if (card.effect === 'buff') return [0, 1, 2].filter((i) => state.you.lanes[i]).map((i) => `you:${i}`);
  if (needsTarget(card)) return [0, 1, 2].map((i) => `warden:${i}`);
  return [];
}

function selectCard(index) {
  const card = cardById(state.you.hand[index]);
  if (!card || ui.busy) return;
  if (card.cost > state.you.energy) {
    ui.hint = `${card.name} costs ${card.cost} ember — you have ${state.you.energy}. End the turn to refill.`;
    renderTable(state, ui);
    return;
  }
  ui.selected = index;
  ui.targetLanes = targetsFor(card);
  const chainNote = state.chainElement === card.element && state.chainCount >= 1
    ? ' CHAIN: this one lands +1 hotter!' : '';
  ui.hint = (card.kind === 'creature'
    ? `${card.name}: click a glowing lane to summon.`
    : needsTarget(card)
      ? `${card.name}: click a glowing enemy lane${card.effect === 'buff' ? '' : ', or the Warden portrait to hit the face'}.`
      : `${card.name}: click the card again to cast.`) + chainNote;
  sfx.draw();
  renderTable(state, ui);
  if (!needsTarget(card) && card.kind === 'spell') castSelected(-1);
}

function drainEvents() {
  for (const ev of state.events.splice(0)) {
    if (ev.type === 'hit') { floatNumber(`[data-lane="${ev.who}:${ev.lane}"]`, `-${ev.amount}`); sfx.hit(); }
    if (ev.type === 'faceHit') {
      floatNumber(ev.who === 'you' ? '#your-bar' : '#warden-bar', `-${ev.amount} ♥`);
      document.getElementById(ev.who === 'you' ? 'your-bar' : 'warden-bar').classList.add('shake');
      setTimeout(() => document.querySelectorAll('.shake').forEach((e) => e.classList.remove('shake')), 500);
      sfx.face();
    }
    if (ev.type === 'chain') { floatNumber('#mid-bar', `CHAIN ×${ev.count} +1`, 'chain'); sfx.chain(); }
    if (ev.type === 'summon') sfx.play();
    if (ev.type === 'spell') sfx.spell();
    if (ev.type === 'death') sfx.death();
    if (ev.type === 'shieldPop') { floatNumber(`[data-lane="${ev.who}:${ev.lane}"]`, 'SHIELD!', 'heal'); sfx.shield(); }
    if (ev.type === 'drain') floatNumber(ev.who === 'you' ? '#your-bar' : '#warden-bar', `+${ev.amount} ♥`, 'heal');
  }
}

function afterAction() {
  drainEvents();
  ui.selected = null;
  ui.targetLanes = [];
  ui.hint = '';
  renderTable(state, ui);
  if (state.winner) {
    setTimeout(() => {
      renderOver(state);
      show('over-screen');
      (state.winner === 'you' ? sfx.win : sfx.lose)();
      document.getElementById('btn-again').onclick = () => startDuel(Date.now() % 1000000000);
    }, 900);
  }
}

function castSelected(laneIndex) {
  if (ui.selected === null || ui.busy) return;
  const error = playCard(state, 'you', ui.selected, laneIndex);
  if (error) { ui.hint = error; renderTable(state, ui); return; }
  afterAction();
}

function startDuel(newSeed) {
  state = newGame(newSeed);
  ui.selected = null; ui.busy = false; ui.hint = ''; ui.targetLanes = [];
  show('table-screen');
  renderTable(state, ui);
  sfx.play();
}

document.getElementById('btn-play').onclick = () => startDuel(seed);
document.getElementById('btn-how').onclick = () =>
  document.getElementById('help-overlay').classList.remove('hidden');
document.getElementById('btn-help-close').onclick = () =>
  document.getElementById('help-overlay').classList.add('hidden');
document.getElementById('btn-end').onclick = () => {
  if (ui.busy || state.winner) return;
  ui.busy = true;
  ui.selected = null; ui.targetLanes = [];
  renderTable(state, ui);
  setTimeout(() => { endPlayerTurn(state); ui.busy = false; afterAction(); }, 420);
};

document.getElementById('hand').addEventListener('click', (e) => {
  const el = e.target.closest('[data-hand]');
  if (el) selectCard(Number(el.dataset.hand));
});
document.getElementById('board').addEventListener('click', (e) => {
  const el = e.target.closest('[data-lane]');
  if (!el || ui.selected === null) return;
  const [who, lane] = el.dataset.lane.split(':');
  const card = cardById(state.you.hand[ui.selected]);
  if (card.kind === 'creature' && who === 'you') castSelected(Number(lane));
  else if (card.kind === 'spell' && ui.targetLanes.includes(el.dataset.lane)) castSelected(Number(lane));
});
document.getElementById('warden-bar').addEventListener('click', () => {
  if (ui.selected === null) return;
  const card = cardById(state.you.hand[ui.selected]);
  if (card.kind === 'spell' && needsTarget(card) && card.effect !== 'buff') castSelected(-1);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') { setMuted(!isMuted()); ui.hint = isMuted() ? 'Sound off.' : 'Sound on.'; renderTable(state, ui); }
  if (e.key === 'h' || e.key === 'H') document.getElementById('help-overlay').classList.toggle('hidden');
  if (document.getElementById('table-screen').classList.contains('hidden')) {
    if (e.key === 'Enter' || e.key === ' ') startDuel(seed);
    return;
  }
  if (/^[1-7]$/.test(e.key)) selectCard(Number(e.key) - 1);
  if (e.key === 'ArrowLeft') { ui.focusLane = Math.max(0, ui.focusLane - 1); renderTable(state, ui); }
  if (e.key === 'ArrowRight') { ui.focusLane = Math.min(2, ui.focusLane + 1); renderTable(state, ui); }
  if (e.key === 'Enter' && ui.selected !== null) castSelected(ui.focusLane);
  if (e.key === ' ') { e.preventDefault(); document.getElementById('btn-end').click(); }
  if (e.key === 'Escape') { ui.selected = null; ui.targetLanes = []; renderTable(state, ui); }
});

// Rising embers backdrop (canvas, no assets).
function emberBackdrop() {
  const canvas = document.getElementById('embers');
  const ctx = canvas.getContext('2d');
  let motes = [];
  function resize() {
    canvas.width = innerWidth; canvas.height = innerHeight;
    motes = Array.from({ length: 90 }, () => ({
      x: Math.random() * canvas.width, y: Math.random() * canvas.height,
      r: 0.8 + Math.random() * 2.4, v: 0.25 + Math.random() * 0.9, sway: Math.random() * 6.28,
    }));
  }
  resize();
  addEventListener('resize', resize);
  (function tick() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (const m of motes) {
      m.y -= m.v; m.sway += 0.01; m.x += Math.sin(m.sway) * 0.35;
      if (m.y < -6) { m.y = canvas.height + 6; m.x = Math.random() * canvas.width; }
      ctx.beginPath();
      ctx.arc(m.x, m.y, m.r, 0, 6.29);
      ctx.fillStyle = 'rgba(255,154,60,0.55)';
      ctx.fill();
    }
    requestAnimationFrame(tick);
  })();
}

// Screenshot staging: real states of the real game, reached by setting the
// same state a long duel would reach. ?shot=table|title|win|lose
function stageShot(kind) {
  if (kind === 'title') { show('title-screen'); return; }
  state = newGame(20261218);
  state.phase = 'playing';
  state.round = 4;
  state.you.hp = 24; state.warden.hp = 19;
  state.you.maxEnergy = 6; state.you.energy = 5;
  state.warden.maxEnergy = 6; state.warden.energy = 2;
  state.intentLane = 1;
  const put = (who, lane, id, hp, ready) => {
    const c = cardById(id);
    state[who].lanes[lane] = {
      cardId: id, name: c.name, element: c.element, art: c.art,
      atk: c.atk, hp: hp ?? c.hp, maxHp: c.hp, keywords: [...(c.keywords || [])],
      shieldUp: (c.keywords || []).includes('shield'), ready, atkBonus: 0, justPlayed: false,
    };
  };
  put('warden', 0, 'reef-knight', 4, true);
  put('warden', 1, 'magma-brute', 4, true);
  put('warden', 2, 'gale-dancer', 1, true);
  put('you', 0, 'ash-hound', 2, true);
  put('you', 1, 'thornback', 5, true);
  state.you.hand = ['emberfall', 'storm-roc', 'kindle', 'second-wind', 'zephyr-fox'];
  state.warden.hand = ['tide-sprite', 'bloom', 'skyfall', 'briar-cub'];
  state.log = ['— Round 4. The Warden will strike lane 2 harder. —'];
  if (kind === 'win' || kind === 'lose') {
    state.round = 7;
    state.you.cardsPlayed = 14; state.you.damageDealt = 31;
    if (kind === 'win') { state.warden.hp = 0; state.you.hp = 13; }
    else { state.you.hp = 0; state.warden.hp = 9; }
    checkWinner(state);
    renderOver(state);
    show('over-screen');
    document.getElementById('btn-again').onclick = () => startDuel(seed);
    return;
  }
  show('table-screen');
  ui.hint = 'Your move: Emberfall (3) can burn the Magma Brute — or chain Kindle first for +1. Space = end turn.';
  renderTable(state, ui);
}

titleFan();
emberBackdrop();
const shot = params.get('shot');
if (shot) stageShot(shot);
else show('title-screen');
