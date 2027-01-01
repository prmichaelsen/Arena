// @scry.entry
// id: code.arena-ice-labyrinth-test~04b4e16d
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "labyrinth", "topic:testing", "testing"]
// summary: >
//   Checks the way into the labyrinth of ArenaCraft's ice level: its lines against the plan, how wide and high the tunnels and the ramp are, that there is no gap
//   in the ice over them, both panes of thin ice, a walk through all of it both ways, and eight minutes of bots. Also: test-ice-labyrinth.js, stuck bots, leak.
// applies: >
//   changing the labyrinth or the ground of the ice level, a red labyrinth test
// seeded_questions:
//   - "What checks the labyrinth of the ice level?"
//   - "test-ice-labyrinth.js"
// @scry.entry.end
// The way into the labyrinth of ArenaCraft's ice level. `node test-ice-labyrinth.js`, about half a minute.
import assert from 'node:assert/strict';
process.env.FILL = '0';
import * as S from './public/shared.js';
import { thin, ways } from './ice-plan.js';
import { FLOOR, HEAD, MAZE, MOUTH, SHAFT, WINDOW, labyrinthDigs } from './ice-labyrinth-entrance.js';
import { off } from './public/ice-roof.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const l = S.allLevels(level).find((x) => x.id === 'ice'); S.setLevel(l);
const floor = (x, z) => S.ground.height(x, z), ray = (a, b) => { const d = b.map((v, i) => v - a[i]), far = Math.hypot(...d); return [S.rayWorld(a, d.map((v) => v / far)), far]; }, sees = (a, b) => { const [met, far] = ray(a, b); return met > far - 0.05; };
const legs = MAZE.flatMap((pts) => pts.slice(1).map((b, i) => [pts[i], b])), inMaze = (x, z) => Math.min(...MAZE.map((pts) => off(pts, x, z))), ramp = (x, z) => off(MOUTH, x, z);
const sills = labyrinthDigs.at(-1).pts;

