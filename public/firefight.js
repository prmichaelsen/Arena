// @scry.entry
// id: code.arena-firefight-numbers~3eff8cf7
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arenacraft", "arenacraft", "topic:firefight", "firefight", "topic:match-modes", "match-modes", "creature", "waves", "vein"]
// summary: >
//   ArenaCraft's firefight in numbers, for the server and the page alike: which stages come in which wave and with how much health, the lives, the pause and the
//   other numbers that may become room settings, each with its range, and the line of the vein that a level declares. Also: public/firefight.js, WAVES, NUMBERS,
//   HARD, along, lengthOf, checkNests, nests, vein, hunters only, first wave of a nest, lives of the team, shared lives.
// rationale: >
//   The waves get changed after people have played, so everything that is a number stands in one place.
// applies: >
//   balancing the firefight, giving a level nests and a vein, drawing the vein on the page, making one of the numbers a room setting
// seeded_questions:
//   - "How many creatures come in a wave of ArenaCraft's firefight?"
//   - "What does a level need for a firefight?"
//   - "Where are the firefight's lives and pause set?"
//   - "arenacraft firefight nests vein waves table"
// @scry.entry.end
// The match mode `firefight` in numbers; what happens in it is in ../mode-firefight.js. A level with `nests` and a `vein` can have one:
//   nests: [{ name, p: [x, y, z], wide, high, stages: ['larva', ...], from, hunts }]: where creatures come out. `p`: the floor in the middle of the opening, `wide` and `high`
//     how large that is in metres; `stages`: who comes out; `from`: the first wave it is open in (1 when left out); `hunts`: whoever comes out there hunts, and none goes to the vein.
//   vein: [[x, y, z], ...]: the line on the floor that the vein grows along, from a nest to what the defenders hold. They start near its end.
import { KINDS } from './creature-kinds.js';

// What of a wave's health each stage has. How many that makes is worked out from the stage's own health.
export const WAVES = [
  { larva: 1 },
  { larva: 0.5, small: 0.5 },
  { larva: 0.2, small: 0.8 },
  { larva: 0.1, small: 0.5, sprinter: 0.4 },
  { larva: 0.1, small: 0.3, sprinter: 0.2, crab: 0.4 },
  { larva: 0.3, small: 0.4, sprinter: 0.3 },
  { larva: 0.1, small: 0.2, sprinter: 0.7 },
  { larva: 0.1, small: 0.3, sprinter: 0.3, crab: 0.3 },
  { larva: 0.1, small: 0.1, sprinter: 0.4, crab: 0.4 },
];
export const LATE = ['crab']; // these come out at the end of their wave
export const HEALTH = [260, 530, 660, 790, 920, 1050, 1180, 1310, 1440]; // of each wave, for one person on normal
export const HARD = { newbie: 0.6, easy: 0.7, normal: 1, hard: 1.5, brutal: 2 }; // times that, by the bots' difficulty
export const MORE = 0.8, HELPER = 0.5; // each person after the first adds this much of it; a bot that helps counts as half a person

// What may become room settings: `normal` is what is played, and a value out of its range is not taken.
export const NUMBERS = {
  lives: { name: 'Lives to begin with', min: 0, max: 20, normal: 4 },
  each: { name: 'More lives for each person', min: 0, max: 10, normal: 2 },
  back: { name: 'Lives back for each person after a wave', min: 0, max: 5, normal: 1 },
  pause: { name: 'Seconds between waves', min: 5, max: 60, normal: 12 },
  health: { name: 'Health of the creatures, per cent', min: 25, max: 400, normal: 100 },
  fill: { name: 'Bots fill a team up to', min: 0, max: 8, normal: 4 },
};
export const numbers = (set) => Object.fromEntries(Object.entries(NUMBERS).map(([k, n]) => [k, Number.isFinite(set?.[k]) && set[k] >= n.min && set[k] <= n.max ? set[k] : n.normal]));

