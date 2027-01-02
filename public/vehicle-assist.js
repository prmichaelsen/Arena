// @scry.entry
// id: code.arena-vehicle-assist~7a154816
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "topic:room-settings", "room-settings", "vehicle-assist", "buggy", "hover-bike", "steering"]
// summary: >
//   The room setting Vehicle Assist of ArenaCraft, 0 (off) to 10: whoever drives the buggy or the hover bike is steered past corners, walls, pillars and cliffs. It drives a copy
//   of the vehicle on for a moment; when that meets something, it tries turning a little to either side and takes the turn that gets furthest the way the driver wants.
//   powers(n) is what each step of the scale gives. Never for bots, never away from an opponent, never off a drop, and the view never turns. Also: vehicle-assist.js,
//   navigation assist, path assist, steering help, auto steer, look ahead, powers, most, sees, slip, reach, vehicleassist dial, glance.js.
// rationale: >
//   Vehicles were hard to drive because they stop dead on corners. The originator wanted help a player does not notice, and a scale up to nearly driving by itself to find the right amount.
// applies: >
//   changing how much Vehicle Assist does at a step or its normal value, asking why a vehicle does not go exactly where its driver looks, adding a danger that vehicles should not be
//   steered into, adding a kind of vehicle
// seeded_questions:
//   - "What does each step of Vehicle Assist do?"
//   - "Do bots get Vehicle Assist?"
//   - "Why does my buggy turn by itself near a wall?"
//   - "vehicle assist steering strength scale"
// @scry.entry.end
// Only the browser of whoever drives runs this (game.js), as that is where a person's vehicle is moved; the server drives bots' vehicles without it.
import * as V from './vehicles.js';
import * as S from './shared.js';

const DEG = Math.PI / 180;
// What each step of the scale gives, n from 1 to 10.
export const powers = (n) => ({
  most: 8 * n * DEG, // how far off the driver's own way it may steer, so never round
  sees: 0.3 + 0.1 * n, // seconds ahead that it looks
  slip: 0.1 * n, // the share that is kept of the speed a glancing touch would cost (glance.js)
  reach: 0.06 * n, // metres it may be moved aside to clear a corner that it just clips (glance.js)
  long: 0.04 * Math.max(0, n - 5), // what getting along at all counts beside getting where they want: from 6 on it also leaves a wall they drive straight at
});
const EVERY = 0.05; // seconds from one look ahead to the next, as long as nothing is in the way
const DT = 1 / 25; // the steps in which the copy drives
const TOUCH = 1.5; // m/s lost to a thing: less is no reason to steer
const LEAN = 0.2; // but it is for one that stands against it, which loses no more than it gains in a moment
const NEAR = 3; // metres: who is this near to where they are heading is somebody they mean to hit
const SLOW = 4, FREE = { most: 24 * DEG, sees: 1.2 }; // slower than that against something, it is stuck: until the way is clear it may steer off this much more, and looks at least this far ahead
const DROP = 2; // metres further down than they were going themselves: it does not steer there

