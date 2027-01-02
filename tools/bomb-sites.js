// @scry.entry
// id: code.arena-bomb-sites-tool~d66afc19
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:bomb-mode", "bomb-mode", "topic:level-design", "level-design", "topic:bots", "bots"]
// summary: >
//   Measures the Bomb's sites A and B on ArenaCraft's levels: where the attackers start, how far it is from there to each site on foot and in a bot's
//   seconds, how far the defenders have it, and what kind of place each is. `find` lists pairs of places on a level that are equally far from the
//   attackers and of different kinds; `play` lets bots play and counts the bombs planted at A and at B. Also: bomb-sites.js, ways(), kindOf(),
//   pairs(), bomb site placement, equal distance, asymmetric sites, plant rate, bot plants, how often do bots plant.
// rationale: >
//   Until 2027-01-02 most levels had two matching places for A and B, and on Vantage one was twice as far from the attackers as the other.
// applies: >
//   placing the Bomb's sites on a new level, moving a site, moving a start, asking whether bots plant on a level
// seeded_questions:
//   - "How do I choose the Bomb's sites for a new ArenaCraft level?"
//   - "How far are the Bomb's sites from the attackers' start?"
//   - "arena bomb sites equal distance tool"
//   - "How often do bots plant the bomb on each level?"
// @scry.entry.end
// node tools/bomb-sites.js [level ...]                      the sites of now, measured
// node tools/bomb-sites.js find <level> [how many]          pairs that would do, the best first. Look at them in the game before you take one
// node tools/bomb-sites.js play <level,level|all> [seconds] [matches] [bots]
import * as S from '../public/shared.js';
import { places } from '../mode-places.js';
import { ringPoints } from '../hill-places.js';
import { opening } from '../mode-bomb.js';
import { inside } from '../mode-hill.js';
import { graph, route, wade, walkable } from '../paths.js';
import { create } from '../sim.js';
import level from '../level.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), sum = (l) => l.reduce((a, b) => a + b, 0);
export const ways = (l) => graph(l.ways ? l : { ...l, ways: [], free: true, also: ringPoints(l.id) }); // the same one the bots get (sim.js)
// metres from s to p the way people go, jump pads straight from end to end, or Infinity. Bots give a narrow gap a wider berth (`tight`)
export function onFoot(g, s, p) {
  const from = [s[0], s[1] + 0.05, s[2]], way = route({ ...g, tight: new Set() }, from, p); if (!way) return Infinity;
  return sum(way.map((q, i) => Math.hypot(...q.map((v, k) => v - (i ? way[i - 1] : from)[k]))));
}
// seconds somebody needs who runs that way without a stop: round every jump pad that is not on it, and with a jump over each gap. Infinity when this does not
// get there, as where a gap asks for more skill than that
export function asPerson(g, s, z) {
  const from = [s[0], s[1] + 0.05, s[2]], way = route({ ...g, tight: new Set() }, from, z.p); if (!way) return Infinity;
  const padAt = (q) => S.pads.find((p) => flat(p.p, q) < 0.1 && Math.abs(p.p[1] - q[1]) < 0.5), used = way.filter((q, i) => padAt(q) && way[i + 1] && flat(q, way[i + 1]) > 6 && !walkable(q, way[i + 1])), all = [...S.pads];
  S.pads.splice(0, S.pads.length, ...all.filter((p) => used.some((q) => padAt(q) === p)));
  try {
    const e = { p: [...from], v: [0, 0, 0], ground: false }; let i = 0, flying = false, was = [...from];
    for (let t = 0; t < 60 * 120; t++) {
      if (inside(e, z)) return t / 120; if (e.p[1] < Math.max(S.LOST, S.bounds.min[1] - 20)) return Infinity;
      let q = way[i]; const pad = used.includes(q);
      if (pad && e.v[1] > S.JUMP * 1.02) { flying = true; q = way[++i]; } else if (flying && e.ground) flying = false;
      while (!pad && !flying && i < way.length - 1 && flat(q, e.p) < 1.3 && Math.abs(q[1] - e.p[1]) < 2) q = way[++i];
      const yaw = Math.atan2(e.p[0] - q[0], e.p[2] - q[2]), ahead = S.dir(yaw, 0), low = (d) => S.rayWorld([e.p[0] + ahead[0] * d, e.p[1] + 0.6, e.p[2] + ahead[2] * d], [0, -1, 0]) > 5; let jump = false;
      if (e.ground && !flying) { jump = flat(q, e.p) > 2 && low(0.5) && !low(-0.5); if (t % 40 === 39) { jump ||= flat(e.p, was) < 1; was = [...e.p]; } }
      S.move(e, { f: flying ? 0 : 1, s: 0, jump, yaw }, 1 / 120);
    }
    return Infinity;
  } finally { S.pads.splice(0, S.pads.length, ...all); }
}
// what kind of place it is: its height, metres to a roof (0 for none), and how far one sees to the sides, on average and 60 m at most
export function kindOf([x, y, z]) {
  const eye = [x, y + 1.6, z], up = S.rayWorld(eye, [0, 1, 0]), far = Array.from({ length: 24 }, (_, k) => Math.min(60, S.rayWorld(eye, [Math.sin(k * Math.PI / 12), 0, Math.cos(k * Math.PI / 12)])));
  return { high: y, roof: up < 60 ? up + 1.6 : 0, open: sum(far) / 24 };
}
const LOW = 6; // metres: a roof this low is one; a hall's, high above, is not
// how unlike two places are, about 0 to 3: one above the other, one under a roof, one open and the other closed in
export const unlike = (a, b) => Math.min(1.2, Math.abs(a.high - b.high) / 5) + ((a.roof && a.roof < LOW) !== (b.roof && b.roof < LOW) ? 0.6 : 0) + Math.min(1.2, Math.abs(a.open - b.open) / 20);
// metres from one place to the other's mirror image, on a level mirrored either way or turned half round: small for a matching pair
export const mirrored = (a, b) => Math.min(...[[-1, 1], [1, -1], [-1, -1]].map(([x, z]) => Math.hypot(a[0] * x - b[0], a[2] * z - b[2], (a[1] - b[1]) * 3)));
// where defenders start when no enemy is near: closest to the middle between the sites (spawn() in sim.js)
export const defence = (sites) => { const mid = [0, 1, 2].map((k) => sum(sites.map((z) => z.p[k])) / sites.length); return S.spawns.reduce((a, b) => (flat(b, mid) < flat(a, mid) ? b : a)).slice(0, 3); };
// leaves the level set
export function measure(l, sites) {
  S.setLevel(l); S.setCrates(0); sites ??= places(l.id, 'sites'); const g = ways(l), start = opening(sites), guard = defence(sites);
  return { sites, start, guard, attack: sites.map((z) => onFoot(g, start, z.p)), defend: sites.map((z) => onFoot(g, guard, z.p)), kinds: sites.map((z) => kindOf(z.p)), runs: sites.map((z) => asPerson(g, start, z)) };
}

