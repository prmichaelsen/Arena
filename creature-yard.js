// @scry.entry
// id: code.arena-creature-yard~b53d1f73
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "sandbox", "pens"]
// summary: >
//   The creatures' yard of ArenaCraft's Sandbox, behind the gate in the left wall near the start: one of each stage walks about inside an orange line and hurts nobody.
//   Also: creature-yard.js, pen, marked area, Sandbox, where to see the creatures.
// rationale: >
//   Whatever is new in the game can be tried in the Sandbox, and the Sandbox's own floor was full.
// applies: >
//   changing the Sandbox's yard, adding a second yard with creatures that attack
// seeded_questions:
//   - "Where are the creatures in ArenaCraft's Sandbox?"
//   - "creature yard sandbox pen"
// @scry.entry.end
// The creatures' yard of the Sandbox: 41 by 34 m through the gate in the left wall, with one of each stage walking about inside the line on its floor.
// It ends at x -83, 42 m past the old wall: bots' places to go are laid out every 7 m from the level's edge (paths.js), and so the ones in the rest of the Sandbox stay where they were.
// They hurt nobody and come back when they are killed (creatures.js). The next yard, with creatures that do attack, can go on the far side of it.
export const PEN = { min: [-76, 0, 35], max: [-50, 0, 59], kinds: ['larva', 'small', 'sprinter', 'crab'] }; // where the middle of each may be
const EDGE = 3, WIDE = 0.4; // how far the line lies outside that, for the crab is 4.5 m wide; and how wide the line is

export function creatureYard({ B, WALL, LINE }) {
  const floor = (x0, z0, x1, z1, c) => B((x0 + x1) / 2, -1, (z0 + z1) / 2, x1 - x0, 1, z1 - z0, c), rim = (x0, z0, x1, z1, w, c) => [floor(x0 - w, z0 - w, x1 + w, z0, c), floor(x0 - w, z1, x1 + w, z1 + w, c), floor(x0 - w, z0, x0, z1, c), floor(x1, z0, x1 + w, z1, c)];
  const [x0, , z0] = PEN.min.map((v) => v - EDGE), [x1, , z1] = PEN.max.map((v) => v + EDGE), GROUND = 0x1f3a52, INSIDE = 0x34506a;
  return [
    floor(x0, z0, x1, z1, INSIDE), ...rim(x0, z0, x1, z1, WIDE, LINE),
    floor(-83, 29, x0 - WIDE, 65, GROUND), floor(x1 + WIDE, 29, -40, 65, GROUND), floor(x0 - WIDE, 29, x1 + WIDE, z0 - WIDE, GROUND), floor(x0 - WIDE, z1 + WIDE, x1 + WIDE, 65, GROUND),
    B(-82.5, 0, 47, 1, 10, 36, WALL), B(-61.5, 0, 29.5, 41, 10, 1, WALL), B(-61.5, 0, 64.5, 41, 10, 1, WALL),
  ];
}
