// @scry.entry
// id: code.arena-ice-tunnel-bridge~f29a3e4a
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "bridge", "topic:level-design", "level-design"]
// summary: >
//   A closed tunnel of ice over a canyon of ArenaCraft's ice level, 6 m wide and 3.5 m high, with four windows of thin ice in each side and arches of resin round
//   it. Bridges 2 and 3 are both made by it: bridge 2 is bridge 3 turned half round. Also: tube, tunnelBridge(), windows, LOOK, HEAD, SIDE, resin arches, veins.
// rationale: >
//   The plan has two bridges of the same kind, and one shape keeps them alike.
// applies: >
//   changing how the closed bridges look or how big they are, adding another closed bridge
// seeded_questions:
//   - "How is a closed tunnel bridge made on the ice level?"
//   - "ice level tunnel bridge shape shared by bridges 2 and 3"
// @scry.entry.end
// Sizes are those of agent/design/mocks/ice-level-chunks/tunnel-bridge/. `along` is counted from the end with the long floor, `turned`: whether that is its north end.
export const Y = 12, WIDE = 3, HEAD = 3.5, LONG = 39, LOOK = [12.9, 15]; // how high its floor lies; half its width; its length; from where to where the windows are open
const SIDE = 0.6, SILL = 5.5;                                            // its floor goes on this far past one end, as the canyon's edge runs slantwise there
const WINDOWS = [[0.8, 5.5], [7.5, 13.5], [15.5, 21.5], [23.5, 29.5]], RIBS = [[0, 0.8], [6.7, 7.5], [14.7, 15.5], [22.7, 23.5], [30.7, 31.5], [38.2, 39]];

// { x, end, turned }: where its middle runs, and where along z the end with the long floor is. `wall`: two places [x, z] of the canyon's middle line that it crosses between
export function tunnelBridge({ x: X, end, turned }, wall) {
  const z = (along) => (turned ? end + along : end - along), span = (a, b) => [z(a), z(b)].sort((p, q) => p - q);
  const ICE = 0x8ad3ea, RESIN = 0x4a3540, boxes = [], r = (v) => Math.round(v * 100) / 100;
  const B = (x0, x1, y0, y1, [z0, z1], more = { ice: 'fallen' }, c = ICE) => boxes.push({ min: [x0, y0, z0].map(r), max: [x1, y1, z1].map(r), c, bare: true, ...more });
  const a = X - WIDE, b = X + WIDE, top = Y + HEAD, windows = WINDOWS.map((w) => span(...w)).sort((p, q) => p[0] - q[0]), [from, to] = span(0, LONG);
  B(a - SIDE, b + SIDE, Y - 1.2, Y, span(-SILL, LONG)); B(a - SIDE, b + SIDE, top, top + SIDE, [from, to]);
  for (const [x0, x1] of [[a - SIDE, a], [b, b + SIDE]]) {
    B(x0, x1, Y, LOOK[0], [from, to]); B(x0, x1, LOOK[1], top, [from, to]);
    [from, ...windows.flat(), to].forEach((q, i, all) => { if (i + 1 === all.length) return; if (i % 2 === 0) B(x0, x1, ...LOOK, [q, all[i + 1]]); else B(x0 + 0.05, x1 - 0.05, ...LOOK, [q, all[i + 1]], { pane: true }, 0xbfeaff); });
  }
  // arches of resin round it, at the windows' edges
  for (const rib of RIBS) {
    const o = SIDE + 0.5, more = { ice: 'resin' }, at = span(...rib); B(a - o, a - SIDE, Y - 1.7, top + o, at, more, RESIN); B(b + SIDE, b + o, Y - 1.7, top + o, at, more, RESIN);
    B(a - SIDE, b + SIDE, top + SIDE, top + o, at, more, RESIN); B(a - SIDE, b + SIDE, Y - 1.7, Y - 1.2, at, more, RESIN);
  }
  // between its far end and the ice beside it is a crevice as wide as a person, and a way up onto the ridge: filled up
  const s = turned ? -1 : 1, [near, out] = [X + s * (WIDE + 1.1), X + s * (WIDE + 3.6)].sort((p, q) => p - q); B(near, out, Y - 2, Y + 8, span(27, LONG + 2.6));
  // it hangs on the canyon's walls by veins, in the picture only
  const [p, q] = wall, edge = (x, s) => p[1] + (q[1] - p[1]) * (x - p[0]) / (q[0] - p[0]) + s * 14.5; // where the canyon's walls are, north and south, at x
  const veins = [-1, 1].flatMap((s) => [-1, 1].map((n) => ({ r: 0.5, pts: [[3.8, 11, -6], [5.2, 8.5, -2.5], [6.2, 3, 1]].map(([x, y, d]) => [X + s * x, y, edge(X + s * x, n) + n * d]) })));
  return { boxes, veins, from, to, windows, tubes: [{ x: X, from, to, y: Y, hoops: RIBS.map((rib) => { const [a, b] = span(...rib); return r((a + b) / 2); }) }] }; // `tubes`: its round hull, for the picture (public/ice-hang.js)
}
