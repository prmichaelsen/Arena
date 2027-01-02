// @scry.entry
// id: code.arena-vehicle-tumble~864d15c2
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "topic:explosions", "explosions", "buggy", "hover-bike"]
// summary: >
//   How a blast turns and tips ArenaCraft's buggy and hover bike. knock() works out from where the blast is how fast it makes the vehicle turn round, pitch and
//   roll; kick() adds that to the vehicle; reel() runs it on, until the buggy has dropped back onto its wheels or the bike has swung level; raise() is how high a tipped
//   vehicle is drawn. The browser of whoever drives and the server both run it. Also: tumble.js, c.reel, spin, spin out, lean, tip over, two wheels, angular velocity, torque,
//   lever, rocket, grenade, Seismic Pulse, gravity gun pulls, off-centre hit, question 1887.
// rationale: >
//   Until 2027-01-02 a blast only gave a vehicle speed, so it slid aside without turning, which looked wrong.
// applies: >
//   changing how far an explosion turns or tips a vehicle, adding a vehicle, adding a gun with a push, changing drive() in vehicles.js
// seeded_questions:
//   - "Why does a rocket spin the buggy?"
//   - "Can a vehicle land on its roof?"
//   - "arenacraft vehicle blast rotation tumble.js"
// @scry.entry.end
// c.reel, while a vehicle is thrown about: { spin: how fast it turns round, lean: [pitch, roll], rate: how fast each of those changes }, in radians and
// seconds. Pitch is up at the nose, roll up at the right side. The box that walls stop and the body that shots hit stay upright: it lasts about a second.

// light: pushes below this, in m/s, turn nothing, or a burst of plasma would shake a vehicle all the time.
const LIGHT = 1, UNDER = 1.2; // UNDER: how much of a blast low down lifts the side it is on, as it gets beneath it; none of one above the roof
const MOST = { spin: 6, tip: [3.5, 4.5] }; // no blast turns it faster than that, nor pitches and rolls it, however many come at once
const FAR = 1.1; // radians: as far as it tips, so that it always comes back down the right way up
const DROP = 9, BOUNCE = 0.25; // wheels: how fast a tipped buggy falls back, and what is left of that as it lands
const SWAY = 30, CALM = 5; // a hover bike swings back level, a little past it, and comes to rest
const AIR = [5, 1]; // the same for either of them in the air, where nothing holds it
const GRIP = [3, 0.5]; // how fast the turning dies away on the ground, and in the air
const clamp = (x, a) => Math.max(-a, Math.min(a, x));

// What a blast at `at` does to the vehicle c of kind K: [pitch, turn, roll] in radians a second. `push`: the speed it gives the vehicle; less than 0 pulls.
export function knock(at, c, K, push) {
  const hard = Math.sign(push) * Math.max(0, Math.abs(push) - LIGHT); if (!hard) return [0, 0, 0];
  // as seen from the vehicle: x to its right, y up, z to its back
  const s = Math.sin(c.yaw), k = Math.cos(c.yaw), x = at[0] - c.p[0], z = at[2] - c.p[2], from = [k * x - s * z, at[1] - c.p[1] - K.high / 2, s * x + k * z], half = [K.wide, K.high / 2, K.long];
  // it strikes the nearest point of the body, and pushes at right angles to the side it is beside
  const on = from.map((v, i) => clamp(v, half[i])), d = from.map((v, i) => clamp(v, half[i] - Math.min(0.3, half[i] * 0.6)) - v), l = Math.hypot(...d); if (l < 1e-6) return [0, 0, 0];
  const f = d.map((v) => v / l); f[1] += UNDER * Math.min(1, Math.max(0, 0.75 - from[1] / K.high)); const all = hard / Math.hypot(...f);
  const [fx, fy, fz] = f.map((v) => v * all), [X, Y, Z] = half.map((h) => h * h);
  const turn = [(on[1] * fz - on[2] * fy) * 3 / (Y + Z), (on[2] * fx - on[0] * fz) * 3 / (X + Z), (on[0] * fy - on[1] * fx) * 3 / (X + Y)]; // lever times push, over how hard a box is to turn
  const top = [MOST.tip[0], MOST.spin, MOST.tip[1]]; return turn.map((w, i) => top[i] * Math.tanh(w / top[i]));
}
export function kick(c, w) {
  if (!w || !w.some((x) => Math.abs(x) > 0.02)) return;
  const r = c.reel ??= { spin: 0, lean: [0, 0], rate: [0, 0] };
  r.spin = clamp(r.spin + w[1], MOST.spin); r.rate = [clamp(r.rate[0] + w[0], MOST.tip[0]), clamp(r.rate[1] + w[2], MOST.tip[1])];
}
// One step of it. Turns c.yaw, and returns how far the driver has lost it, 0 to 1. c.ground says whether it stands on something.
export function reel(c, K, dt) {
  const r = c.reel; if (!r) return 0;
  c.yaw += r.spin * dt; r.spin *= Math.exp(-GRIP[c.ground ? 0 : 1] * dt); const lost = Math.min(1, Math.abs(r.spin) / 3);
  for (const i of [0, 1]) {
    const was = r.lean[i];
    if (c.ground && !K.hover) { // on two wheels: it falls back onto all four
      if (was || Math.abs(r.rate[i]) > 0.3) r.rate[i] -= Math.sign(was || r.rate[i]) * DROP * dt; else r.rate[i] = 0;
      r.lean[i] += r.rate[i] * dt; if (was * r.lean[i] < 0 || (!was && !r.rate[i])) { r.lean[i] = 0; r.rate[i] *= BOUNCE; }
    } else { const [back, calm] = c.ground ? [SWAY, CALM] : AIR; r.rate[i] -= (back * was + calm * r.rate[i]) * dt; r.lean[i] += r.rate[i] * dt; }
    if (Math.abs(r.lean[i]) > FAR) { r.lean[i] = clamp(r.lean[i], FAR); r.rate[i] = 0; }
  }
  if (Math.abs(r.spin) < 0.05 && [...r.lean, ...r.rate].every((x) => Math.abs(x) < 0.02)) c.reel = null;
  return lost;
}
// How much higher the middle of a tipped vehicle is, so that the side it stands on is not in the ground. `gap`: how high above the ground it is anyway.
export function raise([pitch, roll], K, gap) { return Math.max(0, Math.abs(Math.sin(roll)) * K.wide * 0.85 + Math.abs(Math.sin(pitch)) * K.long * 0.7 - (K.hover ? 0.28 : 0) - Math.max(0, gap)); }
