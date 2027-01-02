// @scry.entry
// id: code.arena-lower-third-test~be6095f0
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:testing", "testing", "lower-third", "topic:bomb-mode", "bomb-mode"]
// summary: >
//   Checks the card in the lower third of ArenaCraft's screen by playing Bomb, Capture the Flag, Relic and King of the Hill in the simulator and asking, with every snapshot, what
//   each player would see: who carries something sees it until they drop, score or plant it or die, the plant and defuse bars are there from start to end and
//   only for whoever does it, both teams see what to do and the seconds to the explosion, whoever is alone in the hill sees that they control it, and nobody sees anything else at any other time. Also that on every size of
//   screen it is off the crosshair, the health and a phone's buttons. Also: test-lower-third.js, cardOf(), place(), carrier display, plant bar, countdown, You control the hill.
// applies: >
//   changing lower-third.js, changing the words of the Bomb mode, Capture the Flag, Relic or King of the Hill, changing what the server says of a bomb
// seeded_questions:
//   - "What checks the carrier display and the plant bar?"
//   - "test-lower-third.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DEFUSE, FUSE, PLANT } from './mode-bomb.js';
import { across, cardOf, CONTROL, GAP, place, SOON } from './public/lower-third.js';
import { MODES, TEAMS, plays } from './public/modes.js';
import { status } from './public/objective.js';
import { PLACES, SMALL, UPRIGHT } from './public/touch-sides.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60, starts = [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80], [80, 0, 0], [-80, 0, 0]], who = () => 'Somebody';
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], belts: [], vehicles: [], spawns: starts };
function match(mode, names, more) {
  const log = [], st = { mode, bots: 0, ...more }, game = create(st, flat, { send: (to, m) => log.push(m), cast: (m) => log.push(m) });
  const all = names.map((n) => { const { id } = game.join(n, `key-${n}`); game.enter(id, false); return st.players[id]; }); st.nextMode = { id: mode, at: now };
  const run = (ms, each) => { for (const to = now + ms; now < to - 0.01;) { now += DT * 1000; for (const p of all) p.ready = 0; game.tick(DT, now); each?.(); } }; run(500);
  const gm = () => log.findLast((m) => m.t === 's').gm, card = (p) => cardOf(mode, gm(), { mine: p.id, side: p.team, alive: !p.dead }), none = (...l) => { for (const p of l) assert.equal(card(p), null, `${mode}: ${p.name} sees ${JSON.stringify(card(p))}`); };
  return { st, game, log, all, run, gm, card, none, put: (p, at) => Object.assign(p, { p: [at[0], 0.01, at[2]], v: [0, 0, 0], hist: [] }), die: (p) => { p.p = [0, -500, 0]; }, off: (p, i) => Object.assign(p, { p: [-60 + i * 8, 0.01, -60], v: [0, 0, 0], hist: [] }) };
}
const said = (m, p, c) => assert(status(m.st.mode, m.gm(), who, p.id, p.team).toLowerCase().includes((c.text.split('. ')[0]).toLowerCase()), `the same words as under the score: ${c.text}`);

