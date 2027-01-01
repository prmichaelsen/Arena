// @scry.entry
// id: code.arena-room-codes~0ed0ced4
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:private-rooms", "private-rooms", "topic:room-codes", "room-codes"]
// summary: >
//   Picks the 4-letter code of a new private room in ArenaCraft. 24 letters, without I and O, which are easily taken for 1 and 0:
//   331,776 codes. Never one that an open room has, nor one of the last 10,000 handed out. Used by server.js for /room. Also:
//   short code, LETTERS, CODES, roomCodes, collision, private room link, code length, guessing a code.
// rationale: >
//   Two people who each make a private room must not end up in the same one.
// applies: >
//   changing how long a private room's code is or which letters it has, changing how a room is made
// seeded_questions:
//   - "How many private room codes are there in Arena?"
//   - "Can a new private room get a code that is in use?"
//   - "room code letters without I and O"
// @scry.entry.end
//
// server.js loads this once: a change here only counts after the server has been started again.
import { randomInt } from 'node:crypto';

export const LETTERS = 'abcdefghjklmnpqrstuvwxyz', LENGTH = 4, CODES = LETTERS.length ** LENGTH; // shown in capitals, taken in either
const any = () => Array.from({ length: LENGTH }, () => LETTERS[randomInt(LETTERS.length)]).join('');

// Gives a function that returns a new code each time. `taken(code)` says whether a room has it. A code is handed out before its
// room is there, and its link may be opened late, so the last ones handed out are not given to anybody else either.
export function roomCodes(taken, { remember = 10000, pick = any } = {}) {
  const given = new Set();
  return () => {
    let code; do code = pick(); while (given.has(code) || taken(code));
    given.add(code);
    if (given.size > remember) given.delete(given.values().next().value); // the oldest
    return code;
  };
}
