// @scry.entry
// id: code.arena-announcer~25fe4b05
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:announcer", "announcer", "topic:voice", "voice"]
// summary: >
//   ArenaCraft's announcer on the page: the list LINES of what is recorded in assets/voice/, how a recording is fetched and said, and which line waits for which. A new level's name goes into LINES here. SILENT lists the large texts nobody says, each with the reason, and test-announcer.js asks for one or the other. Also: SILENT, LATER, inTurn, aside, streak, announcer.js, announce, say, sayHere, next, hush, busy, LINES, loadVoice, voice clips.
// applies: >
//   adding an announcer line, adding or renaming a level, changing what the announcer does when two lines meet
// seeded_questions:
//   - "Where do I list a new announcer line?"
//   - "Which texts on the screen does the announcer not say, and why?"
//   - "Where is LINES now that it is not in game.js?"
//   - "arena announcer voice clips"
// @scry.entry.end
import { BOMB_LINES } from './bomb.js';
import { FLAG_LINES } from './flag.js';
import { TALLY_LINES } from './outbreak-countdown.js';
import { COUNT_LINES, OUTBREAK_LINES, lastWord } from './outbreak-voice.js';
import { BREAK_LINES } from './round-break.js';
import { TEAMS } from './modes.js';
import { ADVANCE_LINES, FATES, RELIC_LINES, TITAN } from './news.js';
import { COUNTS, MULTI, STREAKS, pieces, streakCaller, streakLine } from './streaks.js';
import { lineFile, teamWins } from './teams.js';
import { CAPTURED, LOST } from './territory-voice.js';

// The announcer's lines, recorded in assets/voice/ and named after their words (tools/tts.sh). A person's "<name> wins"
// is made by the server while they play, so it is fetched as soon as the name is known.
export const BOTS = ['Null Pointer', 'Sir Lagsalot', 'Merge Conflict', 'Off By One', 'Stack Smasher', 'Segfault', 'Race Condition', 'Dead Lock', 'Kernel Panic', 'Heisenbug']; // BOT_NAMES in sim.js
export const DRAW = 'Nobody wins: a draw', POWERS = { jetpack: 'Jetpack', haste: 'Overdrive', speed: 'Speed boost' };
export const LINES = [...TEAMS.map((_, i) => teamWins(i)), ...FLAG_LINES, ...OUTBREAK_LINES, ...FATES, ...Object.values(POWERS), 'Hill moved',
  ...MULTI, ...Object.values(STREAKS).flatMap(({ is, alone }) => [is, alone]), 'First blood', 'You win', DRAW, 'Fight', 'We have a winner',
  'Orbit', 'Foundry', 'Moonshot', 'Vantage', 'Pocket', 'Sunder', 'Gulch', 'Sirocco', 'Mirewood', 'Ice Caverns', 'Sandbox',
  ...BOTS.flatMap((n) => [`${n} wins`, streakLine(n, 5)])];
// A bot's longer streaks are rare: each is fetched when the one before it is told of.
// COUNTS: a chain of quick kills past ten, fetched at the fifth.
export const LATER = [...Object.keys(STREAKS).slice(1).flatMap((n) => BOTS.map((b) => streakLine(b, n))), ...COUNTS], SOON = MULTI.slice(0, 3);

// Fetched only when the mode is played.
export const MODE_LINES = { bomb: [...BOMB_LINES, ...BREAK_LINES], territories: [CAPTURED, LOST], advance: [...ADVANCE_LINES, ...BREAK_LINES], relic: RELIC_LINES, titan: [TITAN], outbreak: [...COUNT_LINES, ...TALLY_LINES, ...BREAK_LINES] };

// What is written large in the middle of the screen and not said, and why. test-announcer.js reads every call of big in the page's code and fails when one is
// neither here nor said. Each key is a piece of the call as it stands in the code; the first two come from streaks.js and news.js.
export const SILENT = {
  'You fragged ': 'after every kill, a headshot too: the originator wants neither spoken. Kills in quick succession and streaks are',
  'Fragged by ': 'after every death, and a recording cannot say the name',
  'yourTeam(before)': 'the start of a match, in which the level is being named',
  'name, 1100': 'a gun that was picked up, several a minute',
  'S.WEAPONS[to].name': 'the gun you just chose yourself',
  '`Find the ${': 'help: you pressed the key of a gun you do not have',
  '`Next: ${': 'somebody changed the settings of the room',
  '`Staying on ${': 'somebody changed the settings of the room',
  "'Third' : 'First'} person": 'a setting you just changed yourself',
  "'Effects on' : 'Effects off'": 'a setting you just changed yourself',
  "'Performance mode is on: no effects'": 'a key that does nothing for now',
  "'Performance mode is on', 2500": 'about the device, not the match',
  "'You opened the game in another tab'": 'about the connection, not the match',
  "'The arena is full'": 'about the connection, not the match',
  "'Reconnecting…'": 'about the connection, not the match',
  "'', 1": 'takes the text away',
};

