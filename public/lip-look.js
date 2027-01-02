// @scry.entry
// id: code.arena-lip-look~1e230a23
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:rendering", "rendering", "ice-level", "lip"]
// summary: >
//   Draws the thin low lips along the edges of bridges and ledges (lips.js): a bar 30 cm high with a rounded back, mitred where the edge turns. On the ice level it is
//   ice like everything else, and on any other level a plain bar that glows a little. Also: lip(), kerbs(), kerb, rail, edge of a bridge.
// rationale: >
//   A lip has no boxes, so nothing else would show where it is.
// applies: >
//   changing how the lips look, putting a lip on a level that is not made of ice
// seeded_questions:
//   - "How are the lips on the ice bridges drawn?"
//   - "lip-look.js"
// @scry.entry.end
import * as THREE from 'three';
import { plane, sheet } from './ice-pieces.js';
import { LIP, THICK } from './lips.js';

// seen from the end: from the foot on the floor's side over the top to the foot outside. It goes on a little way down in front of the edge, so that no slit shows
const ROUND = [[0.5, -0.02], [0.42, 0.72], [0.2, 0.97], [-0.2, 1], [-0.45, 0.72], [-0.56, -0.3]];
export function lip({ y, pts }) {
  const { pos, nor, quad } = sheet(), ways = pts.slice(1).map((b, i) => { const a = pts[i], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; }); // towards the floor
  const at = (i, [u, h]) => { const p = ways[Math.max(0, i - 1)], q = ways[Math.min(ways.length - 1, i)], k = THICK * u / (1 + p[0] * q[0] + p[1] * q[1]); return [pts[i][0] + (p[0] + q[0]) * k, y + LIP * h, pts[i][1] + (p[1] + q[1]) * k]; };
  for (let i = 0; i + 1 < pts.length; i++) for (let k = 0; k + 1 < ROUND.length; k++) plane(quad, at(i, ROUND[k]), at(i + 1, ROUND[k]), at(i + 1, ROUND[k + 1]), at(i, ROUND[k + 1]), 2.5);
  for (const [i, turn] of [[0, 1], [pts.length - 1, 0]]) for (let k = 1; k + 2 < ROUND.length; k += 2) { const four = [0, k, k + 1, k + 2].map((j) => at(i, ROUND[j])); if (turn) four.reverse(); quad(...four); }
  return { pos, nor };
}
// for the levels that are not ice
export function kerbs(world, S) {
  const plain = S.lips.filter((l) => !l.board); if (!plain.length || S.look === 'ice') return; // wooden ones are drawn by hex-look.js
  const all = plain.map(lip), g = new THREE.BufferGeometry(); for (const [k, n] of [['position', 'pos'], ['normal', 'nor']]) g.setAttribute(k, new THREE.Float32BufferAttribute(all.flatMap((s) => s[n]), 3));
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0x9fdcf2, emissive: 0x15414f })); m.name = 'lips'; world.add(m);
}
