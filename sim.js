// The rules of the game: hits, health, scores and bots. This file is swapped while
// people play, so it keeps nothing of its own: everything that must survive lives in
// `st`, which is plain data (players refer to each other by id, never directly).
import * as S from './public/shared.js';
import { BITE, COLD, bitten, homeward, thick } from './public/storm.js';
import { DRAIN, SUNK, drained } from './public/death-bog.js';
import { lockOn, wayOf } from './public/bend.js';
import { HEAD, headOf } from './public/head.js';
import { graph, leap, route, walkable, onShelf, runsAt } from './paths.js';
import { detour } from './detour.js';
import { crawl } from './crawl.js';
import { blastCrates } from './crates.js';
import { motorPool } from './cars.js';
import { botDrivers } from './bot-drive.js';
import { beside } from './public/vehicles.js';
import { trace } from './rail-bounce.js';
import { FLYING, flying, takeOff, thrustLeft } from './bot-jet.js';
import { NEWBIE, newbie } from './newbie.js';
import { MODES, RUN, SICK_GUN, TEAMS, isMode, limitOf, plays } from './public/modes.js';
import { KITS, isKit, outfit } from './public/kits.js';
import { changes, clean, tuned } from './public/dials.js';
import { aimsDown, ownShare } from './public/rocket-jump.js';
import { levelOf, updateSaved } from './public/gone-levels.js';
import { care, hand, lookout, shake } from './bot-kit.js';
import { dashTime, inDash, safeDash } from './bot-dash.js';
import { leafward } from './bot-leaves.js';
import { twoTeams } from './teams.js';
import { matchModes } from './modes.js';
import { nextVote } from './next-vote.js';
import { facing } from './facing.js';
import { ringPoints } from './hill-places.js';
import { checkCreatures, creatures, kindOf } from './creatures.js';
import { boards } from './boards.js';
import { stepTargets } from './step-targets.js';
import { checkBoards } from './public/board.js';
import { checkNests } from './public/firefight.js';
import { family } from './public/hit-sounds.js';
import { elsewhere, errand, holding, leaving, mayJump } from './bot-hold.js';
export const checkLevel = (l) => { S.checkLevel(l); checkCreatures(l); for (const x of S.allLevels(l)) { checkBoards(x); checkNests(x); } };

const FILL = +(process.env.FILL ?? 5); // bots top the arena up to this many fighters
const MAX_PLAYERS = 24, GRACE = 10000; // how long a dropped player's place is kept, ms (nobody sees them meanwhile)