// seconds a bot with the bomb needs from the start to each site, with nobody in its way: the middle one of five tries
export function carried(id) {
  const clock = Date.now, luck = Math.random; let now = 1e12, seed = 1; Date.now = () => now; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  try {
    const st = { level: id, mode: 'bomb', bots: 2, botsHere: 2, skill: 'hard' }, game = create(st, level, { send() {}, cast() {} }), tick = () => game.tick(1 / 60, now += 1000 / 60); for (let i = 0; i < 90; i++) tick();
    const sites = places(id, 'sites'), s = opening(sites);
    return sites.slice(0, 2).map((z, i) => [3, 5, 7, 11, 13].map((luckOf) => {
      seed = luckOf; const [b, other] = Object.values(st.players).filter((p) => p.team !== undefined).sort((a, c) => (c.team === st.m.attack) - (a.team === st.m.attack)); Object.assign(other, { dead: true, respawn: Infinity });
      Object.assign(b, { p: [s[0], s[1] + 0.05, s[2]], v: [0, 0, 0], dead: false, hp: 100, has: {}, ai: {}, hist: [], dash: null, shoved: null, yaw: 0, epoch: b.epoch + 1 });
      for (let t = 0; t < 60 * 60; t++) { Object.assign(st.m, { by: b.id, plan: i, planted: -1, work: 0, rest: 0, until: now + 1e6, ends: now + 1e7 }); tick(); if (b.dead) return Infinity; if (inside(b, z)) return t / 60; }
      return Infinity;
    }).sort((a, b) => a - b)[2]);
  } finally { Date.now = clock; Math.random = luck; }
}