// Says every line in its turn, without cutting anything off. What has waited longer than LATE ms is old news and left out.
const LATE = 4500, STALE = 2500; // STALE: the same for a kill of my own that had to wait
export function inTurn({ busy, say, after, ready = () => true, now = () => performance.now() }) {
  let wait = [], waits = false;
  const go = () => {
    waits = false; wait = wait.filter((w) => now() - w.at < LATE); if (!wait.length) return;
    if (busy() <= 0 && ready(wait[0].line)) say(wait.shift().line); // `ready`: fetched, which the first line of a mode often is not yet
    if (wait.length) { waits = true; after(go, Math.max(0, busy()) + 80); }
  };
  return { say(line) { wait.push({ line, at: now() }); if (!waits) go(); }, clear() { wait = []; } };
}

// `ac()`: the page's sound, or null until there is any. `sound()`: { ac, out, volume } to play into, or null while the sound is off. `after(f, ms)`: a timer.
// `quiet()`: whether my player is paused, when nothing of the match is told (flag-voice.js says why), or the last ten seconds of an Outbreak round or the start of a round (round-break.js) are being counted, when only the numbers are said. `speech`: the browser's own voice, for people's names.
export function announcer({ ac, sound, after, quiet = () => false, now = () => performance.now(), speech = globalThis.speechSynthesis, Words = globalThis.SpeechSynthesisUtterance }) {
  const voice = {}, asked = new Set(); // a line that is not there is asked for again at the next match
  let saying = null, saidAt = 0, firm = false; // saidAt: when the line being said is over; firm: it is a streak, which my own kills wait for
  function loadLine(text, url = lineFile(text)) {
    if (!ac() || voice[text] || asked.has(text)) return;
    asked.add(text);
    fetch(url).then((r) => { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); }).then((b) => ac().decodeAudioData(b)).then((c) => { voice[text] = c; })
      .catch((e) => console.warn(`no clip for "${text}"`, e.message));
  }
  const win = (name) => { if (!LINES.includes(`${name} wins`)) loadLine(`${name} wins`, `/wins?name=${encodeURIComponent(name)}`); };
  const has = (text) => voice[text]?.duration ?? 0; // in seconds
  const hush = () => { saying?.stop(); saying = null; saidAt = 0; streaks.hush(); }, busy = () => saidAt - now(); // busy: ms until the line being said is over
  // Says a line at once, or `instead` if that one is not here. Nothing waits for a clip.
  function say(text, instead) {
    const many = / kill$/.test(text) && !voice[text] ? pieces(text).map((p) => voice[p]) : [], s = sound();
    const clips = many.length && many.every(Boolean) ? many : [voice[text] ?? voice[instead]];
    if (!s || !clips[0]) return;
    hush(); let long = 0; const all = clips.map((c) => { const b = s.ac.createBufferSource(); b.buffer = c; b.connect(s.out); b.start(long && s.ac.currentTime + long); long += c.duration; return b; });
    saying = { stop: () => all.forEach((b) => b.stop()) }; saidAt = now() + long * 1000; firm = false;
  }
  const sayHere = (text) => say(text), timed = { busy, after: (f, ms) => after(f, Math.min(ms, 200)) }; // asked again often: a name may take less time than was kept for it
  let killed = 0; const mine = lastWord({ ...timed, say: (text) => { if (now() - killed < STALE) say(text); } }), turn = inTurn({ ...timed, say: sayHere, ready: has, now });
  const streaks = streakCaller({ has, say: (text) => { say(text); firm = true; }, hold: (ms) => { hush(); saidAt = now() + ms; firm = true; }, sound, after, speech, Words });
  const global = lastWord({ ...timed, say: (s) => { if (sound() && !quiet()) streaks.call(s); } });
  const told = lastWord({ ...timed, say: ([text, instead]) => { if (sound()) streaks.tell(text, instead); } });
  return {
    tell: (text, instead) => told.say([text, instead]), // in the browser's own voice, where nothing is recorded, once nobody is speaking
    say, sayHere, hush, busy, win, has,
    next: lastWord({ ...timed, say: sayHere }), // once the line being said is over; a newer one takes its place
    turn: (line) => { if (!quiet()) turn.say(line); }, // once those before it are over
    kill: (line) => { if (/ kill$/.test(line) && !SOON.includes(line)) for (const t of COUNTS) loadLine(t); if (quiet()) return; if (firm && busy() > 0) { killed = now(); mine.say(line); } else { mine.clear(); say(line); } }, // at once, but never into a streak
    aside: (line) => { if (!quiet() && busy() <= 0) say(line); }, // only if nobody is speaking: these are worth little a second later
    streak(name, n) { const after_ = Object.keys(STREAKS).find((k) => +k > n); if (after_ && BOTS.includes(name)) loadLine(streakLine(name, after_)); global.say({ name, n }); }, // to everybody, once the line being said is over
    clear() { mine.clear(); turn.clear(); global.clear(); told.clear(); }, // a match is over, and what waits belongs to it
    mode: (id) => { for (const t of MODE_LINES[id] ?? []) loadLine(t); },
    load: (names) => { for (const t of LINES) loadLine(t); names.forEach(win); },
    again: () => asked.clear(),
  };
}
