// The third-person camera: where it stands, and which way to shoot from there. Only how one player sees their own
// game: nothing here is sent, and the server does not know who uses it. A shot still starts at the shooter's eye and is
// judged by the server as ever (sim.js), so all that changes is the way it is sent: at the point under the crosshair.
import * as S from './shared.js';
import { lowTunnel } from './slots.js';

// metres from the eye: to the right, up, and back along the line of sight. In a passenger's seat it has to clear the vehicle.
export const FOOT = { side: 0.62, up: 0.28, back: 2.7 }, SEAT = { side: 0, up: 1.3, back: 6 };
const GAP = 0.3, ROOM = 0.16; // how far it keeps from a wall behind it, and to each side of its own middle
export const NEAR = 0.6; // nearer to the eye than this, your own figure would fill the picture, so it is not drawn

// Third person is a choice in Settings, and V or the camera button on a touch screen switches it while you play. While you zoom it is first person, and whoever drives has the vehicle's own camera.
export const views = (setting, { zooming = 0, watching = false, driving = false } = {}) => setting === 'third' && !zooming && !watching && !driving;

const along = (o, d, t) => o.map((x, i) => x + d[i] * t);
// How far from `o` along `d`, at most `far`, a camera fits: its middle and four corners round it all have to be clear.
function clear(o, d, far, u, v, ray) {
  let room = ray(o, d) - GAP;
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const off = u.map((x, i) => (x * a + v[i] * b) * ROOM), l = Math.hypot(...off), way = off.map((x) => x / l);
    room = Math.min(room, ray(along(o, way, Math.max(0, Math.min(l, ray(o, way) - 0.02))), d) - GAP); // a corner that is itself in a wall starts just short of it
  }
  return Math.max(0, Math.min(far, room));
}
// eye: the player's own. Returns `from`, beside the head, which the line of sight goes through, and `at`, the camera,
// on that line `room` metres behind it. It never has a wall, a roof or the ground between itself and the player.
export function stand(eye, yaw, pitch, { side, up, back } = FOOT, ray = S.rayWorld) {
  const d = S.dir(yaw, pitch), right = [Math.cos(yaw), 0, -Math.sin(yaw)], top = [Math.sin(yaw) * Math.sin(pitch), Math.cos(pitch), Math.cos(yaw) * Math.sin(pitch)];
  const out = right.map((x) => x * side); out[1] += up;
  const l = Math.hypot(...out), way = out.map((x) => x / l), from = along(eye, way, clear(eye, way, l, d, [0, 1, 0], ray));
  const room = clear(from, d.map((x) => -x), back, right, top, ray);
  return { from, d, room, at: along(from, d, -room) };
}

// In a crouch tunnel there is no room for that: a wall, the roof or the sloped floor is behind you however you look, and the camera jumped by up to 3 m from one picture to the next.
// There it stays in the tunnel's own smooth outline, behind the head while you look along the tunnel and close to it while you look across, so it moves only as fast as you turn.
// Over the last metres in front of a mouth it goes over from the one to the other.
//   feet: where you stand. low: how far down you are, 0 to 1. Returns what stand() does, and k: how much of that is the tunnel's, and hold: how far back it stands by that alone
export const TIGHT = { side: 0.3, up: 0.2, back: 1.7 };
export function within(s, eye, feet, low, yaw) {
  const t = low > 0.01 && S.slots.length ? lowTunnel(S.slots, feet) : null; if (!t) return { ...s, k: 0, hold: s.room };
  const k = t.k * low, { d } = s, hold = TIGHT.back * t.in(d) ** 2, at = t.keep([eye[0] + Math.cos(yaw) * TIGHT.side, eye[1] + TIGHT.up, eye[2] - Math.sin(yaw) * TIGHT.side].map((v, i) => v - d[i] * hold));
  const from = s.from.map((v, i) => v + (at[i] + d[i] * hold - v) * k), room = s.room + (hold - s.room) * k; return { ...s, from, room, at: along(from, d, -room), k, hold };
}
// how far back the camera is now: at once closer when something is behind you, and gently back. `was`: how far it was, leaving the tunnel out.
// By a low tunnel's mouth, whose edges come and go behind you as you move, it is not at once but quickly
export function ease(was, s, open, dt) { const soft = Math.min(1, s.k * 3), room = was + (open - was) * (open < was ? 1 - soft * Math.exp(-12 * dt) : 1 - Math.exp(-7 * dt)); return { room, back: room + (s.hold - room) * s.k }; }

// How far along the line of sight the thing under the crosshair is. others: [{ p: feet, low }]; reach: how near a shot
// may pass someone and still hit (level.js `wide`, and projectile assist). Aimed that near to someone, what counts is
// how far off they are, not the wall behind them. metal(from, d): how far to a vehicle.
export function under(from, d, others, reach = 0.1, metal = () => Infinity, ray = S.rayWorld) {
  let far = Math.min(220, ray(from, d), metal(from, d));
  for (const pad of reach > 0.1 ? [0.1, reach] : [0.1]) {
    let best = Infinity;
    for (const { p, low, h = S.stature({ low }), half, plate } of others) { // h, half: a creature's height and half its width; plate: a practice board (board.js)
      if (plate) { const t = plate.ray(from, d, pad).t; if (t < far && t < best) best = t; continue; }
      const front = S.rayPlayer(from, d, p, h, pad, half); if (front >= far || front >= best) continue;
      // level with the middle of them, if the line is inside their box there: then it is their head that a shot at the head meets
      const flat = d[0] * d[0] + d[2] * d[2], mid = flat > 1e-6 ? ((p[0] - from[0]) * d[0] + (p[2] - from[2]) * d[2]) / flat : front, q = along(from, d, mid);
      best = mid > front && S.rayPlayer(q, d, p, h, pad, half) === 0 ? mid : front;
    }
    if (best < Infinity) return best;
  }
  return far;
}
// The way to shoot from `eye` at the point `to`, and how far off that is. A wall in between stops the shot, and nothing on the screen says so.
export function shot(eye, to) {
  const v = to.map((x, i) => x - eye[i]), far = Math.hypot(...v) || 1, d = v.map((x) => x / far);
  return { d, far };
}
