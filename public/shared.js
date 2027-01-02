// Movement, ray tests and level checks. The browser and the server both run this
// file, so a player and a bot obey exactly the same physics. Units are metres.
import { terrain, checkGround, CLIMB } from './terrain.js';
import { hold, off, ray as lipRay } from './lips.js';
import { keepIn, lowRoof, slotFloor, slotRay } from './slots.js';
import { floating, weight, floatOk } from './dash-float.js';
import { land, leafTops, standing as onTop, walkOn } from './leaf-landing.js';
import { lift, draw, crest } from './land-assist.js';
import { keepOn } from './crouch-edge.js';
import { climb } from './ladder.js';
import { ray as braceRay } from './braces.js';
import { leafLift, leafDraw } from './leaf-assist.js';
import { checkVehicles } from './vehicles.js';
import { into } from './storm.js';
import { above, sunk } from './death-bog.js';
import { checkSteps } from './steps.js';

export const HALF = 0.4, HEIGHT = 1.8, EYE = 1.6, STEP = 1; // STEP: ledge climbed without jumping
export const LOW = 1, LOW_EYE = 0.85, LOW_SPEED = 0.5; // crouched: height, eye height, share of running speed
export const tall = (e) => e.tall ?? (e.low ? LOW : HEIGHT); // a vehicle has a height and a half width of its own (vehicles.js)
// How big everyone is drawn and how big they are to a shot, set by the host (dials.js). SIZE 1 is the body above, WIDE its half width.
// Walls and floors always stop the body above, so whoever fits through a door at 1 does at any size.
export let SIZE = 1, WIDE = HALF;
export const stature = (e) => tall(e) * SIZE; // how high someone is to a shot
// The eyes go up and down with the size, but stay under a ceiling that is lower than they would be.
export const eyeUp = (e, up = e.low ? LOW_EYE : EYE) => (SIZE > 1 && e.p ? Math.max(up, Math.min(up * SIZE, 0.65 + rayWorld([e.p[0], e.p[1] + 0.8, e.p[2]], [0, 1, 0]))) : up * SIZE);
// Projectile assist, 0 to 10, set by the host: a shot a person fires meets bodies this many metres bigger on every side for
// each step of it. 0.05 makes 0.5 m at 10. Bots' shots never get it.
export const ASSIST = 0.05;
export const GAP = 6; // widest gap between platforms that can be walked across
const ACCEL = 10, AIR_ACCEL = 1.2, FLUNG = 2, FRICTION = 6, STOP = 3;

// Things that lie on the map besides guns and health, held for `lasts` ms or until death. A level lists one
// as an item: { p: [x, y, z], power: 'jetpack', 'haste' or 'speed', wait: ms before it comes back }.
export const POWERS = { jetpack: { name: 'JETPACK', lasts: 30000, colour: 0x37e0ff }, haste: { name: 'OVERDRIVE', lasts: 25000, colour: 0xffc21f }, speed: { name: 'SPEED', lasts: 40000, colour: 0xff3d9a } };
// How near someone must be to take an item: guns and power-ups within ITEM_REACH in every direction, health in an upright
// cylinder around it, HEALTH_REACH to each side and as high as a jump goes on this level, so that jumping over it takes it.
export const ITEM_REACH = 1.5, HEALTH_REACH = 2.5;
export function inReach(p, it) {
  const [x, y, z] = p.map((n, i) => n - it.p[i]);
  if (it.gun || it.power) return Math.hypot(x, y, z) <= ITEM_REACH;
  return Math.hypot(x, z) <= HEALTH_REACH && y >= -ITEM_REACH && y <= JUMP ** 2 / (2 * GRAVITY) + 0.25;
}
export const SPEED_BOOST = 1.5; // how many times faster someone with the speed power-up runs
// The jetpack replaces the jump: hold it to fly. A full tank lasts JET_BURN seconds and refills in JET_FILL,
// half that with overdrive. Climbs at up to JET_CLIMB m/s, and steers in the air far better than a jump.
export const JET_BURN = 6, JET_FILL = 6;
const JET_LIFT = 14, JET_CLIMB = 9, JET_STEER = 3.5;
function fly(e, input, dt) {
  e.fuel ??= 1;
  if (!input.jump) e.dry = false; // run empty, it starts again only when pressed again
  e.thrust = !!e.jet && !!input.jump && !e.dry && e.fuel > 0;
  if (!e.thrust) { e.fuel = Math.min(1, e.fuel + dt / (e.haste ? JET_FILL / 2 : JET_FILL)); return; }
  e.fuel = Math.max(0, e.fuel - dt / JET_BURN); e.dry = e.fuel === 0;
  if (e.ground) { e.ground = false; e.v[1] = Math.max(e.v[1], 3); }
  e.flung = false;
  if (e.v[1] < JET_CLIMB) e.v[1] = Math.min(JET_CLIMB, e.v[1] + (GRAVITY + JET_LIFT) * dt);
}