// Drives a copy on for `sec` seconds, steered off by `turn`: how far it gets along (x, z), how much way it makes, what it meets and how low it ends. `at`: it gets to one of `aims` first.
function ahead(c, input, turn, sec, [x, z], aims) {
  const k = { kind: c.kind, p: [...c.p], v: [...c.v], yaw: c.yaw, fuel: c.fuel, dry: c.dry }, help = { turn, met: 0, grip: true }; let low = c.p[1], run = 0, foul = false, at = false;
  for (let t = 0; t < sec; t += DT) {
    const was = [...k.p]; V.drive(k, input, DT, [], help); run += Math.hypot(k.p[0] - was[0], k.p[2] - was[2]); low = Math.min(low, k.p[1]); foul ||= S.stormy(k.p) || S.overChasm(k.p[0], k.p[2]);
    if (aims && help.met < TOUCH) at ||= aims.some((q) => Math.hypot(q[0] - k.p[0], q[2] - k.p[2]) < NEAR && Math.abs(q[1] - k.p[1]) < 3);
  }
  const floor = k.p[1] - Math.min(50, S.rayWorld([k.p[0], k.p[1] + 0.6, k.p[2]], [0, -1, 0]) - 0.6);
  return { far: (k.p[0] - c.p[0]) * x + (k.p[2] - c.p[2]) * z, run, met: help.met, low: Math.min(low, floor), foul, at };
}
// which way (x, z) someone wants to go, or null when they let it roll
function wish(c, { f, s, yaw }) {
  const sin = Math.sin(yaw), cos = Math.cos(yaw), x = -sin * f + cos * s, z = -cos * f - sin * s, l = Math.hypot(x, z);
  return l > 0 ? [x / l, z / l] : c.boosting ? V.ahead(c.yaw) : null;
}
// A round of looking ahead: first as it is driven, and only when that meets something, turned to either side by a little and by more. One
// drive of a copy for each call, as all of them in one step would hold up the picture. Gives the turn to take once it is through, else null.
const TURNS = [0.25, 0.5, 0.75, 1].flatMap((k) => [k, -k]);
function look(r, n) {
  let { most, sees, long } = powers(n); if (r.stuck) { most = Math.min(powers(10).most, most + FREE.most); sees = Math.max(sees, FREE.sees); } const worth = (o) => o.far + long * o.run;
  if (!r.as) { r.as = ahead(r.c, r.input, 0, sees, r.way, r.aims); if (r.as.met < (r.stuck ? LEAN : TOUCH) || r.as.at) return 0; r.worth = worth(r.as) + 0.3; r.best = 0; r.i = 0;
    r.turns = TURNS.map((k) => k * most); if (r.was) r.turns.push(...[0, 1, -1].map((k) => r.was + k * most / 8).filter((t) => Math.abs(t) <= most + 1e-9)); return null; } // also what it does now, and a little more and less
  const turn = r.turns[r.i++], o = ahead(r.c, r.input, turn, sees, r.way);
  const gain = worth(o) - 1.5 * Math.abs(turn) + (turn * r.was > 0 ? 0.5 + 0.05 * r.as.run : 0);
  if (gain > r.worth && o.low > r.as.low - DROP && (!o.foul || r.as.foul)) { r.worth = gain; r.best = turn; }
  return r.i < r.turns.length ? null : r.best;
}
// As drive() in vehicles.js, with n of the scale. aims(): where the opponents are.
export function drive(c, input, dt, others, n, aims) {
  if (!n || !input) { delete c.help; return V.drive(c, input, dt, others); }
  const h = c.help ??= { turn: 0, goal: 0, wait: 0, round: null }, { slip, reach } = powers(n);
  if (!h.round && (h.wait -= dt) <= 0) {
    const way = wish(c, input);
    if (way) h.round = { c: { kind: c.kind, p: [...c.p], v: [...c.v], yaw: c.yaw, fuel: c.fuel, dry: c.dry }, input: { ...input }, way, aims: aims?.(), was: h.goal, stuck: h.stuck || (h.pressed > 0 && Math.hypot(c.v[0], c.v[2]) < SLOW) }; else { h.goal = 0; h.wait = EVERY; }
  }
  if (h.round) { const turn = look(h.round, n); if (turn !== null) { h.stuck = turn !== 0 && h.round.stuck; h.goal = turn; h.round = null; h.wait = turn ? 0 : EVERY; } }
  // it comes on within a tenth of a second and goes more slowly, so that neither is felt
  h.turn += (h.goal - h.turn) * (1 - Math.exp(-dt / (h.goal ? 0.1 : 0.2))); if (Math.abs(h.turn) < 1e-4) h.turn = 0;
  const help = { turn: h.turn, slip, reach, grip: true, side: h.side, stuck: !!h.side || (h.pressed > 0 && Math.hypot(c.v[0], c.v[2]) < SLOW) }, hard = V.drive(c, input, dt, others, help);
  h.side = help.aside;
  if (h.side) { h.round = null; h.goal = 0; h.pressed = 0.3; } else h.pressed = help.met > 0.05 ? 0.3 : Math.max(0, (h.pressed ?? 0) - dt); // it is going aside: no steering as well
  return hard;
}
// for aims(): everybody on the page that somebody might want to run over or ram. `people`: id -> { snaps, dead, side }
export const rivals = (people, myId, mate) => [...people].filter(([id, w]) => id !== myId && !w.dead && !w.paused && w.snaps?.length && !mate(w)).map(([, w]) => w.snaps.at(-1).p);
