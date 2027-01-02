// @scry.entry
// id: code.arena-rail-bounce~9efc82f3
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arenacraft", "arenacraft", "topic:railgun", "railgun", "topic:bounce", "bounce"]
// summary: >
//   The path of a shot that goes through people (`pierce`) or bounces off surfaces (`bounces`): ArenaCraft's Railgun in a
//   room that turns this on; everywhere else it stops at the first body or wall. It hits everybody on its line once, and walls,
//   floors, slopes, crates and vehicles throw it back at the angle it came in, `reach` metres in all. Also: rail-bounce.js, ricochet,
//   reflect, pierce, shoot through several people, angle in equals angle out, which way a surface faces.
// rationale: >
//   sim.js decides what the hits do; this file only says where the shot went and whom it met.
// applies: changing the Railgun's shot, making another gun bounce, finding which way a surface faces
// seeded_questions:
//   - "How does a Railgun shot go through people and bounce?"
//   - "railgun bounce pierce ricochet code"
// @scry.entry.end
import * as S from './public/shared.js';
import { faceCar } from './public/vehicles.js';
import { faces } from './public/lips.js';
import { slotFaces } from './public/slots.js';
import { faces as barFaces } from './public/braces.js';

const OFF = 0.01; // the next stretch starts this far off the surface, or it would meet the same one again

// Which way the surface faces that a ray meets after `far` metres, or null when the ray starts inside it.
export function facing(o, d, far) {
  const p = o.map((x, i) => x + d[i] * far);
  for (const b of S.around(p)) {
    if (b.rail || Math.abs(S.rayBox(o, d, b.min, b.max) - far) > 1e-6) continue;
    const at = S.entered(o, d, b.min, b.max); if (at >= 0) return [0, 1, 2].map((i) => (i === at ? -Math.sign(d[i]) : 0));
  }
  const tunnel = S.slots.length ? slotFaces(S.slots, o, d, far) : null; if (tunnel) return tunnel;
  const board = faces(S.lips, o, d, far, S.rayBox, S.entered); if (board) return board;
  const bar = barFaces(S.braces, o, d, far, S.rayBox); if (bar) return bar;
  if (!S.ground?.over(p[0], p[2]) || Math.abs(p[1] - S.ground.height(p[0], p[2])) > 0.05) return null;
  const [x, z] = S.ground.slope(p[0], p[2]), l = Math.hypot(x, 1, z); return [-x / l, 1 / l, -z / l];
}
export const mirror = (d, n) => { const k = 2 * d.reduce((s, x, i) => s + x * n[i], 0), r = d.map((x, i) => x - k * n[i]), l = Math.hypot(...r); return r.map((x) => x / l); };

// Without `pierce` it ends at the first body it meets; a near miss (`miss`, with projectile assist) counts only when it meets nobody.
// touch(leg, far, e): { t, head, miss } when the stretch { o, d } meets `e` before `far`, or null. car(o, d): { far, c } for the nearest vehicle.
// Gives the stretches, each { o, d, len, wall, metal }, and whom it hit in that order, each { e, head, d }. Nobody is hit twice by one shot.
export function trace(o, d, { pierce, bounces = 0, reach }, folk, touch, car) {
  const legs = [], hits = [], met = new Set();
  for (let left = reach; left > 0.01; ) {
    const world = S.rayWorld(o, d), metal = car(o, d), solid = Math.min(world, metal.far), len = Math.min(solid, left), leg = { o, d, len, wall: world <= len, metal: metal.far < world && metal.far <= len ? metal.c : null };
    const here = []; for (const e of folk) { const hit = !met.has(e.e) && touch(leg, len, e); if (hit) { met.add(e.e); here.push({ e: e.e, d, ...hit }); } }
    here.sort((a, b) => a.t - b.t || (a.miss ?? 0) - (b.miss ?? 0)); legs.push(leg); left -= len;
    if (here.length && !pierce) { hits.push(here[0]); if (here[0].miss === undefined) Object.assign(leg, { len: here[0].t, wall: false, metal: null }); break; }
    hits.push(...here);
    if (legs.length > bounces || (!leg.metal && (!leg.wall || world >= 500))) break; // 500 m is as far as rayWorld looks: nothing there
    const n = leg.metal ? faceCar(o, d, leg.metal) : facing(o, d, len); if (!n || n.every((x, i) => x * d[i] >= 0)) break;
    o = o.map((x, i) => x + d[i] * len + n[i] * OFF); d = mirror(d, n);
  }
  return { legs, hits };
}
