// The vehicles: what each is, and how it drives. The browser of whoever drives it and the server both run this file,
// so a vehicle rolls the same in both. Who sits where, damage and wrecks are in ../cars.js; the look is in garage.js.
// Driving takes the same input as walking: a direction to go, seen from the way the driver looks. The vehicle turns
// itself that way. `jump` is the handbrake of the buggy and the boost of the bike.
import * as S from './shared.js';
import { glance, past } from './glance.js';
import { kick, reel } from './tumble.js';
import { climb, hop } from './bike-climb.js';

// Metres and seconds. half, tall: the box that walls and rocks stop. long, wide, high: the body that shots hit (half
// lengths, and the height). seats: how far right, up and back of the vehicle's middle each rider's feet are; the first one drives.
// ram: speed above which hitting someone hurts, and damage for each m/s beyond it. fixed: its gun does not turn but points where the vehicle
// does, and a bot shoots at most this far to either side of the nose, in radians; a person's nose follows where they look.
export const KINDS = {
  buggy: { name: 'BUGGY', gun: 'buggyrail', hp: 320, half: 1.25, tall: 1.3, long: 2.1, wide: 1.25, high: 1.05, seats: [[-0.48, 0.5, 0.1], [0.48, 0.5, 0.1]],
    top: 31, back: 11, pull: 19, brake: 34, turn: 2.5, grip: 5.5, ram: [9, 6], eye: [8, 3.4] },
  bike: { name: 'HOVER BIKE', gun: 'bolts', hp: 160, half: 0.8, tall: 1.4, long: 1.5, wide: 0.5, high: 0.95, seats: [[0, 0.42, 0.35]], hover: true,
    top: 27, back: 27, pull: 34, boost: 48, turn: 6, ram: [12, 4.5], eye: [6, 2.2], fixed: 0.2 },
};
// Their guns, in the terms of level.js. Only the driver fires them, and they are never picked up.
export const GUNS = {
  // Six railguns in one block, fired together: `grid` is how many barrels across and down, and how many metres apart that way. The beams run
  // side by side, further apart than someone on foot is wide: one column or two hit them, 36 or 72 of their 100. All six, 108, hit only a vehicle.
  buggyrail: { name: 'BUGGY RAIL', kind: 'beam', reload: 1000, damage: 18, pellets: 6, grid: [3, 2, 0.75, 0.45], push: 1.5, colour: 0x00e5ff },
  // `dart`: its shots are drawn by bolts.js, and its gun by bike-gun.js
  bolts: { name: 'PLASMA BOLTS', kind: 'rocket', bolt: true, dart: true, sound: 'plasma', reload: 87, speed: 75, damage: 11, radius: 1.1, push: 1, self: 0, burst: 24, refill: 4000, open: true, colour: 0xff1ae0 },
};
// where barrel n of a gun with a `grid` is, as metres [right, up] of the middle: from the top left, row by row
export function barrel({ grid: [across, down, wide, high] }, n) { return [(n % across - (across - 1) / 2) * wide, ((down - 1) / 2 - Math.floor(n / across)) * high]; }
// where that barrel's beam starts, for someone who aims along d from `mid`. The outer ones are as far out as the vehicle is wide, so beside a
// wall that leans over it, one of them can be in the wall: that beam starts just in front of it.
export function beside(w, n, d, mid) {
  const [x, y] = barrel(w, n), l = Math.hypot(d[0], d[2]) || 1, r = [-d[2] / l, 0, d[0] / l], u = [r[1] * d[2] - r[2] * d[1], r[2] * d[0] - r[0] * d[2], r[0] * d[1] - r[1] * d[0]];
  const out = Math.hypot(x, y), way = r.map((v, i) => (v * x + u[i] * y) / out), far = Math.min(out, Math.max(0, S.rayWorld(mid, way) - 0.05)); return mid.map((v, i) => v + way[i] * far);
}
export const BOOST = 5.2, REFILL = 5; // seconds a full boost lasts, and takes to fill again. It fills whenever the bike does not boost, from whatever is left
const AGAIN = 0.2; // run empty with the button still held, it boosts again by itself at this much of a full one; let go and pressed, at once
// When a gun that was ready at `ready` and fires at `now` is ready again. Shots go out only when a frame is drawn, so most are a little late.
// That little is taken off the next wait: otherwise 87 ms would be 100 at 60 frames a second. Not after a rest, when there is nothing to make up.
export const again = (ready, now, wait) => (now - ready < Math.min(wait, 34) ? ready : now) + wait;
export const REACH = 3.6; // how near someone must be to get in, from the vehicle's middle

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const ahead = (yaw) => [-Math.sin(yaw), -Math.cos(yaw)];
// where a rider's feet are, and any other point given as [right, up, back] of the vehicle's middle
export function spot(c, [x, y, z]) { const s = Math.sin(c.yaw), k = Math.cos(c.yaw); return [c.p[0] + k * x + s * z, c.p[1] + y, c.p[2] - s * x + k * z]; }
// a rider's feet; on a slope never under the ground beside the vehicle
export function seat(c, i) { const p = spot(c, KINDS[c.kind].seats[i]); if (S.ground) p[1] = Math.max(p[1], S.ground.height(p[0], p[2]) + 0.2); return p; }

