// @scry.entry
// id: code.arena-creature-mind~06e55dec
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "firefight", "creature-ai", "hunter", "feeder"]
// summary: >
//   What ArenaCraft's creatures do in a match: hunters go for the nearest person, feeders go to a place and stay there until somebody comes within 9 m. Whoever they cannot get to they leave alone for a while (creature-give-up.js). They
//   find their way for their size, raise a blade before they bite, which a crab does on the way, sprint in bursts where their file says so, leap at whoever they see, keep off edges and out of each other. Also: creature-mind.js, hunt,
//   feed, job, bite, leap, wind-up, raised blade, blind larva, feels within 9 m, stuck, separation, monster AI, edge guard, WARY, gives up somebody on a ledge, spare, idle, aim, sprint, burst, pace, strike on the move, coming, scuttle.
// rationale: >
//   Bots fight like people, from afar and with guns; a creature only has to get there and bite, so it has a small file of its own.
// applies: >
//   changing how a creature hunts, bites or leaps, giving one a place to feed, finding out why one stands still or goes round
// seeded_questions:
//   - "How does a creature in ArenaCraft choose whom to attack?"
//   - "How does a match mode send a creature to feed somewhere?"
//   - "Why does the larva not run straight at a person it could see?"
//   - "When does the scythe crab sprint, and when does its blade go up on the way?"
//   - "creature stuck edge leap bite arenacraft"
// @scry.entry.end
// What a creature does that is not only walking about in a pen (creatures.js). Its notes are in p.ai, and its job in p.job, which a match mode sets:
//   nothing            a hunter: it goes for the nearest person it can get to
//   { at: [x, y, z] }  a feeder: it goes there and stays, and turns on whoever comes within WARY metres. `at` may move.
// p.spare, { at }, is where a hunter feeds while there are people but none that it can get to (creature-give-up.js); p.ai.idle says that it is so.
import * as S from './public/shared.js';
import { kindOf } from './creatures.js';
import { below, floorFor, walk } from './creature-paths.js';
import { inside } from './creature-solid.js';
import { again, aloft, due, leave, left, tried } from './creature-give-up.js';

export const SIGHT = 45, FEEL = 9; // metres: from where they see somebody, and from where a blind one notices them, also behind a wall
export const WARY = 9, CALM = 13;  // a feeder turns on who is this near, and lets go of who is this far both from itself and from its place: the way to them may lead it round a wall
const THINK = 250, REPLAN = 1500;  // ms between two looks round, and between two ways worked out
const ROUTES = 2;                  // ways worked out in one step at most, for all of them together
const SPIN = 9;                    // radians a second it turns
const AT = 3;                      // metres from where it feeds that will do
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), BRAKE = 0.13; // s it takes one to stop

// what its ways are worked out for (creature-paths.js): as high as the lowest roof it goes under, and how near it has to come
export const bodyFor = (k) => ({ half: k.body.half, tall: Math.max(k.stoop ?? k.body.tall, k.roof ?? 0), reach: k.bite ? S.HALF + k.bite.reach * 0.7 : 1 });

