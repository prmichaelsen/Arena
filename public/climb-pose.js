// @scry.entry
// id: code.arena-climb-pose~f47dd9cf
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:animation", "animation", "ladder", "crane", "climbing"]
// summary: >
//   What a climber on the crane's ladder in ArenaCraft looks and sounds like: which rungs the feet and the free hand are on, the clink of every rung passed, and the line at the
//   bottom of the screen that says how to climb. Also: climb-pose.js, grips(), passed(), ladderHint(), rung sound, climbing animation, reach(), LADDER hint.
// rationale: >
//   Without it somebody on the ladder is drawn as if falling, and nobody hears them come up.
// applies: >
//   changing how climbers are drawn or heard, changing the hint on the ladder
// seeded_questions:
//   - "How is somebody on a ladder drawn in ArenaCraft?"
//   - "climbing animation ladder arena"
// @scry.entry.end
// What a climber looks and sounds like (ladder.js says how one climbs): which rungs the feet and the free hand are on, when a rung is passed, and the line at the bottom
// of the screen. Used by soldier.js for the figure and by game.js for the rest.
const RUNG = 0.42, HAND = 1.5; // m between two rungs of the crane's ladder, and how high the free hand reaches

// Where feet and hand go for somebody at `at` on the ladder `l`. `was` is what this gave for them last time, or null. size: how big they are drawn. Heights glide to the next
// rung and the rungs themselves stay where they are, so that nothing slides along the ladder. hand: null for who looks away from it, both hands being on the gun then
export function grips(was, at, l, yaw, size, dt) {
  const [fx, fz] = l.face, out = 0.36, soft = 1 - Math.exp(-18 * dt), high = (up, odd) => RUNG * (2 * Math.round((at[1] - l.min[1] + up * size) / RUNG / 2 - odd / 2) + odd) + l.min[1];
  const want = [high(0.2, 0), high(0.2, 1), high(HAND, 1)], y = want.map((v, i) => (was && Math.abs(was.y[i] - v) < 2 ? was.y[i] + (v - was.y[i]) * soft : v));
  const spot = (i, aside) => [at[0] + fx * out - fz * aside * size, y[i], at[2] + fz * out + fx * aside * size]; // aside: to the right of who faces the ladder
  return { y, feet: [spot(0, -0.12), spot(1, 0.12)], hand: -Math.sin(yaw) * fx - Math.cos(yaw) * fz > 0.3 ? spot(2, -0.2) : null, face: [fx, fz] };
}

// Did somebody pass a rung since the last time? seen: a Map that keeps how high each of them was
export function passed(seen, id, y) {
  const n = y === null ? null : Math.floor(y / RUNG), was = seen.get(id); if (n === null) { seen.delete(id); return false; }
  seen.set(id, n); return was !== undefined && was !== n;
}

// The line at the bottom of the screen, for the first seconds on a ladder, the first three times: [large, small] or null. `by`: the key that lets go
export function ladderHint() {
  let since = 0, times = 0;
  return (on, now, by) => { if (!on) { since = 0; return null; } if (!since) { since = now; times++; } return times <= 3 && now - since < 6000 ? ['LADDER', `Move towards it to climb, away from it to go down · ${by} lets go`] : null; };
}
