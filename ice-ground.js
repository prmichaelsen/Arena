// @scry.entry
// id: code.arena-ice-ground~7c079485
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "ice-level", "topic:level-design", "level-design", "terrain"]
// summary: >
//   The ground of ArenaCraft's ice level: one block of ice with ways dug into it, each along a line with a floor height, the lowest floor winning,
//   and lid(), which closes a way that runs under another with roofs, so that a canyon's floor or solid ice lies over it. Also: digs, dig a way by its
//   name, wild walls, SHY, LEAN, ridge, labyrinth under the canyon, floor over a way, butt ends, ice caps.
// rationale: >
//   The game's ground has one height at each place. This is the one file that knows how to get ways under ways out of that.
// applies: >
//   adding a piece to the ice level, digging a new way, putting a tunnel under a canyon, a wall of ice that leaks or can be climbed
// seeded_questions:
//   - "How do I dig a way into the ice level?"
//   - "How does a tunnel run under a canyon on the ice level?"
//   - "lid headroom labyrinth roof"
// @scry.entry.end
// A dig: a name from ice-plan.js, [name, { within: [x0, z0, x1, z1] }] for the part inside a rectangle, or { pts: [[x, z, y], ...], half, wild, top }:
// y is the floor along the line, `wild` lets its walls wander outward and its floor be uneven, `top` is how high the ice beside it stands.
import { noise, smooth } from './canyon-ground.js';
import { named } from './ice-plan.js';
import { off } from './public/ice-roof.js';

export const TOP = 12, CAP = 16.5;   // the top of the ice, where its high ways run; and how high it stands behind their edges
const LEAN = 1.3, SHY = 1.1;         // a wall leans back this far on its way up, and begins this far behind the edge, as the grid's squares reach back in front of it
const CROUCH = 1.6;                  // a crouch tunnel is dug this far to each side, as it is narrower than a square. Boxes fill it up

export function digs(list) {
  return list.flatMap((d) => {
    if (d.pts) return [{ ...d }];
    const [name, { within } = {}] = [d].flat();
    return named(name).flatMap(([, wide, pts, kind]) => (within ? inside(pts, within) : [pts]).map((p) => ({ name, pts: p, half: kind === 'crouch' ? CROUCH : wide / 2, wild: kind === 'open' && wide > 10 })));
  });
}
// the parts of a line inside a rectangle, tried every half metre
function inside(pts, [x0, z0, x1, z1]) {
  const out = []; let run = null;
  const put = (p, corner) => { if (p[0] < x0 || p[0] > x1 || p[1] < z0 || p[1] > z1) { run = null; return; } if (!run) out.push(run = []); else if (!run.corner) run.pop(); run.push(p); run.corner = corner || run.length === 1; };
  pts.forEach((b, i) => { if (!i) return put(b, true); const a = pts[i - 1], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 2); for (let s = 1; s <= n; s++) put(a.map((v, k) => v + (b[k] - v) * s / n), s === n); });
  return out.filter((r) => r.length > 1).map((r) => [...r]);
}
// metres from a dig's line, and how high its floor is there
function at({ pts }, x, z) {
  let far = Infinity, y = pts[0][2] ?? 0;
  for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); if (d < far) { far = d; y = (a[2] ?? 0) + ((b[2] ?? 0) - (a[2] ?? 0)) * t; } }
  return pts.length > 1 ? [far, y] : [Math.hypot(x - pts[0][0], z - pts[0][1]), y];
}

