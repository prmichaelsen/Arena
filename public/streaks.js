// @scry.entry
// id: code.arena-streaks~16b10f8b
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:announcer", "announcer", "topic:rampage", "rampage", "topic:kill-streak", "kill-streak"]
// summary: >
//   Kills in a row in ArenaCraft: at 5, 10, 15 and 20 without dying in between everybody in the match reads and hears "<name> is on a rampage", dominating, unstoppable, godlike. A bot's name is part of a recording; a person's is said by the browser's own voice, followed by a recording of the rest, and where that cannot be the recording of one word ("Rampage") is said. Kills within 3 s of each other are for the player alone: Double kill, Triple kill, up to Deca kill, and Mega kill after that. Also: streaks.js, STREAKS, MULTI, multi-kill, quadra, penta, hexa, septa, rampage, speechSynthesis, streakCaller, killNews, name speech.
// applies: >
//   changing what is said at a kill, changing how many kills a rampage takes, adding a streak or a multi-kill, how a player's name is spoken
// seeded_questions:
//   - "How does ArenaCraft speak a player's name?"
//   - "What sets off Rampage?"
//   - "Which streaks and multi-kills are there?"
//   - "global rampage announcement fallback"
// @scry.entry.end
// The server counts kills in a row (sim.js, `n` in the message `kill`), so that whoever comes in later hears of a streak too. To change a number or a word: here, and a
// recording of `alone`, of the rest of the sentence and of each bot's whole sentence (tools/tts.sh; test-announcer.js names what is missing). Nothing is said after the last one.
export const STREAKS = { 5: { is: 'is on a rampage', alone: 'Rampage' }, 10: { is: 'is dominating', alone: 'Dominating' }, 15: { is: 'is unstoppable', alone: 'Unstoppable' }, 20: { is: 'is godlike', alone: 'Godlike' } };
export const streakLine = (name, n) => `${name} ${STREAKS[n].is}`;
// Kills within QUICK ms of the one before: two, three and so on up to ten; every one after that is a mega kill.
export const QUICK = 3000, MULTI = ['Double kill', 'Triple kill', 'Quadra kill', 'Penta kill', 'Hexa kill', 'Septa kill', 'Octa kill', 'Nona kill', 'Deca kill'], MORE = 'Mega kill';
export const multiKill = (chain) => (chain < 2 ? null : MULTI[chain - 2] ?? MORE);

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
  return { hush, call({ name, n }) {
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
