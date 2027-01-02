// @scry.entry
// id: code.arena-apart~acd8fc6b
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:z-fighting", "z-fighting", "topic:rendering", "rendering", "topic:ice-level", "ice-level"]
// summary: >
//   Moves pieces of a level that share a plane a few millimetres apart in the picture, so that they do not flicker where they cover each other. The ice
//   level uses it for its roofs, arches, blocks and lips (ice.js). Also: apart.js, apart(), coplanar pieces, z-fighting, flicker, overlapping roofs.
// rationale: >
//   The roofs, arches and blocks of the ice level are built by themselves to the same heights. 67 places with 220 square metres of them covered each
//   other, one in the sun and the other dark.
// applies: >
//   adding a kind of piece to the ice level, a level put together from pieces that flickers, looking for why a piece is drawn 1 cm off its box
// seeded_questions:
//   - "Why is a piece of the ice level drawn a centimetre off its box?"
//   - "How do overlapping roofs on the ice level not flicker?"
//   - "apart.js coplanar pieces"
// @scry.entry.end
// Pieces of one thing that are built apart and share a plane, as the roofs, arches and fallen blocks of the ice level do: where two cover each other the
// picture flickers between them, and on the ice one is in the sun and the other dark. apart() gives a function that takes the pieces one after the other, each
// { pos: three corners a triangle }, and moves one that shares a plane with an earlier one by a few millimetres. Only the picture moves.
const STEP = [0.016, -0.009, 0.0065], CLEAR = 0.006, FINE = 20, TRY = [1, 2, 3, -1, -2, -3, 4, -4, 5, -5]; // STEP: metres; also planes that look along a diagonal move apart. TRY: down first, so that of two roofs the earlier, which the sun lights, is the one seen

// `floor`: the height of a level ground under the pieces, which none of them may come level with
export function apart(floor) {
  const planes = new Map(); // by direction: [how far out, and its box]
  if (floor !== undefined) planes.set(`0 ${FINE} 0`, [{ d: floor, lo: [-Infinity, floor, -Infinity], hi: [Infinity, floor, Infinity] }]);
  return (piece) => {
    const { pos } = piece, mine = new Map();
    for (let i = 0; i < pos.length; i += 9) {
      const u = [0, 1, 2].map((k) => pos[i + 3 + k] - pos[i + k]), v = [0, 1, 2].map((k) => pos[i + 6 + k] - pos[i + k]), n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n); if (l < 1e-3) continue;
      const way = n.map((x) => Math.round(x / l * FINE) + 0).join(' '), d = (n[0] * pos[i] + n[1] * pos[i + 1] + n[2] * pos[i + 2]) / l, k = `${way} ${Math.round(d * 500)}`; let m = mine.get(k); if (!m) mine.set(k, m = { way, d, step: (n[0] * STEP[0] + n[1] * STEP[1] + n[2] * STEP[2]) / l, lo: [Infinity, Infinity, Infinity], hi: [-Infinity, -Infinity, -Infinity] });
      for (let c = 0; c < 9; c++) { m.lo[c % 3] = Math.min(m.lo[c % 3], pos[i + c]); m.hi[c % 3] = Math.max(m.hi[c % 3], pos[i + c]); }
    }
    const near = [...mine.values()].map((m) => [m, (planes.get(m.way) ?? []).filter((o) => Math.abs(o.d - m.d) < 0.1 && [0, 1, 2].every((k) => o.lo[k] < m.hi[k] + 0.1 && o.hi[k] > m.lo[k] - 0.1))]).filter(([, o]) => o.length);
    const clash = (k) => near.reduce((n, [m, others]) => n + others.filter((o) => Math.abs(m.d + m.step * k - o.d) < CLEAR).length, 0); let layer = 0, least = clash(0);
    for (const k of TRY) { if (!least) break; const n = clash(k); if (n < least) { least = n; layer = k; } } // the step with the fewest in its way
    for (const m of mine.values()) { if (!planes.has(m.way)) planes.set(m.way, []); planes.get(m.way).push({ ...m, d: m.d + m.step * layer }); }
    return layer ? { ...piece, pos: pos.map((v, i) => v + STEP[i % 3] * layer), layer } : piece;
  };
}