// The current level. setLevel replaces it in place, while the game runs.
export let SPEED, GRAVITY, JUMP, FRAG_LIMIT, WEAPONS = {}, SKY = 0;
export let boxes = [], pads = [], items = [], spawns = [], scenery = [], shows = [], belts = [], cranes = [], bounds;
export let VEHICLES = []; // where the level's vehicles stand (vehicles.js)
export let carGuns = true; // whether vehicles shoot: not in a match with a kit (kits.js)
export let vehiclesAlways = false; // a level that has them whatever the host's Vehicles setting says (the Sandbox)
export let GRID = null, LAND = null; // the ground as the level lists it, and its colours (land.js)
// A level of sloped ground may have one `chasm` to fall into: { y, min: [x, z], max: [x, z] }. Whoever is below y there is lost, as on a level in space.
export let chasm = null;
export let LOST = -Infinity; // who falls below this height is lost
export const overChasm = (x, z) => !!chasm && x > chasm.min[0] && x < chasm.max[0] && z > chasm.min[1] && z < chasm.max[1];
export let storm = null; // a blizzard that people are not to walk into (storm.js)
export let deathBog = null; // a bog that kills whoever stays in it (death-bog.js)
export const stormy = (p) => (!!storm && into(storm, p[0], p[2]) > storm.from) || (!!deathBog && above(deathBog, p[0], p[2])); // is that place in it, or over a death bog? Nothing that a match needs may lie there
export let ground = null; // the level's sloped ground (terrain.js), or null on a level made of boxes alone
// Fog, for a level that has `fog`: { colour, near, far, sight }. It is thick when it ends within THICK metres: from `far` on
// nothing can be seen, the sky included (game.js), and bots see nobody further off than `sight` (sim.js).
export const THICK = 80;
export let fog = null, SIGHT = Infinity, murk = false; // murk: the fog is thick
// Bogs: round pools { x, z, r, y }, `y` being the water's surface over ground that dips below it. See mired().
export let bogs = [];
export let melt = []; // pools of meltwater to be drawn (ice-melt.js)
export let slots = []; // narrow tunnels that run aslant (slots.js)
export let lips = []; // low rails along the edges of floors (lips.js)
export let ladders = [], braces = []; // what people climb (ladder.js), and crossed bars that stop shots (braces.js)
export let leafLanding = false; // Leaf Landing, a room setting: people land on bunches of leaves (leaf-landing.js)
const leaves = () => leafTops({ ground, boxes, pads, walks, wood });
export const onLeaves = (p, off) => leafLanding && onTop(leaves(), p, off); // are these feet on one, or that close over or under it?
let helpTo = Infinity; // a level's `helpTo`: a height above which Land Assist helps nobody onto anything, as where nobody is meant to get out
export let crouchEdge = false; // Crouch stops you at edges, a room setting (crouch-edge.js)
export let assisted = true; // Land Assist, a room setting: a jump a little short of an edge still lands on it (land-assist.js)
export let circles = []; // places on the floor that play music (music.js)
// Thin ice: boxes marked `pane`. They stop people, shots and bots' eyes as any box does, and blasts besides, which reach through every other wall.
// People see through them, as they are drawn in public/thin-ice.js. Mark one `bare` as well.
export let panes = [];
// does a pane keep a blast at `at` from a body? Only when it lies before every one of the `spots` given
export const paned = (at, ...spots) => panes.length > 0 && spots.every((q) => { const v = q.map((x, i) => x - at[i]), far = Math.hypot(...v); return far > 0.01 && panes.some((b) => rayBox(at, v.map((x) => x / far), b.min, b.max) < far); });
export let switches = []; // boxes that open a menu when shot (chooser.js)
export let look; // how a level is drawn, when it has a way of its own: 'swoop' (swoop.js)
export let wood = null; // a forest's trunks and stones, for the browser to draw (forest.js)
export let walks = null; // wooden walkways between trees (tree-walks.js), for the browser to draw (walks.js)
export function setLevel(l) {
  ({ speed: SPEED, gravity: GRAVITY, jump: JUMP, fragLimit: FRAG_LIMIT } = l.rules); SIZE = l.rules.size ?? 1; WIDE = HALF * SIZE;
  for (const [k, w] of Object.entries(l.unlisted ?? {})) if (!Object.hasOwn(l.weapons, k)) Object.defineProperty(l.weapons, k, { value: w }); // guns only some have, as the infected of Outbreak: in no list of guns, as they cannot be counted (kits.js)
  WEAPONS = l.weapons; SKY = l.sky; boxes = l.boxes; pads = l.pads; items = l.items; spawns = l.spawns; scenery = l.scenery ?? []; shows = l.shows ?? []; belts = l.belts ?? []; cranes = l.cranes ?? [];
  GRID = l.ground ?? null; LAND = l.land ?? null; chasm = l.chasm ?? null; storm = l.storm ?? null; deathBog = l.deathBog ?? null;
  fog = l.fog ?? null; murk = !!fog && fog.far < THICK; SIGHT = fog?.sight ?? Infinity; bogs = l.bogs ?? []; wood = l.wood ?? null; walks = l.walks ?? null; look = l.look;
  VEHICLES = l.vehicles ?? []; vehiclesAlways = !!l.vehiclesAlways;
  carGuns = l.carGuns !== false;
  switches = l.switches ?? []; slots = l.slots ?? []; lips = l.lips ?? []; ladders = l.ladders ?? []; braces = l.braces ?? []; melt = l.melt ?? []; circles = l.circles ?? [];
  leafLanding = !!l.rules.leafLanding && !!(wood || walks);
  crouchEdge = !!l.rules.crouchEdge; assisted = l.rules.landAssist !== false; helpTo = l.helpTo ?? Infinity;
  panes = boxes.filter((b) => b.pane);
  const seen = maps.get(boxes);
  if (seen) { ({ bounds, gx, gz, gw, gd, grid, ground } = seen); standing = seen; crates = seen.crates; LOST = chasm?.y ?? bounds.min[1] - 12; return; }
  ground = l.ground ? terrain(l.ground) : null;
  bounds = { min: [0, 1, 2].map((i) => Math.min(...boxes.map((b) => b.min[i]))), max: [0, 1, 2].map((i) => Math.max(...boxes.map((b) => b.max[i]))) };
  if (ground) for (const i of [0, 1, 2]) { bounds.min[i] = Math.min(bounds.min[i], ground.min[i]); bounds.max[i] = Math.max(bounds.max[i], ground.max[i]); }
  LOST = chasm?.y ?? bounds.min[1] - 12;
  // sort the boxes into squares of the map, so that a big level costs little more than a small one
  gx = Math.floor(bounds.min[0] / CELL); gz = Math.floor(bounds.min[2] / CELL);
  gw = Math.floor(bounds.max[0] / CELL) - gx + 1; gd = Math.floor(bounds.max[2] / CELL) - gz + 1;
  grid = Array.from({ length: gw * gd }, () => []);
  const span = (lo, hi, from, n) => [Math.max(0, Math.floor((lo - 1.6) / CELL) - from), Math.min(n - 1, Math.floor((hi + 1.6) / CELL) - from)];
  const squares = (b) => {
    const [x0, x1] = span(b.min[0], b.max[0], gx, gw), [z0, z1] = span(b.min[2], b.max[2], gz, gd), list = [];
    for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) list.push(grid[z * gw + x]);
    return list;
  };
  for (const b of boxes) for (const q of squares(b)) q.push(b);
  crates = (l.crates ?? []).map(crateBox);
  const inSquares = crates.map(squares); crates.forEach((b, i) => inSquares[i].forEach((q) => q.push(b)));
  standing = { bounds, gx, gz, gw, gd, grid, ground, crates, inSquares, gone: 0 };
  maps.set(boxes, standing);
}
// Crates that blow up when shot: a level's `crates`, each { p: the middle of its underside }. The ones that are standing
// lie in the map's squares with the boxes, so they stop people and shots just as a box does. setCrates says which are
// gone, as a number with one bit for each. The rules are in crates.js, the look in public/crates.js.
export const CRATE = 1.4; // how long each side is
export let crates = [];
let standing = { gone: 0 };
const crateBox = ({ p }) => ({ min: [p[0] - CRATE / 2, p[1], p[2] - CRATE / 2], max: [p[0] + CRATE / 2, p[1] + CRATE, p[2] + CRATE / 2] });
export function setCrates(gone) {
  const changed = gone ^ standing.gone; if (!changed) return;
  crates.forEach((b, i) => { if (changed >> i & 1) for (const q of standing.inSquares[i]) if (gone >> i & 1) q.splice(q.indexOf(b), 1); else q.push(b); });
  standing.gone = gone;
}
const CELL = 5, maps = new WeakMap();
let grid = [], gx = 0, gz = 0, gw = 0, gd = 0;
// The boxes within 1.6 m of a place, which is the widest vehicle's half width and a little, and a few more. Off the map there is no square, so all of them.
// `half`: for a body that is wider than that, those within half its width.
const NONE = [];
export const around = (p, half = 0) => { // further than a square outside the map there is no box to meet
  if (half > 1.6) return wideAround(p, half - 1.6);
  const x = Math.floor(p[0] / CELL) - gx, z = Math.floor(p[2] / CELL) - gz;
  return x >= 0 && z >= 0 && x < gw && z < gd ? grid[z * gw + x] : x < -1 || z < -1 || x > gw || z > gd ? NONE : boxes;
};
function wideAround(p, more) { // every square that a wide body may touch; a box in two of them comes twice, which does no harm
  const at = (v, from, n) => Math.max(0, Math.min(n - 1, Math.floor(v / CELL) - from)), list = [];
  for (let z = at(p[2] - more, gz, gd); z <= at(p[2] + more, gz, gd); z++) for (let x = at(p[0] - more, gx, gw); x <= at(p[0] + more, gx, gw); x++) list.push(...grid[z * gw + x]);
  return list;
}
// Every level in the file, each complete: the first is the file itself, the rest share its guns and,
// unless they say otherwise, its rules and sky.
export const allLevels = ({ levels = [], ...first }) => [{ id: 'arena', name: 'Arena', about: '', ...first },
  ...levels.map((l) => ({ ...l, weapons: first.weapons, sky: l.sky ?? first.sky, rules: { ...first.rules, ...l.rules } }))];
