// How bots fly with the jetpack: where to, how to steer there, and when to come down.
// A flight is plain data, kept in the bot's `ai.fly`:
//   { to: where it lands, over: the height it crosses at, steep: climb first and cross after, born: when it took off,
//     air: ms it may stay up over `to` to fight, up: since when it does, down: it gave up and lands where it is,
//     burn: whether it is thrusting }
// Before it takes off, a flight is flown on a copy of the bot with the game's own physics. One that hits something,
// lands elsewhere or would use most of the tank is not flown.
import * as S from './public/shared.js';

// How bots of each difficulty fly: ms on the ground between flights, at least and at most, and ms in the air to fight.
// Newbies cannot leave it alone: they take off with less in the `tank` (0.75 of it for the others) and with nobody about
// they fly `anywhere`, not only to high places.
export const FLYING = {
  newbie: { rest: [0, 200], air: 5000, tank: 0.4, anywhere: true },
  easy: { rest: [5000, 9000], air: 1000 },
  normal: { rest: [2000, 5000], air: 2500 },
  hard: { rest: [1000, 2500], air: 3500 },
  brutal: { rest: [0, 1000], air: 4500 },
};
const ABOVE = 1.2; // this near to its landing place, it lets itself down
const NEAR = 3, FAR = 35, RISE = 2.5; // how far off a place is worth flying to, and how much higher a high place is
const SPARE = 0.3; // share of the tank that must be left on landing
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const floor = (x, y, z) => y - S.rayWorld([x, y, z], [0, -1, 0]);

// The keys to press now. It changes nothing but f.burn. `at`: where to hover, instead of going down at `to`.
export function pilot(e, f, at) {
  const go = at ?? f.to, x = go[0] - e.p[0], z = go[2] - e.p[2], far = Math.hypot(x, z);
  const climb = f.steep && !at && far > ABOVE && e.p[1] < f.over - 1.5 && e.p[1] < f.to[1] + 0.5;
  const high = !at && far < ABOVE ? f.to[1] - 5 : f.over;
  const rise = e.p[1] + e.v[1] * 0.35 - high;
  f.burn = rise < (f.burn ? 0.5 : -0.3); // bursts, not a flicker
  // nothing slows it in the air, so it steers by what its speed lacks of the speed it wants
  const pace = climb ? 0 : Math.min(S.SPEED, far * 2.5) / (far || 1), vx = x * pace - e.v[0], vz = z * pace - e.v[2];
  return { f: +(Math.hypot(vx, vz) > 1.2), s: 0, jump: f.burn, yaw: Math.atan2(-vx, -vz) };
}

// Seconds it can still thrust: what is in the tank, or less if the jetpack itself is about to go.
export const thrustLeft = (b, now) => Math.min((b.fuel ?? 1) * S.JET_BURN, (b.has.jetpack - now) / 1000 - 0.2);

// Whether a flight to `to` gets there with enough left, tried on a copy. Returns the flight or null.
export function flight(b, to, now, high = 0) {
  for (const steep of [false, true]) {
    const f = { to: [...to], over: Math.max(b.p[1], to[1]) + 2 + high, steep, born: now, air: 0, burn: false };
    const e = { p: [...b.p], v: [...b.v], ground: b.ground, jet: true, unaided: true, swift: b.swift, slowed: b.slowed, float: b.float, haste: b.haste, fuel: b.fuel ?? 1 }, had = thrustLeft(b, now);
    let used = 0, t = 0;
    for (; t < 5; t += 1 / 30) {
      S.move(e, pilot(e, f), 1 / 30); if (e.thrust) used += 1 / 30;
      if (e.flung || used > had - SPARE * S.JET_BURN || (e.ground && t > 0.3)) break;
    }
    f.burn = false;
    if (e.ground && t > 0.3 && t < had && flat(e.p, to) < 2.5 && Math.abs(e.p[1] - to[1]) < 1) return f;
  }
  return null;
}

// Somewhere level to land beside a fight, or null: a random place 8 to 18 m from the bot and not on top of the enemy.
function beside(b, foe) {
  const turn = Math.random() * 2 * Math.PI, r = 8 + Math.random() * 10, x = b.p[0] + Math.sin(turn) * r, z = b.p[2] + Math.cos(turn) * r, y = floor(x, b.p[1] + 6, z);
  if (Math.abs(y - b.p[1]) > 5.9 || Math.hypot(foe.p[0] - x, foe.p[2] - z) < 6 || S.blocked([x, y + 0.05, z])) return null;
  return [[1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5]].every(([i, j]) => Math.abs(floor(x + i, y + 1.5, z + j) - y) < 1) ? [x, y, z] : null;
}

// A flight worth making now, or null. It tries one place each time it is asked, so that asking stays cheap.
// `places`: the level's places to be; `foe`: whoever it sees; `only`: the one place it wants to be.
export function takeOff(b, now, { places, foe, only, air, tank = 0.75, anywhere }) {
  if (thrustLeft(b, now) < tank * S.JET_BURN) return null;
  let to = only;
  if (!to) {
    const high = places.filter((p) => p[1] > b.p[1] + (anywhere && !foe ? -8 : RISE) && p[1] < b.p[1] + 25 && flat(p, b.p) > NEAR && flat(p, b.p) < FAR && !(foe && flat(p, foe.p) > 45));
    if (high.length && !(foe && Math.random() < 0.25)) to = high[Math.floor(Math.random() * high.length)];
    else if (foe) to = beside(b, foe);
  }
  if (!to || flat(to, b.p) > 60) return null;
  const f = flight(b, to, now, foe ? 2 + Math.random() * 2 : 0);
  if (f && foe) f.air = air;
  return f;
}

// One moment of a flight: the keys to press. Lands early when the tank asks for it.
export function flying(b, f, now, foe) {
  const left = thrustLeft(b, now), far = flat(f.to, b.p);
  if (!f.down && (left < 0.6 || now - f.born > f.air + 6000) && far > ABOVE) { // not going to get there: down here, if there is a floor
    const x = b.p[0] + b.v[0] * 0.3, z = b.p[2] + b.v[2] * 0.3, y = floor(x, b.p[1] + 0.5, z);
    if (b.p[1] - y < 60) { f.to = [x, y, z]; f.over = b.p[1]; f.down = true; }
  }
  // Over its landing place with someone to fight, it stays up and swings from side to side while it shoots.
  if (f.air > 0 && foe && (f.up || far < 8)) {
    f.up ??= now;
    if (now - f.up < f.air && left > far / S.SPEED + 1.5) {
      const l = flat(foe.p, b.p) || 1, side = 5 * Math.sign(Math.sin((now - f.up) / 350 + b.id));
      return pilot(b, f, [f.to[0] - (foe.p[2] - b.p[2]) / l * side, 0, f.to[2] + (foe.p[0] - b.p[0]) / l * side]);
    }
    f.air = 0;
  }
  return pilot(b, f);
}
