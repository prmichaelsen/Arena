// @scry.entry
// id: code.arena-sunder-belts~0af003c4
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:conveyor-belts", "conveyor-belts", "topic:sunder", "sunder"]
// summary: >
//   Where Sunder's two conveyor lanes run and how fast (PACE, one number). Also: belt speed, light belts, lane west, lane east,
//   27 m/s, run-out, end wall, belts-test.js, public/belts.js, beltAt.
// applies: >
//   changing the speed or route of Sunder's belts, adding belts to another level
// seeded_questions:
//   - "Where do I change how fast the conveyor belts go?"
//   - "sunder belt lanes route speed"
// @scry.entry.end
// Sunder's conveyor belts: two lanes of light across the map, level with the ground. Whoever stands on one is carried
// along faster than anyone runs. public/belts.js draws them; beltAt() and move() in public/shared.js do the carrying.
export const PACE = 27; // how fast the belts go, in m/s: the one number to change. People run at 18

const LANES = [
  // west, in one straight line: from the open edge, under the Aqueduct, to the foot of the Shelf's stairs
  { c: 0x9a4dff, legs: [[-46, 122, -35.9, -30.7, -1, 0]] },
  // east, past the other side: from below the Dam to the Ziggurat, north along its foot, and out under the Aqueduct.
  // Each leg starts beside the end of the last and is 6 m wide: at 27 m/s a rider slides 4.5 m before they have turned with it
  { c: 0x2ee6ff, legs: [[-106, 36.5, 50, 56, 1, 0], [36.5, 42.5, 11, 56, 0, -1], [36.5, 104, 5, 11, 1, 0]] },
]; // x0, x1, z0, z1, and which way: east, south

// where a lane lets people go they slide on for up to 10 m: nothing may stand there
export const RUNOUTS = [{ min: [-62, 0, -35.9], max: [-46, 1, -30.7] }, { min: [104, 0, 4], max: [130, 1, 12] }];
// a wall on the map's edge past the end of the lane east: whoever jumps off the end at full speed meets it, not space
export const STOP = [128.5, 129.5, 0, 5.5, -4, 20];

// `floors` are the ground's boxes. A belt has to lie on one of them whole, so a leg over two is cut where they meet.
export function sunderBelts(floors) {
  return LANES.flatMap(({ c, legs }) => legs.flatMap(([x0, x1, z0, z1, east, south]) => floors.flatMap((f) => {
    const a = Math.max(x0, f.min[0]), b = Math.min(x1, f.max[0]), n = Math.max(z0, f.min[2]), s = Math.min(z1, f.max[2]);
    return a < b && n < s ? [{ min: [a, -1, n], max: [b, f.max[1], s], v: [east * PACE, south * PACE], c }] : [];
  })));
}
// does a box stand on a belt, or closer to one than `by` metres?
export const onBelt = (belts, b, by = 0) => b.min[1] < 2.5 && b.max[1] > 0.05 && belts.some((k) => b.max[0] > k.min[0] - by && b.min[0] < k.max[0] + by && b.max[2] > k.min[2] - by && b.min[2] < k.max[2] + by);