{ // where things are: on the plan's lines, 10 m down
  const lines = ways.filter((w) => w[0] === 'labyrinth').map((w) => w[2]), onPlan = ([x, z]) => Math.min(...lines.map((pts) => off(pts, x, z)));
  for (const [a, b] of legs) for (let t = 0; t <= 1; t += 0.1) assert(onPlan(a.map((v, i) => v + (b[i] - v) * t)) < 0.05, `off the plan between ${a} and ${b}`);
  for (const [a, b] of legs) assert(a[2] === FLOOR && b[2] === FLOOR); assert.deepEqual(MOUTH, [[-80, 50, 0], [-46, 40, -10]]);
  const near = (id, x, z) => { const t = thin.find((q) => q[0] === id); assert(Math.hypot(t[1] - x, t[2] - z) < 2, `pane ${id}`); }; near('b', -27, 45); near('f', -34.65, 50);
  console.log('its lines are the plan\'s');
}
{ // the tunnels: 4 m wide and 3.5 m high all along, and the ramp 5 m wide
  const wides = [];
  for (const [a, b] of legs) { const long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
    for (let s = 0; s <= long; s += 0.7) { const x = a[0] + u[0] * s, z = a[1] + u[1] * s, f = floor(x, z); if (z < 30 && x > 0) continue; /* the end of the lower bridge, test-ice-cavern.js */ assert(Math.abs(f - FLOOR) < 0.3, `the floor is at ${f} at ${x}, ${z}`);
      if (x > SHAFT[0] - 2 && x < SHAFT[2] + 2 && z > SHAFT[1] - 2 && z < SHAFT[3] + 2) continue;
      const up = S.rayWorld([x, FLOOR + 1, z], [0, 1, 0]) + 1; if (ramp(x, z) > 4) assert(Math.abs(up - HEAD) < 0.02, `${up} m high at ${x}, ${z}`);
      const ends = legs.some(([p, q]) => (p !== a || q !== b) && off([p, q], x, z) < 4.5) || ramp(x, z) < 5 || off(sills, x, z) < 4.5; if (ends) continue;
      const wide = S.rayWorld([x, FLOOR + 1, z], [-u[1], 0, u[0]]) + S.rayWorld([x, FLOOR + 1, z], [u[1], 0, -u[0]]); wides.push(wide); if (process.env.SHOW) console.log(wide.toFixed(1), x.toFixed(0), z.toFixed(0)); } }
  wides.sort((a, b) => a - b); const least = wides[0], usual = wides[wides.length >> 1]; assert(wides.length > 60 && least > 3.4 && usual > 4 && usual < 5, `${wides.length} places, ${least} m wide and more, usually ${usual}`);
  const [a, b] = MOUTH, long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  for (let s = 2; s < long; s += 1) for (const k of [-2.4, 0, 2.4]) { const x = a[0] + u[0] * s - u[1] * k, z = a[1] + u[1] * s + u[0] * k, want = FLOOR * s / long; assert(Math.abs(floor(x, z) - want) < 0.75, `${s} m down the ramp, ${k} beside its middle: ${floor(x, z)}, not ${want}`); assert(S.rayWorld([x, floor(x, z) + 0.3, z], [0, 1, 0]) > 2.3, `too low at ${x}, ${z}`); }
  console.log(`the tunnels are usually ${usual.toFixed(1)} m wide a metre up, nowhere less than ${least.toFixed(1)}, and ${HEAD} m high; the ramp is 5 m wide and ${long.toFixed(0)} m long`);
}
{ // no gaps: from the tunnels daylight is only seen up the ramp and through the pane, and the canyon's floor is whole
  let out = 0, n = 0; const open = l.boxes.filter((b) => b.pane); assert(open.length >= 2);
  for (const [a, b] of legs) for (let t = 0.05; t < 1; t += 0.12) { const o = [a[0] + (b[0] - a[0]) * t, FLOOR + 1.5, a[1] + (b[1] - a[1]) * t];
    for (let i = 0; i < 300; i++) { const y = Math.random() * 1.4 - 0.4, w = Math.random() * 6.283, c = Math.sqrt(1 - Math.min(1, y * y)), d = [Math.sin(w) * c, y, Math.cos(w) * c], far = S.rayWorld(o, d); n++; const p = o.map((v, k) => v + d[k] * far); if (p[1] > -0.6 && p[0] > -62 && ramp(p[0], p[2]) > 6 && !(p[0] > SHAFT[0] - 0.1 && p[0] < SHAFT[2] + 0.1 && p[2] > SHAFT[1] - 0.1 && p[2] < SHAFT[3] + 0.1) && ramp(o[0], o[2]) > 6 && off([[1, 0], [11, 0]], p[0], p[2]) > 29 && !(o[0] > 4 && o[2] < 41 && d[2] < 0)) /* the lower bridge's door looks into the cavern */ { out++; console.log('out', o, p); } } }
  assert.equal(out, 0); const canyon = ways.find((w) => w[0] === 'south canyon')[2];
  for (let x = -66; x < -2; x += 0.5) for (let z = 32; z < 76; z += 0.5) if (off(canyon, x, z) < 9.5 && ramp(x, z) > 4.5) { const y = 4 - S.rayWorld([x, 4, z], [0, -1, 0]); assert(Math.abs(y) < 0.45, `the canyon's floor is at ${y} at ${x}, ${z}`); }
  console.log(`${n} looks from the tunnels find no gap, and the canyon's floor over them is whole`);
}
const person = (p, low) => ({ p: [...p], v: [0, 0, 0], ground: true, low }), go = (e, pts, limit = 12) => { let t = 0; for (const [x, z] of pts) while (Math.hypot(x - e.p[0], z - e.p[2]) > 0.8) { S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, 1 / 125); if ((t += 1 / 125) > limit) return null; } return t; };
{ // thin ice: seen through and not gone through
  const [floorPane] = l.boxes.filter((b) => b.pane && b.max[1] < 0.1 && b.max[1] > -0.1 && b.min[0] === SHAFT[0]), [wall] = l.boxes.filter((b) => b.pane && b.min[0] === WINDOW.x[0]); assert(floorPane && wall);
  const without = (b) => { const k = { ...l, boxes: l.boxes.filter((q) => q !== b) }; S.setLevel(k); };
  const over = [-27, 1.7, 45], under = [-27, FLOOR + 1.6, 45], west = [-38.5, FLOOR + 1.7, 50], east = [-30.3, FLOOR + 1.7, 50];
  assert(!sees(over, under) && !sees(west, east), 'shots stop at a pane'); assert(S.paned([-27, 0.1, 45], under) && S.paned(west, east), 'and blasts');
  without(floorPane); assert(sees(over, under), 'through the pane in the canyon\'s floor the tunnel is seen'); without(wall); assert(sees(west, east), 'and through the one in the wall the tunnel next to it'); S.setLevel(l);
  const e = person([-27, 0.1, 38]); assert(go(e, [[-27, 52]])); assert(Math.abs(e.p[1]) < 0.4, `walking over the pane ends at ${e.p}`);
  const w = person([-38.5, FLOOR + 0.1, 50]); assert.equal(go(w, [[-30, 50]], 4), null, 'nobody goes through the wall');
  console.log('thin ice: one pane in the canyon\'s floor and one in a wall, seen through, walked over, not gone through');
}
{ // down the ramp, through every tunnel and up again, with the game's own movement
  for (const way of [[MOUTH[0], [-63, 45], MOUTH[1], ...MAZE[0].slice(4)], [...MAZE[0]], [...MAZE[1]], [...MAZE[2]], [...MAZE[3]]]) for (const pts of [way, [...way].reverse()]) { const [x, z] = pts[0], e = person([x, Math.max(floor(x, z), -10) + 0.05, z]); const t = go(e, pts.slice(1), 20); assert(t, `stuck at ${e.p} on the way from ${pts[0]} to ${pts.at(-1)}`); }
  const e = person([-46, FLOOR + 0.05, 40]); const t = go(e, [[-63, 45], [-82, 50.5]]); assert(t && e.p[1] > -0.5); console.log(`all of it is walked both ways; up the ramp takes ${t.toFixed(1)} s`);
}
{ // eight minutes of bots alone: they use it, and none gets stuck in it
  let kills = 0; const st = { level: 'ice', bots: 8 }, sim = create(st, level, { cast(m) { if (m.t === 'kill') kills++; }, send() {} }), since = {}, been = MAZE.map(() => 0); let down = 0, slope = 0, longest = 0, where = null;
  for (let i = 0; i < 480 * 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); if (i % 6) continue;
    for (const p of Object.values(st.players)) { if (p.dead) { delete since[p.id]; continue; } const [x, y, z] = p.p; assert(y > S.LOST - 3, `${p.p} fell out`); const mine = y < -2 && inMaze(x, z) < 4;
      if (mine) { down += 0.1; MAZE.forEach((pts, k) => { if (off(pts, x, z) < 2.2) been[k] += 0.1; }); } else if (y < -0.7 && ramp(x, z) < 4) slope += 0.1;
      const q = since[p.id]; if (!q || st.overUntil || !mine || Math.hypot(q.p[0] - x, q.p[2] - z) > 3) since[p.id] = { p: [...p.p], t: now }; else if (now - q.t > longest) { longest = now - q.t; where = [...p.p]; } } }
  console.log(`eight minutes of 8 bots: ${kills} kills, ${down.toFixed(0)} s in the tunnels (${been.map((s) => s.toFixed(0)).join(', ')}), ${slope.toFixed(0)} s on the ramp, at most ${(longest / 1000).toFixed(1)} s within 3 m, at ${where?.map((v) => v.toFixed(0))}`);
  assert(longest < 8000, `a bot stood within 3 m for ${longest / 1000} s at ${where}`); assert(down > 60 && slope > 10 && been.every((s) => s > 0));
}
