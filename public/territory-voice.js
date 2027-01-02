// @scry.entry
// id: code.arena-territory-voice~f0558bea
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:territories", "territories", "topic:advance", "advance", "topic:announcer", "announcer"]
// summary: >
//   What ArenaCraft's page writes and the announcer says when a circle changes hands in Territories: "Territory captured" to the team that takes it, "Territory lost" to the team that held it, and nothing to a team that only sees the enemy take one that was nobody's. When several change hands at once each of the two is told once. Advance has the same words in news.js. Also: territory-voice.js, territoryLine, territoryCaller, APART, CAPTURED, LOST, zone captured, zone lost, capture point announcer, pile-up of lines.
// applies: >
//   changing what is said when a circle is taken, adding a mode with circles that teams take
// seeded_questions:
//   - "Who hears Territory captured and who hears Territory lost?"
//   - "What is said when several circles change hands at once?"
//   - "territories announcer lines"
// @scry.entry.end
// Recorded in assets/voice/, fetched when Territories or Advance is played (MODE_LINES in announcer.js).
export const CAPTURED = 'Territory captured', LOST = 'Territory lost';
// m: the server's message { team, from }: who has the circle now, and who had it, -1 for nobody. `side`: my team, or undefined for someone who watches.
export const territoryLine = ({ team, from }, side) => (side === undefined ? null : team === side ? CAPTURED : from === side ? LOST : null);

// Tells one line at a time, at least APART ms after the one before. One that was told less than that ago, or still waits, is not told again.
// `tell({ big, ms, line })` writes and says it; `after(f, ms)` is a timer.
export const APART = 2000; // a little longer than either recording
export function territoryCaller({ tell, after, now = () => performance.now() }) {
  const told = {}; let last = -Infinity, wait = null; // there are two lines, so no more than one ever waits
  const go = (line) => { wait = null; told[line] = last = now(); tell({ big: line, ms: 2200, line }); };
  return (line) => {
    if (!line || line === wait || now() - (told[line] ?? -Infinity) < APART) return;
    const left = last + APART - now(); if (left <= 0) go(line); else { wait = line; after(() => go(line), left); }
  };
}