// the height of the ground at a place; `shapes`: (x, z, y) => y, each with a last word, to raise or press it
export function height(list, shapes, x, z) {
  const all = list.map((d) => [d, ...at(d, x, z)]), calm = all.reduce((k, [d, far]) => (d.wild ? k : Math.min(k, smooth(1, 5, far - d.half))), 1); // near anything that is not wild the canyons' walls are straight and their floors flat
  const even = all.reduce((k, [d, far, floor]) => (floor > -2 ? k : Math.min(k, smooth(5.5, 10, far - d.half))), 1); // and where a tunnel's roof is the floor, the ground beside it is as high as that, or there would be a step between them
  const rough = noise(x / 6 + 11, z / 6) * 1.6 * calm, hill = 5.4 + 2.4 * noise(x / 9 + 3, z / 9); let y = Infinity;
  for (const [{ half, wild, top = TOP }, far, floor] of all) {
    const d = far - half - (wild ? rough : 0), high = floor > TOP - 1.5, rise = Math.max(0, top - floor);
    y = Math.min(y, floor + rise * Math.max(0, Math.min(1, (d - SHY) / LEAN)) + hill * (high ? smooth(0.5, 2, d) : smooth(2.6, 4.2, d)) + (wild ? (noise(x / 7, z / 7 + 60) - 0.5) * 0.5 * smooth(0, -3, d) * calm * even + 0.035 + (0.05 * calm - 0.035) * even : 0) - 0.05);
  }
  if (y === Infinity) y = TOP + hill;
  for (const s of shapes) y = s(x, z, y);
  return y;
}

// Roofs that close a dug way. Where a canyon runs over it its floor lies on top, at 0, and everywhere else solid ice. The ceiling follows the floor
// down, `head` metres above it, in steps of a metre, and begins where there is room for it: a ramp is open to the sky until then.
// `cut`: round ways left open, for a pane or a hole. `through`: round ways left open in the ice from 0 up, and not in the floor under it, for a tunnel that runs over this one. `over`: the open ways above it, `high`: the ways on top of the ice; both as digs.
export function lid(list, { head = 3.5, cut = [], through = [], over = [], high = [] } = {}) {
  const roofs = [], sky = over.map((d) => ({ pts: d.pts, half: d.half + 2.2 })), trod = high.map((d) => ({ pts: d.pts, half: d.half + 1 }));
  const steps = new Map(); // ceiling height: the parts of the ways under it
  for (const { pts, half } of digs(list)) for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], n = Math.max(1, Math.ceil(Math.abs(b[2] - a[2]))), mix = (t) => a.map((v, k) => v + (b[k] - v) * t);
    for (let s = 0; s < n; s++) { const [p, q] = [mix(s / n), mix((s + 1) / n)], y = Math.round((Math.max(p[2], q[2]) + head) * 100) / 100; if (!steps.has(y)) steps.set(y, []); steps.get(y).push({ pts: [p, q].map((v) => v.slice(0, 2)), half: half + 3.6, butt: n > 1 }); }
  }
  const ice = new Map(), rest = new Map(), low = [...steps.keys()].sort((a, b) => a - b);
  for (const y of low) {
    const add = steps.get(y), higher = low.filter((v) => v > y).flatMap((v) => steps.get(v).filter((w) => w.butt)).map((w) => ({ ...w, half: w.half - 2 })), less = [...cut, ...higher]; // a lower ceiling ends where the slope up begins
    if (y < -0.4) roofs.push({ add, cut: less, y0: y, y1: 0, row: 1, cell: 1.25 });
    const from = Math.max(0, y); if (y < TOP - 0.4) ice.set(from, [...ice.get(from) ?? [], add]), rest.set(from, y > 0 ? less : cut);
  }
  // the ice over them, in one piece where its underside is hidden by a canyon's floor, or its front on the canyon would have a slit at every step
  for (const [from, adds] of ice) {
    const add = adds.flat(), less = [...rest.get(from), ...through, ...sky];
    roofs.push({ add, cut: less, y0: from, y1: TOP, row: 1, cell: 1.25, hide: high.length ? (from ? undefined : 'under') : from ? 'top' : 'both' }, { add, cut: [...less, ...trod], y0: TOP, y1: CAP, row: 1, cell: 2, hide: 'under' });
  }
  return roofs;
}
