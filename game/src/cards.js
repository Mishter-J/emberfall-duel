// cards.js — the Emberfall deck: four elements, told apart by colour AND shape.
export const ELEMENTS = {
  ember: { name: 'Ember', shape: '▲', color: '#ff7a2f', deep: '#7a2403', glow: '#ffb37a' },
  tide:  { name: 'Tide',  shape: '●', color: '#2fb7ff', deep: '#043d63', glow: '#9fe2ff' },
  thorn: { name: 'Thorn', shape: '◆', color: '#52d273', deep: '#0c4a22', glow: '#b2f2c2' },
  gale:  { name: 'Gale',  shape: '✦', color: '#c792ff', deep: '#3d1470', glow: '#e6ccff' },
};

// kind: 'creature' | 'spell'. Keywords: shield (blocks first damage),
// pierce (excess damage hits the face), swift (attacks the turn it lands),
// drain (heals its owner for damage dealt).
export const CARDS = [
  { id: 'cinder-imp',    name: 'Cinder Imp',    element: 'ember', kind: 'creature', cost: 1, atk: 2, hp: 1, art: 'imp',    text: 'Swift. Small, loud, already on fire.', keywords: ['swift'] },
  { id: 'ash-hound',     name: 'Ash Hound',     element: 'ember', kind: 'creature', cost: 2, atk: 3, hp: 2, art: 'hound',  text: 'It fetches sparks and grudges.', keywords: [] },
  { id: 'magma-brute',   name: 'Magma Brute',   element: 'ember', kind: 'creature', cost: 4, atk: 5, hp: 4, art: 'brute',  text: 'Pierce. Walls are a suggestion.', keywords: ['pierce'] },
  { id: 'phoenix-ward',  name: 'Phoenix Ward',  element: 'ember', kind: 'creature', cost: 5, atk: 4, hp: 6, art: 'bird',   text: 'Shield. It has died before. It kept notes.', keywords: ['shield'] },
  { id: 'emberfall',     name: 'Emberfall',     element: 'ember', kind: 'spell',    cost: 3, art: 'meteor', text: 'Deal 4 damage to a lane or the Warden.', effect: 'burn', amount: 4 },
  { id: 'kindle',        name: 'Kindle',        element: 'ember', kind: 'spell',    cost: 1, art: 'flame',  text: 'Deal 2 damage to a lane or the Warden. Draw a card.', effect: 'burnDraw', amount: 2 },
  { id: 'tide-sprite',   name: 'Tide Sprite',   element: 'tide',  kind: 'creature', cost: 1, atk: 1, hp: 3, art: 'sprite', text: 'Shield. A bubble with opinions.', keywords: ['shield'] },
  { id: 'reef-knight',   name: 'Reef Knight',   element: 'tide',  kind: 'creature', cost: 3, atk: 3, hp: 5, art: 'knight', text: 'Shield. Holds the lane like a tide wall.', keywords: ['shield'] },
  { id: 'abyss-leviathan', name: 'Abyss Leviathan', element: 'tide', kind: 'creature', cost: 6, atk: 7, hp: 7, art: 'whale', text: 'Pierce. The deep sends its regards.', keywords: ['pierce'] },
  { id: 'moonlit-eel',   name: 'Moonlit Eel',   element: 'tide',  kind: 'creature', cost: 2, atk: 2, hp: 3, art: 'eel',    text: 'Drain. It drinks the moonlight first.', keywords: ['drain'] },
  { id: 'second-wind',   name: 'Second Wind',   element: 'tide',  kind: 'spell',    cost: 2, art: 'wave',   text: 'Heal your hero for 5. Draw a card.', effect: 'healDraw', amount: 5 },
  { id: 'riptide',       name: 'Riptide',       element: 'tide',  kind: 'spell',    cost: 3, art: 'vortex', text: 'Deal 3 damage to a lane and heal your hero for 3.', effect: 'burnHeal', amount: 3 },
  { id: 'briar-cub',     name: 'Briar Cub',     element: 'thorn', kind: 'creature', cost: 1, atk: 1, hp: 2, art: 'cub',    text: 'Drain. Cuddly. Venomous. Both.', keywords: ['drain'] },
  { id: 'thornback',     name: 'Thornback',     element: 'thorn', kind: 'creature', cost: 3, atk: 2, hp: 6, art: 'turtle', text: 'Shield. A garden that fights back.', keywords: ['shield'] },
  { id: 'elder-oak',     name: 'Elder Oak',     element: 'thorn', kind: 'creature', cost: 5, atk: 4, hp: 8, art: 'tree',   text: 'Drain. Older than the duel. Patient.', keywords: ['drain'] },
  { id: 'vine-lancer',   name: 'Vine Lancer',   element: 'thorn', kind: 'creature', cost: 2, atk: 3, hp: 2, art: 'lancer', text: 'Pierce. The vine finds the gap.', keywords: ['pierce'] },
  { id: 'bloom',         name: 'Bloom',         element: 'thorn', kind: 'spell',    cost: 2, art: 'flower', text: 'Give a friendly lane +2/+3 and Shield.', effect: 'buff', amount: 2 },
  { id: 'overgrowth',    name: 'Overgrowth',    element: 'thorn', kind: 'spell',    cost: 4, art: 'forest', text: 'Heal your hero for 4. Every friendly creature +1/+1.', effect: 'growAll', amount: 4 },
  { id: 'gale-dancer',   name: 'Gale Dancer',   element: 'gale',  kind: 'creature', cost: 2, atk: 3, hp: 1, art: 'dancer', text: 'Swift. You hear her after she lands.', keywords: ['swift'] },
  { id: 'storm-roc',     name: 'Storm Roc',     element: 'gale',  kind: 'creature', cost: 4, atk: 5, hp: 3, art: 'roc',    text: 'Swift. Thunder is just applause.', keywords: ['swift'] },
  { id: 'cloud-shepherd', name: 'Cloud Shepherd', element: 'gale', kind: 'creature', cost: 3, atk: 2, hp: 4, art: 'shepherd', text: 'Drain. Herds storms home at dusk.', keywords: ['drain'] },
  { id: 'zephyr-fox',    name: 'Zephyr Fox',    element: 'gale',  kind: 'creature', cost: 1, atk: 2, hp: 1, art: 'fox',    text: 'Swift. Nine tails, zero patience.', keywords: ['swift'] },
  { id: 'skyfall',       name: 'Skyfall',       element: 'gale',  kind: 'spell',    cost: 4, art: 'sky',    text: 'Deal 3 damage to EVERY enemy lane.', effect: 'burnAll', amount: 3 },
  { id: 'tailwind',      name: 'Tailwind',      element: 'gale',  kind: 'spell',    cost: 1, art: 'wind',   text: 'Draw 2 cards. Your creatures gain +1 attack this turn.', effect: 'drawBuff', amount: 2 },
];

export function cardById(id) {
  return CARDS.find((c) => c.id === id);
}

// A 30-card deck: every card once, plus a second copy of the cheap ones so
// early turns always have a play.
export function buildDeck(rng) {
  const ids = CARDS.map((c) => c.id);
  for (const c of CARDS) if (c.cost <= 2) ids.push(c.id);
  for (let i = ids.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  return ids;
}
