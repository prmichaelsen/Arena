// @scry.entry
// id: code.arena-test-shrine-hull~9c913e4f
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:collision", "collision", "topic:testing", "testing", "mirewood", "shrine", "hull"]
// summary: >
//   Test that the hull under the shrine in the middle of ArenaCraft's Mirewood stops people, bots and shots where it is drawn, and that nothing else that is drawn there can be
//   walked into. `node test-shrine-hull.js list <level>` names such places on any level. Also: walk through structure, missing collision, drawn but not solid, drawnOnly, Gulch.
// rationale: >
//   People walked through it for two days, because the picture of a floor has more to it than its box.
// applies: >
//   changing Mirewood's shrine, changing the hull in shapes.js, looking for things on a level that people can walk through
// seeded_questions:
//   - "How do I find pieces of an ArenaCraft level that are drawn but not solid?"
//   - "test shrine hull collision mirewood"
// @scry.entry.end
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import * as sim from './sim.js';
import { graph, route } from './paths.js';
import { build } from './public/shapes.js';
import * as H from './public/hull-plan.js';

const levels = S.allLevels(level), DT = 1 / 125, show = (p) => p.map((v) => v.toFixed(1)).join(' ');
// Points of the level's drawn boxes that somebody standing on a floor can have in their body, and that are more than `slack` from anything solid
function drawnOnly(l, slack) {
  S.setLevel(l); const near = (p) => S.around(p, 1), out = [];
  const apart = (p) => Math.min(9, ...near(p).map((b) => Math.hypot(...p.map((v, i) => Math.max(b.min[i] - v, v - b.max[i], 0)))));
  for (const { geo } of build(l.boxes, l.scenery ?? [], 0, false).parts) {
    const a = geo.attributes.position.array;
    for (let i = 0; i < a.length; i += 9) {
      const [p, q, r] = [0, 3, 6].map((k) => [...a.slice(i + k, i + k + 3)]), n = Math.min(80, Math.ceil(Math.max(...[[p, q], [q, r], [r, p]].map(([u, v]) => Math.hypot(...u.map((x, k) => x - v[k])))) / 0.4));
      for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
        const at = p.map((x, k) => x + (q[k] - x) * u / n + (r[k] - x) * v / n), ground = S.ground ? S.ground.height(at[0], at[2]) : -Infinity;
        const floor = Math.max(ground, ...near(at).filter((b) => at[0] > b.min[0] && at[0] < b.max[0] && at[2] > b.min[2] && at[2] < b.max[2] && b.max[1] <= at[1] + 0.01).map((b) => b.max[1]));
        if (at[1] > ground + 0.25 && at[1] - floor < S.HEIGHT && apart(at) > slack) out.push(at);
      }
    }
  }
  return out;
}
if (process.argv[2] === 'list') {
  for (const l of levels.filter((x) => !process.argv[3] || x.id === process.argv[3])) { const squares = new Map(); for (const p of drawnOnly(l, 0.3)) { const k = p.map((v) => Math.round(v / 6) * 6).join(' '); squares.set(k, (squares.get(k) ?? 0) + 1); } console.log(l.id, squares.size ? [...squares].map(([k, n]) => `${k} (${n})`).join(', ') : 'nothing'); }
  process.exit();
}

