// Where the fighter model's head is, and how a crouched one stays on its own side of a wall.
import { SIZE, blocked } from './shared.js';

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
export function headOf(at, yaw, low, big = SIZE) {
  const s = Math.sin(yaw), c = Math.cos(yaw), k = low ? lean(at, yaw, big) : 1, [side, up, fore] = (low ? CROUCHED : STANDING).map((x) => x * big);
  return [at[0] + (c * side - s * fore) * k, at[1] + up, at[2] - (s * side + c * fore) * k];
}
// How far to draw a crouched one from where they are, so that the head is where shots meet it: [x, z].
export function drawnBack(at, yaw) {
  const k = 1 - lean(at, yaw), s = Math.sin(yaw), c = Math.cos(yaw), [side, , fore] = CROUCHED.map((x) => x * SIZE);
  return k ? [-(c * side - s * fore) * k, (s * side + c * fore) * k] : [0, 0];
}