{ // Bomb
  const m = match('bomb', ['Ann', 'Ben', 'Cleo', 'Dan']), { st, all } = m, lies = () => { all.forEach(m.off); m.run(50); Object.assign(st.m, { by: 0, at: [20, 0, 20], left: now + 60000 }); m.run(50); }; lies(); // whoever started on it has it already
  const a = all.find((p) => p.team === st.m.attack), mate = all.find((p) => p !== a && p.team === a.team), [d, other] = all.filter((p) => p.team !== a.team), bomb = () => m.gm().marks.find((x) => x.k === 'bomb'), site = m.gm().marks.find((x) => x.name === 'A').p; assert.equal(m.card(other), null);
  m.none(...all); m.put(a, st.m.at); m.run(100); let c = m.card(a); assert.deepEqual([c.title, c.text, c.bar, c.secs, c.icon], ['You have the bomb', 'Plant it on A or B', undefined, undefined, 'bomb']); said(m, a, c); m.none(mate, d, other); // only whoever has it
  m.run(5000, () => assert(m.card(a), 'it stays for as long as they hold it'));
  m.die(a); m.run(100); assert(a.dead && !bomb().by); m.none(...all); m.run(4000); m.off(a, 0); m.run(100); m.none(...all); // dead: gone
  m.put(a, st.m.at); m.run(100); assert.equal(m.card(a).title, 'You have the bomb'); a.paused = true; m.run(100); m.none(a); a.paused = false; m.off(a, 0); m.run(100); // away from the game: they drop it
  // planting: full from start to end, and off when they leave
  m.put(a, st.m.at); m.run(100); m.put(a, site); let bars = []; const see = () => { const c = m.card(a); if (c?.bar !== undefined) { assert.equal(c.title, 'Planting'); bars.push(c.bar); } m.none(mate, d, other); };
  m.run(PLANT * 500, see); assert(bars[0] <= 3 && Math.abs(bars.at(-1) - 50) < 4, `half way: ${bars.at(-1)}`); m.off(a, 0); m.run(100); c = m.card(a); assert.equal(c.bar, undefined, 'the bar goes when they walk off'); assert.equal(c.title, 'You have the bomb');
  bars = []; m.put(a, site); m.run(PLANT * 1000 - 100, see); assert(bars[0] <= 3 && bars.at(-1) >= 95 && bars.every((b, i) => !i || b >= bars[i - 1])); m.run(200); assert(m.gm().planted);
  // planted: both teams, each its own words, dead or alive, until the end
  m.off(a, 0); m.run(50); const told = (p) => { const c = m.card(p); assert.equal(c.secs, Math.ceil(m.gm().round / 1000)); assert.equal(c.bar, undefined); return [c.title, c.text]; };
  for (const p of [a, mate]) assert.deepEqual(told(p), ['Keep them off the bomb', 'It explodes in']); for (const p of [d, other]) assert.deepEqual(told(p), ['Defuse the bomb', 'Stand by it. It explodes in']); said(m, d, m.card(d)); assert(m.card(d).secs >= 29);
  m.die(d); m.run(100); assert(d.dead); told(d); m.run(4000); m.off(d, 6);
  // defusing: the bar for whoever does it, the countdown stays
  m.put(d, st.m.at); bars = []; m.run(DEFUSE * 500, () => { const c = m.card(d); if (c.bar !== undefined) { bars.push(c.bar); assert.equal(c.title, 'Defusing'); assert.equal(c.tint, TEAMS[d.team].colour); assert(c.secs > 0); } told(other); told(a); });
  assert(bars[0] <= 3 && Math.abs(bars.at(-1) - 50) < 4, `${bars.at(-1)}`); m.off(d, 6); m.run(100); told(d); m.put(d, st.m.at); m.run(DEFUSE * 1000 + 150); assert(m.log.some((x) => x.what === 'defused')); m.none(...all); // and nothing between the rounds
  m.off(d, 6); m.run(12000, () => { if (!m.gm().round) m.none(...all); });
  { // the other team's turn: it goes off
    lies(); const b = all.find((p) => p.team === st.m.attack); assert.notEqual(b.team, a.team); m.put(b, st.m.at); m.run(100); m.put(b, site); m.run(PLANT * 1000 + 200); assert(m.gm().planted); m.off(b, 0); let last = 99, seen = new Set();
    for (let i = 0; i < FUSE / 16 && !st.m.rest; i++) { m.run(16); if (st.m.rest || !m.gm().round) break; for (const p of all) { const { secs } = m.card(p); assert(secs <= last && last - secs <= 1 || last === 99); seen.add(secs); } last = m.card(a).secs; }
    assert(seen.has(1) && seen.has(SOON) && seen.has(25)); m.run(100); assert(m.log.some((x) => x.what === 'boom')); m.none(...all.filter((p) => !p.dead));
  }
  assert.equal(cardOf('bomb', { ...m.gm(), round: 9000, planted: true }, { mine: 77, side: undefined, alive: true }), null, 'nobody without a team');
  console.log('Bomb: the carrier, the bar for planting and defusing from 0 to the end, both teams\' words and the seconds');
}
for (const flaghome of [1, 0]) { // Capture the Flag, with and without the need for your own flag
  const m = match('flag', ['Ann', 'Ben'], { dials: { flaghome } }), { st, all: [a, b] } = m, base = (t) => st.m.flags[t].p.slice(), ring = `Bring it home: your ${TEAMS[a.team].name.toLowerCase()} ring`; const theirs = base(b.team), ours = base(a.team); m.off(a, 0); m.off(b, 6); m.run(100); m.none(a, b);
  m.put(a, theirs); m.run(100); let c = m.card(a); assert.deepEqual([c.title, c.text, c.icon, c.tint], ['You have the enemy flag', ring, 'flag', TEAMS[b.team].colour]); said(m, a, c); m.none(b); m.off(a, 0); m.run(3000, () => assert(m.card(a)));
  m.put(b, ours); m.run(100); assert.equal(m.card(a).text, flaghome ? 'It counts once your own flag is home' : ring); said(m, a, m.card(a)); assert.equal(m.card(b).title, 'You have the enemy flag');
  m.die(b); m.run(100); m.none(b); m.run(31000); m.off(b, 6); assert(st.m.flags[a.team].home); m.put(a, ours); m.run(100); assert.equal(st.score[a.team], 1); m.none(a, b); // brought home
}
{ // Relic
  const m = match('relic', ['Ann', 'Ben']), { st, all: [a, b] } = m; m.off(a, 0); m.off(b, 6); m.run(100); m.none(a, b); m.put(a, st.m.p); m.run(100); const c = m.card(a);
  assert.deepEqual([c.title, c.text, c.icon], ['You have the relic', 'Stay alive', 'relic']); said(m, a, c); m.none(b); m.off(a, 0); m.run(3000, () => assert(m.card(a))); m.die(a); m.run(100); m.none(a, b);
}
{ // King of the Hill: only whoever is in it alone. Fought over, somebody else's or nobody's: no card, and the line under the score says which
  const m = match('hill', ['Ann', 'Ben']), { all: [a, b] } = m, hill = () => m.gm().marks[0], line = (p) => status('hill', m.gm(), who, p.id); m.off(a, 0); m.off(b, 6); m.run(100); m.none(a, b); assert.match(line(a), /^Nobody holds/);
  m.put(a, hill().p); m.run(100); const c = cardOf('hill', m.gm(), { mine: a.id, side: a.team, alive: true, colour: 0x00e5ff }); assert.deepEqual([c.title, c.icon, c.tint, c.solid], [CONTROL, 'zone', 0x00e5ff, true]); assert.equal(CONTROL, 'You control the hill'); assert.match(c.text, /^It moves in 0:\d\d$/);
  m.none(b); assert.match(line(b), /^Somebody holds the hill/); m.run(3000, () => { assert(m.card(a), 'for as long as they hold it'); m.none(b); });
  m.put(b, hill().p); m.run(100); m.none(a, b); assert.match(line(a), /^The hill is contested/); m.off(b, 6); m.run(100); assert(m.card(a)); // and back when the other one is gone
  m.off(a, 0); m.put(b, hill().p); m.run(100); m.none(a); assert(m.card(b)); m.die(b); m.run(100); m.none(a, b);
  m.put(a, hill().p); m.run(100); assert(m.card(a)); m.run(hill().left + 50); if (hill().by !== a.id) m.none(a); assert.equal(!!m.card(a), hill().by === a.id); // it has moved
}
for (const mode of Object.keys(MODES).filter((x) => !['bomb', 'flag', 'relic', 'hill'].includes(x) && plays(x, flat))) { const m = match(mode, ['Ann', 'Ben', 'Cleo']); m.run(3000, () => m.none(...m.all)); } // nothing new in any other mode
for (const gm of [null, undefined, {}]) assert.equal(cardOf('bomb', gm, { mine: 1, side: 0, alive: true }), null);
console.log('Capture the Flag, Relic and King of the Hill: for as long as it is held; nothing in any other mode');

