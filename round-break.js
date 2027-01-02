// @scry.entry
// id: code.arena-round-break~879794d5
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arenacraft", "arenacraft", "topic:match-modes", "match-modes", "topic:round-break", "round-break", "topic:countdown", "countdown"]
// summary: >
//   The break between two rounds on ArenaCraft's server, the same for Bomb, Outbreak and Advance: 4 s in which everybody runs on and hears how the round
//   ended, then everybody is put at a start, and 4.5 s later the next round begins. Nobody is frozen, and nothing counts until then. Also: round-break.js,
//   REST, RESULT, COUNT, breaks(), between, m.rest, m.set, gm.go, harm is 0, respawn between rounds, next round, half time, 3 2 1 Go.
// rationale: >
//   One file holds the timings, so that every mode with rounds has the same break.
// applies: >
//   changing how long the break between rounds is, adding a match mode that is played in rounds, something that hurts or scores between rounds
// seeded_questions:
//   - "How long is the break between two rounds in ArenaCraft?"
//   - "How does a new match mode get a break between its rounds?"
//   - "arenacraft round break countdown server"
// @scry.entry.end
// What the page shows and says of it is in public/round-break.js.
export const RESULT = 4000, COUNT = 4500, REST = RESULT + COUNT; // ms: the result; from the respawn to the start, of which the last three seconds are counted; both

// `m`: the mode's state. m.rest: when the next round begins, 0 in a round; m.set: everybody is at a start for it.
// ready(at): puts everything in place for the round that begins at `at`, and everybody at a start. stop(): takes what flies out of the air.
export function breaks(m, { ready, stop }) {
  return {
    begin(now) { m.rest = now + REST; m.set = false; stop(); },
    on: () => !!m.rest,
    tick(now) { // whether there is a break
      if (!m.rest) return false;
      // a match whose time is up before the next round would begin stays with the result of this one
      if (!m.set && now >= m.rest - COUNT && !(m.rest >= m.ends)) { m.set = true; stop(); ready(m.rest); }
      if (m.set && now >= m.rest) { m.rest = 0; m.set = false; stop(); } // a shot fired before the start does not count either
      return !!m.rest;
    },
    harm: (p, amount) => (m.rest ? 0 : amount),
    go: (now) => (m.rest && m.set ? Math.max(1, m.rest - now) : undefined), // for the page: ms until it begins
  };
}