// The vein: how long it is at least, in metres; how many metres a second it shrinks between waves; from how near to its front a feeder feeds it.
export const FIRST = 6, SHRINK = 2, FEEDS = 8;
export const MOST = 24, ROOM = [5, 4]; // creatures alive at once: never more than MOST, and so many, and so many more for each person

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const lengthOf = (vein) => vein.slice(1).reduce((s, b, i) => s + flat(vein[i], b), 0);
// the place `m` metres along the vein's line
export function along(vein, m) {
  for (let i = 1; i < vein.length; i++) {
    const a = vein[i - 1], b = vein[i], l = flat(a, b); if (m <= l) { const t = Math.max(0, m) / l; return a.map((v, k) => v + (b[k] - v) * t); }
    m -= l;
  }
  return [...vein.at(-1)];
}

// Throws a readable reason if a level's nests or its vein would break the mode. Whether each stage gets from its nest to the vein is worked out in ../firefight-ways.js.
export function checkNests(l, kinds = KINDS) {
  if (l.nests === undefined && l.vein === undefined) return;
  const need = (ok, why) => { if (!ok) throw new Error(`level: ${why}`); }, vec = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite), { nests, vein } = l;
  need(Array.isArray(vein) && vein.length >= 2 && vein.length <= 60 && vein.every(vec) && vein.slice(1).every((b, i) => flat(vein[i], b) > 0.1), 'vein must be a line of 2 to 60 places');
  need(lengthOf(vein) >= 2 * FIRST, `vein must be at least ${2 * FIRST} m long`);
  need(Array.isArray(nests) && nests.length && nests.length <= 12, 'nests must be a list of 1 to 12');
  nests.forEach((n, i) => {
    need(n && typeof n.name === 'string' && n.name && vec(n.p), `nest ${i} needs a name and a place`);
    need(n.from === undefined || (Number.isInteger(n.from) && n.from >= 1 && n.from <= WAVES.length), `nest ${n.name}: from must be a wave, 1 to ${WAVES.length}`);
    need(n.hunts === undefined || typeof n.hunts === 'boolean', `nest ${n.name}: hunts must be true or left out`);
    need(Array.isArray(n.stages) && n.stages.length && n.stages.every((k) => Object.hasOwn(kinds, k)), `nest ${n.name} needs stages that exist`);
    for (const k of n.stages) { const { half, tall } = kinds[k].body; need(n.wide >= 2 * half && n.high >= (kinds[k].stoop ?? tall), `nest ${n.name}: a ${k} does not fit through an opening ${n.wide} m wide and ${n.high} m high`); }
  });
  need(nests.some((n) => !n.hunts && (n.from ?? 1) === 1), 'one nest must let out feeders from the first wave on');
  WAVES.forEach((w, i) => { for (const k of Object.keys(w)) need(nests.some((n) => n.stages.includes(k) && (n.from ?? 1) <= i + 1), `no nest lets out a ${k} in wave ${i + 1}`); });
}

// ---------- what the page says of it ----------
// gm: what view() of ../mode-firefight.js gives
export const foesLine = (gm, clockText) => (gm.rest ? `Wave ${gm.wave + 1} of ${gm.of} in ${clockText(gm.rest)}` : gm.wave ? `Wave ${gm.wave} of ${gm.of}  ·  ${gm.foes} left` : 'The creatures are coming');
export function teamLine(gm, mine) { // in words; lifeLine() in firefight-page.js draws it
  const wait = gm.down.includes(mine) ? 'You are out until the wave ends' : `${gm.lives ? gm.lives : 'No'} ${gm.lives === 1 ? 'life' : 'lives'} left for the team`;
  return `${wait}  ·  the vein has grown ${Math.floor(gm.front)} m`;
}
export const ending = ({ won, why }) => (won ? 'You held them off' : why === 'vein' ? 'The vein has reached your base' : 'Your team is out of lives');
// The mode is on the menu's list only on a level that has what it needs. An open page takes over new code with the list as it is, so it is looked at each time
export function offer(list, on) {
  const has = list.querySelector('[value=firefight]'); if (!!has === on) return; if (has) return has.parentNode.remove();
  const doc = list.ownerDocument, group = doc.createElement('optgroup'), option = doc.createElement('option'); group.label = 'Everyone together'; option.value = 'firefight'; option.textContent = 'Firefight'; group.append(option); list.append(group);
}
