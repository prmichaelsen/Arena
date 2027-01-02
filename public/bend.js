// A gun with `lock` (level.js) bends its shot towards someone near the crosshair. sim.js decides every shot with this, and
// the page draws the same rings round the crosshair with it (lockon.js), so what lights up is what the shot will follow.
// `lock` is { rings, pulls }: three rings round the crosshair, the outer first, in radians, and how much of the way to them
// a full charge bends the shot for someone in each. The bend is that pull times the charge.
import { WIDE, stature, rayWorld } from './shared.js';

const sub = (a, b) => a.map((x, i) => x - b[i]), len = (v) => Math.hypot(...v), unit = (v) => { const l = len(v) || 1; return v.map((x) => x / l); };
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], on = (o, d, t) => o.map((x, i) => x + d[i] * t);
const within = (x, lo, hi) => Math.min(Math.max(x, lo), hi);

// The point of someone's body nearest to a line, and how many radians off the line it is. Infinity if they are behind.
function offBy(o, d, e) {
  if (e.plate) { const { q, along, off } = e.plate.closest(o, d); return { q, off: along < 1 ? Infinity : Math.atan2(off, along) }; }
  const h = e.h ?? stature(e), half = e.half ?? WIDE; let q = [e.p[0], e.p[1] + h / 2, e.p[2]], t = 0;
  for (let i = 0; i < 4; i++) { // closest points of the line and the body, each found from the other in turn
    t = Math.max(0, dot(sub(q, o), d)); const c = on(o, d, t);
    q = [within(c[0], e.p[0] - half, e.p[0] + half), within(c[1], e.p[1], e.p[1] + h), within(c[2], e.p[2] - half, e.p[2] + half)];
  }
  t = dot(sub(q, o), d);
  return { q, off: t < 1 ? Infinity : Math.atan2(len(sub(q, on(o, d, t))), t) };
}
// The one the shot would bend to: whoever in the rings is nearest to the crosshair and can be seen.
// folk: [{ p: feet, low }], and { h, half }, height and half a width, for a creature, or { plate } for a practice board (board.js). Returns { e, ring: 0 outer to 2 inner, at: the point it bends to }, or null.
export function lockOn(lock, o, d, folk, ray = rayWorld) {
  let best = null;
  for (const e of folk) {
    const { q, off } = offBy(o, d, e); if (off > lock.rings[0] || off >= (best?.off ?? Infinity)) continue;
    // the middle of their body, as high as the crosshair is on it; or else any part that is in sight
    const h = e.h ?? stature(e), y = within(q[1], e.p[1] + 0.2, e.p[1] + h - 0.2), edge = [0, 2].map((i) => q[i] * 0.8 + e.p[i] * 0.2);
    const at = (e.plate ? e.plate.spots(q) : [[e.p[0], y, e.p[2]], ...[h - 0.2, h / 2, 0.2].map((up) => [e.p[0], e.p[1] + up, e.p[2]]), [edge[0], y, edge[1]]])
      .find((p) => { const to = sub(p, o); return ray(o, unit(to)) >= len(to) - 0.01; });
    if (at) best = { e, off, at, ring: lock.rings.findLastIndex((r) => off <= r) };
  }
  return best;
}
// The way a shot goes from `o`, aimed along `d`: straight stretches, each { o, d, len }, the last without an end. It leaves along
// the aim and bends more and more, until beside whoever it is after it has come `share` (0 to 1) of the way over to `at`.
const STEPS = 16;
export function wayOf(o, d, at, share) {
  const far = dot(sub(at, o), d); if (!(share > 0) || far < 1) return [{ o, d, len: Infinity }];
  const over = sub(at, on(o, d, far)).map((x) => x * share); if (len(over) < 0.02) return [{ o, d, len: Infinity }]; // dead ahead
  const pts = Array.from({ length: STEPS + 1 }, (_, i) => on(o, d, far * i / STEPS).map((x, j) => x + over[j] * (i / STEPS) ** 2));
  const way = pts.slice(1).map((p, i) => { const v = sub(p, pts[i]); return { o: pts[i], d: unit(v), len: len(v) }; });
  return [...way, { o: pts[STEPS], d: unit(d.map((x, i) => x * far + 2 * over[i])), len: Infinity }];
}
