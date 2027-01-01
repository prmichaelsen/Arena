// Bots do not linger in Vantage V3's sunken courts (3 m down) and pits (6 m down). Matches of bots only are played on a clock
// and luck of our own, so that every run is the same.
// `node test-pits.js` checks; `node test-pits.js --long` plays 4 matches of 10 minutes, prints the numbers and checks nothing.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';
import { graph, route } from './paths.js';

let now = 1e12, seed = 0;
Date.now = () => now;
Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60, trial = structuredClone(level);
for (const l of [trial, ...trial.levels]) l.rules = { ...l.rules, fragLimit: 1e9 };

// One match. A visit starts when a bot goes below the ground and ends when it is back up, or dead.
function play(from, minutes, skill = 'normal') {
  seed = from;
  const n = { secs: 0, court: 0, pit: 0, frags: 0, visits: [] }, stays = {}, ups = {};
  const st = { level: 'vantage3', skill };
  const game = create(st, trial, { send() {}, cast(m) { if (m.t === 'kill') n.frags++; } });
  for (let i = 0; i < minutes * 60 / DT; i++) {
    now += DT * 1000; game.tick(DT, now);
    for (const p of Object.values(st.players)) {
      const y = p.p[1], end = () => { if (stays[p.id]) { n.visits.push(stays[p.id]); delete stays[p.id]; } };
      if (p.dead) { end(); continue; }
      n.secs += DT;
      if (y < -4.6) n.pit += DT; else if (y < -1) n.court += DT;
      if (y > -0.3) { ups[p.id] = (ups[p.id] ?? 0) + DT; if (ups[p.id] > 0.5) end(); continue; }
      ups[p.id] = 0;
      if (y < -1 || stays[p.id]) { const s = stays[p.id] ??= { secs: 0 }; s.secs += DT; }
    }
  }
  n.visits.push(...Object.values(stays));
  return n;
}
function sum(ms) {
  const v = ms.flatMap((m) => m.visits.map((x) => x.secs)).sort((a, b) => a - b), t = (k) => ms.reduce((s, m) => s + m[k], 0), h = t('secs') / 3600, r = (x, n = 1) => +x.toFixed(n);
  return { botHours: r(h), below: r((t('court') + t('pit')) / t('secs') * 100), pit: r(t('pit') / t('secs') * 100), visits: r(v.length / h), mean: r(t('court') + t('pit') ? v.reduce((a, b) => a + b, 0) / v.length : 0), nine: r(v[Math.floor(v.length * 0.9)] ?? 0), longest: r(v.at(-1) ?? 0), frags: r(t('frags') / h) };
}
const say = (s) => `${s.below}% of their time below the ground, ${s.pit}% in the pits; ${s.visits} visits an hour each, ${s.mean} s on average, 9 in 10 under ${s.nine} s, the longest ${s.longest} s; ${s.frags} frags an hour each`;

if (process.argv.includes('--long')) {
  for (const skill of ['normal', 'hard']) console.log(skill, say(sum([7, 1007, 2007, 3007].map((from) => play(from, 10, skill)))));
  process.exit(0);
}

const st = { level: 'vantage3', bots: 1 }, game = create(st, trial, { send() {}, cast() {} }), here = trial.levels.find((l) => l.id === 'vantage3');
// every place to stand below the ground, a metre apart
const spots = [];
for (let x = -112; x <= 112; x++) for (let z = -132; z <= 132; z++) {
  const y = 0.5 - S.rayWorld([x, 0.5, z], [0, -1, 0]);
  if (y < -1 && !S.blocked([x, y + 0.02, z])) spots.push([x, y + 0.02, z]);
}
{ // a route leads out from all of them, and to and from everything bots go to
  const g = graph(here), n = g.nodes.length, back = g.links.map(() => []); g.links.forEach((l, i) => l.forEach((j) => back[j].push(i)));
  const reach = (links) => { const seen = new Set([0]), next = [0]; while (next.length) for (const j of links[next.pop()]) if (!seen.has(j)) { seen.add(j); next.push(j); } return seen; };
  for (const [links, what] of [[g.links, 'to'], [back, 'from']]) { const seen = reach(links); assert.deepEqual(g.nodes.filter((_, i) => !seen.has(i)), [], `no route leads ${what} these places`); }
  const none = spots.filter((p) => !route(g, p, [0, 8, 95]));
  assert(spots.length > 5500 && !none.length, `no route out from ${none.length} of ${spots.length} spots, such as ${none[0]}`);
  console.log(`a route leads out from each of the ${spots.length} spots in Vantage V3's courts and pits; ${n} points on the routes, all joined`);
}
{ // a bot put down there, with a place to go up on the walkways, is out soon
  seed = 3; for (let i = 0; i < 600; i++) { now += DT * 1000; game.tick(DT, now); }
  const b = Object.values(st.players)[0], took = [];
  for (let i = 0; i < spots.length; i += 61) {
    // it falls in, as they do in a fight
    Object.assign(b, { p: [spots[i][0], spots[i][1] + 0.5, spots[i][2]], v: [0, 0, 0], ground: false, dead: false, hp: 100, has: {}, ammo: {}, ai: { next: 0 } });
    let t = 0; for (; t < 40 && b.p[1] < -0.3; t += DT) { now += DT * 1000; if (!(b.ai.goal?.[1] > 5)) { b.ai.goal = null; b.ai.next = 0; } b.ammo = {}; b.has = {}; game.tick(DT, now); }
    took.push([t, spots[i]]);
  }
  took.sort((a, b) => a[0] - b[0]);
  const [worst, at] = took.at(-1), mean = took.reduce((s, x) => s + x[0], 0) / took.length;
  console.log(`a bot put in ${took.length} of them is out after ${mean.toFixed(1)} s on average, ${worst.toFixed(1)} s at most (from ${at.map((x) => +x.toFixed(1))})`);
  assert(worst < 8, 'it takes too long to get out');
}
{ // and in a match they spend little time there
  const s = sum([7, 1007].map((from) => play(from, 4)));
  console.log(`bots on Vantage V3: ${say(s)}`);
  assert(s.below < 6 && s.longest < 15, 'bots linger in the pits');
}