// the places on the ground behind a vehicle where its wheels, or the wind under it, throw up dust; none in the air
export function trailing(c) { const K = KINDS[c.kind]; return [-K.wide, K.wide].map((x) => spot(c, [x * 0.8, 0.3, K.long * 0.7])).filter((p) => { const y = under(p); p[1] = y; return c.p[1] - y < 1; }); }

// how high the ground or the top of a box is under a place, looking down from a little above it
const under = (p) => p[1] + 0.6 - S.rayWorld([p[0], p[1] + 0.6, p[2]], [0, -1, 0]);

// Standing still or nearly, with its middle over a drop and a corner of it on an edge: its wheels find nothing to push on there.
const beached = (c, K) => Math.hypot(...c.v) < 4 && [[-1, -1], [-1, 1], [1, -1], [1, 1]].some(([x, z]) => c.p[1] - under([c.p[0] + x * K.half * 0.98, c.p[1], c.p[2] + z * K.half * 0.98]) < 0.35);

// Thrown about: v is the speed it gets, w how it turns and tips (knock() in tumble.js).
export function jolt(c, v, w) { c.v = c.v.map((x, i) => x + v[i]); kick(c, w); }
// Turns and tips on by itself, for the server while somebody's own browser drives it: how it leans, as which way it points comes from there.
export function sway(c, dt) { if (!c.reel) return; const { yaw } = c; c.ground = c.p[1] - under(c.p) < 0.35; reel(c, KINDS[c.kind], dt); c.yaw = yaw; }

