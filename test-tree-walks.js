// @scry.entry
// id: code.arena-tree-walks-test~c0cbcbe1
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:walkways", "walkways", "topic:testing", "testing"]
// summary: >
//   Tests of the wooden walkways in Mirewood's trees: how high they are, that running and jumping from the ground does not reach them or the
//   platforms half way, that each of the four ways up works in exactly two jumps, that the rails hold a runner and a jump clears them, what
//   stops shots, and that bots get up and down. Also: test-tree-walks.js, trick jump test, shelf fungus, rail test.
// applies: >
//   changing tree-walks.js, moving a walkway or a way up, changing Mirewood's ground, changing how high people jump
// seeded_questions:
//   - "Do Mirewood's trick jumps still work after the hills changed?"
//   - "How high are Mirewood's walkways above the ground?"
// @scry.entry.end
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import * as sim from './sim.js';
import { DECK } from './level-forest.js';
import { RAIL } from './tree-walks.js';
import { leafless } from './public/walks.js';
import { normal, tuned } from './public/dials.js';
S.checkLevel(level);
// `node test-tree-walks.js leaves`: the ways up and the rails once more, in a room where people land on leaves (leaf-landing.js)
const LEAVES = process.argv[2] === 'leaves', levels = S.allLevels(level), bare = levels.find((x) => x.id === 'mirewood'), l = LEAVES ? tuned(bare, { ...normal(), leaflanding: 1 }) : bare; S.setLevel(l);
const DT = 1 / 125, idle = { f: 0, s: 0, jump: false, yaw: 0, ...(LEAVES ? { leaves: true } : {}) }, bad = [], show = (p) => p.map((v) => v.toFixed(1)).join(', '), ground = (x, z) => S.ground.height(x, z);
const body = (p) => ({ p: [p[0], p[1] + 0.02, p[2]], v: [0, 0, 0], ground: false }), head = (a, b) => Math.atan2(a[0] - b[0], a[2] - b[2]), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const { floors, trees, rails } = l.walks, decks = floors.filter((f) => f.y === DECK), nests = floors.filter((f) => f.y < DECK), shelves = l.pads.filter((p) => p.shelf), first = shelves.filter((_, i) => i % 2 === 0), second = shelves.filter((_, i) => i % 2);
const onDeck = (e) => e.ground && Math.abs(e.p[1] - DECK) < 0.1, onNest = (e) => e.ground && nests.some((f) => Math.abs(e.p[1] - f.y) < 0.1 && e.p[0] > f.x0 && e.p[0] < f.x1 && e.p[2] > f.z0 && e.p[2] < f.z1);

{ // ---------- how high ----------
  const over = (f) => [f.x0, (f.x0 + f.x1) / 2, f.x1].flatMap((x) => [f.z0, (f.z0 + f.z1) / 2, f.z1].map((z) => f.y - ground(x, z))), high = decks.flatMap(over), half = nests.flatMap(over);
  console.log(`walkways ${Math.min(...high).toFixed(1)} to ${Math.max(...high).toFixed(1)} m over the ground, platforms half way ${Math.min(...half).toFixed(1)} to ${Math.max(...half).toFixed(1)} m; rails ${RAIL.high} m`);
  assert(Math.min(...high) >= 15 && Math.max(...high) < 22, 'a walkway is not 15 to 20 m up, or a little more'); assert.equal(nests.length, 4); assert.equal(shelves.length, 8);
  assert(l.spawns.every((s) => s[1] < 8) && l.items.every((i) => i.p[1] < 8), 'someone starts, or something lies, on a walkway');
}

