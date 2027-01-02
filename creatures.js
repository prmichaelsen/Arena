// @scry.entry
// id: code.arena-creatures~814e68af
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "firefight", "sandbox"]
// summary: >
//   The creatures in an ArenaCraft match, on the server: entries in st.players with `beast`, the stage they are in. put() makes one, turn() makes it another
//   stage, and a level's `pens` are marked places where one of each walks about, hurts nobody and comes back when it is killed; in a pen with `hunts` they go for whoever comes in. What one does that hunts or feeds is in creature-mind.js. Also: creatures.js, larva, leaper,
//   small, sprinter, scythe crab, firefight, person() in sim.js, leave out of the score, number of bots, `slain` message, pens, respawn.
// rationale: >
//   One file holds what a creature is to the match, so that sim.js needs only a line where it counts people or sizes a body.
// applies: >
//   putting creatures into a match mode, changing how they walk about, asking why something does or does not count a creature
// seeded_questions:
//   - "How does a match mode put a creature in the arena?"
//   - "Why is a creature not counted as a bot or a player?"
//   - "arenacraft creatures server pens beast"
// @scry.entry.end
// The creatures in a match. Each is an entry in st.players with `beast`, the stage it is in (public/creature-kinds.js), so every gun works on it as on
// anyone; sim.js leaves whoever has a `beast` out of all that counts people. They are plain data, like everything in `st`:
//   beast: 'larva'; no `bot`, as it is none (but !p.bot is not a person either: see human() in sim.js and people() in server.js); half, tall: its own body, for move(); pen: where it belongs, for one that only walks about in a level's marked place.
//   up: when its raised blade comes down, or 0; job: see creature-mind.js.
// put(), turn(), back(), way() and gone() are for a match mode: a creature without a `pen` goes for good when it dies, and a new match starts without any.
// The mode is told of each that dies: slain(creature, by, weapon, head).
import * as S from './public/shared.js';
import { KINDS, checkKinds, checkPens, headAt } from './public/creature-kinds.js';
import { bodyFor, creatureMind } from './creature-mind.js';
import { mapFor } from './creature-paths.js';
import { free } from './creature-solid.js';

export function checkCreatures(level) { checkKinds(); for (const l of S.allLevels(level)) checkPens(l); }

const BACK = 3000; // ms until one in a pen is back; three times that in one where they hunt
const TURN = 2.5; // radians a second
const still = { f: 0, s: 0, jump: false, yaw: 0 }, between = (lo, hi) => lo + Math.random() * (hi - lo);

// What a shot meets of somebody: half a width, a height and a head, which is its own for a creature.
export const kindOf = (p) => KINDS[p.beast];