// Throws a readable reason if a level would break the game.
export function checkLevel(l) {
  const need = (ok, why) => { if (!ok) throw new Error(`level: ${why}`); };
  const num = Number.isFinite, vec = (a) => Array.isArray(a) && a.length === 3 && a.every(num);
  for (const k of ['boxes', 'pads', 'items', 'spawns']) need(Array.isArray(l[k]), `${k} must be a list`);
  for (const k of ['speed', 'gravity', 'jump', 'fragLimit']) need(num(l.rules?.[k]) && l.rules[k] > 0, `rules.${k} must be above 0`);
  need(num(l.sky), 'sky must be a colour');
  need(l.fill === undefined || (num(l.fill) && l.fill >= 0 && l.fill <= 16), 'fill must be 0 to 16');
  if (l.levels !== undefined) {
    need(Array.isArray(l.levels), 'levels must be a list');
    const every = allLevels(l);
    every.forEach((x, i) => need(/^[\w-]{1,32}$/.test(x.id) && x.name && typeof x.name === 'string' && every.findIndex((y) => y.id === x.id) === i, `level ${i} needs a name and an id of its own`));
    for (const x of every.slice(1)) try { checkLevel(x); } catch (e) { throw new Error(`${x.name}: ${e.message}`); }
  }
  need(l.boxes.length && l.boxes.length <= 4000, 'needs 1 to 4000 boxes');
  l.boxes.forEach((b, i) => need(vec(b.min) && vec(b.max) && num(b.c) && b.min.every((x, k) => x < b.max[k]), `box ${i} is malformed`));
  if (l.ground !== undefined) checkGround(l.ground);
  need(l.chasm === undefined || (num(l.chasm.y) && [...l.chasm.min, ...l.chasm.max].every(num)), 'chasm needs a height y and two corners');
  if (l.vehicles !== undefined) checkVehicles(l.vehicles);
  need(l.land === undefined || (num(l.land.floor) && num(l.land.wall)), 'land needs a floor and a wall colour');
  const land = l.ground && terrain(l.ground), over = (p) => land?.over(p[0], p[2]) ? p[1] - land.height(p[0], p[2]) : Infinity;
  l.pads.forEach((p, i) => need(vec(p.p) && vec(p.v), `pad ${i} is malformed`));
  l.items.forEach((p, i) => need(vec(p.p) && num(p.wait) && (p.power !== undefined ? Object.hasOwn(POWERS, p.power) : p.gun === undefined ? num(p.hp) : l.weapons?.[p.gun]?.ammo > 0), `item ${i} needs a place, a wait, and hp, a gun that has ammo, or a power of ${Object.keys(POWERS).join(' or ')}`));
  const guns = Object.entries(l.weapons || {});
  need(guns.length > 0 && guns.length <= 20, 'needs 1 to 20 weapons'); // from the 13th on they have no key of their own (PICKS in game.js)
  for (const [id, w] of guns) {
    need((!w.pierce && !w.bounces) || (w.kind === 'beam' && Number.isInteger(w.bounces ?? 0) && (w.bounces ?? 0) >= 0 && (w.bounces ?? 0) <= 5 && w.reach > 0 && w.reach <= 1000), `weapon ${id}: only a beam goes through people or bounces, 0 to 5 times, with a reach of up to 1000 m`);
    need(w.name && ['rocket', 'beam', 'pulse', 'cone', 'dash'].includes(w.kind), `weapon ${id} needs a name and a kind of rocket, beam, pulse, cone or dash`);
    need(num(w.damage) && num(w.reload) && w.reload >= 30, `weapon ${id} needs damage and a reload of at least 30`);
    if (w.kind === 'pulse') need(w.radius > 0, `weapon ${id} needs a radius`);
    if (w.kind === 'rocket') need(w.speed > 0 && w.radius > 0, `weapon ${id} needs speed and radius`);
    if (w.kind === 'cone') need(w.range > 0 && w.angle > 0 && w.angle < 1.5 && w.ramp >= 1 && w.warm > 0, `weapon ${id} needs a range, an angle, a ramp and a warm`);
    need(w.slow === undefined || (w.slow > 0 && w.slow <= 1 && w.slowFor > 0 && w.slowFor <= 5000), `weapon ${id}: slow must be above 0 and at most 1, with a slowFor of up to 5000 ms`);
    if (w.kind === 'dash') need(w.range > 0 && w.range <= 60 && w.lasts >= 50 && w.lasts <= 2000 && w.wing >= 0.5 && w.wing <= 12 && (w.bow === undefined || (w.bow >= 0 && w.bow <= 6)) && (w.swift === undefined || (w.swift >= 1 && w.swift <= 3)) && (w.strike === undefined || (w.strike.from >= 0 && w.strike.full > w.strike.from && w.strike.full <= 90 && w.strike.more >= 0 && w.strike.more <= 2)) && w.least >= 0 && w.full > 0, `weapon ${id} needs a range, a time it lasts, a wing, a least damage and a full`);
    need(floatOk(w), `weapon ${id}: float must be 0 to 0.9, with a floatFor of up to 10000 ms`);
    for (const k of ['colour', 'push', 'pellets', 'spread', 'lift', 'drop', 'size', 'self', 'selfDown', 'ammo', 'range', 'wide', 'swap', 'burst', 'refill', 'spray', 'wild', 'charge', 'tap']) need(w[k] === undefined || num(w[k]), `weapon ${id}: ${k} must be a number`);
    need(w.size === undefined || (w.size > 0 && w.size <= 3), `weapon ${id}: size must be above 0 and at most 3`);
    need((w.pellets ?? 1) >= 1 && (w.pellets ?? 1) <= 20, `weapon ${id}: pellets must be 1 to 20`);
    need(w.how === undefined || typeof w.how === 'string', `weapon ${id}: how must be text`);
    need(w.sound === undefined || typeof w.sound === 'string', `weapon ${id}: sound must be text`);
    need(w.burst === undefined || (w.burst >= 1 && w.refill > 0), `weapon ${id}: burst must be at least 1, with a refill above 0`);
    need(w.spray === undefined || (w.spray >= w.spread && w.wild >= 1), `weapon ${id}: spray must be at least its spread, with a wild of at least 1`);
    need(w.charge === undefined || (w.kind === 'beam' && w.charge >= 100 && w.tap >= 1 && w.tap <= w.damage && !w.burst && !w.pellets), `weapon ${id}: charge is for a beam that fires one shot at a time, at least 100 ms, with a tap from 1 to its damage`);
    need(w.lock === undefined || (w.charge && ['rings', 'pulls'].every((k) => Array.isArray(w.lock?.[k]) && w.lock[k].length === 3 && w.lock[k].every((x) => num(x) && x > 0 && x <= 1)) && w.lock.rings[0] <= 0.5 && w.lock.rings[0] > w.lock.rings[1] && w.lock.rings[1] > w.lock.rings[2]),
      `weapon ${id}: lock is for a beam that charges, and needs three rings in radians, the outer first and at most 0.5, and three pulls above 0 and at most 1`);
    need(w.ammo === undefined || w.ammo >= 1, `weapon ${id}: ammo must be at least 1`);
  }
  need(guns.some(([, w]) => !w.ammo), 'needs a weapon without ammo, for people to start with');
  need(l.dummies === undefined || (Array.isArray(l.dummies) && l.dummies.length <= 12 && l.dummies.every((d) => vec(d) && !l.boxes.some((b) => hits([d[0], d[1] + 0.05, d[2]], b)))), 'dummies must be at most 12 places in the open');
  need(l.flyers === undefined || (Array.isArray(l.flyers) && l.flyers.length <= 6 && l.flyers.every((f) => f.name && typeof f.name === 'string' && Array.isArray(f.path) && f.path.length > 1
    && (f.from === undefined || (Number.isInteger(f.from) && f.from >= 0 && f.from < f.path.length)) && f.path.every((p) => vec(p) && !l.boxes.some((b) => hits(p, b))))), 'flyers must be at most 6, each with a name and a path in the open');
  for (const [k, a] of Object.entries(l.wanderers ?? {})) {
    need(['guns', 'powers'].includes(k) && vec(a?.min) && vec(a.max) && [0, 2].every((i) => a.max[i] - a.min[i] >= 8), `wanderers.${k}: only guns and powers, each with a min and a max at least 8 m apart`);
    const y = a.min[1], body = { min: [a.min[0], y + 0.05, a.min[2]], max: [a.max[0], y + HEIGHT, a.max[2]] };
    need(!l.boxes.some((b) => [0, 1, 2].every((i) => body.min[i] - (i === 1 ? 0 : HALF) < b.max[i] && body.max[i] + (i === 1 ? 0 : HALF) > b.min[i])), `wanderers.${k}: something stands in their way`);
    need([0, 1].every((i) => [0, 1].every((j) => l.boxes.some((b) => rayBox([[a.min, a.max][i][0], y + 0.1, [a.min, a.max][j][2]], [0, -1, 0], b.min, b.max) < 0.2))), `wanderers.${k}: a corner has no floor`);
  }
  need(l.shows === undefined || (Array.isArray(l.shows) && l.shows.length <= 12 && l.shows.every((s) => vec(s.p) && /^[\w-]+$/.test(s.model) && s.name && typeof s.name === 'string' && (s.tall === undefined || s.tall > 0))), 'shows must be at most 12 models, each with a place, a file and a name');
  need(l.switches === undefined || (Array.isArray(l.switches) && l.switches.length <= 8 && l.switches.every((s) => vec(s.p) && /^[\w-]+$/.test(s.menu) && s.name && typeof s.name === 'string')), 'switches must be at most 8 boxes, each with a place, a menu and a name');
  need(l.circles === undefined || (Array.isArray(l.circles) && l.circles.length <= 60 && l.circles.every((c) => vec(c.p) && typeof c.play === 'string' && /^[\w-]+$/.test(c.play))), 'circles must be at most 60 places, each with a track to play');
  need(l.belts === undefined || (Array.isArray(l.belts) && l.belts.length <= 40), 'belts must be a list of at most 40');
  l.belts?.forEach((b, i) => {
    need(vec(b.min) && vec(b.max) && b.min.every((x, k) => x < b.max[k]) && Array.isArray(b.v) && b.v.length === 2 && b.v.every(num), `belt ${i} is malformed`);
    const speed = Math.hypot(...b.v); need(speed > 0 && speed <= l.rules.speed * 2, `belt ${i} must move, at up to twice running speed`); // faster than that, nobody can turn off it or stop beside it
    need(l.boxes.some((x) => x.max[1] === b.max[1] && [0, 2].every((k) => x.min[k] <= b.min[k] && x.max[k] >= b.max[k])), `belt ${i} must lie on top of a box`);
  });
  need(l.crates === undefined || (Array.isArray(l.crates) && l.crates.length <= 30), 'crates must be a list of at most 30');
  (l.crates ?? []).forEach((c, i) => {
    need(vec(c.p), `crate ${i} is malformed`);
    const a = crateBox(c), meets = (b) => [0, 1, 2].every((k) => a.min[k] + 0.01 < b.max[k] && a.max[k] > b.min[k] + 0.01);
    need(!l.boxes.some(meets) && !l.crates.slice(0, i).some((o) => meets(crateBox(o))), `crate ${i} (${c.p}) is inside something`);
    need(l.boxes.some((b) => rayBox([c.p[0], c.p[1] + 0.1, c.p[2]], [0, -1, 0], b.min, b.max) < 0.2), `crate ${i} (${c.p}) has no floor`);
    need(!l.spawns.some((s) => hits([s[0], s[1] + 0.05, s[2]], a)), `crate ${i} (${c.p}) is on a spawn point`);
  });
  need(l.fog === undefined || (['colour', 'near', 'far'].every((k) => num(l.fog?.[k])) && l.fog.near >= 0 && l.fog.far > l.fog.near && (l.fog.far >= THICK || l.fog.sight > 0)), 'fog needs a colour and a near below its far, and thick fog a sight above 0');
  need(l.lips === undefined || (Array.isArray(l.lips) && l.lips.length <= 40 && l.lips.every((q) => num(q?.y) && Array.isArray(q.pts) && q.pts.length > 1 && q.pts.every((v) => Array.isArray(v) && v.length === 2 && v.every(num)))), 'lips must be at most 40, each with the height y of its floor and a line of at least two places [x, z] (lips.js)');
  need(l.ladders === undefined || (Array.isArray(l.ladders) && l.ladders.length <= 10 && l.ladders.every((q) => vec(q?.min) && vec(q.max) && q.min.every((v, i) => v < q.max[i]) && Array.isArray(q.face) && q.face.length === 2 && q.face.every(Number.isInteger) && Math.abs(q.face[0]) + Math.abs(q.face[1]) === 1)), 'ladders must be at most 10, each with two corners and a face of [1, 0], [-1, 0], [0, 1] or [0, -1] (ladder.js)');
  need(l.braces === undefined || (Array.isArray(l.braces) && l.braces.length <= 10 && l.braces.every((q) => vec(q?.min) && vec(q.max) && Array.isArray(q.panels) && q.panels.length <= 60 && q.panels.every((v) => (v.a === 0 || v.a === 2) && ['at', 'u', 'y', 'w', 'h'].every((k) => num(v[k])) && v.w > 0 && v.h > 0))), 'braces must be at most 10 groups of up to 60 panels (braces.js)');
  need(l.bogs === undefined || (Array.isArray(l.bogs) && l.bogs.length <= 40 && l.bogs.every((b) => ['x', 'z', 'r', 'y'].every((k) => num(b?.[k])) && b.r > 0)), 'bogs must be at most 40 pools, each with x, z, r and y');
  need(l.storm === undefined || ([...l.storm.min, ...l.storm.max, l.storm.from, l.storm.deep, l.storm.colour].every(num) && l.storm.deep > l.storm.from && l.spawns.every((s) => into(l.storm, s[0], s[2]) <= l.storm.from)), 'storm needs two corners, a colour and a from below its deep, and nobody starts in it');
  need(l.deathBog === undefined || ([...l.deathBog.min, ...l.deathBog.max, l.deathBog.y].every(num) && l.spawns.every((s) => !above(l.deathBog, s[0], s[2]))), 'deathBog needs two corners and a height, and nobody starts in it');
  need(l.crawls === undefined || (Array.isArray(l.crawls) && l.crawls.every((c) => Array.isArray(c) && c.length >= 4 && c.every(vec))), 'a crawl is a line of at least four places (crawl.js)');
  need(l.slots === undefined || (Array.isArray(l.slots) && l.slots.every((s) => vec(s?.a) && vec(s.b) && s.wide > 0 && (s.high === undefined ? !s.bed : s.high > 0))), 'a slot needs the two ends a and b of its floor, a wide, and a high when it has a bed (slots.js)');
  checkSteps(l.steps, l.boxes, need, { inBox: hits, down: (p, b) => rayBox(p, [0, -1, 0], b.min, b.max) });
  need(l.spawns.length, 'needs a spawn point');
  l.spawns.forEach((s, i) => {
    need(Array.isArray(s) && vec(s.slice(0, 3)) && (s.length === 3 || (s.length === 4 && num(s[3]))), `spawn ${i} is malformed`); // a fourth number: which way one looks there (facing.js)
    const p = [s[0], s[1] + 0.05, s[2]];
    need(!l.boxes.some((b) => hits(p, b)), `spawn ${i} (${s}) is inside a box`);
    need(over(p) >= 0, `spawn ${i} (${s}) is under the ground`);
    need(over(p) < 5 || l.boxes.some((b) => rayBox(p, [0, -1, 0], b.min, b.max) < 5), `spawn ${i} (${s}) has no floor`);
  });
}