// ---------- the ways up ----------
// Runs from `from` at the fungus, jumps `far` metres before it, and steers at it. Returns where they come down
function leapAt(from, to, far, aim, after) {
  const e = body(from); let jumps = 0, thrown = false, top = -99;
  for (let t = 0; t < 6; t += DT) {
    const d = flat(e.p, to), jump = e.ground && !jumps && d < far && t > 0.05, yaw = head(jumps && d > 0.6 ? e.p : from, to) + (jumps ? 0 : aim), ev = S.move(e, thrown ? { ...idle, f: after === null ? 0 : 1, yaw: after ?? 0 } : { ...idle, f: 1, jump, yaw }, DT);
    if (ev === 'jump') jumps++; if (ev === 'pad') thrown = true; top = Math.max(top, e.p[1]);
    if (e.ground && (thrown || (jumps && t > 0.3))) break;
  }
  return { e, jumps, thrown, top };
}
first.forEach((one, i) => {
  const two = second[i], a = trees.reduce((m, t) => (Math.hypot(t[0] - one.p[0], t[1] - one.p[2]) < Math.hypot(m[0] - one.p[0], m[1] - one.p[2]) ? t : m)), d = [Math.sign(Math.round(one.p[0] - a[0])), Math.sign(Math.round(one.p[2] - a[1]))];
  const from = [one.p[0] + d[0] * 9, 0, one.p[2] + d[1] * 9]; from[1] = ground(from[0], from[2]);
  const q = [];
  for (const [what, start, to, fars, there] of [['first', from, one, [4, 5, 6, 7], onNest], ['second', null, two, [8, 9], onDeck]]) {
    const towards = head(start ?? [0, 0, 0], to.p); let n = 0, won = 0, top = 0, at;
    const f = nests.reduce((m, x) => (Math.hypot((x.x0 + x.x1) / 2 - to.p[0], (x.z0 + x.z1) / 2 - to.p[2]) < Math.hypot((m.x0 + m.x1) / 2 - to.p[0], (m.z0 + m.z1) / 2 - to.p[2]) ? x : m)), mid = [(f.x0 + f.x1) / 2 + f.open[0] * 1.9, f.y, (f.z0 + f.z1) / 2 + f.open[1] * 1.9], s = start ?? mid, run = head(s, to.p);
    for (const far of fars) for (const aim of [-0.1, 0, 0.1]) for (const after of [null, run, Math.atan2(-to.v[0], -to.v[2])]) { // keys let go, still held the way they ran, or held the way it throws them
      const r = leapAt(s, to.p, far, aim, after); n++; if (r.thrown && there(r.e) && r.jumps === 1) { won++; top = Math.max(top, r.top); at = r.e.p; }
    }
    q.push(`${what} jump ${won} of ${n}, from ${s[1].toFixed(1)} m onto a fungus at ${to.p[1].toFixed(1)}, peak ${top.toFixed(1)}, down at ${at ? show(at) : 'nowhere'}`);
    if (won < n * 0.9) bad.push(`way ${i + 1}: ${what} jump works ${won} times of ${n}`);
  }
  console.log(`way ${i + 1}: ${q.join('; ')}`);
  // the second jump is over nothing: whoever walks off falls to the ground
  const f = nests.reduce((m, x) => (Math.hypot((x.x0 + x.x1) / 2 - two.p[0], (x.z0 + x.z1) / 2 - two.p[2]) < Math.hypot((m.x0 + m.x1) / 2 - two.p[0], (m.z0 + m.z1) / 2 - two.p[2]) ? x : m)), e = body([(f.x0 + f.x1) / 2 + f.open[0] * 1.9, f.y, (f.z0 + f.z1) / 2 + f.open[1] * 1.9]), yaw = head(e.p, two.p);
  for (let t = 0; t < 4; t += DT) assert.notEqual(S.move(e, { ...idle, f: 1, yaw }, DT), 'pad', `way ${i + 1}: walked onto the second fungus`);
  assert(e.p[1] < (LEAVES ? f.y - 0.5 : 8), `way ${i + 1}: walked off at ${show(e.p)} and did not fall`);
});
assert.deepEqual(bad, []);
{ // and for people who look at the fungus, run, jump and hold W without turning again, from in front of it and from up to 34 degrees to the side
  for (const [what, pads, y] of [['first', first, null], ['second', second, DECK]]) { let n = 0, won = 0;
    for (const { p } of pads) { const near = (l2, at) => l2.reduce((m, x) => (Math.hypot(at(x)[0] - p[0], at(x)[1] - p[2]) < Math.hypot(at(m)[0] - p[0], at(m)[1] - p[2]) ? x : m)), f = near(nests, (x) => [(x.x0 + x.x1) / 2, (x.z0 + x.z1) / 2]), t = near(trees, (x) => x), d = [Math.sign(Math.round(p[0] - t[0])), Math.sign(Math.round(p[2] - t[1]))];
      for (const side of [-0.6, -0.3, 0, 0.3, 0.6]) for (const err of [-0.06, 0, 0.06]) for (const far of y ? [7.5, 8, 8.5] : [4, 5, 6, 7]) {
        const c = Math.cos(side), s = Math.sin(side), q = y ? [(f.x0 + f.x1) / 2 + f.open[0] * 2 + f.open[1] * side * 4, f.y, (f.z0 + f.z1) / 2 + f.open[1] * 2 + f.open[0] * side * 4] : [p[0] + (d[0] * c - d[1] * s) * 9, 0, p[2] + (d[1] * c + d[0] * s) * 9]; if (!y) q[1] = ground(q[0], q[2]); if (S.blocked([q[0], q[1] + 0.05, q[2]])) continue;
        const e = body(q), yaw = head(q, p) + err; let jumped = false, thrown = false; for (let t = 0; t < 6; t += DT) { const jump = !jumped && e.ground && t > 0.03 && flat(e.p, p) < far; if (S.move(e, { ...idle, f: 1, jump, yaw }, DT) === 'pad') thrown = true; jumped ||= jump; if (e.ground && (thrown || (jumped && t > 0.6))) break; }
        n++; if (thrown && (y ? onDeck(e) : onNest(e))) won++;
      } }
    console.log(`${what} jump, without turning on the way: ${won} of ${n}`); assert(won > n * 0.6, `the ${what} jump is too hard`);
  }
}

