// @scry.entry
// id: code.arena-sandbox-climb~ba1f5446
// kind: code
// status: active
// weight: 0.3
// tags: ["topic:arena", "arena", "topic:sandbox", "sandbox", "crouch-tunnel"]
// summary: >
//   The Sandbox's crouch tunnel that climbs, to try what Ice Caverns' two up to the bridges are like: from the floor 6 m up to the orange deck, on the left of its
//   stairs. Its boxes, its slots and the line bots crouch along. Also: sandbox-climb.js, CLIMB, sloped tunnel without ground, bed.
// rationale: >
//   Everything new also goes into the Sandbox (AGENTS.md).
// applies: >
//   moving something by the orange deck's stairs, changing climbing tunnels
// seeded_questions:
//   - "Where is the Sandbox's climbing crouch tunnel?"
// @scry.entry.end
// It rises at 26 degrees. Its floor and roof are smooth (`bed`, public/slots.js) and drawn by public/slope-look.js; the boxes behind them are steps and not drawn.
const X = 26.65, FOOT = 3.6, HEAD = -10, UP = 6, WIDE = 1.2, HIGH = 1.3, FLAT = 0.6, SIDE = 0.25, STEP = 0.68;
const [Z0, Z1] = [FOOT - FLAT, HEAD + FLAT], floor = (z) => UP * Math.max(0, Math.min(1, (Z0 - z) / (Z0 - Z1)));
export const slots = [{ a: [X, 0, Z0], b: [X, UP, Z1], wide: WIDE, high: HIGH, bed: true, ends: [FLAT, FLAT], c: 0xff9a3d }, { a: [X, UP, Z1], b: [X, UP, Z1 - 1.2], wide: WIDE, high: HIGH, bed: true, walls: [[0, FLAT], [0, FLAT]], c: 0xff9a3d }]; // where the slope ends its boxes still lie lower
export const crawl = [[X, 0, FOOT + 1.5], [X, 0, Z0], [X, UP / 2, (Z0 + Z1) / 2], [X, UP, Z1], [X, UP, HEAD - 1.5]];
export function boxes(c) {
  const out = [], put = (x0, x1, y0, y1, z0, z1, more) => out.push({ min: [x0, y0, z0], max: [x1, y1, z1], c, ...more }), half = WIDE / 2, top = (z) => floor(z) + HIGH + 0.9;
  for (let i = 0; i < 3; i++) { const a = FOOT + (HEAD - FOOT) * i / 3, b = FOOT + (HEAD - FOOT) * (i + 1) / 3; for (const s of [-1, 1]) put(...[X + s * half, X + s * (half + SIDE)].sort((p, q) => p - q), 0, top(b), b, a); put(X - half, X + half, i ? Math.max(floor(a) + HIGH, top(a) - 0.1) : HIGH, top(b), a - 0.1, a); } // the walls, higher as it climbs, and the front over each
  for (let z = FOOT; z > HEAD + 0.01; z -= STEP) { const b = z - STEP, y = floor(z) - (b < Z0 ? 0.3 : 0); put(X - half, X + half, floor(b) + HIGH + 0.3, top(b), b, z, { bare: true }); if (y > 0.05) put(X - half, X + half, 0, y, b, z, { bare: true }); }
  put(X - half, X + half, UP + HIGH, top(HEAD), HEAD, HEAD + 0.1);
  return out;
}
