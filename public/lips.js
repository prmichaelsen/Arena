// @scry.entry
// id: code.arena-lips~c5f46d23
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:movement", "movement", "topic:level-design", "level-design", "ice-level", "lip", "rail"]
// summary: >
//   Thin low lips along the edges of floors in ArenaCraft: whoever runs or slides out over such an edge is held back, a jump goes over it, and
//   whoever comes in from outside is let through, so that a leap lands as it would without one. They also run aslant. Also: lips, hold(), rail,
//   edge of a bridge, falling off, stay landed, kerb, ledge, level format, 30 cm, step-up, STEP, wooden board on Mirewood's tree platforms that stops shots, ray(), faces().
// rationale: >
//   A box as low as this stops nobody: the game lifts whoever runs at it by up to a metre, over it and off the edge.
// applies: >
//   making a bridge or a ledge easier to stay on, adding a low rail, a player who is held at an edge, or falls off one that has a lip
// seeded_questions:
//   - "How do I keep players from sliding off a ledge in ArenaCraft?"
//   - "Why does a low box not stop anyone at an edge?"
//   - "lips level format"
// @scry.entry.end
// A level's `lips`: [{ y, pts: [[x, z], ...] }, ...]: the height of the floor, and a line along its edge with the floor on the right hand of
// whoever walks along it. No boxes stand there: shots and looks pass. A dash goes over them too. They are drawn by lip-look.js.
// A line may come back to where it began: a lip all the way round, which begins and ends on a straight stretch. With `board: true` it is a wooden board
// (Mirewood's tree platforms): shots and looks stop at it, and hex-look.js draws it.
export const LIP = 0.3, THICK = 0.14; // how high and how thick

// the place on a line of points nearest to (x, z): [how far off, and the way there from it as a length of 1]. Less than 0 off is outside. null beside its ends, which lie in walls, and further than NEAR from all of it
const NEAR = 1.5;
function beside(pts, x, z) {
  let best = null, squarest = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i]; if ((x < a[0] - NEAR && x < b[0] - NEAR) || (x > a[0] + NEAR && x > b[0] + NEAR) || (z < a[1] - NEAR && z < b[1] - NEAR) || (z > a[1] + NEAR && z > b[1] + NEAR)) continue;
    const dx = b[0] - a[0], dz = b[1] - a[1], t = ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), k = Math.max(0, Math.min(1, t));
    const u = x - a[0] - dx * k, w = z - a[1] - dz * k, far = Math.hypot(u, w);
    const l = Math.hypot(dx, dz), off = Math.abs(w * dx - u * dz) / l; // how far beside the line it is, drawn on past its ends
    if (best && (far > Math.abs(best[0]) + 1e-9 || (far > Math.abs(best[0]) - 1e-9 && off <= squarest))) continue; // nearest to a corner: the stretch it is further beside knows the side
    squarest = off; if ((i === 1 && t < 0) || (i === pts.length - 1 && t > 1)) { best = [far, 0, 0]; continue; }
    const side = w * dx - u * dz < 0 ? -1 : 1; best = far < 1e-6 ? [0, -dz / l, dx / l] : [side * far, side * u / far, side * w / far];
  }
  return best && (best[1] || best[2]) ? best : null;
}
// Holds a body e on the floor side of the lips, if it was there at `was`, a moment ago. `half`: half its width. True when it moved the body.
// Whoever runs at one and jumps a moment too late would have lost their run-up to it, and fall short of where they leap to. So the speed it took is kept in e.brink, for LATE s, and off() gives it back.
const LATE = 0.2, FAST = 4;
export function hold(lips, e, half, was) {
  const { p, v } = e, room = half + THICK / 2; let moved = false;
  for (const { y, pts } of lips) {
    if (p[1] < y - 0.15 || p[1] >= y + LIP) continue;
    for (let turn = 0; turn < 2; turn++) { // twice, for a corner
      const d = beside(pts, p[0], p[2]); if (!d || Math.abs(d[0]) >= room || !(beside(pts, was[0], was[2])?.[0] > 0)) break;
      p[0] += d[1] * (room - d[0]); p[2] += d[2] * (room - d[0]); moved = true;
      const out = v[0] * d[1] + v[2] * d[2]; if (out < 0) { v[0] -= out * d[1]; v[2] -= out * d[2]; if (out < -FAST) e.brink = { v: [out * d[1], out * d[2]], left: LATE }; }
    }
  }
  return moved;
}
// for every step: lets the time run out, and when the body jumps gives it the speed back
export function off(e, jumps, dt) {
  if (jumps) { e.v[0] += e.brink.v[0]; e.v[2] += e.brink.v[1]; }
  if (jumps || (e.brink.left -= dt) <= 0) delete e.brink;
}

// The boards among the lips, for shots. For a ray from o along d: how far to the nearest one, if nearer than `far`. `box` is rayBox of shared.js
function* met(lips, o, d, far) {
  for (const { y, pts, board } of lips) {
    if (!board) continue;
    const a = (y - o[1]) / d[1], b = (y + LIP - o[1]) / d[1], level = Math.abs(d[1]) < 1e-9; if (level ? o[1] < y || o[1] > y + LIP : Math.max(a, b) < 0 || Math.min(a, b) > far) continue; // never at its height
    for (let i = 1; i < pts.length; i++) {
      const [p, q] = [pts[i - 1], pts[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), x = (q[0] - p[0]) / l, z = (q[1] - p[1]) / l, turn = ([u, v, w]) => [u * x + w * z, v, w * x - u * z]; // along it, up, and across
      yield { o: turn([o[0] - p[0], o[1] - y, o[2] - p[1]]), d: turn(d), min: [0, 0, -THICK / 2], max: [l, LIP, THICK / 2], x, z };
    }
  }
}
export function ray(lips, o, d, far, box) { for (const m of met(lips, o, d, far)) far = Math.min(far, box(m.o, m.d, m.min, m.max)); return far; }
// which way the board faces that such a ray meets after `far` metres, or null. `side` is entered() of shared.js
export function faces(lips, o, d, far, box, side) {
  for (const m of met(lips, o, d, far + 1e-6)) { if (Math.abs(box(m.o, m.d, m.min, m.max) - far) > 1e-6) continue; const at = side(m.o, m.d, m.min, m.max); if (at < 0) continue; const s = -Math.sign(m.d[at]); return at === 1 ? [0, s, 0] : at === 0 ? [m.x * s, 0, m.z * s] : [-m.z * s, 0, m.x * s]; }
  return null;
}
