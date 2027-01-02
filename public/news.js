// @scry.entry
// id: code.arena-event-news~af45eda8
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:announcer", "announcer", "topic:advance", "advance"]
// summary: >
//   What ArenaCraft's page writes and says when you die, and in Advance, Relic and Titan: each event gives { big, sub, ms, note, line }, so that the text and the announcer's line stand side by side. The Bomb's are in bomb.js, the flag's in flag.js, Outbreak's in outbreak-voice.js, kills in streaks.js. Also: news.js, deathNews, advanceNews, relicNews, titanNews, FATES, ADVANCE_LINES, RELIC_LINES, Territory captured and Territory lost in Advance (on to B, fall back to C; Territories itself is in territory-voice.js), lost in space, caught by the bomb, end of a half, Your team took two of three.
// applies: >
//   changing the text of an event in a match mode, adding an event that the announcer says
// seeded_questions:
//   - "What does the announcer say in Advance, Relic and Titan?"
//   - "advance relic titan death texts and lines"
// @scry.entry.end
// `big`: large in the middle of the screen; `sub`: smaller, under it; `note`: in the kill feed; `line`: what the announcer says, recorded in assets/voice/ and listed in announcer.js.
import { SUNK } from './death-bog.js';
import { COLD } from './storm.js';
import { CAPTURED, LOST } from './territory-voice.js';
import { LETTERS } from './modes.js';

// How I died. What only the level or I did is said; who got me is only written, as a recording cannot say the name.
const SPACE = 'Lost in space', FROZE = 'You froze in the blizzard', SANK = 'You sank in the death bog', OWN = 'You blew yourself up', BOMBED = 'Caught by the bomb';
export const FATES = [SPACE, FROZE, SANK, OWN, BOMBED];
export function deathNews({ w, by }, { me, name }) {
  const own = by === me, line = w === 'VOID' ? SPACE : w === COLD ? FROZE : w === SUNK ? SANK : w === 'BOMB' ? BOMBED : own ? OWN : null;
  return { big: w === 'VOID' && !own ? `${name(by)} knocked you into space` : line ?? `Fragged by ${name(by)}`, ms: 1700, line };
}

// Advance. `side`: my team, or undefined for someone who watches and hears nothing of the sides.
const SWAP = 'The teams swap', start = (ours) => (ours ? 'You attack: take A' : 'You defend A'), had = (ours) => (ours ? CAPTURED : LOST), taken = (on, ours, of = 3) => (on >= of - 1 ? had(ours) : `${had(ours)}: ${ours ? 'on to' : 'fall back to'} ${LETTERS[on + 1]}`);
const N = ['none', 'one', 'two', 'three', 'four', 'five', 'six'], HOW = ['none of three', 'one of three', 'two of three', 'all three'], took = (on, who, of = 3) => `${who} took ${on >= of ? `all ${N[of]}` : `${N[on]} of ${N[of]}`}`, OURS = 'Your team', THEIRS = 'The other team';
export const half = start; // what a team is to do as its half begins
export const ADVANCE_LINES = [start(true), start(false), taken(0, true), taken(0, false), taken(1, true), taken(1, false), taken(2, true), taken(2, false), ...HOW.flatMap((_, on) => [took(on, OURS), took(on, THEIRS)])];
// `of`: how many circles the level has. Recorded are the texts for three; of the others D, E and F are said without the letter, and "took four of six" is only written.
const recorded = (text) => (ADVANCE_LINES.includes(text) ? text : undefined);
export function advanceNews(m, { side, teams }) {
  const ours = side === m.attack, both = (text, ms) => ({ big: text, ms, line: text });
  if (m.what === 'half') return side === undefined ? {} : both(start(ours), 2600);
  if (m.what === 'taken') { if (side === undefined) return { big: `${LETTERS[m.on]} is taken`, ms: 2600 }; const big = taken(m.on, ours, m.of); return { big, ms: 2600, line: recorded(big) ?? had(ours) }; }
  const end = took(m.on, side === undefined ? teams[m.attack].name : ours ? OURS : THEIRS, m.of); // the half is over
  return { big: end, sub: `${m.on >= (m.of ?? 3) && side !== undefined ? `${had(ours)}  ·  ` : ''}${SWAP}`, ms: 4000, ...(side === undefined ? {} : { line: recorded(end) }) }; // with all of them it comes in the same moment as the last circle, and covers that text
}

// Who has the relic, or is the Titan, changes with every other kill and is marked in the world: to the others that is a line in the feed, and only the one it happens to hears it.
const HAVE = 'You have the relic', BACK = 'The relic is back somewhere else';
export const RELIC_LINES = [HAVE, BACK], TITAN = 'You are the Titan';
export function relicNews({ what, by }, { me, name }) {
  if (what === 'take') return by === me ? { big: HAVE, ms: 2000, line: HAVE } : { note: `${name(by)} has the relic` };
  return what === 'drop' ? { note: `${name(by)} dropped the relic` } : { note: BACK, line: BACK };
}
export const titanNews = ({ by }, { me, name }) => (by === me ? { big: TITAN, ms: 2600, line: TITAN } : { note: `${name(by)} is the Titan` });
