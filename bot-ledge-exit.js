// @scry.entry
// id: code.arena-bot-ledge-exit~d1fce385
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:bots", "bots", "ice-level", "crow's nest", "ledge", "topic:movement", "movement"]
// summary: >
//   How ArenaCraft's bots get off a ledge that no way leads to or from, such as the two crow's nests over Ice Caverns' cavern: as soon as one stands there it jumps to
//   the place the level gives, and only once it has tried that jump out and come down there. Also: bot-ledge-exit.js, offLedge, exits, level format, stuck on a ledge,
//   north nest, south nest, leap off, hops line alone fails, a.hop.
// rationale: >
//   A bot there had no route to anywhere, so it stood there for good or jumped at random and died.
// applies: >
//   adding a ledge that is reached by a leap, a bot that stays on a ledge or dies jumping off one, moving a crow's nest or a bridge in the cavern
// seeded_questions:
//   - "How do bots get off a crow's nest ledge?"
//   - "What are a level's exits?"
//   - "bot stuck on ledge arena"
// @scry.entry.end
// A level's `exits`: [{ min: [x, z], max: [x, z], y, to: [x, y, z] }, ...]: a ledge's floor, and where to jump to from it. test-bridge-bots.js tries each.
// A line in `hops` does not do for these: it says when to jump, but in the air a bot steers back to its last safe footing unless a.hop says where it is going.
import * as S from './public/shared.js';
import { mindTheGap } from './bot-edges.js';

const DT = 1 / 60, NEAR = 3.5; // m from where it was sent: the bridges are 10 m wide and more
const over = (x, p) => p[0] > x.min[0] && p[0] < x.max[0] && p[2] > x.min[1] && p[2] < x.max[1] && Math.abs(p[1] - x.y) < 0.6;
// Would b, jumping now, come down at `to`? It steers in the air as it will in the game.
export function reaches(b, to) {
  const e = { p: [...b.p], v: [...b.v], ground: true, unaided: true, swift: b.swift, slowed: b.slowed, float: b.float && { ...b.float }, ai: { hop: to, safe: [...b.p] } };
  S.move(e, { f: 0, s: 0, jump: true, yaw: 0 }, DT);
  for (let i = 0; i < 240 && !e.ground && e.p[1] > to[1] - 2; i++) { const input = { f: 0, s: 0, jump: false, yaw: 0 }; mindTheGap(e, input); S.move(e, input, DT); }
  return e.ground && Math.abs(e.p[1] - to[1]) < 0.5 && Math.hypot(e.p[0] - to[0], e.p[2] - to[2]) < NEAR;
}
// What b does if it stands on such a ledge, in place of `input`. It goes on looking and shooting where it did.
export function offLedge(exits, b, input, now) {
  const a = b.ai, x = b.ground && exits?.find((x) => over(x, b.p)); if (!x) return;
  const dx = x.to[0] - b.p[0], dz = x.to[2] - b.p[2], l = Math.hypot(dx, dz) || 1, s = Math.sin(input.yaw), c = Math.cos(input.yaw);
  input.f = (-s * dx - c * dz) / l; input.s = (c * dx - s * dz) / l; input.jump = false; a.lip = false;
  if (!b.jet && now < (a.tries ?? 0)) return; a.tries = now + 100;
  if (b.jet || reaches(b, x.to)) { input.jump = true; a.hop = [...x.to]; a.path = null; a.goalEnd = a.next = 0; } // and then it thinks of somewhere to go from there
}
