// @scry.entry
// id: code.arena-chance~b1702013
// kind: code
// status: active
// weight: 0.3
// tags: ["topic:arena", "arena", "topic:random", "random", "topic:forest", "forest"]
// summary: >
//   Chance from a fixed seed for ArenaCraft's forests: dice() sets the seed, rnd() and some() draw from it, so every page and the server grow the
//   same trees. Also: seeded random, rnd, some, dice, aside, same forest for everyone, forest-art.js, without three.js.
// applies: >
//   placing something by chance that everybody has to see in the same spot
// seeded_questions:
//   - "How does ArenaCraft grow the same forest on every page?"
//   - "seeded random dice rnd some"
// @scry.entry.end
let seed = 1;
export const dice = (from) => { seed = from; }; // the same forest for everyone, whatever else uses chance
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const some = (a, b) => a + (b - a) * rnd();
export function aside(from, f) { const before = seed; seed = from; f(); seed = before; } // with a seed of its own, and then on as if nothing had been drawn
