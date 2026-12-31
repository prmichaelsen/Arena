// @scry.entry
// id: code.arena-bot-hold~9d42eba9
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:king-of-the-hill", "king-of-the-hill", "topic:bots", "bots"]
// summary: >
//   How ArenaCraft's bots stay in the King of the Hill circle: whom they fight, what they leave it for, when they turn back at the edge. Also: errand, rival, leaving, mayJump, bots hold the hill, bots just kill each other.
// applies: >
//   changing how bots play an objective, bots leaving the hill, bots chasing frags in a match mode
// seeded_questions:
//   - "How do bots stay in the hill?"
//   - "When does a bot leave the circle for health?"
//   - "bots hold circle king of the hill"
// @scry.entry.end
// How bots hold a circle: King of the Hill. The mode gives them `duty.hold`, the circle (hill-places.js), and think() in sim.js asks here
// what it may leave for, where to go inside and how to fight without leaving it.
import * as S from './public/shared.js';
import { inside } from './mode-hill.js';

const HURT = 45, NEAR = 16, ARM = 9, PASS = 5; // health below which one goes for a health pack, and how many metres off a pack, a gun or a power-up is worth it
const ROUND = 12, CLOSE = 14; // how far outside the circle, and how near to the bot, an enemy still matters
const EDGE = 1.6, SOON = 0.35; // it turns back this many metres before the edge, reckoned with where it will be so many seconds on
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export const holding = (b, duty) => (duty.hold ? inside(b, duty.hold) : null);
// Is an item worth a short trip? Health when it is hurt; a gun close by when it has none, and from inside the circle only with nobody about;
// a jetpack or speed only when it is almost on the way.
export const errand = (b, duty, there, it, armed, foe) => { const d = flat(it.p, b.p); return it.hp ? b.hp < HURT && d < NEAR : it.gun ? !armed && d < ARM && !(there && foe) && S.WEAPONS[it.gun].bots !== false : !there && d < PASS; };
// somewhere else in the circle, not far, so that it keeps moving and stays spread out
export function elsewhere(b, { stand }) {
  let best = stand[0], score = Infinity;
  for (let i = 0; i < 4; i++) { const p = stand[Math.floor(Math.random() * stand.length)], d = Math.abs(flat(p, b.p) - 7); if (d < score) { score = d; best = p; } }
  return best;
}
// How much nearer an enemy counts, for whom to fight: whoever is in the circle comes first. Anyone far from it and far from the bot does not
// count at all, unless they have just hit it. Without that the bots shot each other from afar on the way, and few ever got there.
export function rival(b, e, z) {
  if (inside(e, z)) return 0.5;
  return flat(e.p, z.p) < z.r + ROUND || flat(e.p, b.p) < CLOSE || (b.shoved?.by === e.id && Date.now() - b.shoved.at < 3000) ? 1 : Infinity;
}
// is it about to leave the circle, or would a jump now carry it out?
export const leaving = (b, { p, r }, soon = SOON) => Math.hypot(b.p[0] + b.v[0] * soon - p[0], b.p[2] + b.v[2] * soon - p[2]) > r - EDGE;
export const mayJump = (b, z) => !leaving(b, z, 2 * S.JUMP / S.GRAVITY);
