// @scry.entry
// id: code.arena-vantage-keel~a96e1377
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "vantage", "topic:collision", "collision", "topic:level-design", "level-design", "bridge"]
// summary: >
//   The undersides of ArenaCraft Vantage's bridges as boxes: each bridge hangs down in a keel that is deepest at its two ends, 2.3 m over the floor, and people who jumped
//   under one got their heads and eyes into it until 2027-01-02. Measured on the model v2-span. Also: vantage-keel.js, keels(), span, walk through, missing collision, jump
//   into a bridge from below.
// rationale: >
//   The deck's own boxes end 1.1 m under the deck, and the model hangs up to 2.5 m further down.
// applies: >
//   changing Vantage's bridges or their model, hitting one's head under a bridge on Vantage
// seeded_questions:
//   - "What stops people from jumping into a bridge on Vantage from below?"
//   - "vantage bridge underside collision keel"
// @scry.entry.end
// Each: from and to which part of half the bridge's length, half its width, and how high the underside is there over the end's. Both ends are the same.
const ENDS = [[0.9, 1, 5.2, 0.05], [0.8, 0.9, 5.2, 0.3], [0.7, 0.8, 5, 0.7], [0.55, 0.7, 5, 1.25], [0.6, 0.7, 2.4, 0.8]];
const MIDDLE = [0.6, 2.4, 1.3], FLAT = 0.4; // the same for what is between the ends, which is cut into pieces that rise no more than FLAT each
const INTO = 2.55; // up to here, just inside the deck's boxes

// `pieces`: PIECES of public/vantage2-plan.js. Gives [{ min, max }]
export function keels(pieces) {
  const out = [], r2 = (v) => Math.round(v * 100) / 100;
  for (const { piece, at, size, turn, slope } of pieces) {
    if (piece !== 'span') continue; const half = size[2] / 2, sin = Math.round(Math.sin(turn)), cos = Math.round(Math.cos(turn));
    const box = (u, v, wide, y) => { // u, v: along the bridge; the floor of the box lies level, in the middle of what rises
      const rise = at[1] + slope * (u + v) / 2, a = [u * sin - wide * Math.abs(cos), u * cos - wide * Math.abs(sin)], b = [v * sin + wide * Math.abs(cos), v * cos + wide * Math.abs(sin)];
      out.push({ min: [r2(at[0] + Math.min(a[0], b[0])), r2(rise + y), r2(at[2] + Math.min(a[1], b[1]))], max: [r2(at[0] + Math.max(a[0], b[0])), r2(rise + INTO), r2(at[2] + Math.max(a[1], b[1]))] });
    };
    for (const [from, to, wide, y] of ENDS) { box(from * half, to * half, wide, y); box(-to * half, -from * half, wide, y); }
    const long = 2 * MIDDLE[0] * half, n = Math.max(1, Math.ceil(long * Math.abs(slope) / FLAT)); for (let i = 0; i < n; i++) box(-long / 2 + long * i / n, -long / 2 + long * (i + 1) / n, MIDDLE[1], MIDDLE[2]);
  }
  return out;
}