const hits = (p, b, h = HEIGHT, w = HALF) =>
  p[0] + w > b.min[0] && p[0] - w < b.max[0] &&
  p[1] + h > b.min[1] && p[1] < b.max[1] &&
  p[2] + w > b.min[2] && p[2] - w < b.max[2];
export const blocked = (p, h = HEIGHT, w) => around(p, w).some((b) => hits(p, b, h, w)) || (slots.length > 0 && lowRoof(slots, p, h));

// If a changed level put a box where someone stands, move them to the nearest free spot.
export function unstick(p, h, w) {
  if (ground?.over(p[0], p[2])) p = [p[0], Math.max(p[1], ground.height(p[0], p[2]) + 0.02), p[2]];
  if (!blocked(p, h, w)) return p;
  let best = null, near = Infinity;
  for (let r = 0; r <= 8; r += 0.5) for (let a = 0; a < (r ? 12 : 1); a++) for (let y = 0; y <= 8; y += 0.5) {
    const d = Math.hypot(r, y); if (d >= near) continue;
    const q = [p[0] + Math.cos(a * Math.PI / 6) * r, p[1] + y + 0.02, p[2] + Math.sin(a * Math.PI / 6) * r];
    if (!blocked(q, w && h, w) && !(ground && q[1] < ground.height(q[0], q[2])) && rayWorld(q, [0, -1, 0]) < 20) { near = d; best = q; }
  }
  return best || [spawns[0][0], spawns[0][1] + 0.05, spawns[0][2]];
}

