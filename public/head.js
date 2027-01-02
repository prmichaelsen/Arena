// Where the fighter model's head is, and how a crouched one stays on its own side of a wall.
import { SIZE, blocked, boxes } from './shared.js';

export const HEAD = 0.25; // its radius
// From the feet: to its right, up, and forward. Measured from the model; crouched, it leans out in front of the body.
const STANDING = [-0.03, 1.57, 0.18], CROUCHED = [0.25, 0.94, 0.58];

// Crouched right up against something thinner than about 0.4 m, the head would come out on its far side. How much of the way
// out in front it may go, 1 for all of it: what is solid stops the head as it stops the body.
export function lean(at, yaw, big = SIZE) {
  const s = Math.sin(yaw), c = Math.cos(yaw), [side, up, fore] = CROUCHED.map((x) => x * big), r = HEAD * big;
  const free = (k) => !blocked([at[0] + (c * side - s * fore) * k, at[1] + up - r, at[2] - (s * side + c * fore) * k], r, r); // its lower half: the upper may touch a low ceiling
  if (free(1)) return 1;
  let near = 0, far = 1; for (let i = 0; i < 6; i++) { const mid = (near + far) / 2; if (free(mid)) near = mid; else far = mid; }
  return near;
}
// Crouched within 3 m of a low wall that is made to hide behind (`cover` on its box), they keep their head below its top: by how
// many metres it is lower than elsewhere. None at all when that would not hide it: in a jump, or for somebody made bigger.
const NEAR = 3, MOST = 0.2, walls = new WeakMap(); // the walls of each level
export function tuck(at, big = SIZE) {
  if (!walls.has(boxes)) walls.set(boxes, boxes.filter((b) => b.cover));
  let down = 0;
  for (const b of walls.get(boxes)) {
    if ([0, 2].some((i) => at[i] < b.min[i] - NEAR || at[i] > b.max[i] + NEAR) || at[1] < b.min[1] - 0.1) continue;
    const over = at[1] + (CROUCHED[1] + HEAD) * big + 0.02 - b.max[1]; if (over <= MOST) down = Math.max(down, over);
  }
  return down;
}
export function headOf(at, yaw, low, big = SIZE) {
  const s = Math.sin(yaw), c = Math.cos(yaw), k = low ? lean(at, yaw, big) : 1, [side, up, fore] = (low ? CROUCHED : STANDING).map((x) => x * big);
  return [at[0] + (c * side - s * fore) * k, at[1] + up - (low ? tuck(at, big) : 0), at[2] - (s * side + c * fore) * k];
}
// How far to draw a crouched one from where they are, so that the head is where shots meet it: [x, z].
export function drawnBack(at, yaw) {
  const k = 1 - lean(at, yaw), s = Math.sin(yaw), c = Math.cos(yaw), [side, , fore] = CROUCHED.map((x) => x * SIZE);
  return k ? [-(c * side - s * fore) * k, (s * side + c * fore) * k] : [0, 0];
}
