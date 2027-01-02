// @scry.entry
// id: code.arena-sunder-columns-test~d5c36622
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:sunder", "sunder", "column", "pillar", "test"]
// summary: >
//   Checks that no column of Sunder ends in the air: each stands on the ground or on something, and one outside the map's edge bends under the map and ends
//   inside the hull drawn there. Also that nothing of this is lower than the ground for the rules. Also: test-sunder-columns.js, floating pillar, column off
//   the map edge, elbow, LOST.
// applies: >
//   adding or moving a column or a pillar on Sunder, moving the map's edge, changing the hull drawn under floors
// seeded_questions:
//   - "Which test fails when a Sunder pillar floats?"
//   - "sunder column ends in the air test"
// @scry.entry.end
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { CROWN, FEET, LEGS, along, bend } from './sunder-columns.js';
import { stages } from './public/hull-plan.js';

const l = S.allLevels(level).find((x) => x.id === 'sunder'); S.setLevel(l);
const grounds = l.boxes.filter((b) => b.max[1] === 0), over = (b, x, z) => x > b.min[0] && x < b.max[0] && z > b.min[2] && z < b.max[2];
const wide = (b) => [b.max[0] - b.min[0], b.max[2] - b.min[2]];

// the pillars among the boxes: taller than wide, and no thin rail or post
const pillars = l.boxes.filter((b) => !b.bare && Math.min(...wide(b)) >= 1 && b.max[1] - b.min[1] > Math.max(...wide(b)));
assert(pillars.length > 20, 'the pillars are found');
let bent = 0;
for (const b of pillars) {
  const x = (b.min[0] + b.max[0]) / 2, z = (b.min[2] + b.max[2]) / 2;
  if (l.boxes.some((o) => o !== b && Math.abs(o.max[1] - b.min[1]) < 0.05 && over(o, x, z))) continue;
  assert(b.min[1] === 0 && LEGS.some(({ at }) => Math.hypot(at[0] - x, at[1] - z) < 0.01 && Math.abs(at[2] - wide(b)[0]) < 0.01), `the pillar at X ${x}, Z ${z} has nothing under its foot at Y ${b.min[1]}`); bent++;
}
assert.equal(bent, LEGS.length, 'each bent leg belongs to a pillar');

// what is drawn of a column goes from its top down to its foot without a gap
const near = (x, z, r) => l.scenery.filter((f) => f.kind === 'wall' && f.pts.every((p) => Math.hypot(p[0] - x, p[2] - z) < r)).map((f) => [Math.min(...f.pts.map((p) => p[1])), Math.max(...f.pts.map((p) => p[1]))]);
const drawn = (name, x, z, from, to) => { let y = from; for (const [a, b] of near(x, z, 6).sort((p, q) => p[0] - q[0])) if (a <= y + 0.02) y = Math.max(y, b); assert(y >= to - 0.02, `${name} is drawn from Y ${from} only up to ${y}`); };
for (const col of CROWN) {
  const [x, z] = along(col, 0), name = `the crown's column at X ${x.toFixed(1)}, Z ${z.toFixed(1)}`, [, x1, z1] = col.top;
  drawn(name, x, z, col.out ? bend(col, along(col, -1.1)).low : 0, 30 > col.top[0] ? col.top[0] : 30);
  for (let y = 0.5; y < col.top[0] - 1; y += 0.5) { const [cx, cz] = along(col, y); assert(S.rayWorld([cx - 3, y, cz], [1, 0, 0]) < 3 || S.rayWorld([cx, y, cz - 3], [0, 0, 1]) < 3, `a shot goes through ${name} at Y ${y}`); }
  assert.equal(!!col.out, !grounds.some((g) => over(g, x, z)), `${name} is bent only if it stands beside the map`);
  assert(Math.hypot(x1 - x, z1 - z) < 5);
}
for (const col of FEET) { const [x, z] = along(col, 0); drawn('a foot of the Shelf\'s ring', x, z, bend(col, along(col, -1.1)).low, 17); assert(!grounds.some((g) => over(g, x, z))); }

// each bend goes in under the map's edge, deep enough to end inside the hull that is drawn there (shapes.js), and its top stays below the ground
for (const spec of [...CROWN.filter((c) => c.out), ...FEET, ...LEGS]) {
  const place = spec.top ? along(spec, -1.1) : spec.at, { top, low, end } = bend(spec, place), [x, z, w] = place, tip = spec.out[0] ? [end, z] : [x, end], name = `the bend from X ${x.toFixed(1)}, Z ${z.toFixed(1)}`;
  assert(top < -1 && low > -5, name);
  const list = stages({ min: [0, -1, 0], max: [70, 0, 140] }), down = -1 - low, k = list.findIndex((s) => s[0] <= down), [a, c] = [list[k - 1], list[k]], inset = a[1] + (c[1] - a[1]) * (a[0] - down) / (a[0] - c[0]);
  for (const side of [-w / 2, 0, w / 2]) {
    const [px, pz] = spec.out[0] ? [tip[0], tip[1] + side] : [tip[0] + side, tip[1]], g = grounds.find((b) => over(b, px, pz));
    assert(g, `${name} ends under the ground`); const room = Math.min(px - g.min[0], g.max[0] - px, pz - g.min[2], g.max[2] - pz);
    assert(room > inset, `${name} ends ${room.toFixed(1)} m in, and the hull is ${inset.toFixed(1)} m in down there`);
  }
  const half = w / 2, corners = l.scenery.filter((f) => f.kind === 'wall' && f.pts.some((p) => Math.abs(p[1] - low) < 0.02 && Math.abs(p[spec.out[0] ? 0 : 2] - end) < 0.02 && Math.abs(p[spec.out[0] ? 2 : 0] - (spec.out[0] ? z : x)) < half + 0.02));
  assert(corners.length >= 3, `${name} is drawn up to its end`);
}

// nothing stops people below the ground, so whoever falls is lost as far down as ever, and no bend makes a ledge to climb back by
assert.equal(S.bounds.min[1], -1); assert.equal(S.LOST, -13);
console.log(`sunder columns ok: ${pillars.length} pillars, ${CROWN.length} of the crown, ${FEET.length + LEGS.length + 3} bent under the map's edge`);