const l = levels.find((x) => x.id === 'mirewood'), open = drawnOnly(l, 0.25);
assert.equal(open.length, 0, `drawn, but not solid, at ${open.slice(0, 5).map(show)}`);
const roof = l.boxes.find((b) => b.min[1] === 4.4 && b.max[1] === 5.2 && b.max[0] - b.min[0] === 16), stages = H.stages(roof), hull = l.boxes.filter((b) => b.slim && b.min[0] >= -8 && b.max[0] <= 8 && b.max[1] <= 4.4);
// how far inside the drawn hull a place is, without its ribs; less than 0 outside
const within = ([x, y, z]) => { const down = roof.min[1] - y; if (down < 0) return -9; const k = Math.max(1, stages.findIndex((s) => s[0] <= down)), [a, b] = [stages[k - 1], stages[k]], t = (a[0] - down) / (a[0] - b[0]), side = 8 - a[1] - (b[1] - a[1]) * t, cut = a[2] + (b[2] - a[2]) * t, [u, v] = [Math.abs(x), Math.abs(z)]; return Math.min(side - u, side - v, (2 * side - cut - u - v) / Math.SQRT2); };
const rib = ([x, y, z]) => { const [grip, foot] = H.ribLine(roof), down = roof.min[1] - y; if (down > foot[1] + 0.2) return false; const past = grip[0] + (foot[0] - grip[0]) * Math.max(0, down - grip[1]) / (foot[1] - grip[1]), t = H.ribHalf(16) + 0.05; return [[x, z], [z, x]].some(([u, v]) => Math.abs(u) < 8 + past + 0.35 && H.ribsAlong(16).some((s) => Math.abs(v - s) < t)); };
assert(hull.length > 40);
for (const b of hull) for (const x of [b.min[0], b.max[0]]) for (const z of [b.min[2], b.max[2]]) { const p = [x, (b.min[1] + b.max[1]) / 2, z]; assert(within(p) > -0.3 || rib(p), `something unseen stops people at ${show(p)}`); }

// ---------- people ----------
const person = (x, z) => ({ p: [x, S.ground.height(x, z) + 0.05, z], v: [0, 0, 0], ground: true });
const onStairs = ([x, , z]) => x > 7.5 && z > -7.5 && z < -1.5 || x < -7.5 && z > 1.5 && z < 7.5;
let tries = 0, deep = -9; const inside = (e) => Math.max(...[0.3, 0.9, 1.5].filter((y) => y < S.tall(e)).map((y) => within([e.p[0], e.p[1] + y, e.p[2]])));
for (let a = 0; a < 72; a++) for (const aside of [-4, -2, 0, 2, 4]) for (const how of ['run', 'jump', 'hop', 'crouch', 'fast']) { // straight at it and past its middle, from all round
  const c = Math.cos(a * Math.PI / 36), s = Math.sin(a * Math.PI / 36), x = 13 * c - aside * s, z = 13 * s + aside * c; if (S.blocked([x, 1.25, z])) continue;
  const e = person(x, z), yaw = Math.atan2(c, s); let stairs = false; if (how === 'fast') e.swift = true; tries++;
  for (let i = 0; i < 250; i++) { S.move(e, { f: 1, s: 0, yaw, jump: how === 'hop' || (how === 'jump' && i === 50), crouch: how === 'crouch' }, DT); deep = Math.max(deep, inside(e)); stairs ||= onStairs(e.p); assert(e.p[1] > S.ground.height(e.p[0], e.p[2]) - 0.01 && !S.blocked(e.p, S.tall(e)), `inside something at ${show(e.p)}`); }
  assert(e.p[1] < 5 || stairs, `up on the floor from ${show([x, 1.2, z])} without the stairs`);
}
assert(deep < 0.1, `somebody got ${deep.toFixed(2)} m into it`);
{ // wandering about right beside it and under its edge, nobody gets caught
  let seed = 11; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647; let stuck = 0;
  for (let n = 0; n < 150; n++) {
    const a = rnd() * 6.283, e = person(Math.cos(a) * 10.5, Math.sin(a) * 10.5); if (S.blocked(e.p)) continue; let yaw = 0;
    for (let i = 0; i < 1000; i++) { if (i % 60 === 0) yaw = Math.atan2(e.p[0], e.p[2]) + (rnd() - 0.5) * 2; S.move(e, { f: 1, s: 0, yaw, jump: rnd() < 0.05, crouch: n % 3 === 0 && i % 300 < 150 }, DT); }
    const ways = Array.from({ length: 16 }, (_, k) => { const q = { ...structuredClone(e) }; for (let i = 0; i < 250; i++) S.move(q, { f: 1, s: 0, yaw: k * Math.PI / 8, jump: false }, DT); return Math.hypot(q.p[0] - e.p[0], q.p[2] - e.p[2]); });
    if (ways.filter((d) => d > 2).length < 5) { stuck++; console.log('caught at', show(e.p), ways.map((d) => d.toFixed(0)).join(' ')); }
  }
  assert.equal(stuck, 0, 'people are caught under it');
}

