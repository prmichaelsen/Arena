// @scry.entry
// id: code.arena-creature-yard~b53d1f73
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "sandbox", "pens"]
// summary: >
//   The creatures' two yards of ArenaCraft's Sandbox, behind the gate in the left wall near the start: in the first one of each stage walks about inside an orange line and hurts nobody,
//   in the second, behind a red bar that has to be jumped, they attack, and a wall with three ways through shows who fits where.
//   Also: creature-yard.js, den, hunts, second yard, red gate, 4 m tunnel, pen, marked area, Sandbox, where to see the creatures.
// rationale: >
//   Whatever is new in the game can be tried in the Sandbox, and the Sandbox's own floor was full.
// applies: >
//   changing the Sandbox's yards, trying out how creatures attack
// seeded_questions:
//   - "Where are the creatures in ArenaCraft's Sandbox?"
//   - "Where can I be attacked by creatures in the Sandbox?"
//   - "creature yard sandbox pen"
// @scry.entry.end
// The creatures' yard of the Sandbox: 41 by 34 m through the gate in the left wall, with one of each stage walking about inside the line on its floor.
// It ends at x -83, 42 m past the old wall: bots' places to go are laid out every 7 m from the level's edge (paths.js), and so the ones in the rest of the Sandbox stay where they were.
// They hurt nobody and come back when they are killed (creatures.js).
// Behind it, on the far side, is a second yard as large, where they attack (creature-mind.js). Its gate has a red bar across it that has to be jumped, so nobody walks in by accident, and they do not
// leave it. A thick wall divides it, with three ways through: one open to the sky and 8 m wide, which all of them take, a tunnel 4 m wide and 3.5 m high, which the crab does not fit, and one that only larvae use.
const PEN = { min: [-76, 0, 35], max: [-50, 0, 59], kinds: ['larva', 'small', 'sprinter', 'crab'] }; // where the middle of each may be
const DEN = { min: [-121, 0, 35], max: [-109, 0, 59], hunts: { min: [-124, 0, 30], max: [-83.5, 0, 64] }, kinds: ['larva', 'larva', 'small', 'sprinter', 'crab'] }; // the second one: where they wait, and where they hunt
export const PENS = [PEN, DEN];
export const HOLE = [[-98.4, 0, 36], [-100.2, 0, 36], [-105.8, 0, 36], [-107.6, 0, 36]]; // the larvae's way, 1.2 m wide and 1.3 m high, as a `crawl` (crawl.js)
const EDGE = 3, WIDE = 0.4; // how far the line lies outside that, for the crab is 4.5 m wide; and how wide the line is

export function creatureYard({ B, WALL, LINE }) {
  const floor = (x0, z0, x1, z1, c) => B((x0 + x1) / 2, -1, (z0 + z1) / 2, x1 - x0, 1, z1 - z0, c), rim = (x0, z0, x1, z1, w, c) => [floor(x0 - w, z0 - w, x1 + w, z0, c), floor(x0 - w, z1, x1 + w, z1 + w, c), floor(x0 - w, z0, x0, z1, c), floor(x1, z0, x1 + w, z1, c)];
  const [x0, , z0] = PEN.min.map((v) => v - EDGE), [x1, , z1] = PEN.max.map((v) => v + EDGE), GROUND = 0x1f3a52, INSIDE = 0x34506a, RED = 0xff4a3a, DARK = 0x3a2230, block = (x0, y0, z0, x1, y1, z1, c) => B((x0 + x1) / 2, y0, (z0 + z1) / 2, x1 - x0, y1 - y0, z1 - z0, c);
  return [
    floor(x0, z0, x1, z1, INSIDE), ...rim(x0, z0, x1, z1, WIDE, LINE),
    floor(-83, 29, x0 - WIDE, 65, GROUND), floor(x1 + WIDE, 29, -40, 65, GROUND), floor(x0 - WIDE, 29, x1 + WIDE, z0 - WIDE, GROUND), floor(x0 - WIDE, z1 + WIDE, x1 + WIDE, 65, GROUND),
    block(-83, 0, 29, -82, 10, 44, WALL), block(-83, 0, 50, -82, 10, 65, WALL), block(-83, 6, 44, -82, 10, 50, RED), block(-83, 0, 44, -82, 1.3, 50, RED), // the gate to the second yard
    floor(-125, 29, -83, 65, DARK), block(-125, 0, 29, -124, 10, 65, WALL), block(-124, 0, 29, -83, 10, 30, WALL), block(-124, 0, 64, -83, 10, 65, WALL),
    ...[[30, 35.4, 0], [35.4, 36.6, 1.3], [36.6, 45, 0], [45, 49, 3.5], [49, 56, 0]].map(([z0, z1, y]) => block(-106, y, z0, -100, 4.5, z1, LINE)), B(-61.5, 0, 29.5, 41, 10, 1, WALL), B(-61.5, 0, 64.5, 41, 10, 1, WALL),
  ];
}