{ // where it stands, on every screen, with the buttons of a phone at the left or the right
  const SCREENS = [['desktop', 1440, 900], ['ultrawide', 3440, 1440], ['portrait', 1080, 1920], ['laptop', 1280, 720], ['phone', 844, 390], ['phone upright', 390, 844], ['small phone upright', 320, 568], ['phone upright', 360, 640], ['phone upright', 375, 667], ['small phone', 667, 375], ['small phone', 568, 320], ['tablet', 1180, 820], ['tablet upright', 820, 1180]];
  const rect = (x, y, w, h) => ({ left: x, top: y, right: x + w, bottom: y + h }), hits = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;
  for (const [name, w, h] of SCREENS) for (const side of [1, -1]) for (const [cw, ch] of /phone|tablet/.test(name) ? [[310, 58], [290, 76]] : [[460, 74], [430, 104]]) {
    const touch = /phone|tablet/.test(name), all = w <= 600 && h > 400 ? { ...PLACES, ...UPRIGHT } : w > 500 && h < 380 ? SMALL : PLACES;
    const beside = touch ? [rect(16, 12, 48, 48), ...Object.entries(all).filter(([k]) => k !== 'ride').map(([, [x, y, s = 68]]) => rect(side < 0 ? x : w - x - s, h - y - s, s, s))] : [], dash = touch ? rect(w / 2 - 90, h - 50, 180, 40) : rect(w / 2 - 230, h - 114, 460, 94);
    const to = place(w, h, { below: [dash, rect(0, 0, 0, 0)], beside }), wide = Math.min(cw, to.right - to.left), left = across(w, wide, to), box = rect(left, Math.max(h / 2 + 22, to.low - ch), wide, ch), where = `${name}, buttons ${side}: ${Object.values(box).map(Math.round)}`;
    assert(box.left >= GAP && box.right <= w - GAP && box.bottom <= h, `off the screen, ${where}`); assert(box.top >= h / 2 + 20, `on the crosshair, ${where}`); assert(!hits(box, dash), `on the health, ${where}`);
    for (const b of beside) assert(!hits(box, b), `on a button at ${Object.values(b)}, ${where}`);
    if (!touch || w > 700) assert(Math.abs((box.left + box.right) / 2 - w / 2) < (touch ? 60 : 1), `not in the middle, ${where}`);
    assert((box.top + box.bottom) / 2 > h * (w < h && touch ? 0.55 : 0.62), `too high, ${where}`);
  }
}
{ const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), page = read('public/game.js'); assert.match(page, /holding\(over \|\| watching \? null : cardOf\(mode, gm, \{ mine: myId, side: people\.get\(myId\)\?\.side, alive, colour: people\.get\(myId\)\?\.c \}\)\)/); assert.match(read('public/index.html'), /#speed \{[^}]*min-height/, 'the health is as high while I am dead'); }
console.log('the card stands off the crosshair, the health and the buttons on 13 screens');
process.exit(0);
