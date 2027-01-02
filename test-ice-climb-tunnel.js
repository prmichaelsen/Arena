// @scry.entry
// id: code.arena-ice-climb-tunnel-test~be6f3ac0
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "ice-level", "crouch-tunnel", "topic:bots", "bots", "topic:testing", "testing"]
// summary: >
//   Checks the two crouch tunnels of ArenaCraft's ice level that climb to the bridges, and the small one in the Sandbox: their size and slope all along, that nobody stands up in
//   one, gets out of one on the way or gets in standing, that people and bots crawl them both ways, and that they lead where the plan says. Also: test-ice-climb-tunnel.js, slots,
//   bed, slope, gap, sealed tunnel, bots crouch up to the bridge.
// rationale: >
//   Tunnel 3's floor is no ground and no box but a rule of its own (slots.js), over the labyrinth: where that has a gap people fall 10 m.
// applies: >
//   changing ice-climb-tunnel.js, slots.js, the labyrinth's roof or the north ends of bridges 1 and 2
// seeded_questions:
//   - "How is it tested that nobody falls out of a climbing tunnel?"
//   - "test-ice-climb-tunnel.js"
// @scry.entry.end
// `node test-ice-climb-tunnel.js`, about a minute.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { graph, route } from './paths.js';
import { inCrawl } from './crawl.js';
import { inSlot } from './public/slots.js';
import { line as planned } from './ice-plan.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
S.checkLevel(level); const levels = S.allLevels(level), ice = levels.find((x) => x.id === 'ice'), sandbox = levels.find((x) => x.id === 'sandbox'), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const tunnels = [['crouch tunnel 3', ice, 2, 12], ['crouch tunnel 4', ice, 3, 12], ['the Sandbox\'s', sandbox, 1, 6]].map(([name, l, n, high]) => ({ name, l, crawl: l.crawls[n], high }));
for (const t of tunnels) {
  const { name, l, crawl, high } = t; S.setLevel(l); const [A, B] = [crawl[0], crawl.at(-1)], slot = l.slots.find((s) => flat(s.a, crawl[1]) < 0.1); assert(slot, `${name} has smooth walls`);
  const { a, b } = slot, long = flat(a, b), u = (b[0] - a[0]) / long, w = (b[2] - a[2]) / long, at = (d, side = 0, up = 0) => [a[0] + u * d + w * side, a[1] + (b[1] - a[1]) * d / long + up, a[2] + w * d - u * side];
  assert(Math.abs(B[1] - A[1] - high) < 0.1, `${name} climbs ${B[1] - A[1]} m`); const slope = Math.atan((b[1] - a[1]) / long) * 180 / Math.PI; assert(slope < 33, `${name} rises at ${slope} degrees`);
  for (const p of [A, B]) assert(!S.blocked([p[0], p[1] + 0.05, p[2]]), `no room to stand in front of ${name} at ${p}`);
  for (let d = 0.1; d < long; d += 0.1) { // its floor, its roof and its walls as shots and looks meet them, and room to crouch and not to stand for whoever is anywhere in it
    const eye = at(d, 0, 0.6), down = S.rayWorld(eye, [0, -1, 0]), up = S.rayWorld(eye, [0, 1, 0]); assert(Math.abs(down - 0.6) < 0.2 && Math.abs(up - 0.7) < 0.05, `${name}, ${d} m up: ${down} m down to the floor and ${up} m up to the roof`);
    for (const s of [-1, 1]) for (const h of [0.15, 0.6, 1.1]) { const far = S.rayWorld(at(d, 0, h), [w * s, 0, -u * s]); assert(Math.abs(far - 0.6) < 0.02, `${name}, ${d} m up: a wall is ${far} m from the middle`); }
    for (const side of [-0.19, 0, 0.19]) assert(!S.blocked(at(d, side, 0.03), S.LOW), `${name}, ${d} m up: something is in the way ${side} beside the middle, ${at(d, side)}`);
    for (const side of [-0.19, 0, 0.19]) assert(S.blocked(at(d, side, 0.03)), `${name}, ${d} m up: there is room to stand ${side} beside the middle`);
  }
  // through it with the game's own movement, at the page's pace and the server's, straight and leaning on either wall. Standing nobody gets through
  const walk = (from, to, lean, crouch, dt, jump = false) => { const e = { p: [...from], v: [0, 0, 0], ground: true }; let s = 0; while (flat(e.p, to) > 0.5 || Math.abs(e.p[1] - to[1]) > 0.3) { S.move(e, { f: 1, s: 0, jump, crouch, yaw: Math.atan2(e.p[0] - to[0], e.p[2] - to[2]) + (inCrawl(l.crawls, e.p) ? lean : 0) }, dt); if (!crouch && inSlot([slot], e.p)) return s; if ((s += dt) > (crouch ? 8 : 4)) return null; } return crouch ? s : null; };
  t.slowest = 0; for (const [from, to] of [[A, B], [B, A]]) for (const dt of [1 / 60, 1 / 125]) for (const lean of [-0.5, -0.2, 0, 0.2, 0.5]) { const s = walk(from, to, lean, true, dt); assert(s && s < (long + 4) / 9 + 0.8, `${s} s through ${name} from ${from}, leaning ${lean}`); t.slowest = Math.max(t.slowest, s); assert.equal(walk(from, to, lean, false, dt), null, 'they get in standing'); }
  // whatever somebody does in there, they come out by a mouth: turning, jumping, standing up, a push from a blast, a dash
  let tries = 0; for (let i = 0; i < 400; i++) {
    const d = 0.3 + Math.random() * (long - 0.6), e = { p: at(d, 0, 0.02), v: [0, 0, 0], ground: true, low: true }; let yaw = Math.random() * 7, turn = (Math.random() - 0.5) * 8, f = 1, last = d;
    if (i % 4 === 1) { e.v = [(Math.random() - 0.5) * 40, Math.random() * 20, (Math.random() - 0.5) * 40]; e.ground = false; } if (i % 4 === 2) S.dash(e, level.weapons.dash, S.dir(yaw, Math.random() - 0.5));
    for (let k = 0; k < 250; k++) {
      if (k % 30 === 0) { turn = (Math.random() - 0.5) * 8; f = Math.random() < 0.8 ? 1 : -1; } yaw += turn / 125; S.move(e, { f, s: 0, jump: Math.random() < 0.1, crouch: Math.random() < 0.7, yaw }, 1 / 125);
      const now = (e.p[0] - a[0]) * u + (e.p[2] - a[2]) * w, q = inSlot([slot], e.p); if (now < 0.2 || now > long - 0.2) break; // at a mouth
      assert(q && Math.abs(q.side) < 0.35, `${name}: somebody is ${q ? q.side : 'somewhere'} beside the middle at ${e.p}, and was ${last} m up it`); assert(e.p[1] > at(now)[1] - 0.15 && e.p[1] < at(now)[1] + 0.35, `${name}: somebody is at ${e.p}, where the floor is at ${at(now)[1]}`); assert(e.low, `${name}: somebody stands at ${e.p}`); last = now; tries++;
    }
  }
  assert(tries > 5000); t.long = flat(A, B) - 3; t.slope = slope;
}
for (const l of [ice, sandbox]) { // in none of the low tunnels, 1 and 2 among them, does a jump put anybody through the roof. In tunnel 1 it did, onto the top of the ice
  S.setLevel(l); for (const { a, b, ends } of l.slots) { if (!ends) continue; const long = flat(a, b); for (let i = 0; i < 300; i++) {
    const k = 0.05 + 0.9 * Math.random(), e = { p: a.map((v, j) => v + (b[j] - v) * k + (j === 1 ? 0.1 : 0)), v: [0, 0, 0], ground: true, low: true }; let yaw = Math.random() * 7;
    for (let n = 0; n < 250; n++) { yaw += 0.02; S.move(e, { f: 1, s: 0, jump: Math.random() < 0.1, crouch: true, yaw }, 1 / 125); const t = ((e.p[0] - a[0]) * (b[0] - a[0]) + (e.p[2] - a[2]) * (b[2] - a[2])) / long; if (t < 0.3 || t > long - 0.3) break; assert(e.p[1] < Math.max(a[1], b[1]) + 1, `${l.id}: jumping in the tunnel from ${a}, ${long} m long, somebody got to ${e.p}`); }
  } }
}
S.setLevel(ice); const g = graph(ice), rise = ice.crawls.slice(2), through = (p, q, c) => route(g, p, q).some((n) => inCrawl([c], n)), on = (x, z, y = S.ground.height(x, z)) => [x, y + 0.02, z];
{ // where they lead, and that bots choose them: between the canyon's bend and the bridge over it
  const [, a3, b3] = planned('crouch tunnel 3'), [, a4, b4] = planned('crouch tunnel 4'); assert(Math.hypot(a3[0] - 4, a3[1] - 48) < 0.5 && Math.hypot(a4[0] - 4, a4[1] + 60) < 1.2, 'they begin where the originator said'); assert(Math.abs(b3[0] + 18) < 5 && Math.abs(b4[0] + 14) < 6, 'and end beside the bridges');
  const south = [5, 0.02, 56], two = [-18, 12.02, 38], north = on(6, -54), one = [-14, 12.02, -74];
  assert(through(south, two, rise[0]) && through(two, south, rise[0]), 'bots go round tunnel 3'); assert(through(north, one, rise[1]) && through(one, north, rise[1]), 'bots go round tunnel 4');
}
{ // and they get through: put down in front of either mouth, from places all round it, also with somebody to fight
  const st = { level: 'ice', bots: 1 }, sim = create(st, level, { cast() {}, send() {} }), tick = () => { now += 1000 / 60; sim.tick(1 / 60, now); }; while (!Object.values(st.players).some((p) => p.bot && p.ai)) tick();
  const bot = Object.values(st.players).find((p) => p.bot); let n = 0, worst = 0;
  for (const c of rise) for (const [from, to] of [[c[0], c.at(-1)], [c.at(-1), c[0]]]) { const o = from === c[0] ? c[1] : c.at(-2), d = flat(from, o), ux = (from[0] - o[0]) / d, uz = (from[2] - o[2]) / d;
    for (const far of [0, 1.5, 3]) for (const side of [-1.6, -0.6, 0, 0.6, 1.6]) {
      const p = [from[0] + ux * far - uz * side, from[1] + 0.05, from[2] + uz * far + ux * side]; if (S.blocked(p) || S.rayWorld([p[0], p[1] + 0.5, p[2]], [0, -1, 0]) > 1) continue;
      const path = route(g, p, to); Object.assign(bot, { p: [...p], v: [0, 0, 0], ground: true, low: false, yaw: Math.random() * 6, dead: false, hp: 100 }); bot.ai = { path, goal: to, goalEnd: now + 1e5, next: now + 1e5, foe: 0 }; assert(path.some((q) => inCrawl([c], q)), `from ${p} a bot goes round`);
      let t = 0, low = 0; while (flat(bot.p, to) > 1.4 || Math.abs(bot.p[1] - to[1]) > 1) { tick(); t += 1 / 60; if (bot.low) low += 1 / 60; assert(t < 8, `a bot set out from ${p} and is at ${bot.p}`); } assert(low > 1.5); worst = Math.max(worst, t); n++;
    } }
  assert(n > 40, `${n}`); console.log(`bots crawled through them ${n} times, up and down, in ${worst.toFixed(1)} s at most`);
}
for (const t of tunnels) console.log(`${t.name}: ${t.long.toFixed(1)} m long, ${t.slope.toFixed(0)} degrees steep, ${t.slowest.toFixed(1)} s through it at most, and nobody stands up in it or gets out on the way`);
