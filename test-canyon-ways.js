// Gulch: whoever walks at the foot of a ramp, or of a path up to a sniper rifle, gets to the top without a jump:
// straight on, at an angle, off to one side, and from beside it.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { RAMPS, CRAGS } from './canyon-ground.js';
import level from './level.js';

const l = S.allLevels(level).find((x) => x.id === 'gulch'); S.setLevel(l);
const DT = 1 / 125, G = S.ground;
// walks at each place in turn, looking straight at it, never jumping and never going round anything. Returns where it ended
function walk(from, ...to) {
  const e = { p: [from[0], G.height(...from) + 0.02, from[1]], v: [0, 0, 0], ground: false };
  for (const [x, z] of to) for (let i = 0; Math.hypot(x - e.p[0], z - e.p[2]) > 1; i++) {
    if (i > 8 / DT) return { stuck: e.p.map((v) => +v.toFixed(1)) };
    S.move(e, { f: 1, s: 0, jump: false, yaw: Math.atan2(e.p[0] - x, e.p[2] - z) }, DT);
  }
  return e;
}
const names = [...RAMPS.map((_, i) => `ramp ${i + 1}`), 'the west sniper path', 'the east sniper path'];
let walks = 0;
[...RAMPS, ...CRAGS].forEach(([a, b], n) => {
  const crag = n >= RAMPS.length, long = Math.hypot(b[0] - a[0], b[1] - a[1]), u = [(b[0] - a[0]) / long, (b[1] - a[1]) / long];
  const at = (t, off) => [a[0] + u[0] * t - u[1] * off, a[1] + u[1] * t + u[0] * off]; // t metres up it, off metres to its right
  const rifle = crag && l.items.find((i) => i.gun === 'sniper' && Math.hypot(i.p[0] - b[0], i.p[2] - b[1]) < 6).p, end = crag ? [rifle[0], rifle[2]] : b;
  const up = (from, ...by) => {
    const e = walk(from, ...by, end); walks++;
    assert(!e.stuck && Math.abs(e.p[1] - G.height(...end)) < 1, `${names[n]}: from ${from.map(Math.round)} by ${by.map((p) => p.map(Math.round))} no further than ${e.stuck}`);
  };
  for (const off of [-3, 0, 3]) for (const deg of [-30, 0, 30]) { // 6 m from the foot, heading for a place 2 m up it
    const s = Math.sin(deg * Math.PI / 180), c = Math.cos(deg * Math.PI / 180); up(at(2 - 8 * c, off - 8 * s), at(2, off));
  }
  for (const side of [-1, 1]) up(at(-2, side * 7), at(4, side * 2)); // from beside the foot
  // wide enough: 2.5 m either side of the middle can be stood on all the way, and is never steep there
  for (let t = 0; t <= long; t += 0.5) for (const off of [-2.5, 0, 2.5]) { const p = at(t, off), k = Math.hypot(...G.slope(...p)); assert(k < 0.75, `${names[n]} rises ${k.toFixed(2)} a metre, ${t} m up and ${off} m off its middle`); }
  for (const q of l.boxes) { // and nothing stands on it, or just in front of its foot
    const x = (q.min[0] + q.max[0]) / 2 - a[0], z = (q.min[2] + q.max[2]) / 2 - a[1], t = x * u[0] + z * u[1], off = Math.abs(z * u[0] - x * u[1]);
    assert(t < -7 || t > long || off > 4 + (q.max[0] - q.min[0]) / 2 || q.max[1] < G.height(...at(Math.max(0, t), 0)) - 0.5 || q.min[1] > G.height(...at(Math.max(0, t), 0)) + 3, `${names[n]}: something stands on it, ${t.toFixed(1)} m up`);
  }
});
console.log(`canyon ways ok: ${walks} walks up ${names.length} ramps and paths without a jump`);