if (!LEAVES) { // ---------- nobody gets up without them: by way of the leaves they do ----------
  const shut = { ...l, pads: [] }; let most = -9, where; // the same level without its fungi throwing anyone: how high do running and jumping get, from everywhere near a tree, a platform or a walkway?
  S.setLevel(shut); let seed = 3; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  for (let n = 0; n < 1500; n++) {
    const f = floors[n % floors.length], x = f.x0 - 9 + rnd() * (f.x1 - f.x0 + 18), z = f.z0 - 9 + rnd() * (f.z1 - f.z0 + 18), e = body([x, ground(x, z), z]); if (S.blocked(e.p)) continue;
    let yaw = rnd() * 6.3; for (let t = 0; t < 8; t += 1 / 60) { if (rnd() < 0.03) yaw = rnd() * 6.3; S.move(e, { f: 1, s: 0, jump: rnd() < 0.6, yaw }, 1 / 60); const up = e.p[1]; if (e.ground && up > most) { most = up; where = show(e.p); } }
  }
  S.setLevel(l); console.log(`1500 people running and jumping about for 8 s without the fungi: none stood higher than ${most.toFixed(1)} m (${where})`);
  assert(most < Math.min(...nests.map((f) => f.y)) - 1, `someone got up to ${where} without a fungus`); // the top of a dead trunk in a bog, at most
  let thrown = 0; seed = 9; // with them, but without ever pressing jump
  for (let n = 0; n < 600; n++) { const s = first[n % 4].p, a = rnd() * 6.3, x = s[0] + Math.cos(a) * 8, z = s[2] + Math.sin(a) * 8, e = body([x, ground(x, z), z]); if (S.blocked(e.p)) continue; for (let t = 0; t < 3; t += 1 / 60) if (S.move(e, { ...idle, f: 1, yaw: head(e.p, s) + Math.sin(t * 5 + n) * 0.5 }, 1 / 60) === 'pad') thrown++; }
  assert.equal(thrown, 0, 'someone was thrown up by walking');
}

