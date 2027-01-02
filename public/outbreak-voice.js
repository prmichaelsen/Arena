// @scry.entry
// id: code.arena-outbreak-voice~6d6253a3
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:outbreak", "outbreak", "topic:announcer", "announcer"]
// summary: >
//   What ArenaCraft's page shows and says when something happens in Outbreak: the announcer says "Infected" to whoever turns and to the others how many survivors are left ("Two survivors remaining"), and "You start infected" or "Survive" at the start of a match. At its later rounds round-break.js does that. At the end of a round it writes who has won it. Also: endOf, Round won, Round lost, survivors remaining, countLine, lastWord, count of survivors, outbreak-voice.js, tellOutbreak, OUTBREAK_LINES, infected announcer line, zombie voice.
// applies: >
//   changing what the announcer says in Outbreak, adding a line to Outbreak
// seeded_questions:
//   - "Who hears the announcer say Infected?"
//   - "From how many survivors on does the announcer count?"
//   - "outbreak announcer lines"
// @scry.entry.end
// Recorded in assets/voice/. The first three are in LINES in announcer.js; the counts are fetched only when Outbreak is played.
export const INFECTED = 'Infected', ALL = 'Everyone is infected', WON = 'Survivors win this round', START = { sick: 'You start infected', well: 'Survive' };
export const OUTBREAK_LINES = [INFECTED, START.sick, START.well, ALL];
// Ten at most: with more than that left the end is far off and people turn faster than a line is said. The status line always has the number.
export const COUNT_LINES = ['One survivor remaining', ...['Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'].map((n) => `${n} survivors remaining`)];
export const countLine = (left) => COUNT_LINES[left - 1] ?? null; // none for nobody left: that ends the round, which has its own text

// Under the large text at the end of a round: what that is for me. When all are infected everybody is on the side that has won.
export const endOf = (left, side) => (!left ? 'The infected win this round' : `${side ? `${side === 'well' ? 'Round won' : 'Round lost'}  ·  ` : ''}${left} survived`);

// Says a line once the one being said is over. A newer line takes the place of one that still waits, as an old count is wrong. `busy()`: ms until whoever is speaking is done.
export function lastWord({ busy, say, after }) {
  let line = null, waits = false;
  const go = () => { waits = false; if (!line) return; const ms = busy(); if (ms > 0) { waits = true; after(go, ms + 80); } else { const l = line; line = null; say(l); } };
  return { say(l) { line = l; if (!waits) go(); }, clear() { line = null; } };
}

// m: the server's message. `side()`: mine, 'sick' or 'well', or undefined for someone who watches. `say` cuts off what is being said, `next` is a lastWord();
// `after(f, ms)` is a timer. `counting()`: whether the last ten seconds are being counted down (outbreak-countdown.js), when no count of survivors is said. The large "You are infected" is not from here: it comes with the change of colour, in who() in game.js.
export function tellOutbreak(m, { me, side, name, note, big, say, next, after, counting = () => false }) {
  if (m.what === 'turned') {
    if (m.who === me) { next.clear(); say(INFECTED); return; } // only that; the count is in the status line
    note(m.by === undefined ? `${name(m.who)} is infected` : `${name(m.by)} infected ${name(m.who)}`); // nobody did it when the last of the infected has left and someone is chosen by lot
    const count = countLine(m.left); if (count && side() && !counting()) next.say(count); else next.clear();
  } else if (m.what === 'end') { next.clear(); big(m.left ? WON : ALL, 4000, false, endOf(m.left, side())); if (!m.left && side()) next.say(ALL); } // "Survivors win this round" is said in outbreak-countdown.js
  else if (m.n === 1) after(() => { const mine = side(); big(START[mine] ?? START.well, 2600); if (START[mine]) next.say(START[mine]); }, 700); // at a match's start the level's name is being said
}