// ---------- shots: across the shrine from one side to the other, with the game's own guns, and the same with the hull taken out ----------
function across(lv) {
  const real = Date.now; let now = 1e12; Date.now = () => now; const heard = [], st = { level: 'mirewood', bots: 0 }, g = sim.create(st, lv, { send() {}, cast: (m) => heard.push(m.t) });
  const join = (name) => { const { id } = g.join(name, `${name}-0123456789abcdef`); g.enter(id, false); return st.players[id]; }, me = join('Shooter'), foe = join('Target'), hits = new Set(), FAR = 9.5;
  for (const gun of Object.keys(S.WEAPONS).filter((k) => ['beam', 'rocket'].includes(S.WEAPONS[k].kind))) for (const x of [-2, 0, 2]) { // both stand and look at each other, and the one in the north fires
    for (const [p, z] of [[me, -FAR], [foe, FAR]]) Object.assign(p, { p: [x, S.ground.height(x, z) + 0.01, z], v: [0, 0, 0], yaw: z < 0 ? Math.PI : 0, hp: 100, dead: false, hist: [] });
    Object.assign(me, { ready: 0, cool: {}, bars: {} }); if (S.WEAPONS[gun].ammo) me.ammo[gun] = 9;
    const run = (n) => { for (let i = 0; i < n; i++) { now += 16; g.tick(0.016, now); } }; run(5); heard.length = 0; g.message(me.id, { t: 'fire', w: gun, d: [0, 0, 1] }); run(120);
    assert(heard.length, `${gun} did not fire`); if (foe.hp < 100) hits.add(gun);
  }
  Date.now = real; return [...hits];
}
{
  const gone = structuredClone(level), m = gone.levels.find((x) => x.id === 'mirewood'); m.boxes = m.boxes.filter((b) => !(b.slim && b.min[0] >= -8 && b.max[0] <= 8 && b.max[1] <= 4.4)); assert.equal(m.boxes.length, l.boxes.length - hull.length);
  const before = across(gone), after = across(level); assert(before.length > 5, `only ${before} hit without it`); assert.deepEqual(after, [], 'shots go through it');
  console.log(`${hull.length} boxes. Without them ${before.length} guns hit somebody on the other side of the shrine (${before.join(', ')}), with them none`);
}

// ---------- bots: none gets into it, and they still fetch the gun that lay there ----------
{
  S.setLevel(l); const gun = l.items.find((i) => i.gun === 'pulse'), net = graph(l); assert(within([gun.p[0], gun.p[1] + 0.6, gun.p[2]]) < -1 && !S.blocked([gun.p[0], gun.p[1] + 0.05, gun.p[2]]));
  for (const s of l.spawns) assert(route(net, s, gun.p), `no way from ${s} to the gun`);
  const real = Date.now, luck = Math.random; let now = 1e12, seed = 9, got = 0, worst = -9, close = 0; Date.now = () => now; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const many = structuredClone(level); many.rules.fragLimit = 1e6; const st = { level: 'mirewood', bots: 8 }, at = l.items.indexOf(gun), g = sim.create(st, many, { send() {}, cast: (m) => { if (m.t === 'item' && m.i === at) got++; } }), still = new Map(); let longest = 0;
  for (let i = 0; i < 60 * 240; i++) { now += 1000 / 60; g.tick(1 / 60, now); for (const b of Object.values(st.players)) { if (b.dead || Math.hypot(b.p[0], b.p[2]) > 12 || b.p[1] > 4) { still.delete(b.id); continue; } close++; worst = Math.max(worst, inside(b)); const k = still.get(b.id); if (!k || Math.hypot(b.p[0] - k.p[0], b.p[2] - k.p[2]) > 1.5) still.set(b.id, { p: [...b.p], now }); else longest = Math.max(longest, now - k.now); } }
  Date.now = real; Math.random = luck; assert(worst < 0.1, `a bot got ${worst.toFixed(2)} m into it`); assert(got > 0, 'no bot fetched the gun'); assert(close > 600, 'no bot came near'); assert(longest < 6000, `a bot stood ${longest} ms beside it`);
  console.log(`${tries} runs at it, the closest ${(-deep * 100).toFixed(0)} cm off it; 8 bots for 4 minutes: ${(close / 60).toFixed(0)} s beside it, at most ${(longest / 1000).toFixed(1)} s in one place, the gun fetched ${got} times`);
}
console.log('shrine hull ok');
