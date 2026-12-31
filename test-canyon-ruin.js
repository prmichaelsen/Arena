// Gulch: whoever walks at the ruin in the middle of the Bowl gets onto its top without a jump, from any side and at
// any corner, and so do bots along their way over it.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { RUIN } from './canyon-ground.js';
import level from './level.js';

const l = S.allLevels(level).find((x) => x.id === 'gulch'); S.setLevel(l);
const DT = 1 / 125, G = S.ground, { x: cx, z: cz, half } = RUIN;
const gun = l.items.find((i) => i.gun === 'gravity' && Math.hypot(i.p[0] - cx, i.p[2] - cz) < 1).p, top = gun[1];
const start = (x, z) => ({ p: [x, G.height(x, z) + 0.02, z], v: [0, 0, 0], ground: false });
// runs straight at a place, never jumping and never going round anything, until `there` says so. False after 4 seconds
function run(e, [x, z], there) {
  for (let i = 0; i < 4 / DT; i++) { S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, DT); if (there(e)) return true; }
  return false;
}
const up = (e) => e.ground && Math.abs(e.p[1] - top) < 0.05;

// 64 directions, 8 of them exactly at the sides and corners, from two distances, at the middle and at four places off it
let walks = 0;
for (let i = 0; i < 64; i++) for (const far of [12, 16]) for (const aim of [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]]) {
  const a = i / 64 * 2 * Math.PI, from = [cx + Math.cos(a) * far, cz + Math.sin(a) * far], e = start(...from);
  assert(!S.blocked([e.p[0], e.p[1] + 0.05, e.p[2]]), `something stands ${far} m from the ruin at ${from.map(Math.round)}`);
  assert(run(e, [cx + aim[0], cz + aim[1]], up), `from ${from.map(Math.round)} no further than ${e.p.map((v) => v.toFixed(1))}`); walks++;
}
// and at every half metre of its edge, square on
for (let t = -half; t <= half; t += 0.5) for (const [x, z, dx, dz] of [[t, -1, 0, 1], [t, 1, 0, -1], [-1, t, 1, 0], [1, t, -1, 0]]) {
  const side = half + 4, p = [cx + (dx ? x * side : x), cz + (dz ? z * side : z)], e = start(...p), on = (q) => q.ground && q.p[1] > RUIN.step - 0.05;
  assert(run(e, [p[0] + dx * 30, p[1] + dz * 30], on), `the lowest step cannot be walked onto from ${p}`); walks++;
}
// the dirt never comes through the steps, and lies well under a step's height below them all round
for (let a = -half; a <= half; a += 0.25) for (let b = -half; b <= half; b += 0.25) {
  const y = G.height(cx + a, cz + b); assert(y < RUIN.step - 0.1, `the dirt comes through the ruin at ${a}, ${b}`);
  if (Math.max(Math.abs(a), Math.abs(b)) === half) assert(RUIN.step - y < S.STEP / 2, `the lowest step is ${(RUIN.step - y).toFixed(2)} m high at ${a}, ${b}`);
}
// bots: their way over it, walked both ways, goes over the top
const way = l.ways.find((w) => w.some((p) => Math.hypot(p[0] - cx, p[2] - cz) < 0.1)); assert(way, 'bots have no way over the ruin');
for (const w of [way, [...way].reverse()]) {
  const e = start(w[0][0], w[0][2]); let high = false;
  for (const p of w.slice(1)) assert(run(e, [p[0], p[2]], (q) => { high ||= up(q); return Math.hypot(q.p[0] - p[0], q.p[2] - p[2]) < 0.6; }), `a bot is stuck at ${e.p} on its way over the ruin`);
  assert(high, 'the bots\' way does not go over the top');
}
console.log(`canyon ruin ok: ${walks} walks onto it from every side without a jump`);