// c: { kind, p, v, yaw, fuel, reel }. input as for walking, or null when nobody drives. `others`: [{ p, half }] to bump into.
// Returns how hard it hit something, in m/s, or 0. `help`: what Vehicle Assist does to it in this step (vehicle-assist.js), or nothing.
export function drive(c, input, dt, others = [], help = null) {
  const K = KINDS[c.kind], sin = Math.sin(input?.yaw ?? 0), cos = Math.cos(input?.yaw ?? 0);
  c.half = K.half; c.tall = K.tall; c.fuel ??= 1;
  let dx = input ? -sin * input.f + cos * input.s : 0, dz = input ? -cos * input.f - sin * input.s : 0;
  const len = Math.hypot(dx, dz); if (len > 0) { dx /= len; dz /= len; }
  const bend = () => { if (help?.turn) { const s = Math.sin(help.turn), k = Math.cos(help.turn); [dx, dz] = [k * dx + s * dz, k * dz - s * dx]; } }; bend();
  const push = Math.min(1, len), gap = c.p[1] - under(c.p); c.ground = gap < 0.35 || (!!help?.grip && beached(c, K));
  c.boosting = false; const held = 1 - reel(c, K, dt); // how much of the steering is left while a blast turns it
  if (K.hover) {
    // it slides over the ground: any direction at once, with the nose following where the driver looks
    if (!input?.jump || c.fuel >= AGAIN) c.dry = false; const boost = c.boosting = !!input?.jump && c.fuel > 0 && !c.dry;
    c.fuel = boost ? Math.max(0, c.fuel - dt / BOOST) : Math.min(1, c.fuel + dt / REFILL); if (c.fuel === 0) c.dry = true;
    if (boost && !len) { [dx, dz] = ahead(c.yaw); bend(); }
    const top = boost ? K.boost : K.top * push, pull = (input ? (boost ? K.pull * 1.4 : len ? K.pull : 16) : 9) * (c.ground ? 1 : 0.45) * dt;
    const x = dx * top - c.v[0], z = dz * top - c.v[2], l = Math.hypot(x, z), k = l > pull ? pull / l : 1;
    c.v[0] += x * k; c.v[2] += z * k;
    c.yaw = wrap(c.yaw + (input ? Math.max(-K.turn * dt, Math.min(K.turn * dt, wrap(input.yaw - c.yaw) * Math.min(1, 12 * dt))) * held : 0));
  } else {
    const [fx, fz] = ahead(c.yaw), slip = (input?.jump ? 0.25 : 1) * (1 - 0.75 * (1 - held)); // the handbrake lets it slide round, and so does a blast
    let u = c.v[0] * fx + c.v[2] * fz, w = -c.v[0] * fz + c.v[2] * fx, turn = 0;
    if (len) {
      const to = Math.atan2(-dx, -dz), off = wrap(to - c.yaw), rear = input.f < -0.3 && Math.abs(off) > 1.9;
      const steer = Math.max(-1, Math.min(1, (rear ? wrap(off + Math.PI) : off) * 2.6)), want = (rear ? -K.back : K.top * (Math.abs(off) > 1.2 ? 0.45 : 1)) * push;
      turn = steer * K.turn * Math.max(0.25, Math.min(1, Math.abs(u) / 6)) * (1 - 0.4 * Math.min(1, Math.abs(u) / K.top)) * (input.jump ? 1.5 : 1);
      if (c.ground) { const step = (Math.sign(want) !== Math.sign(u) && Math.abs(u) > 1 ? K.brake : Math.abs(want) < Math.abs(u) ? 14 : K.pull) * dt; u += Math.max(-step, Math.min(step, want - u)); }
    } else if (c.ground) u -= Math.sign(u) * Math.min(Math.abs(u), (input ? 7 : 11) * dt);
    if (c.ground) { if (input?.jump) u -= Math.sign(u) * Math.min(Math.abs(u), 9 * dt); w *= Math.exp(-K.grip * slip * dt); } else turn *= 0.35;
    c.yaw = wrap(c.yaw + turn * held * dt);
    const [gx, gz] = ahead(c.yaw), keep = c.ground ? 1 : 0; // on the ground the speed ahead turns with it; in the air it does not
    c.v[0] = keep ? gx * u - gz * w : fx * u - fz * w; c.v[2] = keep ? gz * u + gx * w : fz * u + fx * w;
  }
  c.v[1] = Math.max(-50, c.v[1] - S.GRAVITY * dt);

  let hard = 0;
  for (const o of others) { // another vehicle: pushed apart, and what drives them together is lost
    const x = c.p[0] - o.p[0], z = c.p[2] - o.p[2], d = Math.hypot(x, z) || 0.01, room = K.half + o.half + 0.35;
    if (d >= room || Math.abs(c.p[1] - o.p[1]) > 1.8) continue;
    c.p[0] += x / d * (room - d) * 0.5; c.p[2] += z / d * (room - d) * 0.5;
    const into = (c.v[0] * x + c.v[2] * z) / d; if (into < 0) { c.v[0] -= into * 1.25 * x / d; c.v[2] -= into * 1.25 * z / d; hard = Math.max(hard, -into); }
  }
  const n = Math.max(1, Math.ceil(Math.hypot(...c.v) * dt / 0.3)), t = dt / n;
  for (let i = 0; i < n; i++) {
    const from = [...c.p], fast = help && Math.hypot(c.v[0], c.v[2]);
    for (const a of [0, 2]) {
      const before = [...c.p]; if (!S.slide(c, a, c.v[a] * t)) continue;
      // over a low edge, else stopped by it, springing back a little
      const flat = [...c.p]; c.p = [before[0], before[1] + 0.7, before[2]];
      if (!S.blocked(c.p, c.tall, c.half) && !S.slide(c, a, c.v[a] * t)) { S.slide(c, 1, -0.7); continue; }
      if (c.boosting && hop(c, before, a, t)) continue; // a boosting bike gets over more
      c.p = flat; if (help && past(c, before, a, help, t)) continue;
      hard = Math.max(hard, Math.abs(c.v[a])); if (help) help.met = Math.max(help.met ?? 0, Math.abs(c.v[a])); c.v[a] *= -0.2 * (1 - (help?.slip ?? 0));
    }
    if (K.hover && S.ground && climb(c, t)) continue; // up a steep bank
    const speed = [c.v[0], c.v[2]], fall = c.v[1];
    if (S.ground) S.onto(c, from);
    if (S.slide(c, 1, c.v[1] * t)) { c.v[1] = 0; }
    if (S.ground) {
      S.onto(c, from);
      // rolling: it rises and falls with the ground, so that a hump at speed throws it into the air
      if (c.p[1] - S.ground.height(c.p[0], c.p[2]) < 0.02 && !S.ground.steep(c.p[0], c.p[2])) { const [sx, sz] = S.ground.slope(c.p[0], c.p[2]); c.v[1] = Math.max(-30, Math.min(10, c.v[0] * sx + c.v[2] * sz)); if (fall < c.v[1] - 9) hard = Math.max(hard, (c.v[1] - fall) * 0.5); }
    }
    const lost = Math.hypot(speed[0] - c.v[0], speed[1] - c.v[2]); if (lost > 4) hard = Math.max(hard, lost); // a cliff
    if (help) { help.met = Math.max(help.met ?? 0, lost); glance(c, fast, help.slip ?? 0); }
  }
  return hard > 3 ? hard : 0;
}

