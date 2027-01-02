// @scry.entry
// id: code.arena-streaks~16b10f8b
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:announcer", "announcer", "topic:rampage", "rampage", "topic:kill-streak", "kill-streak"]
// summary: >
//   Kills in a row in ArenaCraft: at 5, 10, 15 and 20 without dying in between everybody in the match reads and hears "<name> is on a rampage", dominating, unstoppable, godlike. A bot's name is part of a recording; a person's is said by the browser's own voice, followed by a recording of the rest, and where that cannot be the recording of one word ("Rampage") is said. Kills that each come within 5 s of the one before, with any gun, are for the player alone: Double kill, Triple kill, Quadra kill and so on in Latin, without a last one: Deca, Undeca, Viginti, Viginti-quadra, Centi kill. Past twenty a name is said in pieces, each a recording of its own. Also: streaks.js, STREAKS, QUICK, chained, multi-kill window, 5 seconds between kills, sniper triple kill, MULTI, COUNTS, multiKill, pieces, multi-kill, quadra, penta, hexa, septa, undeca, viginti, Latin numerals, count up indefinitely, no mega kill, rampage, speechSynthesis, streakCaller, killNews, name speech.
// applies: >
//   changing what is said at a kill, changing how many kills a rampage takes, adding a streak or a multi-kill, changing how quickly kills must follow each other, how a player's name is spoken
// seeded_questions:
//   - "How does ArenaCraft speak a player's name?"
//   - "What sets off Rampage?"
//   - "Which streaks and multi-kills are there?"
//   - "How many seconds may lie between two kills of a double or triple kill?"
//   - "What is a chain of more than ten quick kills called?"
//   - "global rampage announcement fallback"
// @scry.entry.end
// The server counts kills in a row (sim.js, `n` in the message `kill`), so that whoever comes in later hears of a streak too. To change a number or a word: here, and a
// recording of `alone`, of the rest of the sentence and of each bot's whole sentence (tools/tts.sh; test-announcer.js names what is missing). Nothing is said after the last one.
export const STREAKS = { 5: { is: 'is on a rampage', alone: 'Rampage' }, 10: { is: 'is dominating', alone: 'Dominating' }, 15: { is: 'is unstoppable', alone: 'Unstoppable' }, 20: { is: 'is godlike', alone: 'Godlike' } };
export const streakLine = (name, n) => `${name} ${STREAKS[n].is}`;
// Kills within QUICK ms of the one before are counted in Latin for as long as it goes on ("just keep counting up indefinitely", the originator, 2027-01-02): 24 is Viginti-quadra,
// 124 Centi-viginti-quadra, 2000 Milli-milli, as the Romans wrote MM.
// The sniper rifle needs 3 s between two shots, so the 3 s this was before gave it no triple kill (the originator, 2027-01-02).
export const QUICK = 5000;
export const chained = (chain, ms) => (ms < QUICK ? chain + 1 : 1); // how long the chain is with a kill `ms` after the last one
const ONES = ['Un', 'Duo', 'Tre', 'Quadra', 'Penta', 'Hexa', 'Septa', 'Octa', 'Nona', 'Deca', 'Undeca', 'Duodeca', 'Tredeca', 'Quadradeca', 'Pentadeca', 'Hexadeca', 'Septadeca', 'Octadeca', 'Nonadeca'];
const TENS = ['Viginti', 'Triginta', 'Quadraginta', 'Quinquaginta', 'Sexaginta', 'Septuaginta', 'Octoginta', 'Nonaginta'], HUNDREDS = ['Centi', 'Ducenti', 'Trecenti', 'Quadringenti', 'Quingenti', 'Sescenti', 'Septingenti', 'Octingenti', 'Nongenti'];
const latin = (n) => { const r = n % 100; return [...Array(Math.floor(n / 1000)).fill('Milli'), HUNDREDS[Math.floor(n / 100) % 10 - 1], TENS[Math.floor(r / 10) - 2], ONES[(r < 20 ? r : r % 10) - 1]].filter(Boolean); };
export const multiKill = (chain) => (chain < 2 ? null : chain < 4 ? ['Double kill', 'Triple kill'][chain - 2] : `${latin(chain).map((w, i) => (i ? w.toLowerCase() : w)).join('-')} kill`);
// The recordings such a name is said with: "Viginti", "Quadra kill".
export const pieces = (line) => line.split('-').map((w) => w[0].toUpperCase() + w.slice(1));
export const MULTI = [2, 3, 4, 5, 6, 7, 8, 9, 10].map(multiKill), BEFORE = ['Milli', ...HUNDREDS, ...TENS]; // BEFORE: recorded without "kill" too, and without silence at the end
export const COUNTS = [...[...ONES, ...BEFORE].map((w) => `${w} kill`).filter((l) => !MULTI.includes(l)), ...BEFORE]; // what a chain past ten needs; fetched when one is under way

