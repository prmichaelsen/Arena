// @scry.entry
// id: code.arena-round-break-page~1c6cbfe2
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arenacraft", "arenacraft", "topic:round-break", "round-break", "topic:countdown", "countdown", "topic:announcer", "announcer", "topic:hud", "hud"]
// summary: >
//   What ArenaCraft's page shows and the announcer says before the next round of Bomb, Outbreak and Advance: "Next round", then 3, 2, 1 and "Go" in time with
//   the server, with what you are to do in that round written under the numbers and said after "Go". How a round ended is told by each mode: bomb.js, news.js,
//   outbreak-voice.js. Also: public/round-break.js, roundBreak, roleOf, BREAK_LINES, three two one, gm.go, Round won, Round lost.
// applies: >
//   changing the countdown before a round, adding a match mode that is played in rounds, an announcer line that falls into the countdown
// seeded_questions:
//   - "Where is the 3, 2, 1 before the next round?"
//   - "What is said when a new round begins in ArenaCraft?"
//   - "round countdown three two one go page"
// @scry.entry.end
// When the next round begins is in every snapshot as gm.go, from the respawn on (../round-break.js).
import { START as BOMB, MINE } from './bomb.js';
import { half } from './news.js';
import { NUMBERS } from './outbreak-countdown.js';
import { START as OUTBREAK } from './outbreak-voice.js';

const NEXT = 'Next round', GO = 'Go', FROM = 3;
export const BREAK_LINES = [NEXT, ...NUMBERS.slice(0, FROM), GO];

// What I am to do in the round that `gm` tells of; undefined for someone who watches. All of it is recorded, for the start of a match.
// `me`: my id, as whoever stands where the bomb lies has it at "Go".
export function roleOf(mode, gm, side, me) {
  if (side === undefined) return undefined;
  return mode === 'outbreak' ? OUTBREAK[side] : mode === 'bomb' ? (me && gm.marks?.some((m) => m.k === 'bomb' && m.by === me) ? MINE : BOMB[+(side !== gm.attack)]) : mode === 'advance' ? half(side === gm.attack) : undefined;
}

// `say` cuts off what is being said, `next` is a lastWord() (outbreak-voice.js), `turn` says a line after those before it; role(gm): roleOf() for me.
export function roundBreak({ big, say, next, turn, role }) {
  let was = 0; // the second before this one, 0 for no countdown
  return {
    counting: () => was > 0, // no other line is spoken meanwhile
    clock(gm) { // from every snapshot; null when the match is over
      const n = gm?.go ? Math.ceil(gm.go / 1000) : 0, before = was; was = n; if (n === before) return;
      if (n > FROM) { if (!before) { big(NEXT, 2000); next.say(NEXT); } return; }
      if (n) { next.clear(); big(`${n}`, 1100, 'count', role(gm)); say(NUMBERS[n - 1]); return; }
      if (!gm?.round) return;
      const mine = role(gm); big(GO, 1600, 'count', mine); say(GO); if (mine) turn(mine);
    },
  };
}
