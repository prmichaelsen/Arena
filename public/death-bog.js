// @scry.entry
// id: code.arena-death-bog~17f81765
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:death-bog", "death-bog", "bog", "topic:map-boundary", "map-boundary"]
// summary: >
//   The rules of ArenaCraft's death bog, which lies outside Mirewood's forest: where it is, that people wade in it as in any bog, and that it takes 20 health a
//   second until they die, as nobody's kill. The browser and the server both run this file. Also: deathBog in a level, DRAIN, SUNK, sunk(), drained(), above(),
//   environment kill, out of bounds, swamp, 20 damage per second, 5 seconds to die, Sandbox pool.
// rationale: >
//   Whoever does get over the trees at Mirewood's edge has to come to an end there, and the ground outside has none.
// applies: >
//   changing what the death bog does, putting one on another level, asking why somebody outside Mirewood loses health
// seeded_questions:
//   - "What does the death bog outside Mirewood do?"
//   - "How much health does ArenaCraft's death bog take?"
//   - "death bog damage per second mirewood boundary"
// @scry.entry.end
// A level asks for it with `deathBog`: { min: [x, z], max: [x, z], y }. It is everywhere outside that rectangle, or with `inward` everywhere inside it, and its
// water is `y` high. What it looks like is in bog-look.js.
import { COLD, due } from './storm.js';
export const DRAIN = 20, SUNK = 'DEATH BOG'; // health a second, whatever the blizzard takes, the first after a full second, and what the kill message calls it. Nobody gets the kill
export const NATURE = ['VOID', COLD, SUNK]; // what the level itself kills with: no mode makes anybody tougher against it
const HOP = 1.5; // m: feet this far over the water are still in it as far as the damage goes, or hopping would be a way to live in it. A jump from it rises 0.1 m out of the water

// does this place lie over it, at any height?
export const above = ({ min, max, inward }, x, z) => (x > min[0] && x < max[0] && z > min[1] && z < max[1]) === !!inward;
// are these feet in its water?
export const sunk = (b, p) => p[1] < b.y && p[1] > b.y - 3 && above(b, p[0], p[2]);
// Does it take health from p now? p.bogged: when it next does, 0 outside.
export const drained = (p, b, now) => due(p, 'bogged', p.p[1] < b.y + HOP && above(b, p.p[0], p.p[2]), now);