// What a kill of my own writes large, and what is said: { text, ms, line }, or null for a kill that makes a streak and nothing else: that is told to everybody, me among them.
// An ordinary kill and a headshot are only written. `n`: kills in a row without dying; `chain`: how many quick ones; `first`: of the match.
export function killNews({ n, chain, first, head, who }) {
  const line = multiKill(chain) ?? (first ? 'First blood' : null);
  if (line) return { text: line, line };
  return STREAKS[n] ? null : { text: `${head ? 'Headshot! ' : ''}You fragged ${who}`, ms: 1500 };
}

// A name as the browser's voice is to read it, or null for one that it would read badly: no letter or digit, a long number, or letters an English voice has no sound for.
export function readable(name) {
  const words = String(name).replace(/[_.!?\s-]+/g, ' ').trim();
  return /[\p{L}\p{N}]/u.test(words) && !/\p{N}{5}/u.test(words) && /^[\p{Script=Latin}0-9 ]+$/u.test(words) ? words : null;
}
// An English voice that is on the player's own machine. One from the network would send the name to somebody else, and come late.
export const voiceFor = (voices) => { const own = [...voices].filter((v) => v.localService && /^en\b/i.test(v.lang)); return own.find((v) => v.default) ?? own[0] ?? null; };

// Says "<name> is on a rampage", or whatever `n` kills in a row are called. `say` plays a recording and cuts off what is being said; `hold(ms)` does that too, and keeps others from speaking for so long.
const BEGIN = 1000, LONGEST = 3000; // ms: to begin a name, and to say it
export function streakCaller({ has, say, hold, sound, after, speech, Words }) {
  let now_ = null; // the name being said. Also keeps Chrome from forgetting it half way
  try { speech?.getVoices(); } catch { /* asked early, as some browsers only then begin to look for them */ }
  const hush = () => { const u = now_; now_ = null; if (u) try { speech.cancel(); } catch { /* it was not speaking */ } };
  // `text` in the browser's own voice, where nothing is recorded; `instead`: the recording for a browser without one
  function tell(text, instead) {
    try {
      const v = speech && Words && voiceFor(speech.getVoices()), s = sound(); if (!s) return; if (!v) { if (instead) say(instead); return; }
      const u = new Words(text), done = () => { if (now_ === u) hold(0); }; Object.assign(u, { voice: v, lang: v.lang, volume: s.volume ?? 1, rate: 1.05, pitch: 0.8, onend: done, onerror: done }); hold(LONGEST); now_ = u; speech.speak(u);
    } catch (e) { console.warn('a line was not said', e); now_ = null; }
  }
  return { hush, tell, call({ name, n }) {
    const { is, alone } = STREAKS[n], whole = streakLine(name, n), plain = () => say(alone);
    if (has(whole)) return say(whole);
    try {
      const words = readable(name), v = speech && Words && voiceFor(speech.getVoices()), s = sound();
      if (!words || !v || !s || !has(is)) return plain();
      const u = new Words(words), mine = () => now_ === u; let begun = false;
      Object.assign(u, { voice: v, lang: v.lang, volume: s.volume ?? 1, rate: 1.05, pitch: 0.8 });
      const tail = () => { if (!mine()) return; hush(); if (begun) say(is); else plain(); };
      u.onstart = () => { if (mine()) { begun = true; after(tail, LONGEST); } }; u.onend = tail; u.onerror = () => { if (mine()) { begun = false; tail(); } };
      hold(BEGIN + LONGEST); now_ = u; speech.speak(u); after(() => { if (!begun) tail(); }, BEGIN);
    } catch (e) { console.warn('a name was not said', e); now_ = null; plain(); }
  } };
}