export function create(st, level, { send, cast }) {
  st.players ??= {}; st.rockets ??= []; st.itemAt ??= []; st.nextId ??= 1; st.overUntil ??= 0; st.tick ??= 0; st.skill ??= 'normal'; st.bots ??= 'auto';
  if (!isMode(st.mode)) st.mode = 'deathmatch'; if (!isKit(st.kit)) st.kit = 'normal'; st.score ??= [0, 0]; st.dials = clean(st.dials); // speed, size, jump and the rocket's blast (dials.js)
  if (!(Number.isInteger(st.assist) && st.assist >= 0 && st.assist <= 10)) st.assist = 0; // projectile assist, 0 is off
  delete st.aim; // aim assist, which it replaced
  st.driving ??= false; // vehicles are off until the host turns them on (question 1578)
  const levels = S.allLevels(level); updateSaved(st, levels);
  // What the page is given: the level being played, and enough about the others to draw the menu: a level's `card`, a picture in assets/, or a plan of it.
  // sloped ground as whole metres of height, at most 48 squares along its longer side
  const relief = (g) => {
    const k = Math.max(1, Math.ceil(Math.max(g.w, g.d) / 48)), w = Math.ceil(g.w / k), d = Math.ceil(g.d / k);
    return { x: g.x, z: g.z, step: g.step * k, w, d, h: Array.from({ length: w * d }, (_, i) => Math.round(g.h[Math.floor(i / w) * k * g.w + (i % w) * k])) };
  };
  const menu = levels.filter((l) => !l.hidden).map(({ id, name, about, card, trial, boxes, ground, land, wood }) => (card ? { id, name, about, card, trial } : { id, name, about, trial, ...(ground ? { relief: { ...relief(ground), c: land?.wall ?? wood?.plan } } : {}),
    plan: boxes.filter((b) => !b.roof && !b.edge).sort((a, b) => a.max[1] - b.max[1]).map((b) => [b.min[0], b.min[2], b.max[0], b.max[2], b.max[1], b.c].map((x) => Math.round(x * 10) / 10)) }));
  const bare = () => levels.find((l) => l.id === st.level) || levels[0], playing = () => ({ ...outfit(tuned(bare(), st.dials), st.kit), menu, ...(st.tutorial ? { tutorial: true } : {}) }); // with the room's dials (dials.js), and the guns and pickups of the kit (kits.js)
  let now_ = playing(); st.level = now_.id; S.setLevel(now_); if (!plays(st.mode, now_)) st.mode = 'deathmatch';
  const crates = blastCrates(st, (r, at) => explode(r, at)); crates.place();
  const cars = motorPool(st, { all: () => Object.values(st.players), here: (p) => here(p), mates: (a, b) => mates(a, b), rivals: (a, b) => sides.on() && a.team !== b.team, hurt: (...a) => hurt(...a), push: (...a) => push(...a), send, cast, explode: (r, at) => explode(r, at), safe: () => !!modes.ask('between') });
  const all = () => Object.values(st.players);
  const here = (p) => !p.dead && !p.away && !p.paused; // in the arena and able to be hit
  // the level may have changed under people's feet
  for (const p of all()) { if (!p.dead && !p.board) p.p = S.unstick(p.p, S.tall(p), p.half); p.ai = {}; p.ammo ??= {}; }

  const COLOURS = [0x00e5ff, 0xff2bd6, 0xff8a1f, 0x7cff4f, 0xffe94f, 0x9b6bff, 0xff5a5a, 0x4f9bff];
  const BOT_NAMES = ['Null Pointer', 'Sir Lagsalot', 'Merge Conflict', 'Off By One', 'Stack Smasher', 'Segfault', 'Race Condition', 'Dead Lock', 'Kernel Panic', 'Heisenbug'];

  const eye = (p) => [p.p[0], p.p[1] + (p.beast ? kindOf(p).shot.tall * 0.7 : S.eyeUp(p)), p.p[2]];
  const chest = (p) => (p.beast ? kindOf(p).shot.tall / 2 : (p.low ? 0.6 : 1.1) * S.SIZE); // how high up on them to aim, and where a blast throws them from
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const len = (a) => Math.hypot(...a);
  const unit = (a) => { const l = len(a) || 1; return a.map((x) => x / l); };
  const round = (a) => a.map((x) => Math.round(x * 100) / 100);

  const prop = (p) => p.dummy || p.flyer || p.wander || p.pen || p.board; // part of the level, not a fighter
  const human = (p) => !p.bot && !p.beast; // a person in a browser
  const person = (p) => !prop(p) && !p.beast; // somebody who plays, or a bot in their place: all that scores, teams, modes and pickups are about. A creature is not, but it can be fought
  const sides = twoTeams(st, { fighters: () => all().filter(person), most: BOT_NAMES.length }), modes = matchModes(st, { fighters: () => all().filter(person), human, get beasts() { return beasts; }, level: () => now_, over: (what) => finish(what), here: (p) => here(p), cast, respawn: (p) => spawn(p), stop() { st.rockets = []; }, explode: (r, at) => explode(r, at), win: (p) => finish({ id: p.id, name: p.name }), winTeam: (t) => finish({ team: t, name: TEAMS[t]?.name ?? 'Nobody' }) }); // teams.js, modes.js
  const mates = (a, b) => sides.mates(a, b) || (!!a && !!b && (a.beast && b.beast ? a !== b : person(a) && person(b) && !!modes.ask('mates', a, b))); // cannot hurt each other
  const colourOf = (p) => (!person(p) ? p.colour : modes.ask('colour', p) ?? sides.colour(p));
  // a Titan is bigger than the rest: how high and how much wider someone is to a shot. On top of that goes S.SIZE, how big everybody is
  // A creature is as big as its file says, whatever the room's Player size. `low`: whether they were crouched, where that is not now.
  const high = (e, low = e.low) => (e.beast ? kindOf(e).shot.tall : S.stature({ low, tall: e.tall }) * (e.big ?? 1)), wider = (e) => (e.beast ? kindOf(e).shot.half - S.WIDE : S.WIDE * ((e.big ?? 1) - 1));
  const meetsBody = (o, d, at, e, tall, pad = 0.1) => (e.beast ? S.rayPlayer(o, d, at, tall, pad, kindOf(e).shot.half) : S.rayPlayer(o, d, at, tall, pad + wider(e))); // how far along a ray their body is, standing at `at`
  function add(name, key) {
    const id = st.nextId++;
    const taken = new Set(all().filter(person).map((o) => o.colour));
    const colour = COLOURS.find((c) => !taken.has(c)) ?? COLOURS[id % COLOURS.length];
    const p = { id, name, key, bot: !key, away: 0, colour, p: [0, 0, 0], v: [0, 0, 0],
      yaw: 0, pitch: 0, ground: false, hp: 0, frags: 0, deaths: 0, dead: true, respawn: 0, epoch: 0,
      ready: 0, hist: [], ai: {}, ammo: {} };
    st.players[id] = p;
    return p;
  }
  function spawn(p) {
    if (p.dummy) return stand(p);
    if (p.flyer) return launch(p);
    if (p.wander) return place(p);
    if (p.board) return targets.spawn(p);
    if (p.beast) return beasts.spawn(p);
    if (p.car) cars.drop(p);
    // the spawn point furthest from any living enemy, with a little luck
    const by = modes.ask('near', p), among = by?.among ?? S.spawns, face = by?.face ?? [0, 0, 0]; let best = among[0], score = -Infinity;
    const home = !by && sides.on() && now_.sides?.[p.team]?.spawns; // on a level with a side for each team, theirs, unless an enemy is on top of it
    for (const s of among) {
      let near = 40;
      for (const o of all()) if (o !== p && !prop(o) && here(o) && !mates(o, p)) near = Math.min(near, len(sub(o.p, s)));
      if (home && home.some((h) => h[0] === s[0] && h[2] === s[2])) near += 30;
      if (by?.among && all().some((o) => o !== p && !prop(o) && here(o) && len(sub(o.p, s)) < 2)) near -= 20; // not where someone stands
      near += Math.random() * 8 - (by?.p ? by.k * Math.hypot(s[0] - by.p[0], s[2] - by.p[2]) : 0);
      if (near > score) { score = near; best = s; }
    }
    begin(p, course.start ?? best, face);
  }
  function begin(p, best, face) { // a new life, at `best`
    Object.assign(p, { p: [best[0], best[1] + 0.05, best[2]], v: [0, 0, 0], hp: 100, dead: false, low: false, hist: [], shoved: null, has: {}, thrust: false, dash: null, float: undefined,
      yaw: facing(best, face), pitch: 0, ready: 0, cool: {}, ai: {}, ammo: {}, bars: {}, hold: null, charging: null, slow: null, epoch: p.epoch + 1 });
    send(p.id, { t: 'spawn', p: p.p, yaw: p.yaw, e: p.epoch });
  }
  function hurt(p, amount, by, weapon, head = 0, from = by?.p) { // `from`: where it was fired from, or null when that is nowhere
    if (!here(p) || st.overUntil || mates(p, by)) return;
    if (person(p)) amount = modes.ask('harm', p, amount, weapon) ?? amount;
    if (amount < 1) return;
    if (KITS[st.kit].kills && person(p) && weapon === S.WEAPONS[KITS[st.kit].kills].name) amount = Math.max(amount, p.hp); // a Titan too
    if (p.dummy || p.wander) { // counts what it has taken, and that is all
      p.hp -= Math.round(amount); p.hitAt = Date.now();
      if (by) send(by.id, { t: 'hit', n: Math.round(amount), h: head, f: family(weapon) });
      return;
    }
    if (p.flyer) { if (by) send(by.id, { t: 'hit', n: Math.round(amount), h: head, f: family(weapon) }); return; } // never harmed
    if (p.board) { if (by) send(by.id, { t: 'hit', n: Math.round(amount), h: head, f: family(weapon) }); return targets.hurt(p, amount, by, weapon, head); }
    if (p.beast) { // no score for it, and nobody's death to the match
      modes.ask('wounded', p, by, Math.min(p.hp, Math.round(amount))); p.hp -= Math.round(amount); if (by && by !== p) send(by.id, { t: 'hit', n: Math.round(amount), h: head, f: family(weapon) });
      if (p.hp <= 0) beasts.die(p, by, weapon, head);
      return;
    }
    p.hp -= Math.round(amount);
    if (!by) by = p; // the shooter has left
    if (by !== p) p.shoved = { by: by.id, at: Date.now() };
    if (by !== p) send(by.id, { t: 'hit', n: Math.round(amount), h: head, f: family(weapon) });
    send(p.id, { t: 'ouch', ...(st.dials.hitmarks && by !== p && from ? { from: round(from) } : {}) }); // public/edge-marks.js points there
    if (p.hp > 0) return;
    if (p.car) cars.drop(p);
    p.dead = true; p.has = {}; p.thrust = false; p.charging = null; p.deaths++; p.respawn = Date.now() + 1800;
    if (by !== p && !by.beast) { by.frags++; sides.score(by); } // dying never costs points, even by your own hand
    p.row = 0; if (by !== p && person(by)) by.row = (by.row || 0) + 1; // kills in a row, which the page tells of (public/streaks.js)
    cast({ t: 'kill', by: by.id, who: p.id, w: weapon, h: head, p: round(p.p), ...(by !== p && by.row && { n: by.row }) });
    if (modes.on) { modes.ask('killed', p, by.beast ? p : by); roster(); } // its points decide it, in modes.js
    else if (sides.on() ? st.score[by.team] >= limit() : by.frags >= limit()) finish(sides.on() ? { team: by.team, name: TEAMS[by.team].name } : { id: by.id, name: by.name });
  }
  const vote = nextVote(st, { people: () => all().filter((p) => human(p) && !p.away), levels }); // what is played next, next-vote.js
  function finish(who) { const now = Date.now(); st.overUntil = vote.begin(now) ?? now + 9000; cast({ t: 'over', ...who }); }
  // While others vote too, the menu does not decide for them.
  const voting = (me) => vote.on && all().some((p) => p !== me && human(p) && !p.away && !p.paused) && (send(me.id, { t: 'voting' }), true);
  const limit = () => limitOf(st.mode, S.FRAG_LIMIT);
  // ---------- practice dummies ----------
  // A level's `dummies` stand where it says until someone hits them. They are in st.players, marked as bots, so every
  // gun works on them as on anyone; `dummy` keeps them out of the scores, the number of bots, the pickups and bots' aim.
  // The more one has taken, the further it flies. Left alone for DUMMY_REST ms it is whole again and back in its place.
  const DUMMY_HP = 1e6, DUMMY_REST = 8000, STILL = { f: 0, s: 0, jump: false, yaw: 0 }; // the page shows DUMMY_HP - hp as the damage taken
  function stand(p) {
    const at = now_.dummies[p.dummy - 1];
    Object.assign(p, { p: [at[0], at[1] + 0.05, at[2]], v: [0, 0, 0], yaw: Math.PI, pitch: 0, hp: DUMMY_HP, dead: false, low: false, ground: false, flung: false, hist: [], has: {}, ammo: {}, hitAt: 0 });
  }
  function setDummies() { // as many as the level has
    const want = now_.dummies ?? [], have = all().filter((p) => p.dummy);
    for (const p of have) if (p.dummy > want.length) dismiss(p);
    want.forEach((_, i) => {
      if (have.some((p) => p.dummy === i + 1)) return;
      const p = add('Dummy', null); p.dummy = i + 1; p.colour = 0xffc21f; stand(p);
    });
  }
  // ---------- flyers ----------
  // A level's `flyers` fly round and round its `path` with a jetpack on, to show how it looks on a player. They are kept
  // out of the scores, the number of bots, the pickups and bots' aim as dummies are, and they never shoot or get hurt;
  // a hit only knocks them off their line for a moment. The flying is a player's own, but the tank never runs dry.
  function launch(p) {
    const f = now_.flyers[p.flyer - 1], i = f.from ?? 0, at = f.path[i], to = f.path[(i + 1) % f.path.length];
    Object.assign(p, { p: [...at], v: [0, 0, 0], yaw: Math.atan2(at[0] - to[0], at[2] - to[2]), pitch: 0, hp: 100, dead: false, low: false, ground: false, flung: false, hist: [], ammo: {}, ai: { leg: i + 1 } });
  }
  function setFlyers() { // as many as the level has
    const want = now_.flyers ?? [], have = all().filter((p) => p.flyer);
    for (const p of have) if (!want[p.flyer - 1]) dismiss(p);
    want.forEach((f, i) => {
      if (have.some((p) => p.flyer === i + 1)) return;
      const p = add(f.name, null); p.flyer = i + 1; launch(p);
    });
  }
  function cruise(p, dt, now) {
    const path = now_.flyers?.[p.flyer - 1]?.path, a = p.ai; if (!path) return;
    let to = path[(a.leg ??= 0) % path.length];
    if (Math.hypot(to[0] - p.p[0], to[2] - p.p[2]) < 4) { to = path[a.leg = (a.leg + 1) % path.length]; a.by = 0; }
    if (now > (a.by ||= now + 8000)) return launch(p); // knocked somewhere it cannot get back from
    const face = Math.atan2(p.p[0] - to[0], p.p[2] - to[2]), rise = p.p[1] + p.v[1] * 0.35 - to[1];
    p.yaw += Math.atan2(Math.sin(face - p.yaw), Math.cos(face - p.yaw)) * Math.min(1, dt * 5);
    a.burn = rise < (a.burn ? 0.5 : -0.3); // bursts, not a flicker
    p.jet = true; p.fuel = 1; p.has = { jetpack: now + 30000 };
    // nothing slows a flyer in the air, so it steers by what its speed lacks of 7 m/s towards the next point
    const x = -Math.sin(face) * 7 - p.v[0], z = -Math.cos(face) * 7 - p.v[2];
    p.slowed = slowed(p, now);
    S.move(p, { f: +(Math.hypot(x, z) > 0.7), s: 0, jump: a.burn, yaw: Math.atan2(-x, -z) }, dt);
    if (p.p[1] < S.LOST) launch(p);
  }
  // ---------- wanderers ----------
  // A level's `wanderers` walk about to show what others see: one holding each gun and one wearing each power-up, all of them,
  // so a new one turns up by itself. `wanderers.guns` and `.powers` are where they walk: { min, max }, with min[1] the floor.
  // They are kept out of the scores, the number of bots, the pickups and bots' aim as dummies are, and never shoot. A hit
  // shows and pushes them, as on anyone, but they do not die: they walk on, and are whole again after DUMMY_REST ms.
  const PACE = 3, WANDER_TURN = 3; // m/s, and how fast they turn, radians a second
  const strolls = () => {
    const w = now_.wanderers ?? {};
    return [...(w.guns ? Object.keys(S.WEAPONS).map((k) => ({ key: `gun:${k}`, gun: k, name: S.WEAPONS[k].name, area: w.guns })) : []),
      ...(w.powers ? Object.keys(S.POWERS).map((k) => ({ key: `power:${k}`, power: k, name: S.POWERS[k].name, area: w.powers, c: S.POWERS[k].colour })) : [])];
  };
  // somewhere in their area, far from where the others are and are going
  function spot(p, area) {
    const others = all().filter((o) => o !== p && o.wander).flatMap((o) => [o.p, o.ai.to ?? o.p]); let best, room = -1;
    for (let i = 0; i < 6; i++) {
      const at = [0, 1, 2].map((k) => k === 1 ? area.min[1] : area.min[k] + Math.random() * (area.max[k] - area.min[k]));
      const near = Math.min(40, ...others.map((o) => Math.hypot(o[0] - at[0], o[2] - at[2])));
      if (near > room) { room = near; best = at; }
    }
    return best;
  }
  function place(p) {
    const w = strolls().find((x) => x.key === p.wander); if (!w) return dismiss(p);
    const at = spot(p, w.area);
    Object.assign(p, { p: [at[0], at[1] + 0.05, at[2]], v: [0, 0, 0], yaw: Math.random() * 6, pitch: 0, hp: DUMMY_HP, dead: false, low: false, ground: false, flung: false, hist: [], ai: {}, hitAt: 0 });
  }
  function setWanderers() { // one for everything there is to show
    const want = strolls(), have = all().filter((p) => p.wander);
    for (const p of have) if (!want.some((w) => w.key === p.wander)) dismiss(p);
    want.forEach((w, i) => {
      if (have.some((p) => p.wander === w.key)) return;
      const p = add(w.name, null); p.wander = w.key; p.colour = w.c ?? COLOURS[i % COLOURS.length]; place(p);
    });
  }
  function stroll(p, dt, now) {
    const w = strolls().find((x) => x.key === p.wander), a = p.ai; if (!w) return;
    if (w.gun) { p.hold = w.gun; p.ammo = S.WEAPONS[w.gun].ammo ? { [w.gun]: S.WEAPONS[w.gun].ammo } : {}; }
    p.has = w.power ? { [w.power]: now + 30000 } : {}; p.jet = w.power === 'jetpack'; p.fuel = 1;
    if (p.hitAt && now - p.hitAt > DUMMY_REST) { p.hp = DUMMY_HP; p.hitAt = 0; }
    const pace = PACE * (w.power === 'speed' ? S.SPEED_BOOST : 1) * slowed(p, now), off = () => Math.hypot(a.to[0] - p.p[0], a.to[2] - p.p[2]);
    if (!a.to || off() < 2) { a.to = spot(p, w.area); a.by = now + off() / pace * 2000 + 8000; }
    if (now > a.by || p.p[1] < S.LOST) return place(p); // knocked somewhere it cannot walk back from
    if (a.loose) { // knocked: it slides or flies until it has its feet on the ground again
      S.move(p, STILL, dt); if (p.ground && Math.hypot(p.v[0], p.v[2]) < pace) a.loose = false;
      return;
    }
    let x = (a.to[0] - p.p[0]) / off(), z = (a.to[2] - p.p[2]) / off();
    const inside = [0, 2].every((k) => p.p[k] >= w.area.min[k] && p.p[k] <= w.area.max[k]);
    if (inside) for (const o of all()) { // round each other, not through; back inside comes first
      const dx = p.p[0] - o.p[0], dz = p.p[2] - o.p[2], d = Math.hypot(dx, dz);
      if (o !== p && o.wander && d > 0.01 && d < 2.5) { x += dx / d * (2.5 - d); z += dz / d * (2.5 - d); }
    }
    const face = Math.atan2(-x, -z) - p.yaw, turn = Math.atan2(Math.sin(face), Math.cos(face));
    p.yaw += Math.max(-WANDER_TURN * dt, Math.min(WANDER_TURN * dt, turn));
    // the flames only show in flight, so whoever wears the jetpack makes a low hop every few seconds
    if (p.jet) { if (p.ground && now > (a.hop ??= now + 2000)) { a.up = true; a.hop = now + 5000; } if (p.p[1] > w.area.min[1] + 1.5) a.up = false; }
    const v = p.ground ? pace / Math.max(0.2, 1 - 6 * dt) : pace; // the floor's drag comes off again in move()
    p.v[0] = -Math.sin(p.yaw) * v; p.v[2] = -Math.cos(p.yaw) * v;
    S.move(p, { ...STILL, jump: p.jet && !!a.up, yaw: p.yaw }, dt);
  }
  function knock(p, v) {
    const k = 1.2 * Math.min(3, 1 + (DUMMY_HP - p.hp) / 150), up = 0.5 * Math.hypot(v[0], v[2]); // a little upwards, or the floor would stop it at once
    p.v = p.v.map((x, i) => x + (v[i] + (i === 1 ? up : 0)) * k);
    const fast = len(p.v); if (fast > 35) p.v = p.v.map((x) => x * 35 / fast);
    p.ground = p.flung = false; p.hitAt = Date.now();
  }
  function tumble(p, dt, now) {
    const was = [...p.v];
    S.move(p, STILL, dt);
    for (const i of [0, 2]) if (Math.abs(was[i]) > 4 && p.v[i] === 0) p.v[i] = -0.55 * was[i]; // off a wall
    if (was[1] < -5 && p.ground) { p.v = [p.v[0] * 0.6, -0.45 * was[1], p.v[2] * 0.6]; p.ground = false; } // off the floor
    if (p.p[1] < S.LOST || (p.hitAt && now - p.hitAt > DUMMY_REST)) stand(p);
  }
  function push(p, v) {
    if (p.dummy) return knock(p, v);
    if (p.car || p.board) return; // in a seat: the vehicle takes it; and a practice board stays where it is
    if (p.wander) p.ai.loose = true;
    if (p.beast) v = v.map((x) => x * kindOf(p).push);
    if (!human(p)) { p.v = p.v.map((x, i) => x + v[i]); p.ground = p.flung = false; } else send(p.id, { t: 'push', v });
  }
  // ---------- projectile assist ----------
  // How much bigger bodies are, on every side, for what `p` fires. Whatever only the bigger body catches needs the real one
  // in sight, so the assist adds no hit through or round a wall, and it is never a headshot. Blasts reach through walls without it.
  const assist = (p) => (p.bot ? 0 : st.assist * S.ASSIST);
  // is any of three parts of the body in a straight line from `at`: the nearest, its middle or its top
  function exposed(at, feet, h, e) {
    if (e.board) return targets.seen(e).spots(at).some((x) => clear(at, x));
    const half = e.beast ? kindOf(e).shot.half : S.WIDE, x = [0, 2].map((i) => feet[i] + 0.8 * (Math.min(Math.max(at[i], feet[i] - half), feet[i] + half) - feet[i]));
    return [Math.min(Math.max(at[1], feet[1] + 0.15), feet[1] + h - 0.15), feet[1] + h / 2, feet[1] + h - 0.15].some((y) => clear(at, [x[0], y, x[1]]));
  }
  // how far a blast at `at` is from the nearest point of someone's body, made bigger by `pad`
  function gap(e, at, pad) {
    if (e.board) { const d = len(sub(targets.seen(e).near(at), at)); return pad && d > 0 && exposed(at, e.p, 0, e) ? Math.max(0, d - pad) : d; }
    const h = high(e), off = [0, 1, 2].map((i) => i === 1 ? Math.max(e.p[1] - at[1], at[1] - e.p[1] - h, 0) : Math.max(Math.abs(at[i] - e.p[i]) - S.WIDE - wider(e), 0)), d = len(off);
    return pad && d > 0 && exposed(at, e.p, h, e) ? len(off.map((x) => Math.max(0, x - pad))) : d;
  }
  // is someone behind thin ice, seen from a blast at `at`? Feet, middle and top have to be, so whoever leans past a pane is not
  const iced = (at, e) => { if (!S.panes.length) return false; if (e.board) return S.paned(at, ...targets.seen(e).spots(at)); const h = high(e), x = [0, 2].map((i) => Math.min(Math.max(at[i], e.p[i] - S.WIDE), e.p[i] + S.WIDE)); return S.paned(at, ...[0.15, h / 2, h - 0.15].map((y) => [x[0], e.p[1] + y, x[1]])); };
  function explode(r, at) {
    const w = r.w;
    cast({ t: 'boom', id: r.id, p: round(at), c: w.colour, r: w.radius, s: w.sound, k: r.crate });
    crates.shake(at, w.radius, r.by);
    for (const p of all()) {
      if (!here(p) || mates(p, st.players[r.by]) || iced(at, p)) continue;
      const d = gap(p, at, p.id === r.by ? 0 : r.pad ?? 0); // projectile assist does not make your own blast hurt you more
      if (d >= w.radius) continue;
      const power = 1 - d / w.radius;
      const away = unit(sub([p.p[0], p.p[1] + chest(p), p.p[2]], at));
      push(p, away.map((x) => x * power * (w.push ?? 15)));
      // a crate leaves nobody alive who is right beside it and in sight of it, riders too; those who cannot die only take the blast
      const certain = w.kill && !p.dummy && !p.wander && !p.flyer && gap(p, at, 0) <= w.kill && exposed(at, p.p, p.beast ? high(p) : S.stature(p), p);
      hurt(p, certain ? Math.max(Math.ceil(p.hp), w.damage) : w.damage * power * (p.id === r.by ? ownShare(w, r.down) : 1) * (p.car ? 0.5 : 1), st.players[r.by], w.name, 0, r.from ?? at); // a vehicle takes half of it for its riders; what nobody fired, as a crate or a wreck, hurts from where it is
    }
    cars.blast(at, w, r);
  }
  // A blast all round whoever fires it: strongest right beside them, 40% as strong at its edge, and nothing to them.
  function pulse(p, w) {
    const mid = [p.p[0], p.p[1] + S.stature(p) / 2, p.p[2]];
    cast({ t: 'pulse', by: p.id, p: round(p.p), c: w.colour, r: w.radius });
    crates.shake(mid, w.radius, p.id);
    for (const e of all()) {
      if (e === p || !here(e) || mates(e, p) || iced(mid, e)) continue;
      const d = gap(e, mid, assist(p));
      if (d >= w.radius) continue;
      const power = 1 - 0.6 * d / w.radius, out = unit([e.p[0] - p.p[0], 0, e.p[2] - p.p[2]]), v = (w.push ?? 14) * power;
      push(e, [out[0] * v, v * 0.4, out[2] * v]);
      hurt(e, w.damage * power, p, w.name);
    }
    cars.blast(mid, w, { by: p.id, car: p.car?.id });
  }
  // A cone in front of whoever fires it, hitting everyone in it that they can see. It gets hotter the longer it
  // is kept up; a gap longer than two shots cools it, four times as fast as it warmed. So does an empty bar, however
  // quickly it refills: without that, the few shots it still gives would all come at full heat, for as long as you hold.
  function cone(p, w, weapon, aim, seen, now) {
    const was = p.heat?.w === weapon ? p.heat : null, gap = was ? now - was.at : 0;
    const spent = gap > 1.5 * w.reload && S.charge(w, p.bars?.[weapon], now).left < 1; // with Overdrive the shots of an empty bar come closer than that, and it stays hot
    const n = was ? Math.max(0, Math.min(w.warm / w.reload, was.n + 1) - Math.max(spent ? 4 : 0, Math.floor(Math.max(0, gap - 2 * w.reload) / w.reload * 4))) : 0;
    const k = Math.min(1, n * w.reload / w.warm), o = eye(p), slope = Math.tan(w.angle), half = S.WIDE + assist(p);
    p.heat = { w: weapon, at: now, n };
    cast({ t: 'cone', by: p.id, w: weapon, d: round(aim), k: Math.round(k * 100) / 100 });
    for (const e of all()) {
      if (e === p || !here(e) || mates(e, p)) continue;
      if (e.board) { const { q, along, off } = targets.seen(e, seen).closest(o, aim, w.range), more = half - S.WIDE; if (along > 0 && len(sub(q, o)) <= w.range + more && off <= along * slope + more && clear(o, q)) hurt(e, w.damage * (1 + (w.ramp - 1) * k), p, w.name); continue; }
      let at = e.p, low = e.low;
      if (seen) for (const h of e.hist) if (h.t <= seen) { at = h.p; low = h.low; }
      const tall = high(e, low), body = half + wider(e);
      // feet, middle and head: any of them inside the cone, or within a body's width of it, with no wall between
      const caught = [0.2, tall / 2, tall - 0.2].some((up) => {
        const to = sub([at[0], at[1] + up, at[2]], o), far = len(to), along = to[0] * aim[0] + to[1] * aim[1] + to[2] * aim[2];
        if (along <= 0 || far > w.range + body) return false;
        return Math.sqrt(Math.max(0, far * far - along * along)) <= along * slope + body && S.rayWorld(o, unit(to)) > far - 0.05;
      });
      if (!caught) continue;
      if (w.slow && !e.car && !st.overUntil) { // people move in their own browser, so theirs is told
        e.slow = { k: w.slow, until: now + w.slowFor }; if (human(e)) send(e.id, { t: 'beamed', k: w.slow, ms: w.slowFor });
      }
      hurt(e, w.damage * (1 + (w.ramp - 1) * k), p, w.name);
    }
    crates.sweep(o, aim, w.range, slope, p.id);
    { const metal = cars.ray(o, aim, p.car?.id); if (metal.far < Math.min(w.range, S.rayWorld(o, aim))) cars.strike(metal.c, w.damage * (1 + (w.ramp - 1) * k), p, w.name); }
  }
  const slowed = (p, now) => (p.slow?.until > now ? p.slow.k : 1) * (p.sick ? RUN : 1); // for S.move; the infected run faster
  // The dash beam. `p.dash` holds a body of its own that dashes here as the player's does in their browser (S.dash), so the
  // server decides how far they came and whom the beams met. Until it is done, that body is where the player is.
  function dash(p, w, weapon, aim, seen, now) {
    const body = { p: [...p.p], v: [0, 0, 0], low: !!p.low, swift: has(p, 'speed', now) }; S.dash(body, w, aim);
    const d = body.dash.d, flat = Math.hypot(d[0], d[2]), side = flat > 0.01 ? [-d[2] / flat, 0, d[0] / flat] : [Math.cos(p.yaw), 0, -Math.sin(p.yaw)];
    p.dash = { w: weapon, from: [...p.p], pad: assist(p), body, side, hit: [], lag: seen ? now - seen : 0 }; p.thrust = false;
    const trial = structuredClone(body); let ms = 0; while (trial.dash && ms < 2000) { S.move(trial, STILL, 0.008); ms += 8; }
    cast({ t: 'dash', by: p.id, w: weapon, at: now, ms, p: round(p.p), d: d.map((x) => Math.round(x * 1000) / 1000), side: side.map((x) => Math.round(x * 1000) / 1000) });
  }
  // Does the beam going out on side `s` from `c` meet a body? meet(o, d): how far along a ray that is. Followed along its curve in five straight pieces, as far as the first wall.
  function bowed(w, c, d, side, s, reach, meet) {
    const at = (out) => c.map((x, j) => x + side[j] * s * out - d[j] * S.wingBack(w, out));
    for (let i = 0, a = c; i < 5; i++) {
      const b = at(reach * (i + 1) / 5), way = sub(b, a), long = len(way), u = way.map((x) => x / long), far = meet(a, u), wall = S.rayWorld(a, u);
      if (far <= long && far <= wall) return true;
      if (wall < long) return false;
      a = b;
    }
    return false;
  }
  function rush(p, dt, now) {
    const { body, side, hit, lag, pad: more } = p.dash, w = S.WEAPONS[p.dash.w], q = body.dash;
    if (w?.kind !== 'dash' || !q) { p.dash = null; return; }
    const was = body.p, done = () => 1 - q.left / q.all, k0 = done(), up = S.stature(p) * 0.6, PAD = 0.25;
    S.move(body, STILL, dt);
    const by = sub(body.p, was), n = Math.max(1, Math.ceil(len(by) / 0.3)), k1 = done();
    for (let i = 1; i <= n; i++) {
      const c = was.map((x, j) => x + by[j] * i / n + (j === 1 ? up : 0)), k = k0 + (k1 - k0) * i / n, reach = S.wingAt(w, k);
      for (const e of all()) {
        if (e === p || !here(e) || hit.includes(e.id) || mates(e, p)) continue;
        const flat = e.board && targets.seen(e, lag && now - lag);
        let at = e.p, low = e.low;
        if (lag) for (const h of e.hist) if (h.t <= now - lag) { at = h.p; low = h.low; }
        const tall = e.beast ? Math.max(high(e), S.LOW) : high(e, low), half = S.WIDE + wider(e), met = (pad) => { if (flat) return [1, -1].some((s) => bowed(w, c, q.d, side, s, reach, (a, u) => flat.ray(a, u, pad).t)); const min = [at[0] - half - pad, at[1] - pad, at[2] - half - pad], max = [at[0] + half + pad, at[1] + tall + pad, at[2] + half + pad]; return [1, -1].some((s) => bowed(w, c, q.d, side, s, reach, (a, u) => S.rayBox(a, u, min, max))); };
        if (!met(PAD) && !(more && met(PAD + more) && exposed(c, at, tall, e))) continue;
        hit.push(e.id); // once in a dash, whoever it is. (The beams are at chest height, over what is lower than somebody crouched: whoever dashes into that runs it over)
        push(e, q.d.map((x, j) => x * (w.push ?? 8) + (j === 1 ? 3 : 0)));
        hurt(e, S.dashDamage(w, k, q.far), p, w.name, 0, p.dash.from);
      }
    }
    p.p = [...body.p]; p.v = [...body.v]; p.ground = body.ground; p.flung = body.flung;
    if (!body.dash) { p.dash = null; p.float = body.float; } // lighter for a while yet (dash-float.js): a bot, which moves here
  }
  // A beam that meets the head (public/head.js) does the gun's damage times `crit`, or 2.
  // how far along a ray it meets the ball at `mid`, or Infinity
  const rayBall = (o, d, mid, r) => {
    const to = sub(mid, o), along = to[0] * d[0] + to[1] * d[1] + to[2] * d[2], off = r * r - (len(to) ** 2 - along * along);
    return off < 0 || along < 0 ? Infinity : Math.max(0, along - Math.sqrt(off));
  };
  const has = (p, power, now = Date.now()) => (p.has?.[power] || 0) > now;
  const hurry = (p) => (has(p, 'haste') ? 0.5 : 1); // overdrive halves every wait for a gun
  const loaded = (p, k) => (p.sick ? k === SICK_GUN : !S.WEAPONS[k].ammo || p.ammo[k] > 0); // guns from the map hold a few shots; the infected have a Dash Beam without end and nothing else
  // the gun others see in someone's hands
  const inHand = (p) => (p.sick ? SICK_GUN : S.WEAPONS[p.hold] && loaded(p, p.hold) ? p.hold : Object.keys(S.WEAPONS).find((k) => loaded(p, k)));
  // A wide beam also hits whoever it passes within `wide` metres of. Never through walls: the shooter must be
  // able to see the part of them it passed, and so must the shot where it went by.
  const clear = (a, b) => { const v = sub(b, a), l = len(v); return l < 0.01 || S.rayWorld(a, unit(v)) >= l - 0.01; };
  // eye and aim: the shooter's own, where a bent shot's stretch starts further on.
  function passed(o, d, far, at, h, wide, e, eye = o, aim = d, plate) {
    if (plate) { // a practice board
      const { q, along, off } = plate.closest(o, d, far - 0.05), c = o.map((x, i) => x + d[i] * along); if (off > wide || sub(q, eye).reduce((n, x, i) => n + x * aim[i], 0) < 1) return null;
      const [spot] = plate.spots(c); return clear(eye, spot) && clear(c, spot) ? { miss: off, q: spot } : null;
    }
    const half = e.beast ? kindOf(e).shot.half : S.WIDE;
    const along = (q) => Math.max(0, Math.min(far - 0.05, sub(q, o).reduce((n, x, i) => n + x * d[i], 0)));
    let q = [at[0], at[1] + h / 2, at[2]], c;
    for (let i = 0; i < 4; i++) { // closest points of the shot and the body, each found from the other in turn
      const t = along(q); c = o.map((x, i) => x + d[i] * t);
      q = [0, 1, 2].map((i) => i === 1 ? Math.min(Math.max(c[1], at[1]), at[1] + h) : Math.min(Math.max(c[i], at[i] - half), at[i] + half));
    }
    const miss = len(sub(q, c));
    if (miss > wide || sub(q, eye).reduce((n, x, i) => n + x * aim[i], 0) < 1) return null; // wide of them, or behind the gun
    const spot = [q[0] * 0.8 + at[0] * 0.2, Math.min(Math.max(q[1], at[1] + 0.15), at[1] + h - 0.15), q[2] * 0.8 + at[2] * 0.2];
    return clear(eye, spot) && clear(c, spot) ? { miss, q: spot } : null;
  }
  const sprayed = (p, w, weapon, now) => (w.spray ? ((p.volley ??= {})[weapon] = S.wander(w, p.volley[weapon], now, hurry(p))).spread : w.spread); // how far off its aim this shot may go
  // A gun with `charge`: held from here until fire() lets it go. The server times it, so nobody can claim a charge they did
  // not hold. Dying, pausing, leaving, changing gun or firing another one throws it away, and it costs no shot.
  function chargeUp(p, weapon, now) {
    const w = S.WEAPONS[weapon];
    if (!w?.charge || !here(p) || st.overUntil || !loaded(p, weapon) || p.charging?.w === weapon) return;
    p.hold = weapon; p.charging = { w: weapon, k: 0, at: Math.max(now, p.ready, p.cool?.[weapon] ?? 0) };
  }
  // brings it up to now, a step at a time, as overdrive may start or end on the way
  function charged(p, now) {
    const c = p.charging; if (!c) return 0;
    const w = S.WEAPONS[c.w];
    if (!w?.charge || !here(p) || st.overUntil || p.hold !== c.w || !loaded(p, c.w)) { p.charging = null; return 0; }
    return (p.charging = S.chargeUp(w, c, now, hurry(p))).k;
  }
  function fire(p, weapon, aim, seen) {
    const own = cars.gunOf(p); if (own) weapon = own[0]; // whoever drives fires the vehicle's gun
    const now = Date.now(), w = own ? own[1] : S.WEAPONS[weapon];
    if (!w || !here(p) || st.overUntil || now < p.ready - 60 || now < (p.cool?.[weapon] ?? 0) - 60 || (!own && !loaded(p, weapon))) return;
    if (p.car && (w.kind === 'dash' || (!own && p.car.seat === 0))) return; // not out of a seat; and whoever drives has only the vehicle's gun
    const held = p.charging?.w === weapon ? charged(p, now) : 0; p.charging = null;
    if (w.burst) { // a little early is allowed, as the player's own clock may run ahead of the messages
      const bars = p.bars ??= {}; if (S.charge(w, bars[weapon], now + 150, hurry(p)).dry) return;
      bars[weapon] = S.drain(w, bars[weapon], now, hurry(p), 150);
    } else if (w.ammo && !p.sick) p.ammo[weapon]--;
    p.hold = weapon;
    // a gun with `swap` cools on its own: the others are ready after that long, and putting it away does not hurry it
    if (w.swap) (p.cool ??= {})[weapon] = now + w.reload * hurry(p);
    p.ready = now + (w.swap ?? w.reload) * hurry(p);
    if (w.kind === 'pulse') return pulse(p, w);
    if (w.kind === 'cone') return cone(p, w, weapon, aim, seen, now);
    if (w.kind === 'dash') return dash(p, w, weapon, aim, seen, now);
    const mid = eye(p), c = w.colour ?? colourOf(p), spread = sprayed(p, w, weapon, now), pad = assist(p);
    // how near a shot must pass to hit: rayPlayer already gives every body 0.1 m
    const reach = pad ? (w.wide ?? 0.1) + pad : w.wide;
    for (let n = 0; n < (w.pellets ?? 1); n++) {
      const d = spread ? unit(aim.map((x) => x + (Math.random() - 0.5) * 2 * spread)) : aim;
      const o = w.grid ? beside(w, n, d, mid) : mid; // several barrels side by side
      if (w.kind === 'rocket') {
        const r = { id: st.nextId++, by: p.id, from: [...p.p], mine: p.car?.id, down: aimsDown(aim), w, pad, p: o, v: d.map((x, i) => x * w.speed + (i === 1 ? w.lift || 0 : 0)), born: now };
        st.rockets.push(r);
        cast({ t: 'rocket', id: r.id, by: p.id, w: weapon, p: round(o), v: round(r.v), drop: w.drop || 0, size: w.size || 0, r: w.radius, c, s: w.sound });
        continue;
      }
      // where each of the others was when the shooter saw them, but never anyone in the same vehicle, and shots go through teammates
      const folk = all().filter((e) => e !== p && here(e) && !mates(e, p) && !(p.car && e.car?.id === p.car.id)).map((e) => {
        if (e.board) return { e, p: e.p, plate: targets.seen(e, seen) };
        let at = e.p, low = e.low, yaw = e.yaw;
        if (seen) for (const h of e.hist) if (h.t <= seen) { at = h.p; low = h.low; yaw = h.yaw ?? yaw; }
        return { e, p: at, low, yaw, ...(e.beast ? { h: kindOf(e).shot.tall, half: kindOf(e).shot.half } : {}) }; // h, half: for bend.js
      });
      // where a straight stretch meets someone, and whether that is the head; bots aim at the chest, so their lucky headshots do not count
      const meets = (leg, { e, p: at, low, yaw, plate }) => {
        if (plate) { const { t, head } = plate.ray(leg.o, leg.d); return { t, skull: head, head: !p.bot && w.crit !== 1 }; }
        const tall = high(e, low), body = meetsBody(leg.o, leg.d, at, e, tall);
        let skull = e.beast ? rayBall(leg.o, leg.d, beasts.head(e, at, yaw), kindOf(e).shot.head.r) : rayBall(leg.o, leg.d, headOf(at, yaw, low, S.SIZE * (e.big ?? 1)), HEAD * S.SIZE * (e.big ?? 1));
        if (e.beast && skull > body + 1.5 * kindOf(e).shot.head.r) skull = Infinity; // it stops in a creature's body before it comes to the head
        return { t: Math.min(skull, body), skull, tall, head: !p.bot && w.crit !== 1 };
      };
      if (w.pierce || w.bounces) { // through everyone, off the walls, or both
        const { legs, hits } = trace(o, d, w, folk, (leg, far, f) => {
          const m = meets(leg, f); if (m.t < far) return { t: m.t, head: +(m.skull < far && m.head) };
          const by = reach && passed(leg.o, leg.d, far, f.p, m.tall, reach, f.e, leg.o, leg.d, f.plate); return by ? { t: far, head: 0, miss: by.miss } : null;
        }, (a, b) => cars.ray(a, b, p.car?.id)), last = legs.at(-1);
        cast({ t: 'rail', by: p.id, a: round(o), b: round(last.o.map((x, i) => x + last.d[i] * last.len)), c, n, w: weapon, ...(legs.length > 1 ? { way: legs.slice(1).map((x) => round(x.o)) } : {}) });
        for (const leg of legs) if (leg.wall && !leg.metal) crates.shot(leg.o, leg.d, leg.len, p.id);
        for (const x of new Set(legs.map((leg) => leg.metal))) if (x) cars.strike(x, w.damage, p, w.name);
        for (const x of hits) if (here(x.e)) { push(x.e, x.d.map((v) => v * (w.push ?? 6))); hurt(x.e, w.damage * (x.head ? w.crit ?? 2 : 1), p, w.name, x.head); }
        continue;
      }
      // a gun with `lock` bends towards whoever is in its rings, more the longer it was charged (public/bend.js)
      const lock = w.lock && lockOn(w.lock, o, d, folk), way = lock ? wayOf(o, d, lock.at, w.lock.pulls[lock.ring] * held) : [{ o, d, len: Infinity }];
      let far, wall, leg, went = 0, victim = null, head = 0, near = null, metal = null;
      for (leg of way) { // straight, or a curve in short straight stretches: the first wall or body ends it
        went++; far = wall = Math.min(S.rayWorld(leg.o, leg.d), leg.len); const before = near;
        for (const f of folk) {
          const { e, p: at } = f, { t, skull, tall, head: counts } = meets(leg, f);
          if (t < far) { head = +(skull < far && counts); far = t; victim = e; }
          const by = reach && passed(leg.o, leg.d, wall, at, tall, reach, e, o, d, f.plate);
          if (by && (!near || by.miss < near.miss)) near = { ...by, e };
        }
        const car = cars.ray(leg.o, leg.d, p.car?.id); if (car.far < far) { far = car.far; metal = car.c; victim = null; near = before; head = 0; } // a vehicle in the way
        if (victim || metal || wall < leg.len) break;
      }
      const end = leg.o.map((x, i) => x + leg.d[i] * far), hit = victim ? end : near?.q; // a body in the line comes before a near miss
      victim ??= near?.e ?? null;
      cast({ t: 'rail', by: p.id, a: round(o), b: round(end), c, n, w: weapon, ...(w.charge ? { k: Math.round(held * 100) / 100 } : {}), ...(w.wide && hit ? { hit: round(hit) } : {}),
        ...(way.length > 1 ? { way: way.slice(1, went).map((x) => round(x.o)) } : {}) }); // `way`: the corners of a bent shot
      if (far === wall) crates.shot(leg.o, leg.d, far, p.id);
      const damage = w.charge ? S.chargedDamage(w, held) : w.damage, shove = (w.push ?? 6) * (w.charge ? damage / w.damage : 1);
      if (metal) cars.strike(metal, damage, p, w.name);
      if (victim) { push(victim, leg.d.map((x) => x * shove)); hurt(victim, damage * (head ? w.crit ?? 2 : 1), p, w.name, head); }
    }
  }

  // ---------- bots ----------
  // How good the bots are, for everyone in the arena. react: ms before they shoot at someone they have just seen;
  // rest: ms they wait between shots after reloading, at least and at most; miss: how far off they aim;
  // lead: how much of a moving target's path they allow for (1 is all of it); turn: how fast they turn.
  const SKILLS = {
    newbie: NEWBIE, // and habits of its own, in newbie.js
    easy: { react: 1000, rest: [900, 2400], miss: 2.4, lead: 0.4, turn: 5 },
    normal: { react: 450, rest: [300, 1200], miss: 1, lead: 1, turn: 10 },
    hard: { react: 250, rest: [100, 500], miss: 0.55, lead: 1, turn: 14 },
    brutal: { react: 120, rest: [0, 150], miss: 0.25, lead: 1, turn: 20 },
  };
  // Bots with the sniper, which kills in one shot, are toned down: they aim `miss` times worse than with other guns
  // on normal (difficulty changes that less than it does for other guns, or hard bots would never miss), wait
  // `rest` ms more between shots and `react` ms more before the first. Half of them (`holds`) stay up where they found it
  // and shoot from there, moving to another high place after `bored` ms with nobody in sight. The other half run at
  // people and only fire it within `range` metres, like a shotgun; further off they use their usual guns.
  const SNIPE = { hold: { miss: 3, range: 200 }, rush: { miss: 5, range: 15 }, rest: [1000, 2500], react: 700, bored: 20000 };
  const resting = ([least, most]) => least + Math.random() * (most - least);
  // which half a bot is in: kept for as long as it is here, and new ones even up the two halves
  const holds = (b) => { if (b.holds === undefined) { const n = all().filter((o) => o !== b && o.holds !== undefined).reduce((n, o) => n + (o.holds ? 1 : -1), 0); b.holds = n ? n < 0 : Math.random() < 0.5; } return b.holds; };
  if (!Object.hasOwn(SKILLS, st.skill)) st.skill = 'normal';
  function setSkill(me, id) {
    if (typeof id !== 'string' || !Object.hasOwn(SKILLS, id) || id === st.skill) return;
    st.skill = id; cast({ t: 'skill', id, by: me.name });
  }
  // where bots go when they have nothing better to do; on a level with routes, its high places too
  // where bots go: not to what can only be reached by a leap over nothing (an item's `leap`), which is for people
  const places = () => [...S.spawns, ...bare().items.filter((i) => !i.leap).map((i) => i.p), ...S.pads.map((i) => i.p), ...(playing().ways?.flat().filter((p) => p[1] > 5) ?? [])];
  let goals = places(), paths, pathsOf; // made when a bot first needs them, and again for another level
  // `must`: for a bot that has somewhere to be, also on a level that lists no `ways`, where bots otherwise go by sight
  const routes = (must) => {
    const l = playing(); if (pathsOf !== S.boxes) { pathsOf = S.boxes; paths = null; }
    if (!paths && (must || l.ways)) { S.setCrates(0); paths = graph(l.ways ? l : { ...l, ways: [], free: true, also: ringPoints(l.id) }); paths.free = !l.ways; crates.place(); }
    return must || !paths?.free ? paths : null;
  };
  const sees = (a, b) => { const v = sub(b, a), l = len(v); return l <= S.SIGHT && S.rayWorld(a, unit(v)) > l - 0.5; }; // a level's fog hides what is further off than its `sight`
  const drop = (x, y, z) => S.rayWorld([x, y + 0.5, z], [0, -1, 0]) - 0.5; // how far down the floor is
  // Thrown from p at v, does a body come down on something, with room to stop?
  function lands(p, v) {
    let y = p[1];
    for (let t = 0.1; y > p[1] - 25; t += 0.1) {
      const x = p[0] + v[0] * t, z = p[2] + v[2] * t, under = y - drop(x, y, z); // the floor there, below where it was a moment ago
      y = p[1] + v[1] * t - S.GRAVITY * t * t / 2;
      if (y <= under) return drop(x + v[0] * 0.1, under, z + v[2] * 0.1) < 8;
    }
    return false;
  }
  // Keeps a bot out of the void: it stops at edges, jumps gaps it can clear, and
  // leaves its flight alone after a jump pad. Changes `input` to suit.
  function mindTheGap(b, input) {
    const a = b.ai, [x, y, z] = b.p, run = S.SPEED * (b.swift ? S.SPEED_BOOST : 1), top = run * (b.slowed ?? 1);
    if (S.ground && !S.overChasm(x, z)) { if (b.ground) { a.thrown = false; a.safe = [x, y, z]; } else if (a.thrown) input.f = input.s = 0; return; } // sloped ground everywhere: there is nothing to fall into
    const steer = (dx, dz) => { const s = Math.sin(input.yaw), c = Math.cos(input.yaw); input.f = -s * dx - c * dz; input.s = c * dx - s * dz; };
    if (!b.ground) {
      input.jump = false;
      if (a.thrown) { input.f = input.s = 0; return; }
      // Where will this come down? If that is open space, make for a jump's landing spot or the last safe footing.
      const g = S.GRAVITY * (1 - (b.float?.share ?? 0)), down = (h) => Math.max(0.1, (b.v[1] + Math.sqrt(Math.max(0, b.v[1] ** 2 + 2 * g * (y - h)))) / g);
      const base = (a.hop || a.safe || b.p)[1], t0 = down(base);
      const lost = [0.5, 1, 1.15].some((k) => drop(x + b.v[0] * t0 * k, Math.max(y, base), z + b.v[2] * t0 * k) > 12);
      const to = a.hop || (lost && a.safe);
      if (to) { // brake or push so as to arrive just as we land
        const ex = (to[0] - x) / t0 - b.v[0], ez = (to[2] - z) / t0 - b.v[2];
        if (Math.hypot(ex, ez) > 0.5) steer(ex, ez); else input.f = input.s = 0;
      }
      return;
    }
    a.thrown = false; a.hop = null;
    if (!a.safe || [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([i, j]) => drop(x + i, y, z + j) < 8)) a.safe = [x, y, z];
    // standing on the very lip, centre already past it: every step looks like a fall from here, so step back in
    if (drop(x, y, z) > 8) { steer(a.safe[0] - x, a.safe[2] - z); const n = Math.hypot(input.f, input.s) || 1; input.f /= n; input.s /= n; input.jump = false; a.lip = true; return; }
    const s = Math.sin(input.yaw), c = Math.cos(input.yaw);
    let dx = -s * input.f + c * input.s, dz = -c * input.f - s * input.s;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    const speed = Math.hypot(b.v[0], b.v[2]), floor = (d) => drop(x + dx * d, y, z + dz * d);
    // sliding towards an edge in a direction we no longer want
    if (speed > 3 && drop(x + b.v[0] * 0.2, y, z + b.v[2] * 0.2) > 8 && (b.v[0] * dx + b.v[2] * dz) < speed * 0.7) { steer(-b.v[0], -b.v[2]); input.jump = false; return; }
    const reach = top * 2 * S.JUMP / S.GRAVITY; // how far a running jump goes
    const k = run / 10; // the faster they run, the earlier they must look
    // Up a flight of steps with nothing under it, the steps ahead are above this height, and looking down from here misses them: then follow the steps up
    const climbs = (d) => { let up = y; for (let e = 0.3; e < d + 0.01; e += 0.3) { const fall = S.rayWorld([x + dx * e, up + S.STEP, z + dz * e], [0, -1, 0]) - S.STEP; if (fall > 0.1) return false; up -= fall; } return up > y + 0.5; };
    let edge = 0; for (let d = 0.3; d <= 2.4 * k; d += 0.3) if (floor(d) > 8 && !climbs(d)) { edge = d; break; }
    // on a route, an edge beyond the next point does not matter: they turn there
    if (edge && a.to && edge > a.to) { input.jump = false; return; }
    if (!edge) {
      // a jump carries on the way they are already moving, whichever way they would like to go
      if (input.jump && ([0.35, 0.7, 1, 1.15].some((k) => floor(reach * k) > 8) || !lands(b.p, [b.v[0], S.JUMP, b.v[2]]))) input.jump = false;
      return;
    }
    input.jump = false;
    let land = 0; for (let d = edge + 0.5; d <= edge + reach * 0.8; d += 0.4) if (Math.abs(floor(d)) < 0.8) { land = d; break; }
    a.leap = !!land && speed > top * 0.85;
    if (land && (edge > 0.6 * k || speed > top * 0.85)) {
      if (edge <= 0.6 * k) { input.jump = true; const far = [1.8, 1.2, 0.7].find((k) => Math.abs(floor(land + k)) < 0.8) || 0.3; a.hop = [x + dx * (land + far), y, z + dz * (land + far)]; }
      return;
    }
    // nowhere to go this way: back off and think of somewhere else
    steer(-dx, -dz); a.goalEnd = 0; a.strafe = -(a.strafe || 1);
  }
  // A bot with a jetpack: takes off when there is somewhere to fly to, ends a flight that has landed, and catches itself
  // when it falls off the level. `only`: the one place it may fly to (where it stands: it stays put).
  function wings(b, now, foe, only) {
    const a = b.ai, f = a.fly, manner = FLYING[st.skill];
    if (f && (!b.jet || now - f.born > 9000)) { a.hop = f.to; a.fly = null; } // the jetpack has gone: it falls towards where it was going
    else if (f && b.ground && now - f.born > 300) { a.fly = null; a.path = null; a.goalEnd = a.next = 0; a.nextFly = now + manner.rest[0] + Math.random() * (manner.rest[1] - manner.rest[0]); }
    if (!b.jet || a.fly) return;
    if (b.ground) {
      if (now < (a.nextFly || 0) || only === b.p || a.want) return;
      a.nextFly = now + 250; a.fly = takeOff(b, now, { places: goals, foe, only, ...manner });
    } else if (!a.thrown && b.v[1] < 0 && a.safe && thrustLeft(b, now) > 0.5 && drop(...b.p) > 40) a.fly = { to: a.safe, over: a.safe[1] + 2, steep: true, born: now, air: 0 };
  }
  const heed = (b, input) => { for (const s of [S.storm, S.deathBog]) if (s) input = homeward(s, b, input); return input; }; // bots keep out of a blizzard and a death bog
  function think(b, now, dt) {
    if (b.car) return chauffeur(b, now);
    b.jet = has(b, 'jetpack', now); b.swift = has(b, 'speed', now); b.haste = has(b, 'haste', now); b.slowed = slowed(b, now); // for S.move, as a player's own page does
    const a = b.ai, skill = SKILLS[st.skill], duty = a.duty, given = !!KITS[st.kit].guns, how = (given ? S.WEAPONS.sniper && !b.sick : b.ammo.sniper > 0) ? SNIPE[holds(b) && !duty && (!given || (a.high ??= goals.some((g) => g[1] > 5))) ? 'hold' : 'rush'] : null, camps = how === SNIPE.hold, rushes = how === SNIPE.rush && !duty; // duty: where the match mode wants it
    if (!camps) a.perch = null; else if (!a.perch) { a.perch = (given && lookout(b, goals)) || [...b.p]; a.seen = now; a.path = null; a.goal = a.perch; }
    const near = () => Math.hypot(a.perch[0] - b.p[0], a.perch[2] - b.p[2]) < 2.5 && Math.abs(a.perch[1] - b.p[1]) < 1.5; // of its perch
    if (!a.next || now > a.next) { // reconsider a few times a second
      a.next = now + 250;
      let best = Infinity; a.foe = 0;
      for (const e of all()) {
        if (e === b || prop(e) || !here(e) || mates(e, b) || (S.storm && thick(S.storm, e.p[0], e.p[2]) > 0.3)) continue; // nor can people see who is that far into a blizzard
        const d = len(sub(e.p, b.p)) * (modes.ask('bias', b, e) ?? 1);
        if (d < best && sees(eye(b), eye(e))) { best = d; a.foe = e.id; }
      }
      a.duty = modes.ask('goal', b, now) ?? null; a.there = !!a.duty && (holding(b, a.duty) ?? (Math.hypot(a.duty.p[0] - b.p[0], a.duty.p[2] - b.p[2]) < a.duty.r && Math.abs(a.duty.p[1] - b.p[1]) < 2.5));
      if (!a.foe) { a.since = 0; b.charging = null; } else a.since ||= now;
      // a bot without a gun from the map runs for one it can see nearby, even in a fight. Whatever it holds, it runs for a
      // jetpack or speed in the same way, unless it still has most of one or is sniping from a perch
      const armed = Object.values(b.ammo).some((n) => n > 0), lure = (it) => (a.duty?.hold && errand(b, a.duty, a.there, it, armed, a.foe)) ?? (!(a.duty?.push && a.there) && !a.duty?.carry && (it.gun ? !b.sick && !armed && S.WEAPONS[it.gun].bots !== false : (it.power === 'jetpack' || it.power === 'speed') && !camps && !has(b, it.power, now + 10000)));
      if (cars.on && !camps && !duty && hails(b, now)) return;
      a.want = S.items.filter((it, i) => lure(it) && now >= (st.itemAt[i] || 0)
        && Math.abs(it.p[1] - b.p[1]) < 1.5 && len(sub(it.p, b.p)) < 22 && sees(eye(b), [it.p[0], it.p[1] + 1, it.p[2]]) && (!S.ground || walkable(b.p, it.p)))
        .map((it) => it.p).sort((p, q) => len(sub(p, b.p)) - len(sub(q, b.p)))[0] || null;
      if (a.hail) a.want = a.hail; // the vehicle it is running for
      if (camps) {
        if (a.foe) a.seen = now;
        else if (now - a.seen > SNIPE.bored) { const high = goals.filter((g) => g[1] > 5 && g[1] > a.perch[1] - 8); if (high.length) a.perch = high[Math.floor(Math.random() * high.length)]; a.seen = now; }
      }
      const home = camps && near();
      // a few steps from its perch with nothing between: it walks straight back. It may have stood still a moment, but it is not stuck
      const back = camps && !home && b.ground && len(sub(a.perch, b.p)) < 14 && walkable(b.p, a.perch);
      if (given && !home && !a.there) shake(b, now);
      const stuck = !a.crawl && !home && !back && !a.stood && a.last && len(sub(a.last, b.p)) < 0.5 && b.ground;
      if (a.crawl && !a.goal) a.crawl = null; // its goal was taken away in a low tunnel: it picks another one now, and crawl() goes the way that leads
      a.last = [...b.p]; a.stood = false;
      const round = stuck && a.going && detour(b, now, () => routes(!!a.duty || given)); // something in its way: it goes round that, to the same goal as before
      a.jump = (stuck && !round) || (a.foe && !b.swift && Math.random() < (skill.jump ?? 0.15)); // with speed a jump goes 34 m, too far to dodge with
      // someone sniping has somewhere to be: its perch, or the nearest fighter
      let prey = null;
      if (camps && !home) prey = a.perch;
      if (rushes) { const e = st.players[a.foe] ?? all().filter((e) => e !== b && !prop(e) && here(e) && !mates(e, b)).sort((p, q) => len(sub(p.p, b.p)) - len(sub(q.p, b.p)))[0]; if (e && drop(...e.p) < 20) prey = [e.p[0], e.p[1] - drop(...e.p), e.p[2]]; }
      if (a.duty && !a.there) prey = a.duty.p;
      if (round) a.jump = false;
      else if (a.duty && a.there) { // it is where it should be: it moves about there
        a.path = null; const at = a.duty.p, turn = Math.random() * 2 * Math.PI, r = a.duty.r * 0.7 * Math.sqrt(Math.random());
        if (!a.goal || now > a.goalEnd || Math.hypot(a.goal[0] - b.p[0], a.goal[2] - b.p[2]) < 0.8) { a.goal = a.duty.hold ? elsewhere(b, a.duty.hold) : [at[0] + Math.sin(turn) * r, at[1], at[2] + Math.cos(turn) * r]; a.goalEnd = now + 1500; }
      } else if (a.crawl) a.jump = false; // in a low tunnel: first out at the far end
      else if (home || back) { a.goal = a.perch; a.path = null; a.goalEnd = now + 5000; a.jump = false; }
      else if (prey && !stuck && b.ground) {
        if (!a.goal || now > (a.replan || 0) && len(sub(a.goal, prey)) > 6 || now > a.goalEnd) {
          const map = routes(!!a.duty || given); a.replan = now + 1500; a.goal = [...prey]; a.path = (map ? route(map, b.p, prey) : null) ?? (a.duty ? [a.goal] : null); a.goalEnd = now + 15000;
        }
      } else if (stuck || !a.goal || Math.hypot(a.goal[0] - b.p[0], a.goal[2] - b.p[2]) < 1.5 && (!a.path || Math.abs(a.goal[1] - b.p[1]) < 2) || now > a.goalEnd) {
        const map = routes(); // with routes, anywhere will do
        const open = map ? goals : goals.filter((g) => sees(eye(b), [g[0], g[1] + 1, g[2]]) && len(sub(g, b.p)) > 3);
        const from = open.length && !stuck ? open : goals;
        a.goal = from[Math.floor(Math.random() * from.length)]; a.goalEnd = now + 5000;
        a.path = null; a.lost = map && (b.ground || map.pits);
      }
      // The way there is worked out on the ground. On a level with pits a goal picked in the air (a jump in a fight, a fall
      // into a pit) gets its route on landing: without one they walked straight at it, into the wall of the pit
      if (a.lost && b.ground) {
        a.lost = false; a.path = route(routes(), b.p, a.goal);
        if (a.path) a.goalEnd = now + 4000 + a.path.reduce((s, p, i) => s + (i ? len(sub(p, a.path[i - 1])) : 0), 0) / S.SPEED * 1600;
      }
      if (Math.random() < 0.25) a.strafe = Math.random() < 0.5 ? -1 : 1;
    }
    // it has fallen into a pit: the next point may be up a wall now, so it works out the way again
    if (b.ground) { if (a.path && paths?.pits && a.floor > b.p[1] + 2) a.lost = true; a.floor = b.p[1]; }
    // the next point on the way; a pad's far end counts once they have landed there
    // a point is reached when they are at it. One on a belt is also reached once a belt has carried them past it: they could not run back
    const belt = b.ground ? S.beltAt(b.p)?.v : null, past = ([x, y, z]) => belt && S.beltAt([x, y, z]) && (x - b.p[0]) * belt[0] + (z - b.p[2]) * belt[1] < 0;
    while (a.path?.length > 1 && b.ground && Math.abs(a.path[0][1] - b.p[1]) < 1.2 && (Math.hypot(a.path[0][0] - b.p[0], a.path[0][2] - b.p[2]) < 1.3 || past(a.path[0]))) a.path.shift();
    const step = a.fly?.to ?? a.path?.[0] ?? a.goal;
    let input = { f: 1, s: 0, jump: a.jump && !b.jet && !(a.there && a.duty?.hold && !mayJump(b, a.duty.hold)), yaw: 0 };
    let face = Math.atan2(b.p[0] - step[0], b.p[2] - step[2]);
    let pitch = 0;
    const target = st.players[a.foe], foe = target && here(target) ? target : null;
    const mood = skill.mood && newbie(b, now, { free: b.ground && !a.fly && !a.want && !camps, far: foe ? len(sub(foe.p, b.p)) : Infinity });
    if (mood?.forgets) { a.goal = a.path = null; a.next = 0; } // it thinks of somewhere else at the next step
    if (mood?.still) face = mood.look;
    else if (foe) {
      const dist = len(sub(foe.p, b.p));
      // a gun found on the map first, if it reaches; otherwise rockets up close and beams far off
      const found = Object.keys(S.WEAPONS).filter((k) => S.WEAPONS[k].ammo && loaded(b, k) && dist < (k === 'sniper' ? how.range : S.WEAPONS[k].range ?? 200) && !(S.WEAPONS[k].burst && S.charge(S.WEAPONS[k], b.bars?.[k], now, hurry(b)).dry));
      const guns = b.sick ? [SICK_GUN] : given ? [hand(b, dist)] : found.length ? found : Object.keys(S.WEAPONS).filter((k) => !S.WEAPONS[k].ammo && S.WEAPONS[k].kind === (dist > 16 ? 'beam' : 'rocket'));
      // a cone is only worth firing with something in its bar: once empty, let it fill well up first
      for (const k of guns.filter((k) => S.WEAPONS[k].kind === 'cone')) {
        const { left } = S.charge(S.WEAPONS[k], b.bars?.[k], now, hurry(b)); a.rest = left < 1.5 || (a.rest && left < S.WEAPONS[k].burst * 0.6);
        if (a.rest) { guns.splice(guns.indexOf(k), 1); if (!guns.length) guns.push(...Object.keys(S.WEAPONS).filter((k) => !S.WEAPONS[k].ammo && S.WEAPONS[k].kind === 'rocket')); }
      }
      const weapon = guns[(b.id + b.deaths) % guns.length] || Object.keys(S.WEAPONS).find((k) => loaded(b, k)), w = S.WEAPONS[weapon], flies = w.kind === 'rocket';
      if (now > (a.swap || 0) && b.hold !== weapon) { b.hold = weapon; a.swap = now + 500; if (given) a.shoot = Math.min(a.shoot || 0, now + 500); }
      // rockets lead the target and aim at its feet
      const lead = flies ? dist / w.speed : b.sick ? dashTime(w, dist) : 0, ahead = lead * skill.lead;
      const body = chest(foe), shown = flies || sees(eye(b), [foe.p[0], foe.p[1] + body, foe.p[2]]); // behind a low wall only the head shows
      const aim = [foe.p[0] + foe.v[0] * ahead, foe.p[1] + (flies ? 0.3 : shown ? body : eye(foe)[1] - foe.p[1] - 0.05) + (w.drop || 0) * lead * lead / 2 - (w.lift || 0) * lead, foe.p[2] + foe.v[2] * ahead];
      const d = unit(sub(aim, eye(b)));
      face = Math.atan2(-d[0], -d[2]); pitch = Math.asin(d[1]);
      input.f = w.kind === 'pulse' || b.sick ? +(dist > 2.5) : dist > (rushes ? 6 : 12) ? 1 : dist < (rushes ? 3 : 5) ? -1 : 0.2; input.s = a.strafe || 1;
      const careful = b.sick ? null : care(st.kit, weapon) ?? (weapon === 'sniper' ? how : null);
      // a gun that charges: they start as they would shoot, and let go at a charge picked anew each time
      if (w.charge && now - a.since > skill.react && now > (a.shoot || 0) && now >= b.ready && !b.charging) { chargeUp(b, weapon, now); a.charge = 0.5 + Math.random() * 0.5; }
      if (now - a.since > skill.react + (careful ? careful.react ?? SNIPE.react : 0) && now > (a.shoot || 0) && now >= b.ready && (!w.charge || charged(b, now) >= a.charge) && (!b.sick || inDash(b, w, d, dist))) {
        a.shoot = now + w.reload * hurry(b) + (w.burst ? 0 : skill.rest[0] + Math.random() * (skill.rest[1] - skill.rest[0])) + (careful ? resting(careful.rest ?? SNIPE.rest) : 0); // an automatic gun rests when its bar is empty
        const miss = () => (Math.random() - 0.5) * (flies ? 0.12 : 0.09) * (careful ? careful.miss * (0.6 + 0.4 * skill.miss) : skill.miss);
        const shot = S.dir(face + miss(), pitch + miss());
        if (b.sick && !safeDash(b, w, shot)) a.shoot = now + 150; // not off the level: it looks again from where it is then
        else { fire(b, weapon, shot); if (b.dash) { a.path = a.goal = null; a.next = 0; a.thrown = true; return; } } // rush() has it now. It comes down as it was tried out, and finds its way from there
      }
    }
    else if (camps && near()) face = b.yaw + 0.08; // nobody about: it looks round
    if (mood?.still) { input.f = input.s = 0; input.jump = false; }
    else if (mood && foe && !mood.aside) { input.s = 0; if (input.f === 0.2) input.f = 0; } // 0.2 is there to go with a step aside, and is a run by itself
    if (mood) a.stood ||= !input.f && !input.s; // on purpose, so it is not stuck
    const turn = Math.atan2(Math.sin(face - b.yaw), Math.cos(face - b.yaw));
    b.yaw += turn * Math.min(1, dt * skill.turn); b.pitch = pitch;
    input.yaw = b.yaw;
    // a far enemy on a level with routes does not stop them going where they were going, nor does one on another floor when they are down in a pit
    const on = a.path && (!foe || camps || len(sub(foe.p, b.p)) > 30 || ((rushes || b.p[1] < paths?.low) && Math.abs(foe.p[1] - b.p[1]) > 2) || (a.duty && !a.there && (a.duty.push || len(sub(foe.p, b.p)) > 18))), strayed = a.duty && a.there && foe && (a.duty.hold ? leaving(b, a.duty.hold) : Math.hypot(a.duty.p[0] - b.p[0], a.duty.p[2] - b.p[2]) > a.duty.r * 0.7), want = mood?.still ? null : now < a.off ? a.aside : a.want || (strayed ? a.duty.hold?.p ?? a.duty.p : null) || (on || mood?.strays ? step : camps && !near() ? a.perch : null);
    if (camps && near()) { // on its perch: it sways slowly from side to side, and turns back before it has left
      const x = a.perch[0] - b.p[0], z = a.perch[2] - b.p[2], side = Math.cos(b.yaw) * x - Math.sin(b.yaw) * z; // the perch is this far to its right
      if (Math.abs(side) > 1.2) a.strafe = Math.sign(side);
      // input gives a direction, not a speed, so slow is letting go of the key above 40% of a run
      input.f = 0; input.s = foe && Math.hypot(b.v[0], b.v[2]) < S.SPEED * 0.4 ? a.strafe || 1 : 0; input.jump = false;
    }
    a.going = !!on && want === step; // along its route
    a.to = !a.want && on ? Math.max(0.3, Math.hypot(step[0] - b.p[0], step[2] - b.p[2])) : 0;
    if (want) { // run there while still facing the enemy
      const dx = want[0] - b.p[0], dz = want[2] - b.p[2], s = Math.sin(b.yaw), c = Math.cos(b.yaw), l = Math.hypot(dx, dz) || 1;
      input.f = (-s * dx - c * dz) / l; input.s = (c * dx - s * dz) / l;
    }
    b.ai.leap = b.ai.lip = false;
    const low = crawl(now_.crawls, b, a, want === step && on); // a tunnel that is crouched through, or its mouth just ahead (crawl.js)
    if (low) {
      const face = Math.atan2(b.p[0] - low.to[0], b.p[2] - low.to[2]) - b.yaw; a.fly = null; a.stood = true;
      S.move(b, { f: Math.cos(face), s: -Math.sin(face), jump: false, crouch: low.low, yaw: b.yaw }, dt); return;
    }
    wings(b, now, foe, a.duty?.push ? a.there ? b.p : a.duty.p : camps ? near() ? b.p : a.perch : null);
    if (a.fly) { // in the air it still turns and shoots as it does on foot
      input = flying(b, a.fly, now, foe);
      if (S.move(b, leafward(b, heed(b, input), now), dt) === 'pad') { a.fly = null; a.thrown = true; }
      return;
    }
    mindTheGap(b, input);
    if (b.ground && a.path?.length && leap(now_, b.p, a.path[0]) && (!onShelf(a.path[0]) || runsAt(b, a.path[0]))) input.jump = true;
    if (b.jet && input.jump) { a.fly = { to: a.hop || [...b.p], over: b.p[1] + 1.5, born: now, air: 0 }; input = flying(b, a.fly, now); } // a gap it would have jumped
    // At speed, make sure they could still stop after this step; if not, brake now.
    if (b.ground && (!S.ground || S.overChasm(b.p[0], b.p[2])) && !input.jump && !b.ai.leap && !b.ai.lip) {
      const e = { p: [...b.p], v: [...b.v], ground: true, unaided: true, swift: b.swift, slowed: b.slowed, float: b.float }, brake = () => ({ f: Math.hypot(e.v[0], e.v[2]) > 2 ? 1 : 0, s: 0, jump: false, yaw: Math.atan2(e.v[0], e.v[2]) });
      S.move(e, input, dt);
      for (let i = 0; i < 12 && e.ground; i++) S.move(e, brake(), dt);
      // off a low edge at a run they may miss what is under it
      if (!e.ground && !e.flung && (drop(...e.p) > 8 || !lands(e.p, e.v))) {
        e.v = b.v; Object.assign(input, brake()); if (!b.ai.to) b.ai.goalEnd = 0; b.ai.strafe = -(b.ai.strafe || 1); }
    }
    if (S.move(b, leafward(b, heed(b, input), now), dt) === 'pad') { b.ai.thrown = true; if (a.path?.length > 1 && onShelf(a.path[0])) a.path.shift(); } // a shelf fungus throws at the first touch: on to where it lands
  }
  const beasts = creatures(st, { all, add, cast, level: () => now_, slowed, here, person, hurt, graph: () => { routes(true); return paths; }, still: (f) => { S.setCrates(0); const got = f(); crates.place(); return got; }, slain: (...a) => modes.ask('slain', ...a) }); beasts.settle(); // creatures.js
  const targets = boards(st, { all, add, cast, level: () => now_, roster: () => roster() }); // boards.js
  const course = stepTargets(st, { level: () => now_, targets, send, put: (p, start) => { if (p.car) cars.drop(p); begin(p, start); } }); // the tutorial's steps
  const { hails, chauffeur } = botDrivers(st, { cars, all, here, prop, mates, sees, eye, fire, track: () => now_.track, skill: () => SKILLS[st.skill] }); // bots at the wheel
  // How many bots, for everyone in the arena: 'auto' tops the arena up and makes room as people join,
  // a number is exactly that many however many people there are, and 0 is none.
  if (st.bots !== 'auto' && !(Number.isInteger(st.bots) && st.bots >= 0 && st.bots <= BOT_NAMES.length)) st.bots = 'auto';
  // A level with `noBots` has a count of its own, which starts at 0 and is forgotten when the level changes.
  const botCount = () => now_.noBots ? st.botsHere ?? 0 : st.bots;
  function setBots(me, n) {
    if ((n !== 'auto' && !(Number.isInteger(n) && n >= 0 && n <= BOT_NAMES.length)) || n === botCount()) return;
    if (now_.noBots) st.botsHere = n; else st.bots = n;
    cast({ t: 'bots', n, by: me.name });
    const bots = all().filter((p) => p.bot && person(p)); // extra ones go at once; new ones arrive over the next few seconds
    while (n !== 'auto' && bots.length > sides.bots(n)) { const b = sides.extra(bots); bots.splice(bots.indexOf(b), 1); dismiss(b); }
    roster();
  }
  // ---------- the host ----------
  // The human who has been in the game longest (ids only count up) is the host, and only they change what is set for
  // everyone: bot difficulty, number of bots, projectile assist, whether there are vehicles, and the dials. A dropped connection or a reload keeps the place, and so
  // the role, for GRACE; then it passes to the next longest.
  const host = () => all().reduce((h, p) => (human(p) && !(h?.id < p.id) ? p : h), null);
  function setAssist(me, n) {
    if (!Number.isInteger(n) || n < 0 || n > 10 || n === st.assist) return;
    st.assist = n; cast({ t: 'assist', n, by: me.name });
  }
  function setVehicles(me, on) {
    if (typeof on !== 'boolean' || on === st.driving) return;
    st.driving = on; cars.turned(); cast({ t: 'driving', on, by: me.name });
  }

  // ---------- match mode ----------
  // The host's too. A new mode is a new match for everyone. Alone, or between matches, it starts at once; with others in the
  // fight they get a few seconds' notice, as for another level.
  function setMode(me, id) {
    if (!isMode(id) || !plays(id, now_) || id === (st.nextMode?.id ?? st.mode) || voting(me)) return;
    const now = Date.now(), wait = !st.overUntil && all().some((p) => p !== me && human(p) && !p.away && !p.paused) ? 5000 : 0;
    if (id === st.mode) { st.nextMode = null; cast({ t: 'mode', id, by: me.name, kept: true }); return roster(); }
    st.nextMode = { id, at: st.nextMode?.at ?? st.nextKit?.at ?? now + wait };
    cast({ t: 'mode', id, by: me.name, ms: Math.max(0, st.nextMode.at - now) });
    if (!wait) startMode();
  }
  // The weapons (kits.js) are chosen in the same way. A mode and weapons chosen one after the other start together.
  function setKit(me, id) {
    if (!isKit(id) || id === (st.nextKit?.id ?? st.kit) || voting(me)) return;
    const now = Date.now(), wait = !st.overUntil && all().some((p) => p !== me && human(p) && !p.away && !p.paused) ? 5000 : 0;
    if (id === st.kit) { st.nextKit = null; cast({ t: 'kit', id, by: me.name, kept: true }); return roster(); }
    st.nextKit = { id, at: st.nextMode?.at ?? st.nextKit?.at ?? now + wait };
    cast({ t: 'kit', id, by: me.name, ms: Math.max(0, st.nextKit.at - now) });
    if (!wait) startMode();
  }
  // the guns and pickups of another kit on the level being played
  function rearm(id) {
    st.kit = id; now_ = playing(); S.setLevel(now_); crates.place(); st.itemAt = [];
    cast({ t: 'level', level: api.level });
  }
  // The dials (dials.js): what the host sets of them holds for everyone in the room at once, and the match goes on. The page has the rest of the level.
  function setDials(me, set) {
    const was = st.dials, next = clean(set, was), which = Object.keys(next).filter((k) => next[k] !== was[k]); if (!which.length) return;
    st.dials = next; now_ = playing(); S.setLevel(now_); crates.place();
    if (paths && (paths.free || now_.hops || now_.belts) && (next.speed !== was.speed || next.jump !== was.jump)) paths = null; // which gaps bots can jump, and how long a belt takes them
    cast({ t: 'dials', by: me.name, set: next, which, ...changes(now_) });
  }
  function startMode() {
    const { nextMode: m, nextKit: k } = st; st.nextMode = st.nextKit = null;
    if (m && plays(m.id, now_)) { modes.ask('end'); st.mode = m.id; }
    if (k) rearm(k.id);
    again(m ? MODES[st.mode].name : KITS[st.kit].guns ? KITS[st.kit].name : undefined);
  }
  // the match that won the vote
  function startVoted() {
    const { mode, level, kit = 'normal', n, tied } = vote.result(), other = mode !== st.mode, rearmed = kit !== st.kit; st.nextMode = st.nextKit = st.next = null;
    if (other) { modes.ask('end'); st.mode = mode; }
    if (level !== st.level) { st.kit = kit; change(level); } else { if (rearmed) rearm(kit); again(other ? MODES[mode].name : rearmed && KITS[kit].guns ? KITS[kit].name : undefined); }
    cast({ t: 'voted', mode, name: now_.name, ...(kit === 'normal' ? {} : { kit }), n, tied });
  }
  // the same level from the start
  function again(name) {
    st.overUntil = 0; st.vote = null; st.rockets = []; crates.reset(); cars.reset(); sides.deal();
    for (const p of all()) { p.frags = 0; p.deaths = 0; p.row = 0; }
    modes.begin(); for (const p of all()) spawn(p);
    roster(); cast({ t: 'start', name });
  }

  // ---------- chat ----------
  // Goes to everyone, big screen included. A few lines at a time each, so nobody can flood it.
  function talk(me, text) {
    if (typeof text !== 'string') return;
    const clean = [...text.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, 120).join(''), now = Date.now();
    if (!clean) return;
    me.said = (me.said || []).filter((t) => now - t < 10000);
    if (me.said.length >= 5) return send(me.id, { t: 'slow' });
    me.said.push(now);
    cast({ t: 'chat', id: me.id, name: me.name, c: colourOf(me), text: clean });
  }
  const dismiss = (b) => { if (b.car) cars.drop(b); delete st.players[b.id]; cast({ t: 'left', id: b.id }); };
  function balanceBots() {
    const everyone = all().filter(person), bots = everyone.filter((p) => p.bot);
    const count = botCount(), humans = everyone.length - bots.length, fill = modes.ask('fill'), full = FILL && Math.max(FILL, now_.fill || 0);
    sides.notice(Date.now());
    const want = count !== 'auto' ? sides.bots(count) : fill !== undefined ? FILL && Math.max(0, fill - humans) : sides.on() ? sides.topUp(full) : Math.min(now_.soloBots ?? Infinity, Math.max(0, full - humans));
    if (bots.length < want) {
      const used = new Set(bots.map((b) => b.name));
      const b = add(BOT_NAMES.find((n) => !used.has(n)) || 'Bot', null); sides.place(b); modes.ask('joined', b, Date.now()); spawn(b);
    } else if (bots.length > want) dismiss(sides.extra(bots));
    else { const b = sides.turncoat(); if (b && !b.dead) spawn(b); } // to even up the teams
  }

  // ---------- choosing a level ----------
  // Everyone shares one arena, so a new level is a new match for everyone.
  function change(id) {
    st.level = id; st.botsHere = 0; st.next = null; st.overUntil = 0; st.vote = null; st.rockets = []; st.itemAt = [];
    now_ = playing(); S.setLevel(now_); crates.reset(); cars.reset(); goals = places(); if (!plays(st.mode, now_)) st.mode = 'deathmatch'; // the mode cannot be played here
    if (now_.noBots) for (const p of all()) if (p.bot) dismiss(p);
    if (now_.trial) st.mode = now_.trial; // a test level starts in the mode it is there to try (trial-levels.js)
    for (const p of all()) if (!person(p)) dismiss(p);
    cast({ t: 'level', level: { ...now_, skill: st.skill, bots: botCount(), mode: st.mode, kit: st.kit, dials: st.dials } });
    for (const p of all()) { p.frags = 0; p.deaths = 0; p.row = 0; p.dead = true; }
    sides.deal(); modes.begin();
    for (const p of all()) spawn(p);
    setDummies(); setFlyers(); setWanderers(); beasts.setPens(); targets.setBoards(); roster();
    cast({ t: 'start', name: now_.name }); // not `level`: the page keeps whatever comes under that name as the level (main.js)
  }
  // Alone, or between matches, it changes at once. With others in the fight they get a few seconds' notice.
  function choose(me, asked) {
    const now = Date.now(), to = levelOf(levels, asked), id = to?.id;
    if (!to || to.hidden || st.tutorial || now < (me.chose || 0) + 1000) return; // a tutorial room stays on its level, and no other gets there
    me.chose = now; if (voting(me)) return;
    if (id === st.level) { if (st.next) { st.next = null; cast({ t: 'next', id: null, by: me.name, name: to.name }); } return; }
    if (st.next?.id === id) return;
    if (st.overUntil || !all().some((p) => p !== me && human(p) && !p.away && !p.paused)) return change(id);
    st.next = { id, at: st.next?.at ?? now + 5000 };
    cast({ t: 'next', id, by: me.name, name: to.name, ms: st.next.at - now });
  }

  function tick(dt, now) {
    st.tick++;
    if (st.next && now >= st.next.at) { if (levels.some((l) => l.id === st.next.id)) change(st.next.id); else st.next = null; }
    if (st.tick % 30 === 0) { balanceBots(); setDummies(); setFlyers(); setWanderers(); beasts.setPens(); targets.setBoards(); roster(); }
    if (now >= (st.nextMode ?? st.nextKit)?.at) startMode();
    vote.tick(now); if (st.overUntil && now > st.overUntil) { if (st.vote) startVoted(); else again(); }
    modes.tick(dt, now); cars.tick(dt, now); if (st.step) course.tick(now, all().find(human));
    for (const p of all()) {
      if (p.dash && !here(p)) p.dash = null;
      if (p.away) { if (now > p.away) { delete st.players[p.id]; cast({ t: 'left', id: p.id }); } continue; }
      if (p.paused) continue; // out of the arena until they come back
      charged(p, now);
      if (p.board) { targets.step(p, dt, now); p.hist.push({ t: now, p: [...p.p], yaw: p.yaw, lean: p.pitch }); if (p.hist.length > 40) p.hist.shift(); continue; }
      if (p.dead && p.beast) { beasts.dead(p, now); continue; }
      if (p.dead) { if (!st.overUntil && now > p.respawn && !modes.ask('out', p, now)) spawn(p); continue; }
      if (p.dash) rush(p, dt, now);
      else if (p.dummy) tumble(p, dt, now);
      else if (p.flyer) cruise(p, dt, now);
      else if (p.wander) { stroll(p, dt, now); cars.shove(p); }
      else if (p.beast) { beasts.step(p, dt, now); cars.shove(p); }
      else if (p.bot && !st.overUntil) { think(p, now, dt); if (!p.car) cars.shove(p); }
      if (p.p[1] < S.LOST) { // lost in space: credit whoever knocked them off
        const by = p.shoved && now - p.shoved.at < 5000 && st.players[p.shoved.by];
        if (person(p) && modes.ask('between')) spawn(p); // nobody dies between two rounds: back to a start
        else hurt(p, 1000, by && !mates(by, p) ? by : p, 'VOID', 0, null); // whoever did it may have changed sides since
      }
      if (S.storm && person(p) && bitten(p, S.storm, now)) hurt(p, BITE, p, COLD); // the blizzard, which is nobody's kill
      if (S.deathBog && person(p) && !p.dead && drained(p, S.deathBog, now)) hurt(p, DRAIN, p, SUNK); // and neither is the death bog
      p.hist.push({ t: now, p: [...p.p], low: p.low, yaw: p.yaw });
      if (p.hist.length > 40) p.hist.shift();
    }
    crates.tick(now, all());
    st.rockets = st.rockets.filter((r) => {
      if (r.w.drop) r.v[1] -= r.w.drop * dt;
      const stepLen = len(r.v) * dt, d = unit(r.v);
      let hit = S.rayWorld(r.p, d);
      // a wide shot fired with someone just behind you must not go off on them
      const ahead = (p) => !(r.w.size || r.pad) || (p.p[0] - r.p[0]) * d[0] + (p.p[1] + 1 - r.p[1]) * d[1] + (p.p[2] - r.p[2]) * d[2] > 0;
      const size = Math.max(0.1, r.w.size || 0);
      for (const p of all()) {
        if (p.id === r.by || !here(p) || !ahead(p) || mates(p, st.players[r.by]) || (r.mine && p.car?.id === r.mine)) continue;
        const meets = p.board ? (pad) => targets.seen(p).ray(r.p, d, pad).t : (pad) => meetsBody(r.p, d, p.p, p, high(p), pad);
        hit = Math.min(hit, meets(size));
        const t = r.pad ? meets(size + r.pad) : Infinity;
        if (t < hit && t <= stepLen && exposed(r.p.map((x, i) => x + d[i] * t), p.p, high(p), p)) hit = t;
      }
      hit = Math.min(hit, cars.ray(r.p, d, r.mine, r.w.size || 0).far);
      if (hit <= stepLen) { explode(r, r.p.map((x, i) => x + d[i] * Math.max(0, hit - 0.05))); return false; }
      r.p = r.p.map((x, i) => x + d[i] * stepLen);
      return now - r.born < 6000;
    });
    for (const [i, it] of S.items.entries()) {
      if (now < (st.itemAt[i] || 0)) continue;
      for (const p of all()) {
        if (!here(p) || !person(p) || (p.bot && S.WEAPONS[it.gun]?.bots === false) || (it.gun && p.sick) || (!it.gun && !it.power && p.hp >= 150) || !S.inReach(p.p, it)) continue;
        if (it.power) { (p.has ??= {})[it.power] = now + S.POWERS[it.power].lasts; if (it.power === 'jetpack') { p.fuel = 1; p.dry = false; } } else if (it.gun) p.ammo[it.gun] = (p.ammo[it.gun] || 0) + S.WEAPONS[it.gun].ammo; else p.hp = Math.min(150, p.hp + it.hp);
        st.itemAt[i] = now + it.wait;
        cast({ t: 'item', i, by: p.id }); break;
      }
    }
    if (st.tick % 2 === 0) {
      cast({ t: 's', now, cars: S.VEHICLES.length ? cars.rows() : undefined, cr: crates.gone() || undefined, sc: sides.on() ? st.score.map(Math.floor) : undefined, gm: modes.view(now), vt: vote.view(now), items: S.items.map((_, i) => +(now >= (st.itemAt[i] || 0))), ps: all().map((p) => p.board ? [p.id, ...round(p.p), +p.yaw.toFixed(3), +p.pitch.toFixed(3), p.hp, 0, 0, +!here(p)] : p.beast ? [p.id, ...round(p.p), +p.yaw.toFixed(3), +!!p.up, p.hp, 0, 0, +!here(p)] : // a creature's row ends there; the sixth: its blade is up
        [p.id, ...round(p.p), +p.yaw.toFixed(3), +p.pitch.toFixed(3), p.hp, p.frags, p.deaths, +!here(p), +!!(p.paused || p.away), p.ammo, +!!p.low, inHand(p),
        [Math.max(0, (p.has?.jetpack || 0) - now), Math.max(0, (p.has?.haste || 0) - now), +!!p.thrust, Math.max(0, (p.has?.speed || 0) - now), p.charging ? Math.max(0.01, Math.round(p.charging.k * 100) / 100) : 0]]) }); // the last: how far a gun is charged, 0 for not at all
    }
  }
  const roster = () => cast({ t: 'who', ps: all().map((p) => ({ id: p.id, name: p.name, c: colourOf(p), team: p.team, side: !person(p) ? undefined : p.team ?? modes.ask('side', p), bot: p.bot, beast: p.beast, board: p.board && targets.row(p), pen: p.pen ? true : undefined, dummy: p.dummy, flyer: p.flyer, wander: p.wander })),
    host: host()?.id ?? 0, set: { skill: st.skill, bots: botCount(), assist: st.assist, driving: st.driving, mode: st.mode, kit: st.kit, dials: st.dials } });

  // ---------- connections ----------
  const vec = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
  // rooms share shared.js, so each puts its own level in place before it does anything
  const mine = (f) => (...a) => { S.setLevel(now_); crates.place(); return f(...a); };
  const api = {
    tick, roster, boards: targets,
    get level() { return { ...now_, skill: st.skill, bots: botCount(), assist: st.assist, driving: st.driving, mode: st.mode, kit: st.kit, dials: st.dials, host: host()?.name ?? '' }; },
    // A known key gets its old fighter back, wherever it was standing.
    join(name, key) {
      const old = all().find((p) => p.key === key);
      if (old) { old.away = 0; return { id: old.id, resumed: true }; }
      if (all().filter(human).length >= MAX_PLAYERS) return null;
      const clean = String(name || '').replace(/[^\p{L}\p{N} _.!?-]/gu, '').trim().slice(0, 16) || 'Player';
      const p = add(clean, key); sides.place(p); modes.ask('joined', p, Date.now());
      return { id: p.id, resumed: false };
    },
    enter(id, resumed) {
      const p = st.players[id];
      roster();
      if (resumed) send(id, { t: 'resume', p: p.p, v: p.v, yaw: p.yaw, pitch: p.pitch, e: p.epoch, dead: p.dead, low: !!p.low });
      else spawn(p);
    },
    away(id) { const p = st.players[id]; if (p) { if (p.car) cars.leave(p); p.away = Date.now() + GRACE; p.charging = null; } },
    message(id, m) {
      const me = st.players[id];
      if (!me) return;
      // Pausing takes a player out of the arena; coming back puts them where they were.
      if (m.t === 'pause') {
        const now = Date.now();
        if (m.on) { if (me.car) cars.leave(me); me.paused ||= now; me.charging = null; }
        else if (me.paused) {
          if (me.shoved) me.shoved.at += now - me.paused; // pausing in mid-fall does not cheat whoever did it
          for (const k in me.has) me.has[k] += now - me.paused; // the pause does not use them up
          me.paused = 0; me.hist = [];
        }
        return;
      }
      if (m.t === 'choose') return choose(me, m.id);
      if (m.t === 'skill' || m.t === 'bots' || m.t === 'assist' || m.t === 'driving' || m.t === 'mode' || m.t === 'kit' || m.t === 'dials') { // the host's to set
        if (me !== host() || st.tutorial) return; // fixed in the tutorial: another speed or blast would make a step impossible
        return m.t === 'dials' ? setDials(me, m.set) : m.t === 'mode' ? setMode(me, m.id) : m.t === 'kit' ? setKit(me, m.id) : m.t === 'skill' ? setSkill(me, m.id) : m.t === 'bots' ? setBots(me, m.n) : m.t === 'driving' ? setVehicles(me, m.on) : setAssist(me, m.n);
      }
      if (m.t === 'chat') return talk(me, m.text);
      if (m.t === 'step') return course.ask(me, m, Date.now());
      if (m.t === 'vote') return vote.pick(me, m.i, Date.now());
      if (me.paused) return;
      if (m.t === 'm' && !me.dead && m.e === me.epoch && vec(m.p) && vec(m.v) && Number.isFinite(m.yaw) && Number.isFinite(m.pitch)) {
        const { min, max } = S.bounds, far = S.ground?.endless ? 2000 : 40; // how far out someone can be
        if ([0, 2].some((i) => m.p[i] < min[i] - far || m.p[i] > max[i] + far) || m.p[1] < min[1] - 60 || m.p[1] > max[1] + 60) return;
        if (me.dash || m.q) { me.yaw = m.yaw; me.pitch = m.pitch; return; } // `q`: sent in mid-dash, when rush() knows where they are
        if (me.car) { me.yaw = m.yaw; me.pitch = m.pitch; if (Object.hasOwn(S.WEAPONS, m.w)) me.hold = m.w; return; } // a passenger goes where the vehicle does
        me.p = m.p; me.v = m.v; me.yaw = m.yaw; me.pitch = m.pitch; me.low = !!m.c; me.thrust = !!m.j && has(me, 'jetpack');
        if (Object.hasOwn(S.WEAPONS, m.w)) me.hold = m.w;
      } else if (m.t === 'd' && !me.dead && vec(m.p) && vec(m.v) && [m.h, m.yaw, m.pitch].every(Number.isFinite)) {
        const { min, max } = S.bounds; if ([0, 1, 2].every((i) => m.p[i] > min[i] - 40 && m.p[i] < max[i] + 60)) cars.report(me, m);
      } else if (m.t === 'ride' && !me.dead && !st.overUntil) { cars.ride(me);
      } else if (m.t === 'charge') { // hold: a gun to start with, or nothing to put it away unfired
        if (Object.hasOwn(S.WEAPONS, m.w)) chargeUp(me, m.w, Date.now()); else me.charging = null;
      } else if (m.t === 'fire' && vec(m.d) && len(m.d) > 0.5 && (Object.hasOwn(S.WEAPONS, m.w) || cars.gunOf(me)?.[0] === m.w)) { // the gun of the vehicle they drive is not on the list of guns
        const now = Date.now();
        fire(me, m.w, unit(m.d), Number.isFinite(m.seen) ? Math.max(now - 400, Math.min(now, m.seen)) : 0);
      }
    },
  };
  for (const k of ['tick', 'join', 'enter', 'away', 'message']) api[k] = mine(api[k]);
  return api;
}
