// @scry.entry
// id: code.arena-creature-give-up~f89bade0
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "firefight", "creature-ai", "hunter", "unreachable"]
// summary: >
//   When one of ArenaCraft's creatures lets go of somebody it cannot get to: after three ways in a row that did not lead to him it leaves him be for 10 s, and then
//   asks for a way once every 10 s without going there. Somebody in the air or in a vehicle is given up only after 10 s of that. It goes for somebody else meanwhile,
//   and in a firefight feeds the vein when there is nobody (creature-mind.js, mode-firefight.js). Also: creature-give-up.js, tried, leaves, TRIES, LEAVE, unreachable
//   person, ledge, crow's nest, wave that does not end, hold up a wave, stalled match.
// rationale: >
//   One person who rests on a ledge could hold a firefight open for ever: the last hunter of the wave stood below and nothing else went on.
// applies: >
//   changing whom a creature hunts, finding out why one turns away from somebody, a firefight wave that does not end
// seeded_questions:
//   - "What does a creature in ArenaCraft do about somebody it cannot get to?"
//   - "How long does a creature leave somebody on a ledge alone?"
//   - "creature gives up unreachable player firefight"
// @scry.entry.end
// It is kept in the creature's notes, p.ai, as plain data:
//   lost: { id: { n: ways in a row that did not lead to him, since: when the first of them was, last: when the last was } }
//   left: { id: until when he is left alone }
export const TRIES = 3, LEAVE = 10000; // ways, and ms

export const aloft = (q) => q.ground === false || !!q.car; // for a moment he is somewhere else than where he can be got to

// A way to q was worked out, and was whole or not. Returns whether he is given up with that
export function tried(a, q, whole, now) {
  if (whole) { delete a.lost?.[q.id]; return false; }
  let l = a.lost?.[q.id]; if (!l || now - l.last > LEAVE) l = (a.lost ??= {})[q.id] = { n: 0, since: now };
  l.last = now; if (!aloft(q)) l.n++; if (l.n < TRIES && now - l.since < LEAVE) return false;
  delete a.lost[q.id]; leave(a, q, now); return true;
}
export const leave = (a, q, now) => { (a.left ??= {})[q.id] = now + LEAVE; };
export const left = (a, q) => a.left?.[q.id] !== undefined;
export const due = (a, q, now) => now >= a.left[q.id] && !aloft(q); // time to ask for a way to him again
export const again = (a, q) => { if (a.left) delete a.left[q.id]; if (a.lost) delete a.lost[q.id]; };