{ // ---------- rails ----------
  let tried = 0; const inDeck = (x, z, y, m = 0) => floors.some((f) => f.y === y && x > f.x0 - m && x < f.x1 + m && z > f.z0 - m && z < f.z1 + m);
  for (const [x0, y, z0, x1, , z1] of rails) for (const k of [0.15, 0.5, 0.85]) for (const slant of [-0.9, 0, 0.9]) for (const side of [1, -1]) {
    const m = [x0 + (x1 - x0) * k, y, z0 + (z1 - z0) * k], out = x0 === x1 ? [side, 0] : [0, side], from = [m[0] - out[0] * 1.3, y, m[2] - out[1] * 1.3]; if (inDeck(m[0] + out[0] * 0.5, m[2] + out[1] * 0.5, y) || S.blocked([from[0], y + 0.05, from[2]])) continue;
    const e = body(from), yaw = Math.atan2(-out[0], -out[1]) + slant; tried++; for (let t = 0; t < 0.5; t += DT) { S.move(e, { ...idle, f: 1, yaw }, DT); if (!e.ground && t > 0.1) break; }
    if (e.p[1] < y - 0.2 || !inDeck(e.p[0], e.p[2], y)) { const open = nests.some((f) => f.y === y && ((e.p[0] - (f.x0 + f.x1) / 2) * f.open[0] + (e.p[2] - (f.z0 + f.z1) / 2) * f.open[1]) > 3); if (!open) bad.push(`over the rail at ${show(m)} by running, at ${show(e.p)}`); }
    if (slant === 0 && k === 0.5) { const j = body(from); S.move(j, idle, DT); for (let t = 0; t < 1.2; t += DT) S.move(j, { ...idle, f: 1, yaw, jump: t < 0.1 }, DT); if ((j.p[0] - m[0]) * out[0] + (j.p[2] - m[2]) * out[1] < 0.4) bad.push(`no jump over the rail at ${show(m)}: ${show(j.p)}`); }
  }
  console.log(`rails: ran at them ${tried} times`); assert(tried > 300);
  // shots: a plank, a bar and a post stop them, the space between does not
  const [x0, y, z0, x1, , z1] = rails.find((r) => r[1] === DECK && Math.hypot(r[3] - r[0], r[5] - r[2]) > 8), o = x0 === x1 ? [1, 0, 0] : [0, 0, 1], at = (k, up) => [x0 + (x1 - x0) * k - o[0] * 0.6, y + up, z0 + (z1 - z0) * k - o[2] * 0.6], n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.4);
  assert(S.rayWorld(at(0.5 / n, RAIL.high - 0.04), o) < 1, 'a shot goes through the bar'); assert(S.rayWorld(at(0.5 / n, 0.4), o) > 1.5, 'a shot does not go under the bar'); assert(S.rayWorld([at(0.5, 0)[0] + o[0], y - 3, at(0.5, 0)[2] + o[2]], [0, 1, 0]) < 3, 'a shot goes through the planks');
}
assert.deepEqual(bad, []);

if (LEAVES) { console.log('tree walks with leaves to land on ok'); process.exit(0); }

{ // ---------- a fall, and the way the leaves are kept off ----------
  const d = decks.find((f) => f.along === 0 && f.x1 - f.x0 > 8), e = body([(d.x0 + d.x1) / 2, DECK, (d.z0 + d.z1) / 2]); S.move(e, idle, DT); let t = 0; for (; t < 5 && (t < 0.2 || !e.ground); t += DT) S.move(e, { ...idle, f: 1, yaw: 0, jump: t < 0.1 }, DT);
  console.log(`over the rail and down: ${t.toFixed(1)} s, at ${show(e.p)}`); assert(e.ground && e.p[1] < 6);
  const open = leafless(l.walks, l.pads); assert(open((d.x0 + d.x1) / 2, 15, d.z0 - 5, 6, true) && !open(55, 15, -45, 6, true) && !open((d.x0 + d.x1) / 2, 4, d.z0, 3, false));
}

