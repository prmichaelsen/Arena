// @scry.entry
// id: code.arena-bot-leaves~e4bdcd62
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:bots", "bots", "topic:mirewood", "mirewood", "leaf-landing", "leaf-assist"]
// summary: >
//   ArenaCraft's bots on Mirewood's leaves, in a room with Leaf Landing on: they land on a bunch as people do, Land Assist included, go on as they do on any floor for
//   STAY (3 s), and then run over the nearest edge and fall past the bunches below. Their paths know nothing of leaves, so they never climb a tree on purpose.
//   Also: bot-leaves.js, leafward(), getting down, bot stuck in a tree, input.leaves.
// rationale: >
//   Without this a bot whose way goes on beside or under a treetop stays in it: one ran about there for 19 seconds, and snipers made a perch of it.
// applies: >
//   changing what bots do on leaves, a bot that stands in a tree, changing Leaf Landing
// seeded_questions:
//   - "Do bots land on Mirewood's leaves?"
//   - "How do bots get down from a leaf bunch?"
// @scry.entry.end
// The trial runs of a bot (bot-jet.js, bot-dash.js, the braking in sim.js) go without leaves: none counts on them.
import * as S from './public/shared.js';

const STAY = 3000, GIVE_UP = 3000; // ms on leaves before it gets down, and after that before it drops through, as with a trunk in the way
// The way to the nearest edge with nothing in front of it, as an angle
function out(p) {
  for (let r = 0.4; r < 5; r += 0.4) for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, at = [p[0] - Math.sin(a) * r, p[1] + S.STEP, p[2] - Math.cos(a) * r]; if (!S.onLeaves([at[0], p[1], at[2]], S.STEP) && !S.blocked(at) && !S.blocked([(p[0] + at[0]) / 2, at[1], (p[2] + at[2]) / 2])) return a; }
  return null;
}
// What the bot b does, given what it wants to do.
export function leafward(b, input, now) {
  if (!S.leafLanding) return input;
  const on = b.ground && S.onLeaves(b.p), a = b.ai; if (!on && b.ground) a.tree = null; else if (on) a.tree ??= { since: now };
  const t = a.tree, late = t ? now - t.since - STAY : -1; if (late < 0) return { ...input, leaves: true };
  if (!on || late > GIVE_UP) return { ...input, leaves: false }; // on the way down: past those below
  t.way ??= out(b.p); if (t.way === null) return { ...input, leaves: false };
  const turn = t.way - b.yaw; return { ...input, f: Math.cos(turn), s: -Math.sin(turn), jump: false, leaves: true }; // it still looks and shoots where it did
}
