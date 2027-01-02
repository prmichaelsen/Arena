// @scry.entry
// id: code.arena-announcer~25fe4b05
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:announcer", "announcer", "topic:voice", "voice"]
// summary: >
//   ArenaCraft's announcer on the page: the list LINES of what is recorded in assets/voice/, how a recording is fetched, said, and waited for. A new level's name goes into LINES here. Also: announcer.js, announce, say, sayHere, next, hush, busy, LINES, loadVoice, voice clips.
// applies: >
//   adding an announcer line, adding or renaming a level, changing what the announcer does when two lines meet
// seeded_questions:
//   - "Where do I list a new announcer line?"
//   - "Where is LINES now that it is not in game.js?"
//   - "arena announcer voice clips"
// @scry.entry.end
import { FLAG_LINES } from './flag.js';
import { OUTBREAK_LINES, lastWord } from './outbreak-voice.js';
import { TEAMS } from './modes.js';
import { lineFile, teamWins } from './teams.js';

// The announcer's lines, recorded in assets/voice/ and named after their words (tools/tts.sh). A person's "<name> wins"
// is made by the server while they play, so it is fetched as soon as the name is known.
export const LINES = [...TEAMS.map((_, i) => teamWins(i)), ...FLAG_LINES, ...OUTBREAK_LINES, 'Hill moved', 'Double kill', 'Rampage', 'First blood', 'You win', 'Fight', 'We have a winner',
  'Orbit', 'Foundry', 'Moonshot', 'Vantage', 'Pocket', 'Sunder', 'Gulch', 'Sirocco', 'Mirewood', 'Ice Caverns', 'Sandbox',
  ...['Null Pointer', 'Sir Lagsalot', 'Merge Conflict', 'Off By One', 'Stack Smasher', 'Segfault', 'Race Condition', 'Dead Lock', 'Kernel Panic', 'Heisenbug'].map((n) => `${n} wins`)];

// `ac()`: the page's sound, or null until there is any. `sound()`: { ac, out } to play into, or null while the sound is off. `after(f, ms)`: a timer.
export function announcer({ ac, sound, after, now = () => performance.now() }) {
  const voice = {}, asked = new Set(); // a line that is not there is asked for again at the next match
  let saying = null, saidAt = 0; // saidAt: when the line being said is over
  function loadLine(text, url = lineFile(text)) {
    if (!ac() || voice[text] || asked.has(text)) return;
    asked.add(text);
    fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ac().decodeAudioData(b)).then((c) => { voice[text] = c; })
      .catch((e) => console.warn(`no clip for "${text}"`, e.message));
  }
  const win = (name) => { if (!LINES.includes(`${name} wins`)) loadLine(`${name} wins`, `/wins?name=${encodeURIComponent(name)}`); };
  const hush = () => { saying?.stop(); saying = null; }, busy = () => saidAt - now(); // busy: ms until the line being said is over
  // Says a line, or the general one if that one is not here. Nothing waits for a clip.
  function say(text) {
    const buffer = voice[text] || voice[/ wins!?$/.test(text) ? 'We have a winner' : 'Fight'], s = sound();
    if (!s || !buffer) return;
    hush(); saying = s.ac.createBufferSource(); saying.buffer = buffer; saying.connect(s.out); saying.start(); saidAt = now() + buffer.duration * 1000;
  }
  const sayHere = (text) => { if (voice[text]) say(text); };
  return {
    say, sayHere, hush, busy, win,
    next: lastWord({ busy, say: sayHere, after }), // once the line being said is over
    has: (text) => voice[text]?.duration ?? 0, // in seconds
    fetch: (lines) => { for (const t of lines) loadLine(t); },
    load: (names) => { for (const t of LINES) loadLine(t); names.forEach(win); },
    again: () => asked.clear(),
  };
}
