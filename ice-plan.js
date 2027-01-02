// @scry.entry
// id: code.arena-ice-plan-data~048c998d
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "ice-level", "topic:level-design", "level-design", "plan"]
// summary: >
//   Where everything lies on ArenaCraft's ice level, in metres: canyons, cavern, bridges, labyrinth, crouch tunnels, ways on top of the ice,
//   crow's nest ledges, thin ice. The game digs its ground from it, and agent/design/ice-level/plan.mjs times and draws it. Also: ways, line(),
//   half(), W, E, CAVERN, nests, plan coordinates.
// rationale: >
//   One list of places for the plan, the rough models and the game, so that they cannot drift apart.
// applies: >
//   moving anything on the ice level, adding a piece of it, looking up where a way runs
// seeded_questions:
//   - "Where does everything lie on the ice level?"
//   - "ice level plan coordinates data file"
// @scry.entry.end
// The plan of the ice level: x runs east, z south, y up, in metres.
export const HALF_X = 115, HALF_Z = 90;
export const CAVERN = { x: 6, z: 0, rx: 32, rz: 27, roof: 16 };
export const W = [-98, 10, 6], E = [101, -10, 0]; // the flag stands
export const CANYON = 20; // how wide
export const north = [[-90, -12, 3], [-88, -38, 0], [-60, -42, 0], [-34, -71, 0], [0, -41, 0], [32, -71, 0], [64, -40, 0], [90, -32, 0]];
export const south = [[-92, 34, 3], [-80, 50, 0], [-66, 69, 0], [-34, 40, 0], [-2, 70, 0], [30, 40, 0], [57, 69, 0], [82, 40, 0], [97, 14, 0]];
// [name, width, points, kind]: kind is 'open', 'roofed', 'high' (on top of the ice), 'under', 'crouch', 'cave' or 'drop' (one way down)
export const ways = [
  ['north canyon', CANYON, [W, ...north, E], 'open'],
  ['south canyon', CANYON, [W, ...south, E], 'open'],
  ['west approach', 12, [W, [-78, 6, 3], [-52, 2, 0], [-40, 1, 0], [-26, 0, 0]], 'roofed'],
  ['east approach', 12, [E, [80, -14, 0], [60, 4, 0], [44, 0, 0], [38, 0, 0]], 'roofed'],
  ['big bridge', 12, [[-26, 0, 0], [6, 0, 0], [38, 0, 0]], 'bridge'],
  ['lower bridge', 9.6, [[6, -27, -10], [6, 0, -10], [6, 27, -10]], 'bridge'],
  ['north stair', 6, [[6, -27, -10], [18, -34, -10], [32, -71, 0]], 'under'],
  ['west cleft', 7, [[-52, 2, 0], [-56, -18, 0], [-60, -42, 0]], 'open'],
  ['east cleft', 7, [[60, 4, 0], [68, 24, 0], [82, 40, 0]], 'open'],
  // on top of the ice, 12 m up
  ['north shelf', 7, [W, [-106, -14, 8], [-104, -50, 12], [-76, -85, 12], [-14, -85, 12], [48, -85, 12]], 'high'],
  ['bridge 1, open', 8, [[-14, -85, 12], [-14, -32, 12]], 'high'],
  ['bridge 3, a tunnel', 6, [[48, -85, 12], [48, -34, 12]], 'tunnel'],
  ['west crust', 7, [[-14, -32, 12], [-36, -12, 12], [-36, 14, 12], [-18, 33, 12]], 'high'],
  ['east crust', 7, [[48, -34, 12], [50, -12, 12], [50, 14, 12], [44, 34, 12]], 'high'],
  ['bridge 2, a tunnel', 6, [[-18, 33, 12], [-18, 85, 12]], 'tunnel'],
  ['bridge 4, open', 8, [[44, 34, 12], [44, 85, 12]], 'high'],
  ['south shelf', 7, [[-18, 85, 12], [44, 85, 12], [72, 85, 12], [106, 48, 12], [109, 14, 6], E], 'high'],
  // the labyrinth, 10 m down, 4 m wide
  ['west mouth', 5, [[-80, 50, 0], [-46, 40, -10]], 'under'],
  ['east mouth', 5, [[82, 40, 0], [46, 51, -10]], 'under'],
  ['hole', 4, [[30, 40, 0], [34, 37, -10]], 'drop'],
  ['labyrinth', 4, [[6, 27, -10], [6, 39, -10], [-20, 33, -10], [-46, 40, -10], [-34, 57, -10], [-2, 49, -10], [26, 58, -10], [34, 37, -10], [6, 39, -10]], 'under'],
  ['labyrinth', 4, [[-20, 33, -10], [-34, 57, -10], [-18, 70, -10], [12, 72, -10], [26, 58, -10], [46, 51, -10], [34, 37, -10]], 'under'],
  ['labyrinth', 4, [[6, 39, -10], [-2, 49, -10], [12, 72, -10]], 'under'],
  // 1.3 m high: crouched only. The first and the last point lie in the rooms it joins, or in front of its mouths, the two between them at the walls
  ['crouch tunnel 1', 1.2, [[-40, 1, 0], [-36.2, 7, 0], [-21.3, 30.9, -10], [-20, 33, -10]], 'crouch'], // level up to the walls of the rooms it joins
  ['crouch tunnel 2', 1.2, [[44, 0, 0], [47.2, -6.4, 0], [59, -30, 0], [64, -40, 0]], 'crouch'],
  // from the canyons up to the nearest bridges; the first and the last point are in front of the mouths
  ['crouch tunnel 3', 1.2, [[5.7, 49.1, 0], [4.2, 48.1, 0], [-13.45, 36.6, 12], [-15, 35.6, 12]], 'crouch'],
  ['crouch tunnel 4', 1.2, [[5.2, -59.5, 0], [4, -61.1, 0], [-8.75, -78, 12], [-9.95, -79.6, 12]], 'crouch'],
  // the cave in the north canyon's wall, and the passage from it to the ledge over the cavern
  ['perch', 2.8, [[1, -31, 0], [-3, -30.1, -0.4], [-7, -29.5, -0.4], [-10.2, -28.35, -0.4], [-14.3, -26.8, -0.4], [-17.8, -23.5, -0.4], [-17.8, -19.5, -0.4]], 'cave'],
];
export const nests = [{ name: 'north nest', p: [24, -20.4, 2], size: [5.2, 5] }, { name: 'south nest', p: [-12, 20.4, -4], size: [5.2, 5] }];
export const thin = [['b', -27, 45, 'the floor of the south canyon, over the labyrinth'], ['c', 30, 47, 'the same'], ['d', -18, 62, 'the sides of bridge 2'], ['e', 48, -48, 'the sides of bridge 3'], ['f', -36, 50, 'a wall inside the labyrinth']];
// a way's line, and half its width; `n`: which one, when several have the name
export const line = (name, n = 0) => named(name)[n][2], half = (name) => named(name)[0][1] / 2;
export const named = (name) => { const found = ways.filter((w) => w[0] === name); if (!found.length) throw new Error(`the plan has no way called ${name}`); return found; };
