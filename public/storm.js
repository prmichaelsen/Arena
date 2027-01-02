// @scry.entry
// id: code.arena-storm-rules~3c93395d
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "topic:blizzard", "blizzard", "topic:map-boundary", "map-boundary"]
// summary: >
//   The rules of ArenaCraft's blizzard, which keeps people from wandering off for ever outside the ice level: where it begins, how thick it is at a place, the
//   10 health it takes once a second from a little way in, which way is home, and how bots turn back from it. The browser and the server both run this file. Also: storm in
//   a level, map edge, out of bounds, whiteout, 10 damage a hit, BITE, EVERY, into(), thick(), bitten(), home(), homeward(), rim(), from 15 m, deep 25 m, environment kill,
//   Sandbox corner.
// rationale: >
//   People may rocket jump out of the map, and the ice outside has no end, so something has to make them turn round.
// applies: >
//   changing where the blizzard begins or how much it hurts, giving another level an edge of this kind, keeping bots inside a level
// seeded_questions:
//   - "How far outside the ice level does the blizzard begin?"
//   - "What stops players from leaving the map in ArenaCraft?"
//   - "blizzard damage per second map boundary"
// @scry.entry.end
// A level asks for it with `storm`: { min: [x, z], max: [x, z], from, deep, colour, ... }. Round the rectangle from min to max it begins `from` metres outside the
// edge and is at its thickest `deep` metres outside, where it starts to hurt. With `inward` it is the other way about: it lies inside the rectangle, and `from` and
// `deep` are metres in from the edge. Height does not matter: whoever flies over it is in it too. What it looks like is in blizzard.js.
export const BITE = 10, EVERY = 1000; // health, and ms between one loss of it and the next. The first comes after this long too
export const COLD = 'BLIZZARD';       // what the kill message calls it. Nobody gets the kill

// how many metres outside the rectangle a place is, or with `inward` how far in from its edge; 0 on the other side of it
export function into({ min, max, inward }, x, z) {
  if (inward) return Math.max(0, Math.min(x - min[0], max[0] - x, z - min[1], max[1] - z));
  return Math.hypot(Math.max(min[0] - x, 0, x - max[0]), Math.max(min[1] - z, 0, z - max[1]));
}
// how thick it is there, from 0 to 1
export const thick = (s, x, z) => Math.max(0, Math.min(1, (into(s, x, z) - s.from) / (s.deep - s.from)));

// The fog where it is k thick, { near, far } in metres: it closes in quickly at first and then more slowly, as the same few metres matter more the less one sees.
export function closed(s, usual, k) { const far = usual.far * (s.blind / usual.far) ** (k ** 0.6); return { near: Math.min(usual.near, far * 0.25) * (1 - k), far }; }

// Is a second of it over for p? Called for everybody alive, many times a second, with whether they are `in` it. p[key]: when it next hurts, 0 outside. The death bog has it too.
export function due(p, key, inIt, now) {
  if (!inIt) { p[key] = 0; return false; }
  if (!p[key] || now - p[key] > EVERY) { p[key] = now + EVERY; return false; } // just come in, or back from a pause
  if (now < p[key]) return false;
  p[key] += EVERY; return true;
}
// Does it take health from p now?
export const bitten = (p, s, now) => due(p, 'cold', into(s, p.p[0], p.p[2]) >= s.deep, now);

// the shortest way out of it, as [x, z] of length 1
export function out({ min, max, inward }, x, z) {
  if (inward) return [[min[0] - x, [-1, 0]], [x - max[0], [1, 0]], [min[1] - z, [0, -1]], [z - max[1], [0, 1]]].sort((a, b) => b[0] - a[0])[0][1];
  const dx = Math.max(min[0] - x, 0) - Math.max(x - max[0], 0), dz = Math.max(min[1] - z, 0) - Math.max(z - max[1], 0), l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l];
}
// Which way home is for somebody at x, z who looks along `yaw`: radians from straight ahead, + to the right. Null where there is no blizzard.
export function home(s, x, z, yaw) {
  if (!s || !thick(s, x, z)) return null;
  const [a, b] = out(s, x, z), c = Math.cos(yaw), d = Math.sin(yaw); return Math.atan2(a * c - b * d, -a * d - b * c);
}
// What a bot does near it (or near a death bog, which begins at its edge): its own input, or where it would run into the blizzard within the next half second, or is in it, straight back.
export function homeward(s, { p, v }, input) {
  const near = Math.max(0, (s.from ?? 0) - 5); if (into(s, p[0] + v[0] * 0.5, p[2] + v[2] * 0.5) <= near && into(s, p[0], p[2]) <= near) return input;
  const [x, z] = out(s, p[0], p[2]), a = Math.sin(input.yaw), b = Math.cos(input.yaw); return { ...input, f: -a * x - b * z, s: b * x - a * z };
}

// The line `d` metres into it, as points [x, z] that close on themselves: for blizzard.js.
export function rim({ min, max, inward }, d, round = 10) {
  if (inward) { const r = Math.min(7, (max[0] - min[0]) / 2 - d); min = min.map((v) => v + d + r); max = max.map((v) => v - d - r); d = r; } // with round corners
  return [[max[0], max[1], 0], [min[0], max[1], 1], [min[0], min[1], 2], [max[0], min[1], 3]].flatMap(([x, z, k]) => Array.from({ length: round + 1 }, (_, i) => { const a = (k + i / round) * Math.PI / 2; return [x + Math.cos(a) * d, z + Math.sin(a) * d]; }));
}
