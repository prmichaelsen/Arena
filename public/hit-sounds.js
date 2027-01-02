// @scry.entry
// id: code.arena-hit-sounds~8fb0f2c8
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:sound", "sound", "topic:hit-sounds", "hit-sounds", "topic:guns", "guns"]
// summary: >
//   The sound you hear in ArenaCraft when your shot hits somebody's body: one for each of five families of weapons, ballistic, energy, beam, explosive and
//   impact. family(name) says which family a weapon is in, by the name that hurt() is given; the server puts it in the `hit` message. hitSounds() fetches the
//   recordings and plays them, the Range Beam's at most four times a second. A headshot has its own sound (sfx.crit). Also: hit-sounds.js, boop, sfx.hit,
//   hit confirm, hit marker sound, FAMILIES, VOLUME, Armour crack, Sizzle, Relay, Boom and debris, Body slam, assets/hits.
// rationale: >
//   One tone for every gun said only that something landed; five sounds also say what.
// applies: >
//   adding a gun, a vehicle or anything else that hurts people, changing how loud a hit sounds, picking another hit sound
// seeded_questions:
//   - "Which hit sound does a new ArenaCraft gun get?"
//   - "Where do I change how loud the hit sounds are?"
//   - "arena hit sound family boop"
// implements: ["design.arena-hit-sounds~66188ea5"]
// @scry.entry.end

// The names that hurt() and cars.strike() are given: a gun's, a vehicle's for being run over, a blast's, and VOID for whoever is knocked off the level.
const FAMILIES = {
  ballistic: ['ASSAULT RIFLE', 'SHOTGUN', 'RAIL', 'SNIPER', 'BUGGY RAIL'],
  energy: ['PLASMA GUN', 'ENERGY LASER', 'PLASMA BOLTS'],
  beam: ['RANGE BEAM'],
  explosive: ['ROCKET', 'GRENADES', 'SEISMIC PULSE', 'CRATE', 'WRECK', 'BOMB'],
  impact: ['DASH BEAM', 'GRAVITY GUN', 'BUGGY', 'HOVER BIKE', 'VOID'],
};
const OF = new Map(Object.entries(FAMILIES).flatMap(([id, names]) => names.map((n) => [n, id])));
export const family = (name) => OF.get(name);

// How loud each is, on the scale of clip() in game.js. A hit stays quieter than the loudest gun of its family, and the explosive one
// is down a little more, as it plays on top of a blast that is at full scale by itself.
export const VOLUME = { ballistic: 0.35, energy: 0.5, beam: 0.25, explosive: 0.4, impact: 0.4 };
const EVERY = { beam: 250 }; // milliseconds from one to the next, for what hits all the time
export const files = () => Object.keys(VOLUME).map((id) => [`hit-${id}`, `/assets/hits/${id}.wav`]);

// clip(name, volume): plays a recording, or says false when it has not arrived. tone(): the plain beep, until then.
export function hitSounds({ clip, tone }) {
  const last = {};
  return (id, now) => {
    if (now - (last[id] ?? -1e9) < (EVERY[id] ?? 0)) return;
    last[id] = now; if (!VOLUME[id] || !clip(`hit-${id}`, VOLUME[id])) tone();
  };
}