// bots only: how many rounds there were, bombs planted at each site, and what came of them
export function play(id, secs = 600, matches = 2, bots = 6) {
  const clock = Date.now, luck = Math.random, n = { rounds: 0, planted: [0, 0, 0], boom: 0, safe: 0, held: 0 }; let now = 1e12, seed = 1; Date.now = () => now;
  Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
  try {
    for (let k = 1; k <= matches; k++) {
      seed = k * 7919; const game = create({ level: id, mode: 'bomb', skill: 'normal', bots, botsHere: bots }, level, { send() {}, cast(m) { if (m.t !== 'bomb') return; if (m.what === 'round') n.rounds++; else if (m.what === 'planted') n.planted[m.site]++; else if (m.what in n) n[m.what]++; } });
      for (let i = 0; i < secs * 60; i++) game.tick(1 / 60, now += 1000 / 60);
    }
  } finally { Date.now = clock; Math.random = luck; }
  return n;
}

// pairs on a level that are equally far from where the attackers would start and unlike each other, the best first
export function pairs(l) {
  S.setLevel(l); S.setCrates(0); const g = ways(l), r = places(l.id, 'sites')[0].r, size = Math.hypot(S.bounds.max[0] - S.bounds.min[0], S.bounds.max[2] - S.bounds.min[2]), N = g.nodes.length;
  const near = (p) => g.nodes.reduce((b, q, i) => { const d = flat(p, q) + 3 * Math.abs(p[1] - q[1]); return d < b[0] ? [d, i] : b; }, [Infinity, -1])[1];
  const from = S.spawns.map((s) => { // metres from each start to every point of the bots' graph
    const d = new Array(N).fill(Infinity), open = new Set([near(s)]); d[near(s)] = 0;
    while (open.size) { let a = -1; for (const i of open) if (a < 0 || d[i] < d[a]) a = i; open.delete(a); for (const j of g.links[a]) { const c = d[a] + Math.hypot(...g.nodes[j].map((v, k) => v - g.nodes[a][k])) * wade(g, a, j) / (g.inside.has(a) || g.inside.has(j) ? S.LOW_SPEED : 1); if (c < d[j] - 1e-9) { d[j] = c; open.add(j); } } }
    return d;
  });
  const floor = (x, y, z) => y + 1.5 - S.rayWorld([x, y + 1.5, z], [0, -1, 0]);
  const room = (p) => { let ok = 0; for (const k of [r / 2, r]) for (let i = 0; i < 12; i++) { const x = p[0] + Math.sin(i * Math.PI / 6) * k, z = p[2] + Math.cos(i * Math.PI / 6) * k, y = floor(x, p[1], z); if (Math.abs(y - p[1]) < (S.ground ? 1.8 : 0.8) && !S.blocked([x, y + 0.05, z])) ok++; } return ok / 24; }; // as test-modes.js asks
  const all = []; // places with room for the circle: at each point, or 3 m to a side of it
  g.nodes.forEach((n, i) => {
    if (from.filter((d) => d[i] < Infinity).length < from.length * 0.7) return; let best = null;
    for (const [a, b] of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) { const p = [n[0] + a, floor(n[0] + a, n[1], n[2] + b), n[2] + b]; if (Math.abs(p[1] - n[1]) > 1.5 || S.blocked([p[0], p[1] + 0.05, p[2]]) || S.beltAt(p) || S.wet(p) || ((a || b) && !walkable([n[0], n[1] + 0.05, n[2]], p))) continue; const k = room(p); if (k >= 0.8 && !(best?.k >= k)) best = { p, k }; }
    if (best && !all.some((o) => flat(o.p, best.p) < 4 && Math.abs(o.p[1] - best.p[1]) < 2)) all.push({ p: best.p.map((v) => Math.round(v * 10) / 10), i, kind: kindOf(best.p) });
  });
  const out = [], index = new Map(S.spawns.map((s, i) => [String(s.slice(0, 3)), i]));
  for (const [n, a] of all.entries()) for (const b of all.slice(n + 1)) {
    const apart = flat(a.p, b.p); if (apart < size * 0.16 || mirrored(a.p, b.p) < size * 0.08) continue;
    const s = opening([a, b]), da = from[index.get(String(s))][a.i], db = from[index.get(String(s))][b.i], far = Math.max(da, db); if (!(far < Infinity) || Math.abs(da - db) > far * 0.06) continue;
    const t = defence([a, b]), ga = from[index.get(String(t))][a.i], gb = from[index.get(String(t))][b.i]; if (!(Math.max(ga, gb) < Math.min(da, db) * 0.85)) continue; // the defenders are there first
    const turn = Math.abs(((Math.atan2(a.p[0] - s[0], a.p[2] - s[2]) - Math.atan2(b.p[0] - s[0], b.p[2] - s[2]) + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) * 180 / Math.PI; // how far apart the two ways set out
    out.push({ a, b, s, t, da, db, ga, gb, turn, good: unlike(a.kind, b.kind) + Math.min(turn, 70) / 78 - Math.abs(ga - gb) / Math.max(ga, gb) * 0.7 - Math.abs(da - db) / far * 4 });
  }
  const got = []; for (const o of out.sort((p, q) => q.good - p.good)) if (!got.some((h) => flat(h.a.p, o.a.p) + flat(h.b.p, o.b.p) < size * 0.08)) got.push(o); return got;
}

if (process.argv[1]?.endsWith('tools/bomb-sites.js')) {
  const levels = S.allLevels(level).filter((l) => !l.hidden), args = process.argv.slice(2), m = (x) => String(Math.round(x)), at = (p) => `[${p.map((v) => Math.round(v * 10) / 10).join(', ')}]`, kind = (k) => `${m(k.high)} m up, ${k.roof ? `roof ${m(k.roof)} m` : 'no roof'}, sees ${m(k.open)} m`;
  if (args[0] === 'find') for (const o of pairs(levels.find((l) => l.id === args[1])).slice(0, +(args[2] ?? 20))) console.log(`${o.good.toFixed(1)}  ${at(o.a.p)} ${kind(o.a.kind)}  |  ${at(o.b.p)} ${kind(o.b.kind)}  |  attackers ${at(o.s)} ${m(o.da)} and ${m(o.db)} m, ${m(o.turn)} degrees apart, defenders ${m(o.ga)} and ${m(o.gb)} m`);
  else if (args[0] === 'play') for (const l of levels) { if (args[1] !== 'all' && !args[1].split(',').includes(l.id)) continue; const n = play(l.id, ...args.slice(2).map(Number)); console.log(`${l.id.padEnd(9)} rounds ${n.rounds}, planted at A ${n.planted[0]}, at B ${n.planted[1]}, went off ${n.boom}, defused ${n.safe}, none planted ${n.held}`); }
  else for (const l of levels) { if (args.length && !args.includes(l.id)) continue; const w = measure(l), t = carried(l.id); console.log(`${l.id.padEnd(9)} attackers start at ${at(w.start)}, defenders by ${at(w.guard)}`); w.sites.forEach((z, i) => console.log(`  ${'AB'[i]} ${at(z.p).padEnd(20)} ${m(w.attack[i])} m on foot, ${w.runs[i].toFixed(1)} s at a run, a bot ${t[i]?.toFixed(1)} s; defenders ${m(w.defend[i])} m  (${kind(w.kinds[i])})`)); }
}