export function slide(e, axis, amount) {
  if (!amount) return false;
  const half = e.half ?? HALF;
  e.p[axis] += amount;
  let hit = false;
  for (const b of around(e.p, half)) {
    if (!hits(e.p, b, tall(e), half)) continue;
    hit = true;
    const lo = axis === 1 ? tall(e) : half, hi = axis === 1 ? 0 : half;
    e.p[axis] = amount > 0 ? b.min[axis] - lo - 1e-4 : b.max[axis] + hi + 1e-4;
  }
  return hit;
}

// The top of whatever is under someone's feet, no more than one step down, or null.
function footing(p, half = HALF) {
  let top = null;
  for (const b of around(p, half)) {
    const y = b.max[1];
    if (y <= p[1] + 0.01 && y >= p[1] - STEP && (top === null || y > top) &&
      p[0] + half > b.min[0] && p[0] - half < b.max[0] && p[2] + half > b.min[2] && p[2] - half < b.max[2]) top = y;
  }
  if (ground?.over(p[0], p[2]) && !ground.steep(p[0], p[2])) { const y = ground.height(p[0], p[2]); if (y <= p[1] + 0.01 && y >= p[1] - STEP && (top === null || y > top)) top = y; }
  if (slots.length) { const y = slotFloor(slots, p); if (y !== null && y <= p[1] + 0.01 && y >= p[1] - STEP && (top === null || y > top)) top = y; }
  return top;
}
// The conveyor belt under someone's feet, or null. A level's `belts` are { min, max, v: [east, south] }: the top of the
// box (which must also lie on one of `boxes`, level with its top; the floor will do) moves at v metres a second. `c` is its colour.
export const beltAt = (p) => belts.find((b) => Math.abs(p[1] - b.max[1]) < 0.1 && p[0] >= b.min[0] && p[0] < b.max[0] && p[2] >= b.min[2] && p[2] < b.max[2]) ?? null; // (a near edge counts, so there is no gap where two meet)
// Keeps someone out of the sloped ground: lifted onto it where it can be walked on, and pushed off it, to slide
// down, where it is too steep. `from` is where this step began. There is no way past the edge of the ground, unless it is endless.
const EDGE = 1;
export function onto(e, from) {
  if (!ground.endless) for (const a of [0, 2]) { const lo = ground.min[a] + EDGE, hi = ground.max[a] - EDGE; if (e.p[a] < lo || e.p[a] > hi) { e.p[a] = Math.max(lo, Math.min(hi, e.p[a])); e.v[a] = 0; } }
  for (let i = 0; i < 5; i++) {
    const up = ground.height(e.p[0], e.p[2]) - e.p[1]; if (up <= 0) return;
    const [sx, sz] = ground.slope(e.p[0], e.p[2]), rise = Math.hypot(sx, sz);
    if (rise <= CLIMB) {
      e.p[1] += up + 1e-4;
      if (blocked(e.p, tall(e), e.half)) break; // no headroom
      if (e.v[1] <= 0) { e.v[1] = 0; e.ground = true; }
      return;
    }
    const x = -sx / rise, z = -sz / rise, out = Math.min(up / rise, 1) + 1e-3, into = e.v[0] * x + e.v[2] * z;
    e.p[0] += x * out; e.p[2] += z * out;
    if (into < 0) { e.v[0] -= into * x; e.v[2] -= into * z; }
    if (e.v[1] < 0) { // falling on it: what presses into the slope is lost, the rest runs down it
      const k = (e.v[0] * x * rise + e.v[1] + e.v[2] * z * rise) / (1 + rise * rise);
      if (k < 0) { e.v[0] -= k * x * rise; e.v[1] -= k; e.v[2] -= k * z * rise; }
    }
    if (blocked(e.p, tall(e), e.half)) break;
  }
  // wedged: stay where the step began, able to jump out
  e.p = [from[0], Math.max(from[1], ground.height(from[0], from[2])), from[2]]; e.v[0] = e.v[2] = 0;
  if (e.v[1] <= 0) { e.v[1] = 0; e.ground = true; }
}
// Heading (dx, dz) off an edge: the nearest platform that way which is close enough, and
// level enough, to walk to. Returns { far, top } or null.
function across(p, dx, dz, half = HALF) {
  let best = null;
  for (const b of boxes) {
    if (b.slim || Math.abs(b.max[1] - p[1]) > STEP + 0.01) continue; // `slim`: a bar or post of a rail, nothing to walk on
    const gx = Math.max(b.min[0] - p[0], p[0] - b.max[0], half) - half, gz = Math.max(b.min[2] - p[2], p[2] - b.max[2], half) - half;
    if (Math.hypot(gx, gz) > GAP - 2 * half) continue; // the body is already its own width out from the edge
    const far = rayBox([p[0], 0, p[2]], [dx, 0, dz], [b.min[0] - half, -1, b.min[2] - half], [b.max[0] + half, 1, b.max[2] + half]);
    if (far < GAP * 1.5 && (!best || far < best.far)) best = { far, top: b.max[1] };
  }
  return best;
}