// how far along the ray o + d * t it meets the vehicle's body, or Infinity
export function rayCar(o, d, c, grow = 0) {
  const K = KINDS[c.kind], s = Math.sin(c.yaw), k = Math.cos(c.yaw), x = o[0] - c.p[0], z = o[2] - c.p[2];
  return S.rayBox([k * x - s * z, o[1] - c.p[1], s * x + k * z], [k * d[0] - s * d[2], d[1], s * d[0] + k * d[2]], [-K.wide - grow, -grow, -K.long - grow], [K.wide + grow, K.high + grow, K.long + grow]);
}
// which way the side faces that such a ray meets, or null when it starts inside
export function faceCar(o, d, c) {
  const K = KINDS[c.kind], s = Math.sin(c.yaw), k = Math.cos(c.yaw), x = o[0] - c.p[0], z = o[2] - c.p[2], r = [k * d[0] - s * d[2], d[1], s * d[0] + k * d[2]];
  const at = S.entered([k * x - s * z, o[1] - c.p[1], s * x + k * z], r, [-K.wide, 0, -K.long], [K.wide, K.high, K.long]); if (at < 0) return null;
  const n = -Math.sign(r[at]); return at === 1 ? [0, n, 0] : at === 0 ? [k * n, 0, -s * n] : [s * n, 0, k * n];
}
// how far a point is from the body
export function offCar(p, c) {
  const K = KINDS[c.kind], s = Math.sin(c.yaw), k = Math.cos(c.yaw), x = p[0] - c.p[0], z = p[2] - c.p[2];
  return Math.hypot(Math.max(0, Math.abs(k * x - s * z) - K.wide), Math.max(0, c.p[1] - p[1], p[1] - c.p[1] - K.high), Math.max(0, Math.abs(s * x + k * z) - K.long));
}
// Keeps someone on foot out of a vehicle's body, pushed out by the nearest side. On top of it they stay where they are.
export function shove(e, cars) {
  for (const c of cars) {
    if (e.p[1] > c.p[1] + KINDS[c.kind].high - 0.1 || e.p[1] + S.tall(e) < c.p[1]) continue;
    const K = KINDS[c.kind], s = Math.sin(c.yaw), k = Math.cos(c.yaw), x = e.p[0] - c.p[0], z = e.p[2] - c.p[2], a = k * x - s * z, b = s * x + k * z;
    const half = e.half ?? S.HALF, gx = K.wide + half - Math.abs(a), gz = K.long + half - Math.abs(b); if (gx <= 0 || gz <= 0) continue;
    const q = gx < gz ? [Math.sign(a) * gx, 0] : [0, Math.sign(b) * gz], to = [e.p[0] + k * q[0] + s * q[1], e.p[1], e.p[2] - s * q[0] + k * q[1]];
    if (S.ground) { const y = S.ground.height(to[0], to[2]); if (y > to[1] + 1) continue; to[1] = Math.max(to[1], y); } // up a bank, but not into a cliff
    if (!S.blocked([to[0], to[1] + 0.3, to[2]], e.half && e.tall, e.half)) e.p = to;
  }
}
// Throws a readable reason if a level's `vehicles` are wrong: [{ kind, p, yaw }].
export function checkVehicles(list) {
  if (!Array.isArray(list) || list.length > 16) throw new Error('level: vehicles must be a list of at most 16');
  list.forEach((c, i) => { if (!Object.hasOwn(KINDS, c.kind) || !Array.isArray(c.p) || c.p.length !== 3 || !c.p.every(Number.isFinite) || !Number.isFinite(c.yaw)) throw new Error(`level: vehicle ${i} needs a kind of ${Object.keys(KINDS).join(' or ')}, a place and a yaw`); });
}
