// @scry.entry
// id: code.arena-outbreak-countdown~24d9811f
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:outbreak", "outbreak", "topic:announcer", "announcer", "topic:countdown", "countdown"]
// summary: >
//   The announcer's countdown in ArenaCraft's Outbreak: with ten seconds left in a round and a survivor alive, "Ten" to "One" in time with the clock on the
//   screen, then "Survivors win this round", and "Next round" as the next one starts. Says which lines give way to a number and which do not. Also: outbreak-countdown.js, countdown, TALLY_LINES, last ten seconds, spoken clock, round end, survivors win.
// applies: >
//   changing what is said at the end of an Outbreak round, adding an announcer line that could fall into the countdown, a spoken countdown for another mode
// seeded_questions:
//   - "Where is Outbreak's spoken countdown?"
//   - "Why is Double kill not spoken in the last ten seconds of an Outbreak round?"
//   - "outbreak countdown survivors win this round"
// @scry.entry.end
// Recorded in assets/voice/, cut so that every number begins at once and is over within its second. Fetched with the counts of survivors, only when Outbreak is played.
export const NUMBERS = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
export const WON = 'Survivors win this round', NEXT = 'Next round';
export const TALLY_LINES = [...NUMBERS, WON, NEXT];

// `say` cuts off what is being said, `next` is a lastWord() (outbreak-voice.js), `busy()` is the ms until whoever is speaking is done, `hush()` ends it.
// `plays()`: whether I am a survivor or infected; whoever only watches hears nothing, as with Outbreak's other lines.
export function countdown({ say, next, busy, hush, plays }) {
  let last = 0, on = false, number = false, turned = false, won = false; // number: the last line from here was one of the ten; turned: "Infected" is being said to me
  const over = () => { on = false; if (number && busy() > 0) hush(); number = false; };
  return {
    counting: () => on, // no other line is spoken meanwhile: each would be cut off by the next number
    // gm: how Outbreak stands, from every snapshot, or null when it is not being played. The second is the one that clockText() shows.
    clock(gm) {
      const n = gm?.round ? Math.ceil(gm.round / 1000) : 0, was = last; last = n; if (busy() <= 0) turned = false;
      if (n < 1 || n > NUMBERS.length || !gm.well || !plays()) { if (on) over(); return; }
      if (!on) { on = true; next.clear(); }
      if (was <= n) return; // the same second, or I have come in during it
      if (turned) return; // that is said to the end
      number = true; say(NUMBERS[n - 1]);
    },
    // m: the server's message, after tellOutbreak() has had it
    news(m, me) {
      if (m.what === 'turned') { if (m.who === me) { turned = true; number = false; } return; }
      if (m.what === 'end') { over(); won = !!m.left; if (won && plays()) { if (turned && busy() > 0) next.say(WON); else say(WON); } turned = false; return; }
      if (won && m.n > 1 && plays()) next.say(NEXT); // the first round belongs to a new match, which has lines of its own
      won = false;
    },
  };
}