// ---------- bogs ----------
// Whoever has their feet in a bog's water runs at BOG_SPEED of their speed, and a jump from it is a low one that stays
// as slow until it lands, so hopping through is no quicker than wading. A jump pad, a blast or the jetpack carries
// someone out over it at full speed; so does a running jump from the bank. Crouching in it is no slower than wading.
export const BOG_SPEED = 0.45, BOG_JUMP = 0.6;
export const waterAt = (p) => (deathBog && sunk(deathBog, p) ? deathBog : bogs.find((b) => p[1] < b.y && p[1] > b.y - 3 && Math.hypot(p[0] - b.x, p[2] - b.z) < b.r))?.y ?? null; // how high the water is that these feet are in, or null
export const wet = (p) => waterAt(p) !== null;
function mired(e) {
  if (!bogs.length && !deathBog) return !!(e.mired = false);
  if (wet(e.p)) e.mired = !e.flung && !e.thrust; else if (e.ground || e.flung || e.thrust) e.mired = false;
  return e.mired;
}

function accelerate(v, dx, dz, wish, accel, dt) {
  const add = wish - (v[0] * dx + v[2] * dz);
  if (add <= 0) return;
  const s = Math.min(accel * wish * dt, add);
  v[0] += dx * s; v[2] += dz * s;
}

// ---------- the dash beam (a gun of kind 'dash') ----------
// It throws whoever fires it `range` metres along their aim in `lasts` ms, in a straight line, with a beam sliding out
// to each side of them. `dash` puts it on a body as plain data and move() then carries it out, in the browser for the
// player and in sim.js for the hits, so both go the same way. k is how much of it is done, 0 to 1.
const DASH_OUT = 10; // m/s kept when it ends
export const wingAt = (w, k) => 0.5 + (w.wing - 0.5) * k; // how far each beam reaches from the middle of the body
export const wingBack = (w, out) => (w.bow ?? 0) * (out / w.wing) ** 2; // how far behind the body a beam is `out` metres to the side: curved, like the arms of a crossbow
// How far it goes along d: further when aimed down (`strike`), and with the speed power-up (`swift`).
export const dashFar = (w, d, swift) => w.range * (1 + (w.strike ? w.strike.more * Math.max(0, Math.min(1, (Math.asin(Math.max(0, Math.min(1, -d[1]))) * 180 / Math.PI - w.strike.from) / (w.strike.full - w.strike.from))) : 0)) * (swift ? w.swift ?? 1 : 1);
export const dashDamage = (w, k, far = w.range) => Math.round(w.least + (w.damage - w.least) * Math.min(1, k * far / w.full)); // `full`: metres after which it does all of its damage
const stood = (e, p = e.p) => blocked([p[0], p[1] - 0.05, p[2]], tall(e), e.half) || !!(ground?.over(p[0], p[2]) && p[1] - ground.height(p[0], p[2]) < 0.05) || (slots.length > 0 && p[1] - (slotFloor(slots, p) ?? -Infinity) < 0.05); // something underfoot
export function dash(e, w, d) {
  const flat = Math.hypot(d[0], d[2]);
  if (stood(e) && d[1] < 0 && flat > 0) d = [d[0] / flat, 0, d[2] / flat]; // standing on it, aiming down goes along the floor
  const far = dashFar(w, d, e.swift);
  e.dash = { d: [...d], left: w.lasts / 1000, all: w.lasts / 1000, speed: far / w.lasts * 1000, far };
  e.float = floating(w); // lighter until a while after it
}
function rush(e, dt) {
  const q = e.dash, { speed } = q, t = Math.min(dt, q.left), n = Math.max(1, Math.ceil(speed * t / 0.3)), step = speed * t / n;
  let d = q.d, stop = -1; // the axis a wall stopped it on. One it only brushes past does not stop it
  // A dive that meets the floor goes on along it, unless it is steeper than 60 degrees: then it ends there.
  const land = () => { const flat = Math.hypot(d[0], d[2]); if (flat < 0.5) stop = 1; else d = q.d = [d[0] / flat, 0, d[2] / flat]; };
  e.thrust = e.flung = e.ground = false;
  for (let i = 0; i < n && stop < 0; i++) {
    const from = ground && [...e.p];
    for (const a of [0, 2, 1]) {
      const before = [...e.p];
      if (!slide(e, a, d[a] * step)) {
        if (a !== 1 && !ground?.endless && (d[a] > 0 ? e.p[a] > bounds.max[a] - HALF && before[a] <= bounds.max[a] : e.p[a] < bounds.min[a] + HALF && before[a] >= bounds.min[a])) { e.p[a] = d[a] > 0 ? Math.max(before[a], bounds.max[a] - HALF) : Math.min(before[a], bounds.min[a] + HALF); stop = a; } // the edge of the level stops it as a wall does, however high up
        continue;
      }
      if (a !== 1 && stood(e, before)) { // on the floor: up a step, as when running
        const flat = e.p; e.p = [before[0], before[1] + STEP, before[2]];
        if (!blocked(e.p, tall(e), e.half) && !slide(e, a, d[a] * step)) { slide(e, 1, -STEP); continue; }
        e.p = flat;
      }
      if (a === 1 && d[1] < 0) land(); else if (Math.abs(d[a]) > 0.5) stop = a;
    }
    if (slots.length) keepIn(slots, e.p, [0, 0, 0], HALF, tall(e));
    if (ground) { e.v = [0, 0, 0]; onto(e, from); e.ground = false; if (d[1] < 0 && ground.over(e.p[0], e.p[2]) && e.p[1] - ground.height(e.p[0], e.p[2]) < 0.05) land(); } // up and over sloped ground
    q.left = Math.max(0, q.left - t / n);
  }
  e.v = d.map((x) => x * speed);
  if (stop < 0 && q.left > 1e-9) return thrown(e);
  delete e.dash;
  e.v = d.map((x, i) => (i === stop ? 0 : x * DASH_OUT) + (q.shove?.[i] ?? 0));
  e.ground = e.v[1] <= 0 && stood(e);
  return thrown(e);
}
// A jump pad underfoot throws whoever is on it, and ends a dash. One with `shelf` is high over a floor, leaves those below it alone, and throws within that many metres of its middle.
function thrown(e) {
  let event = null;
  for (const pad of pads) {
    if (e.p[1] < pad.p[1] + 0.4 && !(pad.shelf && e.p[1] < pad.p[1]) && Math.hypot(e.p[0] - pad.p[0], e.p[2] - pad.p[2]) < (pad.shelf || 1.5)) {
      e.v = pad.aim ? [(pad.aim[0] - e.p[0]) / pad.aim[2], pad.v[1], (pad.aim[1] - e.p[2]) / pad.aim[2]] : [...pad.v]; e.ground = false; e.flung = true; delete e.dash; event = 'pad';
    }
  }
  return event;
}