export function creatures(st, { all, add, cast, level, slowed, here = (p) => !p.dead, person = (p) => !p.beast, hurt, graph = () => null, still: steady = (f) => f(), slain = () => {} }) {
  const beasts = () => all().filter((p) => p.beast), pens = () => level().pens ?? [];
  function shape(p) { const { half, tall } = kindOf(p).body; p.half = half; p.tall = tall; p.unaided = true; p.low = false; } // unaided: Land Assist is for people
  function gone(p) { delete st.players[p.id]; cast({ t: 'left', id: p.id }); }
  function whole(p, at, yaw) { Object.assign(p, { p: [at[0], at[1] + 0.05, at[2]], v: [0, 0, 0], yaw, pitch: 0, hp: kindOf(p).hp, dead: false, ground: false, flung: false, slow: null, hist: [], ai: {}, up: 0 }); shape(p); }
  // a new one of a stage, at a place
  // job: nothing for a hunter, { at: [x, y, z] } for one that goes there to feed (creature-mind.js)
  function put(kind, at, { yaw = Math.random() * 2 * Math.PI, pen, job } = {}) {
    const p = add(KINDS[kind].name, null); p.beast = kind; p.bot = undefined; p.colour = 0x9b7bd0; if (pen) p.pen = pen; if (job) p.job = job; whole(p, at, yaw); return p;
  }
  // another stage in the same place, with the share of its health that it had; under a low roof a crab's tail is down from the start
  function turn(p, kind) { const share = p.hp / kindOf(p).hp; p.beast = kind; p.name = KINDS[kind].name; shape(p); p.p = S.unstick(p.p, kindOf(p).stoop ?? p.tall, p.half); p.hp = Math.max(1, Math.round(KINDS[kind].hp * share)); }

  // to another place, as it is
  function back(p, at) { const { hp } = p; whole(p, at, p.yaw); p.hp = hp; }

  // ---------- what those do that are out for somebody, creature-mind.js ----------
  let map, mapOf; // the bots' map with what each size of creature can use of it, made when one first needs it
  const mapHere = () => { const g = graph(); if (g !== mapOf) { mapOf = g; map = g && mapFor(g); } return map; };
  const people = () => all().filter(person), within = ({ min, max }, at, m = 0) => [0, 2].every((i) => at[i] > min[i] - m && at[i] < max[i] + m) && at[1] > min[1] - 1 && at[1] < min[1] + 12;
  const act = creatureMind({ here, people, who: (id) => st.players[id], hurt, beasts, slowed, step: () => st.tick, map: mapHere, still: steady });

  // ---------- the pens ----------
  const penOf = (p) => pens()[+p.pen?.split(':')[0]];
  // somewhere in the pen, far from where the others are and are going
  function spot(p, pen) {
    const others = beasts().filter((o) => o !== p && o.pen).flatMap((o) => [o.p, o.ai.to ?? o.p]); let best, room = -Infinity;
    for (let i = 0; i < 8; i++) {
      const at = [between(pen.min[0], pen.max[0]), pen.min[1], between(pen.min[2], pen.max[2])], near = Math.min(...others.map((o) => Math.hypot(o[0] - at[0], o[2] - at[2])), 40);
      if (near > room) { room = near; best = at; }
    }
    return best;
  }
  const home = (p) => whole(p, spot(p, penOf(p)), Math.random() * 2 * Math.PI);
  function setPens() { // one of each that the level lists, and no others
    const want = pens().flatMap((pen, i) => pen.kinds.map((kind, j) => ({ key: `${i}:${j}`, pen, kind }))), have = beasts().filter((p) => p.pen);
    for (const p of have) if (!want.some((w) => w.key === p.pen && w.kind === p.beast)) gone(p);
    for (const { key, pen, kind } of want) if (!have.some((p) => p.pen === key && p.beast === kind && st.players[p.id])) put(kind, spot(null, pen), { pen: key });
  }
  // It walks somewhere, stands there for a while and walks on. The speed is a walk with move()'s own grip, so a push slides it along and it gets over that by itself.
  function stroll(p, dt, now) {
    const pen = penOf(p), a = p.ai, k = kindOf(p), pace = k.stroll * slowed(p, now); if (!pen) return gone(p);
    const off = () => Math.hypot(a.to[0] - p.p[0], a.to[2] - p.p[2]);
    if (!a.to) { a.to = spot(p, pen); a.by = now + off() / Math.max(k.stroll, 0.1) * 2500 + 8000; }
    if (now > a.by || p.p[1] < S.LOST) return home(p); // knocked somewhere it cannot walk back from
    if (off() < 0.5 + k.body.half / 2) { a.to = null; a.rest = now + between(1000, 4000); }
    if (!k.run || now < (a.rest ?? 0) || !a.to) return S.move(p, { ...still, yaw: p.yaw }, dt);
    let x = (a.to[0] - p.p[0]) / off(), z = (a.to[2] - p.p[2]) / off();
    const inside = [0, 2].every((i) => p.p[i] > pen.min[i] && p.p[i] < pen.max[i]);
    if (inside) for (const o of beasts()) { // round each other, not through; back inside comes first
      const dx = p.p[0] - o.p[0], dz = p.p[2] - o.p[2], d = Math.hypot(dx, dz), room = (k.body.half + o.half) * 1.3 + 0.6;
      if (o !== p && !o.dead && d > 0.01 && d < room) { const much = 2 * (room - d) / room; x += (dx - dz * 0.5) / d * much; z += (dz + dx * 0.5) / d * much; }
    }
    const face = Math.atan2(-x, -z) - p.yaw, turn = Math.atan2(Math.sin(face), Math.cos(face)); p.yaw += Math.max(-TURN * dt, Math.min(TURN * dt, turn));
    p.slowed = pace / S.SPEED; S.move(p, { ...still, f: +(Math.abs(turn) < 0.7), yaw: p.yaw }, dt); // it turns on the spot first
  }

  // In a pen with `hunts`, a larger place round it, they go for whoever is in there, and walk home when nobody is
  function wild(p, dt, now) {
    const { hunts, min, max } = penOf(p) ?? {}; if (!hunts || st.overUntil || !within(hunts, p.p, 1)) return false;
    const home = within({ min, max }, p.p) ? null : min.map((v, i) => i === 1 ? v : (v + max[i]) / 2), busy = act(p, dt, now, (at) => within(hunts, at), home); if (busy) p.ai.by = now + 8000; return busy;
  }

  return {
    put, turn, back, gone, setPens, all: beasts,
    // the way a stage has from one place to another, as creature-paths.js gives it: { path, all: whether it gets there }, or null
    way(from, to, kind) { const map = mapHere(); return map && steady(() => map.way(from, to, bodyFor(KINDS[kind]))); },
    // a level or a rule changed under them, or this file did
    settle() { for (const p of beasts()) if (kindOf(p)) shape(p); else gone(p); },
    spawn(p) { if (p.pen && penOf(p)) home(p); else gone(p); }, // a new match
    clear() { for (const p of beasts()) gone(p); },
    step(p, dt, now) { free(p, () => { if (st.overUntil && !p.pen) S.move(p, { ...still, yaw: p.yaw }, dt); else if (!p.pen) act(p, dt, now); else if (!wild(p, dt, now)) { p.up = 0; stroll(p, dt, now); } }); },
    dead(p, now) { if (!p.pen) gone(p); else if (now > p.respawn) home(p); },
    die(p, by, weapon, head) { p.dead = true; p.deaths++; p.respawn = Date.now() + (penOf(p)?.hunts ? 3 * BACK : BACK); cast({ t: 'slain', who: p.id, by: by?.id, w: weapon, h: head, p: p.p.map((x) => Math.round(x * 100) / 100) }); slain(p, by, weapon, head); },
    head: (p, at, yaw) => headAt(kindOf(p), at, yaw),
  };
}
