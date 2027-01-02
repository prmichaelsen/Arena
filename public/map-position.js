// @scry.entry
// id: code.arena-map-position~b0d9a31b
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:room-settings", "room-settings", "topic:coordinates", "coordinates", "map-position"]
// summary: >
//   The line at the top of the screen in ArenaCraft that says where on the map you are, in metres: X runs east, Y runs south (the level files call it
//   z), H is how high your feet are (the level files call it y). A room setting of the host, "Show map coordinates", off unless turned on (coords in
//   dials.js). Also: map-position.js, #where, plan coordinates, latitude, longitude, altitude, position readout, which way is north, place(), readout().
// rationale: >
//   Whoever asks for a change to a level can read out where they stand, and the numbers go into the level's file as they are.
// applies: >
//   being told coordinates from the game for a change to a level, changing what the line shows, putting a compass beside it
// seeded_questions:
//   - "Which axis of an ArenaCraft level is X, Y and H on the screen?"
//   - "How do I turn a position read out in the game into a place in a level file?"
//   - "arena map coordinates room setting north"
// @scry.entry.end

// Every level has x to the east, z to the south and y up, so north is -z, which is where yaw 0 looks.
const round = (v) => (Math.round(v * 10) / 10 || 0).toFixed(1); // `|| 0`: no -0.0
// A point of a level file, [x, y, z], as the screen says it; and back, for a place somebody read out.
export const readout = ([x, y, z]) => ({ X: round(x), Y: round(z), H: round(y) });
export const place = ({ X, Y, H }) => [+X, +H, +Y];
// Each number has room for -999.9, so that the letters stay where they are while you run.
export const line = (p) => { const { X, Y, H } = readout(p); return `X ${X.padEnd(6)}  Y ${Y.padEnd(6)}  H ${H} m`; };
// `p`: where I stand, or null while nothing is to show.
export function mapPosition(el) {
  return (p) => { const text = p ? line(p) : ''; if (el.textContent !== text) el.textContent = text; };
}