const STILL = { jump: false };
const feet = { tall, around, blocked, slide, rayWorld, HALF, get ground() { return ground; }, get gravity() { return GRAVITY; }, get most() { return helpTo; } }; // what land-assist.js needs of this file
// e: {p, v, ground, low}; input: {f, s, jump, crouch, yaw, leaves, edges}. f is forward, s is right. leaves: lands on leaves, in a room where people do. Everybody has it but creatures, and bots who try a move out.
// climb: takes hold of ladders; bots do not.
// edges: crouched, stops at edges, in a room where people do. e.pushed: for how long that does not hold after a push.
// e.slowed: the share of their speed a Range Beam leaves them, 1 or nothing for all of it. A jump already in the air when it
// catches them lands where it would have; the next one starts slowed, so hopping is no way round it, and a jetpack is slowed too.
// Returns 'jump', 'pad' or null, so the caller can play a sound.
export function move(e, input, dt) {
  if (e.dash) return rush(e, dt);
  let event = null;
  const leafy = leafLanding && input.leaves ? leaves() : null; // null for creatures and for bots trying a move out: they fall through
  const sin = Math.sin(input.yaw), cos = Math.cos(input.yaw);
  let dx = -sin * input.f + cos * input.s, dz = -cos * input.f - sin * input.s;
  const len = Math.hypot(dx, dz);
  if (len > 0) { dx /= len; dz /= len; }
  e.low = !!input.crouch || (!!e.low && blocked(e.p)); // stay down until there is room to stand
  const bog = mired(e);
  const wish = len > 0 ? SPEED * (e.swift && !e.flung ? SPEED_BOOST : 1) * (bog ? BOG_SPEED : e.low && e.ground ? LOW_SPEED : 1) * (e.flung ? 1 : e.slowed ?? 1) : 0; // not while flung: a jump pad still lands where it is aimed

  if (ladders.length && input.climb && climb(ladders, e, input, [dx, dz], wish, dt, feet)) { fly(e, STILL, dt); return null; }
  fly(e, input, dt);
  if (e.slowed < 1 && !e.flung && (e.jet ? !e.ground : e.ground && input.jump)) {
    const most = SPEED * (e.swift ? SPEED_BOOST : 1) * e.slowed + (e.ground ? Math.hypot(...(beltAt(e.p)?.v ?? [0, 0])) : 0), sp = Math.hypot(e.v[0], e.v[2]);
    if (sp > most) { const k = Math.max(most / sp, e.jet ? 1 - FRICTION * dt : 0); e.v[0] *= k; e.v[2] *= k; }
  }
  if (e.brink) off(e, e.ground && input.jump && !e.jet, dt);
  const most = bog && !e.flung ? Math.max(SPEED * (e.swift ? SPEED_BOOST : 1) * BOG_SPEED, e.ground && input.jump ? 0 : Math.hypot(e.v[0], e.v[2])) : Infinity; // out of a bog nobody jumps quicker than they wade, nor gets quicker in the air by turning
  if (e.ground && input.jump && !e.jet) { e.v[1] = JUMP * (bog ? BOG_JUMP : 1); e.ground = false; event = 'jump'; }
  if (e.ground) {
    // On a belt, grip and running are worked out relative to it: standing still is going along with it. e.v stays the
    // speed over the map, so walls stop it as usual and whoever jumps or steps off takes the belt's speed along.
    const belt = beltAt(e.p)?.v;
    if (belt) { e.v[0] -= belt[0]; e.v[2] -= belt[1]; }
    const sp = Math.hypot(e.v[0], e.v[2]);
    if (sp > 0) {
      const k = Math.max(0, sp - Math.max(sp, STOP) * FRICTION * dt) / sp;
      e.v[0] *= k; e.v[2] *= k;
    }
    accelerate(e.v, dx, dz, wish, ACCEL, dt);
    if (belt) { e.v[0] += belt[0]; e.v[2] += belt[1]; }
    e.flung = false;
  } else if (e.jet && !e.flung) accelerate(e.v, dx, dz, wish, JET_STEER, dt);
  else accelerate(e.v, dx, dz, wish, e.flung ? Math.min(AIR_ACCEL, FLUNG / SPEED) : AIR_ACCEL, dt); // a jump pad's throw can only be nudged, so it lands where it is aimed
  if (most < Infinity && !e.ground) { const sp = Math.hypot(e.v[0], e.v[2]); if (sp > most) { e.v[0] *= most / sp; e.v[2] *= most / sp; } }
  e.v[1] = Math.max(-50, e.v[1] - GRAVITY * weight(e, dt) * dt);

  const half = e.half ?? HALF, wasGround = e.ground, keys = [dx, 0, dz], helps = assisted && !e.unaided; // unaided: a bot trying out a move, so that it does not count on help
  const careful = crouchEdge && input.edges && input.crouch && !(e.pushed > 0);
  if (e.pushed > 0 && e.ground) e.pushed -= dt;
  const n = Math.max(1, Math.ceil((Math.hypot(...e.v) * dt) / 0.3));
  const t = dt / n;
  for (let i = 0; i < n; i++) {
    const from = (ground || lips.length || careful) && [...e.p], held = careful && e.ground, onLeaf = leafy && e.ground && onTop(leafy, e.p);
    if (helps) { draw(e, t, keys, feet); if (leafy) leafDraw(leafy, e, t, keys, feet); }
    for (const a of [0, 2]) {
      const before = [...e.p];
      if (!slide(e, a, e.v[a] * t)) continue;
      if (helps) { const at = e.p; e.p = before; if (lift(e, a, e.v[a] * t, keys, feet)) continue; e.p = at; }
      // blocked: try the same move from one step higher
      const flat = [...e.p];
      e.p = [before[0], before[1] + STEP, before[2]];
      if ((wasGround || e.ground) && !blocked(e.p, tall(e), e.half) && !slide(e, a, e.v[a] * t)) {
        slide(e, 1, -STEP);
      } else { e.p = flat; e.v[a] = 0; }
    }
    if (slots.length && keepIn(slots, e.p, e.v, half, tall(e))) e.ground = true;
    if (lips.length && e.v[1] <= 0) hold(lips, e, half, from);
    if (helps && ground) crest(e, keys, feet);
    if (ground) onto(e, from);
    if (lips.length && e.v[1] <= 0 && hold(lips, e, half, from) && ground?.height(e.p[0], e.p[2]) > e.p[1] + 0.01) { e.p = [from[0], e.p[1], from[2]]; e.v[0] = e.v[2] = 0; } // pushed over one by a steep wall: stay
    if (e.ground && e.v[1] <= 0) { // walking: keep to the floor over small drops, and carry on over small gaps
      const floor = (p, wide = half) => { const top = footing(p, wide); return leafy ? walkOn(leafy, p, top, STEP, onLeaf) : top; }; let under = floor(e.p);
      if (held) under = keepOn(e, from, STEP, ground, floor, (p) => !blocked(p, tall(e), e.half));
      const to = under === null && len > 0 && !onLeaf ? across(e.p, dx, dz, half) : null;
      // where the ground falls off steeply beside a box, people go down its face to the box, not through it
      const face = ground?.over(e.p[0], e.p[2]) ? ground.height(e.p[0], e.p[2]) : -Infinity, least = face <= e.p[1] + 0.01 ? face + 1e-4 : -Infinity;
      if (under !== null) { e.p[1] = Math.max(under + 1e-4, least); e.v[1] = 0; continue; }
      if (to) {
        const part = Math.min(1, Math.hypot(e.v[0], e.v[2]) * t / Math.max(to.far, 1e-3));
        slide(e, 1, (Math.max(to.top + 1e-4, least) - e.p[1]) * part); e.v[1] = 0; continue;
      }
    }
    const down = e.v[1] <= 0, high = e.p[1];
    if (slide(e, 1, e.v[1] * t)) { e.ground = down; e.v[1] = 0; }
    else if (e.v[1]) e.ground = false; // no fall speed: landed earlier in this same step
    if (slots.length && keepIn(slots, e.p, e.v, half, tall(e))) e.ground = true;
    if (leafy && down) { land(leafy, e, high, (p) => !blocked(p, tall(e))); if (helps) leafLift(leafy, e, keys, feet); }
    if (ground) onto(e, from);
  }
  return thrown(e) ?? event;
}

