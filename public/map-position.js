// @scry.entry
// id: code.arena-map-position~b0d9a31b
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:room-settings", "room-settings", "topic:coordinates", "coordinates", "map-position"]
// summary: >
//   The line at the top of the screen in ArenaCraft that says where on the map you are, in metres: X runs east, Y is how high your feet are and Z
//   runs south: the game's own axes, in the order of the level files. A room setting of the host, "Show map coordinates", off unless turned on (coords in
//   dials.js). Also: map-position.js, #where, plan coordinates, latitude, longitude, altitude, position readout, height is Y, which way is north, readout(),
//   question 1891.
// rationale: >
//   Whoever asks for a change to a level can read out where they stand, and the three numbers go into the level's file, the match log and our messages as they are.
// applies: >
//   being told coordinates from the game for a change to a level, changing what the line shows, putting a compass beside it
// seeded_questions:
//   - "Which axis of an ArenaCraft level is X, Y and Z on the screen?"
//   - "How does a position read out in the game go into a level file?"
//   - "arena map coordinates room setting north"
// @scry.entry.end

// Every level has x to the east, z to the south and y up, so north is -z, which is where yaw 0 looks.
const round = (v) => (Math.round(v * 10) / 10 || 0).toFixed(1); // `|| 0`: no -0.0
// The screen says the same letters in the same order, the originator's answer to question 1891: [12, 2, -30] in a level file is "X 12.0  Y 2.0  Z -30.0".
export const readout = ([x, y, z]) => ({ X: round(x), Y: round(y), Z: round(z) });
// Each number has room for -999.9, so that the letters stay where they are while you run.
export const line = (p) => { const { X, Y, Z } = readout(p); return `X ${X.padEnd(6)}  Y ${Y.padEnd(6)}  Z ${Z} m`; };
// `p`: where I stand, or null while nothing is to show.
export function mapPosition(el) {
  return (p) => { const text = p ? line(p) : ''; if (el.textContent !== text) el.textContent = text; };
}