const seen = []; { // ---------- who sees whom ----------
  let n = 0; for (const f of decks) for (const k of [0.25, 0.5, 0.75]) for (const s of [1, -1]) for (const far of [5, 8, 11, 14, 17]) { // from beside the rail to the ground on that side
    const [ox, oz] = f.along === 0 ? [0, s] : [s, 0], m = f.along === 0 ? [f.x0 + (f.x1 - f.x0) * k, DECK, s > 0 ? f.z1 - 0.6 : f.z0 + 0.6] : [s > 0 ? f.x1 - 0.6 : f.x0 + 0.6, DECK, f.z0 + (f.z1 - f.z0) * k], u = [m[0] + ox * far, 0, m[2] + oz * far]; u[1] = ground(u[0], u[2]) + 0.01;
    if (S.blocked([m[0], DECK + 0.05, m[2]]) || S.blocked([u[0], u[1] + 0.05, u[2]])) continue; const a = [m[0], m[1] + S.EYE, m[2]], b = [u[0], u[1] + S.EYE, u[2]], v = b.map((x, i) => x - a[i]), long = Math.hypot(...v); n++;
    if (long < S.SIGHT && S.rayWorld(a, v.map((x) => x / long)) > long - 0.5) seen.push({ mid: m, under: u });
  }
  console.log(`someone beside a rail and someone on the ground 5 to 17 m to that side have a clear line ${seen.length} times of ${n}`); assert(seen.length > n * 0.4);
}
{ // ---------- bots ----------
  const real = Date.now, luck = Math.random; let clock = 1e12, seed = 5; Date.now = () => clock; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const many = structuredClone(level); many.rules.fragLimit = 1e6; const said = []; let ups = 0, downs = 0, worst = 0, where = '', shotDown = 0;
  for (const s of [5, 77]) { seed = s; const st = { level: 'mirewood', bots: 8 }, game = sim.create(st, many, { send() {}, cast: (m) => said.push(m) }), was = new Map(), still = new Map(); for (let i = 0; i < 60 * 480; i++) { clock += 1000 / 60; game.tick(1 / 60, clock); for (const b of Object.values(st.players)) {
    if (b.dead) { was.delete(b.id); still.delete(b.id); continue; } const k = still.get(b.id); if (!k || flat(b.p, k.p) > 3) still.set(b.id, { p: [...b.p], at: clock }); else if (clock - k.at > worst) { worst = clock - k.at; where = show(b.p); }
    if (b.ground) { const high = b.p[1] > DECK - 0.1; if (high && was.get(b.id) === false) ups++; if (!high && was.get(b.id)) downs++; was.set(b.id, high); } } } }
  console.log(`8 bots, twice 8 minutes: up ${ups} times, down ${downs} times, longest in one place ${(worst / 1000).toFixed(1)} s at ${where}, ${said.filter((m) => m.t === 'kill').length} kills`);
  assert(ups >= 2, 'bots do not get up'); assert(worst < 15000, 'a bot is stuck');
  // someone who stays on a walkway is no safer than in a tree: bots on the ground under it see them and shoot
  const w = { level: 'mirewood', bots: 1 }, one = sim.create(w, many, { send() {}, cast: (m) => { if ((m.t === 'rail' || m.t === 'rocket') && m.by === bot?.id) shotDown++; } }); let bot; for (let i = 0; i < 60; i++) { clock += 1000 / 60; one.tick(1 / 60, clock); }
  const id = one.join('Prey', 'prey-key-0123456789').id; one.enter(id, false); const me = w.players[id]; bot = Object.values(w.players).find((p) => p.bot); const { mid, under } = seen.find((v) => Math.abs(flat(v.mid, v.under) - 11) < 1); let foe = false;
  for (let i = 0; i < 480; i++) { clock += 1000 / 60; one.tick(1 / 60, clock); bot.p = [...under]; bot.v = [0, 0, 0]; me.p = [...mid]; me.hp = 100; me.dead = false; foe ||= bot.ai.foe === id; }
  console.log(`someone on a walkway, a bot on the ground ${flat(mid, under).toFixed(0)} m to the side: ${foe ? 'seen' : 'not seen'}, ${shotDown} shots in 8 s`); assert(foe && shotDown > 0);
  Date.now = real; Math.random = luck;
}

{ // ---------- the Sandbox has one too ----------
  const box = levels.find((x) => x.id === 'sandbox'); S.setLevel(box); const shelf = box.pads.find((p) => p.shelf), r = leapAt([shelf.p[0], 0, shelf.p[2] + 6], shelf.p, 5, 0, null); assert(shelf && box.walks.rails.length > 4);
  console.log(`Sandbox: one jump, down at ${show(r.e.p)}`); assert(r.thrown && Math.abs(r.e.p[1] - 9) < 0.1, 'the walkway in the Sandbox cannot be reached');
  assert(levels.filter((x) => !['mirewood', 'sandbox'].includes(x.id)).every((x) => !x.walks && !x.pads.some((p) => p.shelf)));
}
console.log('tree walks ok');