// The bar of an automatic gun (`burst`): how many shots are left, and whether it was drained and must fill up first.
// `c` is what drain() last returned, or nothing for a full bar. The browser and the server both work it out from this.
const REST = 400; // ms after the last shot before it starts to refill
export function charge(w, c, now, k = 1) { // k: how much of each wait is left, 0.5 with overdrive
  if (!c) return { left: w.burst, dry: false };
  if (w.open) { const left = Math.min(w.burst, c.left + Math.max(0, now - c.at) / (w.refill * k) * w.burst); return { left, dry: left < 1 }; } // dry only for as long as one shot takes to refill
  const left = Math.min(w.burst, c.left + Math.max(0, now - c.at - REST * k) / (w.refill * k) * w.burst);
  return { left, dry: c.dry && left < w.burst };
}
// `early`: ms by which the shooter's clock may be ahead. Without it a bar the shooter sees full is a hair short here, and its last shot is lost.
export function drain(w, c, now, k = 1, early = 0) { const left = Math.max(w.open ? -1 : 0, charge(w, c, now + (w.open ? 0 : early), k).left - 1); return { left, dry: !w.open && left < 1, at: now }; } // an open bar may owe a little, so firing early gains nothing

// How far off its aim a gun's next shot may go, were it fired now. With `spray` it grows from `spread` to `spray` over the first `wild` shots
// of a volley; a gap longer than two shots steadies it again, four times as fast as it grew. was: what this gave for the shot before. The
// server decides shots with this, and the page draws the crosshair with it (rifle-sight.js).
export function wander(w, was, now, k = 1) {
  const each = w.reload * k, n = Math.min(w.wild, was ? Math.max(0, was.n + 1 - Math.floor(Math.max(0, now - was.at - 2 * each) / each * 4)) : 0);
  return { n, at: now, spread: w.spread + (w.spray - w.spread) * n / w.wild };
}

// A gun with `charge` is held to charge up and fires when let go. `c` is { w: the gun, k: 0 to 1, at: when k was worked
// out }; this brings it up to `now`. It stops at 1 and stays there. The browser and the server both work it out from this.
export const chargeUp = (w, c, now, haste = 1) => ({ ...c, k: Math.min(1, c.k + Math.max(0, now - c.at) / (w.charge * haste)), at: Math.max(now, c.at) });
export const TAP = 0.08; // up to this much of a full charge is still a quick tap: 0.2 s of 2.5
export const chargedDamage = (w, k) => w.tap + (w.damage - w.tap) * Math.max(0, k - TAP) / (1 - TAP);

export const dir = (yaw, pitch) => [
  -Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)];

// Distance along unit ray o+d*t to an axis-aligned box, or Infinity.
export function rayBox(o, d, min, max) {
  let t0 = 0, t1 = Infinity;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < min[i] || o[i] > max[i]) return Infinity; continue; }
    let a = (min[i] - o[i]) / d[i], b = (max[i] - o[i]) / d[i];
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
    if (t0 > t1) return Infinity;
  }
  return t0;
}
// Through which side such a ray comes into the box: 0, 1 or 2 for x, y or z, or -1 when it starts inside.
export function entered(o, d, min, max) {
  let best = 0, at = -1;
  for (let i = 0; i < 3; i++) { if (Math.abs(d[i]) < 1e-9) continue; const t = ((d[i] > 0 ? min[i] : max[i]) - o[i]) / d[i]; if (t > best) { best = t; at = i; } }
  return at;
}
// How far a ray goes before it meets the level, at most 500 m. Goes square by square and stops at the first hit. A box marked `rail`
// is a thin rail: it stops people, but shots, looks and whatever flies go through.
export function rayWorld(o, d) {
  let far = ground ? Math.min(500, ground.ray(o, d)) : 500; if (lips.length) far = lipRay(lips, o, d, far, rayBox); if (braces.length) far = braceRay(braces, o, d, far, rayBox); if (slots.length) far = slotRay(slots, o, d, far);
  let x = Math.floor(o[0] / CELL) - gx, z = Math.floor(o[2] / CELL) - gz;
  if (!(x >= 0 && z >= 0 && x < gw && z < gd)) { for (const b of boxes) if (!b.rail) far = Math.min(far, rayBox(o, d, b.min, b.max)); return far; }
  const sx = d[0] > 0 ? 1 : -1, sz = d[2] > 0 ? 1 : -1, flat = (v) => Math.abs(v) < 1e-9;
  let tx = flat(d[0]) ? Infinity : ((x + gx + (sx > 0 ? 1 : 0)) * CELL - o[0]) / d[0], tz = flat(d[2]) ? Infinity : ((z + gz + (sz > 0 ? 1 : 0)) * CELL - o[2]) / d[2];
  while (x >= 0 && z >= 0 && x < gw && z < gd) {
    for (const b of grid[z * gw + x]) { if (b.rail) continue; const t = rayBox(o, d, b.min, b.max); if (t < far) far = t; }
    const out = Math.min(tx, tz); if (far <= out) break;
    if (tx < tz) { x += sx; tx += CELL / Math.abs(d[0]); } else { z += sz; tz += CELL / Math.abs(d[2]); }
  }
  return far;
}
export const rayPlayer = (o, d, p, h = HEIGHT * SIZE, pad = 0.1, half = WIDE) => rayBox(o, d, // `half`: of somebody who is not as wide as people are
  [p[0] - half - pad, p[1] - (pad > 0.1 ? pad : 0), p[2] - half - pad], [p[0] + half + pad, p[1] + h + pad, p[2] + half + pad]);
