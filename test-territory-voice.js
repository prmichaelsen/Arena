// @scry.entry
// id: code.arena-territory-voice-test~c4b4050a
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:territories", "territories", "topic:advance", "advance", "topic:announcer", "announcer"]
// summary: >
//   Plays Territories and Advance in the simulator and checks that a team that takes a circle is told "Territory captured", the team that held it "Territory lost", a team that held nothing and whoever watches nothing, and that several circles in one second give each line once at most. Also: test-territory-voice.js, neutral circle, pile-up, territoryCaller.
// applies: >
//   changing what is said when a circle is taken, a red test-territory-voice.js
// seeded_questions:
//   - "test for Territory captured and Territory lost"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MODE_LINES } from './public/announcer.js';
import { MODES, TEAMS } from './public/modes.js';
import { advanceNews } from './public/news.js';
import { lineFile } from './public/teams.js';
import { APART, CAPTURED, LOST, territoryCaller, territoryLine } from './public/territory-voice.js';
import { places } from './mode-places.js';
import * as A from './mode-advance.js';
import * as T from './mode-territories.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now; const DT = 1 / 60;
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], belts: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
// one on each team; heard: what each of them and someone who watches is told
function two(mode) {
  const heard = [[], [], []], st = { mode, bots: 0 }, cast = (m) => { if (m.t !== mode && m.t !== 'territory') return;
    for (const [i, side] of [0, 1, undefined].entries()) { const line = m.t === 'territory' ? territoryLine(m, side) : m.what === 'taken' ? advanceNews(m, { side, teams: TEAMS }).line : null; if (line) heard[i].push(line); } };
  const game = create(st, flat, { send() {}, cast }), all = ['X', 'Y'].map((n) => { const { id } = game.join(n, `key-${n}`); game.enter(id, false); return st.players[id]; }).sort((a, b) => a.team - b.team);
  const put = (p, at) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], ready: 0, cool: {}, dead: false, hp: 100 }), away = () => { put(all[0], [70, 0.01, 0]); put(all[1], [-70, 0.01, 0]); };
  const run = (s) => { for (let i = 0; i < s / DT; i++) { now += DT * 1000; game.tick(DT, now); } }; away(); run(0.1); assert.deepEqual(all.map((p) => p.team), [0, 1]);
  return { st, all, put, away, run, told() { const h = heard.map((x) => [...x]); heard.forEach((x) => { x.length = 0; }); return h; } };
}
{ // Territories
  const { all: [a, b], put, away, run, told } = two('territories'), z = places('sandbox', 'zones').map((s) => s.p), take = (p, at) => { away(); put(p, at); run(T.TAKE + 0.2); };
  take(a, z[0]); assert.deepEqual(told(), [[CAPTURED], [], []], 'a circle that was nobody\'s: the other team lost nothing');
  run(3); assert.deepEqual(told(), [[], [], []], 'told once'); put(b, z[0]); run(4); assert.deepEqual(told(), [[], [], []], 'fought over');
  take(b, z[0]); assert.deepEqual(told(), [[LOST], [CAPTURED], []]); take(a, z[0]); assert.deepEqual(told(), [[CAPTURED], [LOST], []]);
  away(); put(b, z[0]); run(T.TAKE - 0.5); away(); run(4); assert.deepEqual(told(), [[], [], []], 'begun and left');
}
{ // Advance: the same words, and where to go next
  const g = two('advance'), { st, all, put, away, run, told } = g, at = st.m.attack, z = places('sandbox', 'line').map((s) => s.p), want = (x, y) => { const h = [[], [], []]; h[at] = [x]; h[1 - at] = [y]; return h; };
  for (const [i, x, y] of [[0, `${CAPTURED}: on to B`, `${LOST}: fall back to B`], [1, `${CAPTURED}: on to C`, `${LOST}: fall back to C`], [2, CAPTURED, LOST]]) { away(); put(all[at], z[i]); run(A.TAKE + 0.2); assert.deepEqual(told(), want(x, y)); }
  const end = (on, side) => advanceNews({ what: 'end', on, attack: 0 }, { side, teams: TEAMS }).big; // comes together with the third circle and stands over its text
  assert.deepEqual([end(3, 0), end(3, 1), end(3), end(2, 0)], [`${CAPTURED}: 3 of 3. The teams swap`, `${LOST}: 3 of 3. The teams swap`, `${TEAMS[0].name} took 3 of 3. The teams swap`, `${TEAMS[0].name} took 2 of 3. The teams swap`]);
}
{ // several at once
  const play = (events) => { let t = 0, due = []; const out = [], call = territoryCaller({ now: () => t, after: (f, ms) => due.push([t + ms, f]), tell: (n) => { assert.equal(n.big, n.line); out.push([t, n.line]); } }), until = (to) => { for (;;) { due.sort((x, y) => x[0] - y[0]); if (!due.length || due[0][0] > to) break; const [at, f] = due.shift(); t = at; f(); } t = to; };
    for (const [at, line] of events) { until(at); call(line); } until(1e5); return out; };
  assert.deepEqual(play([[0, CAPTURED], [0, CAPTURED], [900, CAPTURED]]), [[0, CAPTURED]], 'three in one second'); assert.deepEqual(play([[0, null], [5, LOST]]), [[5, LOST]]);
  assert.deepEqual(play([[0, CAPTURED], [200, LOST], [300, LOST], [400, CAPTURED]]), [[0, CAPTURED], [APART, LOST]], 'one taken and one lost: both, one after the other');
  assert.deepEqual(play([[0, CAPTURED], [4000, CAPTURED]]), [[0, CAPTURED], [4000, CAPTURED]]);
  const all = play(Array.from({ length: 60 }, (_, i) => [i * 130, i % 3 ? LOST : CAPTURED])); for (let i = 1; i < all.length; i++) assert(all[i][0] - all[i - 1][0] >= APART, 'one over another'); assert(all.length > 3);
}
for (const mode of ['territories', 'advance']) for (const l of [CAPTURED, LOST]) { assert(MODES[mode] && MODE_LINES[mode].includes(l)); assert(fs.existsSync(new URL(`.${lineFile(l)}`, import.meta.url)), `no recording of "${l}"`); }
console.log('Territories and Advance: "Territory captured" to those who take a circle, "Territory lost" to those who held it, and no pile-up');
process.exit(0);