// ctx: { here, people, who(id), hurt, beasts, slowed, step(): the number of this step, map(): mapFor() of this level or null, still(f): f with every crate in its place }
export function creatureMind(ctx) {
  let step = -1, spent = 0;
  const bodies = new Map(), bodyOf = (k) => { if (!bodies.has(k)) bodies.set(k, bodyFor(k)); return bodies.get(k); };
  const top = (p, k) => [p.p[0], p.p[1] + Math.min(1, k.body.tall * 0.8), p.p[2]];
  const clear = (a, b) => { const v = b.map((x, i) => x - a[i]), l = Math.hypot(...v) || 1; return S.rayWorld(a, v.map((x) => x / l)) > l - 0.3; };
  const inView = (p, k, q) => clear(top(p, k), [q.p[0], q.p[1] + (q.low ? 0.5 : 1), q.p[2]]); // nothing between them
  const under = (q) => { const d = S.rayWorld([q[0], q[1] + 0.5, q[2]], [0, -1, 0]) - 0.5; return d < 30 ? [q[0], q[1] - d, q[2]] : null; }; // the floor below somebody in the air
  const edge = (p, k, q) => flat(p.p, q.p) - k.body.half - S.HALF; // metres between two bodies
  const level_ = (p, k, q) => q.p[1] < p.p[1] + k.body.tall + 1 && q.p[1] + 1.8 > p.p[1] - 0.5;
    // Is there an edge between here and (u, w) metres away? Looked at step by step, for stairs go down a long way and are none
  function off([x, y, z], u, w) {
    const n = Math.ceil(Math.hypot(u, w) / 0.5); let mid = y + 0.1 - S.rayWorld([x, y + 0.1, z], [0, -1, 0]);
    for (let i = 1; i <= n; i++) {
      const at = [x + u * i / n, z + w * i / n], was = mid; mid = below(at[0], mid, at[1]); if (mid === null) return true;
      if (mid < was - 0.05 && S.ground?.over(...at) && S.ground.steep(...at) && mid < S.ground.height(...at) + 0.05) return true; // a slope that it would slide down
    }
    return false;
  }
  // Moves it towards (dx, dz), or lets it stand when both are 0; never off an edge by itself. Its speed is its run with move()'s own grip, so a push slides it along
  function go(p, k, dx, dz, dt, now, pace = k.run) {
    const l = Math.hypot(dx, dz), a = p.ai; if (l > 0) { dx /= l; dz /= l; }
    if (p.ground && !a.air) {
      const sp = Math.hypot(p.v[0], p.v[2]), edgeAt = (u, w) => off(p.p, u, w);
      if (l && edgeAt(dx * (pace * BRAKE + 0.3), dz * (pace * BRAKE + 0.3))) { // along the edge, if that is some of the way
        const side = [[dx, 0], [0, dz]].map(([u, w]) => [Math.sign(u), Math.sign(w), Math.abs(u + w)]).filter(([u, w, much]) => much > 0.3 && !edgeAt(u * (pace * BRAKE + 0.3), w * (pace * BRAKE + 0.3))).sort((q, r) => r[2] - q[2])[0];
        [dx, dz] = side ?? [0, 0];
      }
      if (sp > 1 && edgeAt(p.v[0] * BRAKE, p.v[2] * BRAKE)) { dx = -p.v[0] / sp; dz = -p.v[2] / sp; if (edgeAt(p.v[0] * dt * 1.5, p.v[2] * dt * 1.5)) { p.v[0] = p.v[2] = 0; dx = dz = 0; } }
    }
    const s = Math.sin(p.yaw), c = Math.cos(p.yaw), f = -s * dx - c * dz, r = c * dx - s * dz; p.slowed = pace / S.SPEED * ctx.slowed(p, now);
    S.move(p, { f, s: r, jump: false, yaw: p.yaw }, dt); if (p.ground) a.air = false;
  }
  function face(p, to, dt) { const want = Math.atan2(p.p[0] - to[0], p.p[2] - to[2]) - p.yaw, turn = Math.atan2(Math.sin(want), Math.cos(want)); p.yaw += Math.max(-SPIN * dt, Math.min(SPIN * dt, turn)); }
  // Nobody stands inside another: two that do are moved apart, the lighter one further, but neither into something solid nor off an edge
  function apart(p, k, dt) {
    for (const o of ctx.beasts()) {
      if (o === p || !ctx.here(o) || o.p[1] > p.p[1] + k.body.tall || p.p[1] > o.p[1] + o.tall) continue;
      let dx = p.p[0] - o.p[0], dz = p.p[2] - o.p[2], d = Math.hypot(dx, dz); const room = k.body.half + o.half - d; if (room <= 0) continue;
      if (d < 0.01) { const turn = p.id * 2.4; dx = Math.sin(turn); dz = Math.cos(turn); d = 1; }
      const share = o.half ** 2 / (k.body.half ** 2 + o.half ** 2), much = Math.min(room * 0.5, (3 + 20 * share) * dt); // at 3 to 23 m/s
      const stood = [...p.p];
      for (const [i, v] of [[0, dx / d], [2, dz / d]]) { const was = [...p.p]; if (p.ground && off(p.p, i ? 0 : v * much, i ? v * much : 0)) continue; S.slide(p, i, v * much); if (p.ground && S.rayWorld([p.p[0], p.p[1] + 0.5, p.p[2]], [0, -1, 0]) > 4.5) p.p = was; }
      if (S.ground) { const y = S.ground.height(p.p[0], p.p[2]); if (S.ground.over(p.p[0], p.p[2]) && p.p[1] < y && y - p.p[1] < 1) p.p[1] = y + 1e-3; }
      if (inside(p)) p.p = stood; // up a slope into the roof above it, or into a slope too steep to be lifted on: it stays, for move() would put it out on the far side
    }
  }
  // round whoever is in front of it, a little, and round a jump pad, which would throw it somewhere
  function round(p, k, dx, dz, pace = k.run) {
    const l = Math.hypot(dx, dz) || 1; let x = dx / l, z = dz / l; const u = x, w = z;
    for (const o of ctx.beasts()) {
      if (o === p || !ctx.here(o) || Math.abs(o.p[1] - p.p[1]) > 2 || o.half < k.body.half * 0.3) continue; const ox = o.p[0] - p.p[0], oz = o.p[2] - p.p[2], d = Math.hypot(ox, oz), room = k.body.half + o.half + 0.8;
      if (d > room || d < 0.01 || ox * u + oz * w < 0) continue; const much = (room - d) / room * 1.2, side = ox * w - oz * u > 0 ? 1 : -1; x -= w * side * much; z += u * side * much;
      if (d < room - 0.7 && o.half > k.body.half * 0.6) { const on = (x * ox + z * oz) / d; if (on > 0) { x -= on * ox / d; z -= on * oz / d; } } // it does not press on into one that is about its size: a smaller one is pushed aside
    }
    for (const q of S.pads) {
      const ox = q.p[0] - p.p[0], oz = q.p[2] - p.p[2], d = Math.hypot(ox, oz), keep = (q.shelf || 1.5) + 0.3 + pace * 0.1; if (d > keep || d < 0.01 || Math.abs(q.p[1] - p.p[1]) > 2) continue;
      const on = (x * ox + z * oz) / d; if (on <= 0) continue; const side = ox * w - oz * u > 0 ? 1 : -1; x += -on * ox / d - oz / d * side * -on; z += -on * oz / d + ox / d * side * -on;
    }
    return Math.hypot(x, z) > 0.15 ? [x, z] : [0, 0];
  }
  const inReach = (p, k, q) => !!k.bite && edge(p, k, q) < k.bite.reach && level_(p, k, q) && inView(p, k, q);
  // Can it get to somebody it had given up? He is in reach of its blade, or close by with nothing between, or there is a way to him now
  function canAgain(p, k, q, now) {
    const a = p.ai, body = bodyOf(k); if (inReach(p, k, q) || (!aloft(q) && flat(p.p, q.p) < WARY && walk(p.p, q.p, body, body.half + body.reach))) return true;
    if (!p.ground || !due(a, q, now)) return false; const got = route(p, k, q.p); if (got === undefined) return false; if (got?.all) return true; leave(a, q, now); return false;
  }
  // whom it is after: the nearest person it has not given up, or for a feeder whoever comes too near. `yard`: only who is in there counts, and nobody is given up
  // idle: there are people, but none it can get to. aim: one it has given up but sees within its leap
  function choose(p, k, yard, now) {
    const a = p.ai, was = a.prey; let best = null, near = Infinity, cut = false, close = k.leap && !k.blind ? k.leap.far : -Infinity; a.aim = undefined;
    for (const q of ctx.people()) {
      if (!ctx.here(q) || (yard && !yard(q.p))) continue; const d = Math.hypot(...q.p.map((v, i) => v - p.p[i]));
      if (left(a, q)) { if (!canAgain(p, k, q, now)) { cut = true; const e = edge(p, k, q); if (e <= close && inView(p, k, q)) { close = e; a.aim = q.id; } continue; } again(a, q); a.plan = 0; }
      if (d < near) { near = d; best = q; }
    }
    a.idle = !best && cut;
    if (best && p.job && near > WARY && !(was === best.id && Math.min(near, Math.hypot(...best.p.map((v, i) => v - p.job.at[i]))) < CALM)) best = null;
    a.prey = best?.id; return best;
  }
  // the way to somewhere, null when there is none, or undefined when it cannot be worked out in this step
  function route(p, k, to) { const map = ctx.map(); if (!map) return undefined; if (ctx.step() !== step) { step = ctx.step(); spent = 0; } if (spent >= ROUTES) return undefined; spent++; return ctx.still(() => map.way(p.p, to, bodyOf(k))); }
  // prey: whom the way is to, if he may be given up
  function plan(p, k, to, now, prey) {
    const a = p.ai, got = route(p, k, to); if (got === undefined) { a.plan = now; return; } a.plan = now + REPLAN + Math.random() * 300; const on = a.path?.[0]; a.path = got?.path ?? null; a.all = !!got?.all;
    // a way begins at the place nearest to it, which may be the one it has just left: then it goes on, or on a long stretch a slow one would turn back at every new way and never get there
    if (on && a.path?.length > 1 && (Math.hypot(...a.path[1].map((v, i) => v - on[i])) < 3 || walk(p.p, a.path[1], bodyOf(k)))) a.path.shift();
    if (prey && tried(a, prey, a.all || inReach(p, k, prey), now)) { a.path = null; a.plan = a.look = 0; } // somebody else, or the vein, from the next step on
  }
  // the next place to go on its way
  function next(p, k, now) {
    const a = p.ai; if (!a.path?.length) return null; const near = Math.max(0.9, k.body.half * 0.5);
    while (a.path.length > 1 && flat(a.path[0], p.p) < near) a.path.shift();
    if (a.path.length > 1 && now > (a.cut ?? 0)) { a.cut = now + 200; if (flat(a.path[1], p.p) < 16 && walk(p.p, a.path[1], bodyOf(k))) a.path.shift(); } // straight to the one after it
    if (a.path.length === 1 && flat(a.path[0], p.p) < near) return null;
    return a.path[0];
  }
  // It has not got anywhere for a second: another way, then a step to some side
  function loose(p, k, now, wants) {
    const a = p.ai; if (!wants || !p.ground) { a.from = null; return; } if (!a.from) { a.from = [...p.p]; a.fromAt = now; return; }
    if (now - a.fromAt < 1000) return; if (flat(a.from, p.p) > 0.7) a.tries = 0; else { a.tries = (a.tries ?? 0) + 1; a.plan = 0; a.path = null; if (a.tries > 1) { const turn = Math.random() * 2 * Math.PI; a.aside = { to: [Math.sin(turn), Math.cos(turn)], until: now + 500 }; } }
    a.from = [...p.p]; a.fromAt = now;
  }
  function leapAt(p, k, q, now, yard) {
    const a = p.ai, far = edge(p, k, q); if (!k.leap || !p.ground || far < 4 || far > k.leap.far || now < (a.leapt ?? 0) + k.leap.every) return false;
    const d = flat(q.p, p.p), t = Math.min(0.8, d / 30), ahead = [0, 2].map((i) => q.p[i] + q.v[i] * t * 0.7), dx = ahead[0] - p.p[0], dz = ahead[1] - p.p[2], l = Math.hypot(dx, dz) || 1, part = Math.max(0, l - k.body.half * 0.8) / l;
    const to = [p.p[0] + dx * part, 0, p.p[2] + dz * part], ground = under([to[0], q.p[1] + 0.3, to[2]]), y = ground && floorFor(to[0], ground[1], to[2], k.body.half); if (y == null || y < q.p[1] - 2.5 || Math.abs(y - p.p[1]) > 6 || (yard && !yard(to))) return false; // somewhere to come down
    if (ctx.beasts().some((o) => o !== p && ctx.here(o) && flat(o.p, to) < k.body.half + o.half)) return false; // nobody of its own there
    const v = [(to[0] - p.p[0]) / t, (y - p.p[1]) / t + S.GRAVITY * t / 2, (to[2] - p.p[2]) / t], body = k.body;
    for (let i = 1; i <= 5; i++) { const s = t * i / 5, at = [p.p[0] + v[0] * s, p.p[1] + v[1] * s - S.GRAVITY * s * s / 2 + 0.1, p.p[2] + v[2] * s]; if (S.blocked(at, body.tall, body.half)) return false; } // and nothing on the way
    a.leapt = now; a.air = t; /* s in the air */ a.path = null; p.v = v; p.ground = false; p.flung = true; return true;
  }

  // How fast it goes now: its run, or in a sprint the speed of that (creature-kinds.js). a.dash: when the sprint is over at the latest, or 0; a.dashed: when the last one was over.
  // goes: whether it goes somewhere in this step. It is asked in every step, so that a sprint ends also while it leaps or strikes
  function paceOf(p, k, prey, now, goes) {
    const a = p.ai, f = k.sprint; if (!f) return k.run; const far = prey && a.sees ? edge(p, k, prey) : -Infinity;
    if (a.dash && (now >= a.dash || far < f.near)) { a.dashed = now; a.dash = 0; }
    if (!a.dash && goes && far > f.from && now - (a.dashed ?? -Infinity) >= f.rest) a.dash = now + f.lasts;
    return a.dash ? f.run : k.run;
  }
  // Does its blade go up while it runs on? It goes straight at somebody, and is near enough
  function coming(p, k, q) {
    const c = k.bite?.coming, d = flat(q.p, p.p) || 1; if (!c || p.ai.way !== 'prey' || edge(p, k, q) >= c.from) return false;
    return (p.v[0] * (q.p[0] - p.p[0]) + p.v[2] * (q.p[2] - p.p[2])) / d > c.over && level_(p, k, q) && inView(p, k, q);
  }

  // One step of a creature that hunts or feeds. yard(at), for one of a level's wild pens: whether a place is where it hunts, and only who is there counts; home: where it goes
  // back to when nobody is there, or null when it is at home. Returns false when it has nothing to do then, for its pen to walk it about
  return function act(p, dt, now, yard, home) {
    const k = kindOf(p), a = p.ai, body = bodyOf(k); let job = p.job ?? (a.idle ? p.spare : undefined); if (k.stoop) p.tall = S.blocked([p.p[0], p.p[1] + 0.02, p.p[2]], k.body.tall + 0.1, k.body.half + 0.4) ? k.stoop : k.body.tall; // its tail goes down under a low roof
    apart(p, k, dt);
    if (now >= (a.look ?? 0)) { // a few times a second
      a.look = now + THINK * (0.8 + Math.random() * 0.4); const q = choose(p, k, yard, now); a.way = null; a.sees = false; job = p.job ?? (a.idle ? p.spare : undefined);
      if (q) {
        const d = Math.hypot(...q.p.map((v, i) => v - p.p[i])); a.sees = d < (k.blind ? FEEL : SIGHT) && inView(p, k, q);
        const at = q.ground === false || q.car ? under(q.p) : q.p; if (at) a.goal = [...at];
        if (a.sees && a.goal && walk(p.p, a.goal, body, body.half + body.reach)) { a.way = 'prey'; a.path = null; }
      } else if (job ?? home) { a.goal = job?.at ?? home; if (flat(a.goal, p.p) < 14 && walk(p.p, a.goal, body, body.half + AT)) { a.way = 'job'; a.path = null; } }
      else a.goal = null;
      if (!a.goal && yard) return false;
    }
    const q = a.prey !== undefined ? ctx.who(a.prey) : null, prey = q && ctx.here(q) ? q : null; if (!prey && !job && yard && !home) return false;
    paceOf(p, k, prey, now, false);
    // its bite: the blade goes up, and comes down a moment later on whoever is still in reach. One that was coming goes on meanwhile (a.on), but not into him
    if (p.up) {
      const on = a.on && prey && edge(p, k, prey) > k.run * BRAKE + 0.2; if (prey) face(p, prey.p, dt); go(p, k, ...(on ? round(p, k, prey.p[0] - p.p[0], prey.p[2] - p.p[2]) : [0, 0]), dt, now); if (now < p.up) return true;
      p.up = 0; a.bite = now + k.bite.every; if (prey && inReach(p, k, prey)) ctx.hurt(prey, k.bite.damage, p, 'BITE'); return true;
    }
    if (prey && p.ground && now >= (a.bite ?? 0)) { const on = coming(p, k, prey); if (on || inReach(p, k, prey)) { a.on = on; p.up = now + k.bite.raise; go(p, k, ...(on ? [prey.p[0] - p.p[0], prey.p[2] - p.p[2]] : [0, 0]), dt, now); return true; } }
    if (prey && !k.blind && a.sees && leapAt(p, k, prey, now, yard)) { face(p, prey.p, 1); S.move(p, { f: 0, s: 0, jump: false, yaw: p.yaw }, dt); return true; }
    const aim = a.aim !== undefined ? ctx.who(a.aim) : null; if (aim && ctx.here(aim) && leapAt(p, k, aim, now, yard)) { again(a, aim); a.look = 0; face(p, aim.p, 1); S.move(p, { f: 0, s: 0, jump: false, yaw: p.yaw }, dt); return true; } // it may get to him that way
    if (!p.ground || !k.run || !a.goal) { go(p, k, 0, 0, dt, now); return true; }
    // on its way: straight at it, or from place to place
    let to = null;
    if (a.way === 'prey' && prey) to = edge(p, k, prey) > (k.bite ? k.bite.reach * 0.6 : 0.5) ? prey.p : null;
    else if (!prey && job && flat(job.at, p.p) < body.half + AT && Math.abs(job.at[1] - p.p[1]) < 2.5) to = null;
    else if (a.way === 'job') to = a.goal;
    else { if (now >= (a.plan ?? 0)) plan(p, k, a.goal, now, yard ? null : prey); to = next(p, k, now); }
    const wants = !!to; if (wants && a.aside && now < a.aside.until) { face(p, to, dt); go(p, k, ...a.aside.to, dt, now); loose(p, k, now, wants); return true; }
    const pace = paceOf(p, k, prey, now, wants); if (to) { face(p, to, dt); go(p, k, ...round(p, k, to[0] - p.p[0], to[2] - p.p[2], pace), dt, now, pace); } else { if (prey) face(p, prey.p, dt); go(p, k, 0, 0, dt, now); }
    loose(p, k, now, wants); return true;
  };
}
