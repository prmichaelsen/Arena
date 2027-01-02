// @scry.entry
// id: code.arena-announcer-test~65df80f8
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:announcer", "announcer", "topic:rampage", "rampage"]
// summary: >
//   Checks what ArenaCraft's announcer says: every line has its recording; every large text in the page's code is said or is in SILENT with a reason; "<name> is on a rampage" goes to everybody after five kills in a row and likewise at 10, 15 and 20, also when the last is a double kill, which is said first, with the browser's voice for a person's name and "Rampage" where that fails; quick kills chain when each comes within 5 s of the one before, and have a different name for every number, in Latin, and recordings to say it. Also: test-announcer.js, 4.9 s and 5.1 s, sniper triple kill, Viginti-quadra kill, pieces, event text not spoken, kills in a row.
// applies: >
//   adding a large text or an announcer line, a red test-announcer.js
// seeded_questions:
//   - "Why does test-announcer.js fail after I added a big() text?"
//   - "test for rampage and announcer lines"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BOTS, DRAW, LATER, LINES, MODE_LINES, POWERS, SILENT, announcer, inTurn } from './public/announcer.js';
import { bombNews } from './public/bomb.js';
import { COLD } from './public/storm.js';
import { SUNK } from './public/death-bog.js';
import { TEAMS } from './public/modes.js';
import { advanceNews, deathNews, relicNews, titanNews } from './public/news.js';
import { COUNTS, MULTI, STREAKS, chained, killNews, multiKill, pieces, readable, streakLine, voiceFor } from './public/streaks.js';
import { lineFile } from './public/teams.js';
import level from './level.js';
import { create } from './sim.js';

const known = new Set([...LINES, ...LATER, ...Object.values(MODE_LINES).flat()]), read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8');
{ // the recordings
  for (const t of known) { const f = new URL(`.${lineFile(t)}`, import.meta.url); assert(fs.existsSync(f) && fs.statSync(f).size > 5000, `no recording of "${t}": sh tools/tts.sh "${t}" .${lineFile(t)} <voice>`); }
  const names = read('sim.js').match(/BOT_NAMES = \[(.*?)\]/)[1].match(/'[^']+'/g).map((n) => n.slice(1, -1)); assert.deepEqual(BOTS, names, 'the names of the bots, here and in sim.js');
  for (const l of [level, ...level.levels]) assert(l.hidden || known.has(l.name), `the announcer does not know the level "${l.name}"`); // a hidden one starts no match that is announced
}
{ // every event: what is written large is said, in the same words or as listed
  const me = 7, name = (id) => `P${id}`, of = { me, name }, teams = TEAMS, says = (n, ...lines) => { for (const l of lines) assert(known.has(l), `"${l}" is not recorded`); assert.deepEqual([n.line ?? n.lines ?? []].flat(), lines); };
  for (const [what, by, ...l] of [['take', 7, 'You have the relic'], ['take', 8], ['drop', 8], ['back', undefined, 'The relic is back somewhere else']]) says(relicNews({ what, by }, of), ...l);
  says(titanNews({ by: 7 }, of), 'You are the Titan'); says(titanNews({ by: 8 }, of));
  for (const w of ['VOID', COLD, SUNK, 'BOMB', 'ROCKET']) { const n = deathNews({ w, by: me }, of); says(n, n.big); } says(deathNews({ w: 'VOID', by: 8 }, of), 'Lost in space'); assert.equal(deathNews({ w: 'VOID', by: 8 }, of).big, 'P8 knocked you into space'); says(deathNews({ w: 'ROCKET', by: 8 }, of)); assert.equal(deathNews({ w: 'ROCKET', by: 8 }, of).big, 'Fragged by P8');
  for (const side of [0, 1]) { for (const m of [{ what: 'half' }, { what: 'taken', on: 0 }, { what: 'taken', on: 1 }, { what: 'taken', on: 2 }]) { const n = advanceNews({ ...m, attack: 0 }, { side, teams }); says(n, n.big); } for (const [on, how] of ['none of three', 'one of three', 'two of three', 'all three'].entries()) { const n = advanceNews({ what: 'end', on, attack: 0 }, { side, teams }); says(n, n.big); assert.equal(n.big, `${side ? 'The other' : 'Your'} team took ${how}`); assert.equal(n.sub, `${on === 3 ? `Territory ${side ? 'lost' : 'captured'}  ·  ` : ''}The teams swap`); } }
  { const n = advanceNews({ what: 'end', on: 2, attack: 0 }, { teams }); says(n); assert.equal(n.big, 'Magenta took two of three', 'whoever watches'); }
  assert.equal(advanceNews({ what: 'taken', on: 0, attack: 0 }, { side: 0, teams }).big, 'Territory captured: on to B'); assert.equal(advanceNews({ what: 'taken', on: 1, attack: 0 }, { side: 1, teams }).big, 'Territory lost: fall back to C'); assert.deepEqual(advanceNews({ what: 'half', attack: 0 }, { teams }), {});
  for (const side of [0, 1]) { // six circles, on Sunder: D, E and F are written, and said without the letter; how many of six is only written
    const had = side ? 'Territory lost' : 'Territory captured', on = side ? 'fall back to' : 'on to', six = (m) => advanceNews({ attack: 0, of: 6, ...m }, { side, teams });
    for (const [i, l] of [...'BCDEF'].entries()) { const n = six({ what: 'taken', on: i }); assert.equal(n.big, `${had}: ${on} ${l}`); says(n, i < 2 ? n.big : had); } { const n = six({ what: 'taken', on: 5 }); assert.equal(n.big, had); says(n, had); }
    for (const [i, how] of ['none of six', 'one of six', 'two of six', 'three of six', 'four of six', 'five of six', 'all six'].entries()) { const n = six({ what: 'end', on: i }); assert.equal(n.big, `${side ? 'The other' : 'Your'} team took ${how}`); says(n); assert.equal(n.sub, `${i === 6 ? `${had}  ·  ` : ''}The teams swap`); }
  }
  const bomb = (m, side = 0) => bombNews({ attack: 0, ...m }, { mine: me, side, name });
  says(bomb({ what: 'round' }), 'You attack: get the bomb'); says(bomb({ what: 'round' }, 1), 'You defend A and B'); says(bomb({ what: 'take', by: 7 }), 'You have the bomb'); says(bomb({ what: 'take', by: 8 })); says(bomb({ what: 'drop', by: 8 }), 'Bomb dropped'); says(bomb({ what: 'drop', by: 8 }, 1)); says(bomb({ what: 'back' }), 'The bomb is back at the start');
  for (const site of [0, 1]) for (const side of [0, 1, undefined]) says(bomb({ what: 'planted', by: 8, site }, side), `Bomb planted on ${'AB'[site]}`);
  for (const [what, l] of [['boom', 'The bomb went off'], ['safe', 'Bomb defused'], ['held', 'No bomb planted']]) { says(bomb({ what, won: 0 }), l, 'You won the round'); says(bomb({ what, won: 1 }), l, 'You lost the round'); says(bombNews({ what, won: 1 }, { name }), l); }
}
{ // my own kills: an ordinary one and a headshot are only written, as the originator wants it
  const k = (o) => killNews({ n: 1, chain: 1, who: 'Ben', ...o });
  for (const head of [0, 1]) { const { text, line } = k({ head }); assert.equal(line, undefined); assert.equal(text, `${head ? 'Headshot! ' : ''}You fragged Ben`); } assert(!known.has('Headshot') && ![...known].some((l) => /fragged/.test(l)), 'a line for every kill');
  assert.equal(k({ first: true, head: 1 }).line, 'First blood');
  const after = (...gaps) => k({ chain: gaps.reduce(chained, 1) }).line; assert.equal(after(4900), 'Double kill'); assert.equal(after(5100), undefined, 'more than 5 s after the last one'); assert.equal(after(4900, 4900), 'Triple kill', 'from kill to kill, not from the first'); assert.equal(after(4900, 5100, 4900), 'Double kill', 'a new chain');
  assert(after(level.weapons.sniper.reload + 1500, level.weapons.sniper.reload + 1500) === 'Triple kill', 'three sniper kills, with 1.5 s to aim each');
  assert.deepEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((chain) => k({ chain }).line), ['Double kill', 'Triple kill', 'Quadra kill', 'Penta kill', 'Hexa kill', 'Septa kill', 'Octa kill', 'Nona kill', 'Deca kill', 'Undeca kill', 'Duodeca kill']); assert.equal(multiKill(1), null);
  for (const [n, l] of [[19, 'Nonadeca'], [20, 'Viginti'], [21, 'Viginti-un'], [22, 'Viginti-duo'], [34, 'Triginta-quadra'], [99, 'Nonaginta-nona'], [100, 'Centi'], [103, 'Centi-tre'], [112, 'Centi-duodeca'], [124, 'Centi-viginti-quadra'], [1000, 'Milli'], [2000, 'Milli-milli'], [2345, 'Milli-milli-trecenti-quadraginta-penta']]) assert.equal(multiKill(n), `${l} kill`);
  const names = new Set(), used = new Set(); for (let n = 2; n < 5000; n++) { const l = multiKill(n); assert(!names.has(l), `two numbers are called "${l}"`); names.add(l); for (const p of known.has(l) ? [l] : pieces(l)) { assert(known.has(p), `"${l}" needs a recording of "${p}"`); used.add(p); } } // the counting has no end, and every number can be said
  for (const l of [...MULTI, ...COUNTS]) assert(used.has(l), `nothing needs the recording "${l}"`);
  for (const n of [5, 10, 15, 20]) { assert.equal(k({ n }), null, 'the streak is told to everybody, me among them'); assert.equal(k({ n, chain: 2 }).line, 'Double kill', 'a quick kill that makes a streak as well'); for (const l of [STREAKS[n].is, STREAKS[n].alone, ...BOTS.map((b) => streakLine(b, n))]) assert(known.has(l), l); } assert.deepEqual(Object.keys(STREAKS), ['5', '10', '15', '20']); assert.equal(streakLine('Segfault', 5), 'Segfault is on a rampage');
}
{ // no large text in the page's code is forgotten: each is said where it is written, or is in SILENT with a reason
  const SAID = ['big(text); voice.kill(text)', 'big(text, ms, false, sub); if (line) voice.turn(line)', 'big(n.big, n.ms, !n.sub, n.sub); if (n.sound) sfx.speed(); n.lines?.forEach(voice.turn)', 'big(d.big, d.ms); if (d.line) voice.aside(d.line)', "big(won); if (m.fire) voice.tell(won, m.fire.won ? 'You win' : undefined); else voice.say(won, 'We have a winner')" /* the firefight is told by the browser's voice */, "big(m.name || 'Fight'); voice.say(m.name, 'Fight')",
    'if (n?.line) announce(n.line); else if (n) big(n.text, n.ms)' /* You fragged, in SILENT */, 'large = () => big(text, 2200, !mine); note(text); voice.streak(', "big('You are infected', 2600)" /* "Infected", outbreak-voice.js */, 'big({ jetpack:' /* POWERS, said in the line above it */,
    'big(m.left ? WON : ALL, 4000, false, endOf(m.left, side())); if (!m.left && side()) next.say(ALL)' /* and "Survivors win this round", outbreak-countdown.js */, 'big(START[mine] ?? START.well, 2600); if (START[mine]) next.say(START[mine])',
    'big(NEXT, 2000); next.say(NEXT)', "big(`${n}`, 1100, 'count', role(gm)); say(NUMBERS[n - 1])", "big(GO, 1600, 'count', mine); say(GO); if (mine) turn(mine)" /* round-break.js */];
  const files = fs.readdirSync(new URL('public', import.meta.url)).filter((f) => f.endsWith('.js')), used = new Set(); let n = 0;
  for (const text of [killNews({ n: 1, chain: 1, who: 'Ben' }).text, deathNews({ w: 'ROCKET', by: 8 }, { me: 7, name: () => 'Ben' }).big]) { const why = Object.keys(SILENT).find((k) => text.includes(k)); assert(why, `"${text}" is neither said nor in SILENT`); used.add(why); }
  for (const f of files) { const js = read(`public/${f}`);
    for (const { index, 0: hit } of js.matchAll(/(?<![\w$.'`])big\((?!text, ms = )/g)) {
      const from = js.slice(index, js.indexOf('\n', index)); if (/^big\((mod|x|a)\b/.test(from)) continue; // ice-skin.js has a pattern of that name
      n++; const call = from.slice(0, 260), whys = Object.keys(SILENT).filter((k) => call.slice(0, 130).includes(k)), why = whys[0]; whys.forEach((k) => used.add(k));
      const line = js.slice(js.lastIndexOf('\n', index) + 1, js.indexOf('\n', index));
      assert(why || SAID.some((s) => s.startsWith(hit) ? from.startsWith(s) : line.includes(s)), `public/${f} writes this large, and the announcer does not say it: ${call.slice(0, 110)}\nRecord a line for it (public/announcer.js), or put it into SILENT there with the reason.`);
    } }
  for (const k of Object.keys(SILENT)) assert(used.has(k), `SILENT lists a text that is not there any more: ${k}`);
  const js = read('public/game.js'); assert.match(js, /voice\.aside\(POWERS\[power\]\)/); assert.deepEqual(Object.keys(POWERS).sort(), [...js.match(/return big\(\{ jetpack:.*/)[0].matchAll(/(\w+): [`']/g)].map((m) => m[1]).sort(), 'the power-ups'); assert(known.has(DRAW)); assert.match(js, /hill\(\) \{ announce\('Hill moved'\)/);
  console.log(`${n} large texts in the page's code: each is said, or one of the ${used.size} that are silent for a reason; ${known.size} lines are recorded`);
}
// A page's ears, without a browser: what it plays, and a voice of its own for names
const LONG = 2; // seconds a recording takes here
function ears({ voices = [{ localService: true, lang: 'en-US', name: 'own' }], works = true, lines = [...known], quiet } = {}) {
  let t = 0, due = [], speaking = null; const heard = [], after = (f, ms) => due.push([t + ms, f]), run = (ms) => { const to = t + ms; for (;;) { due.sort((a, b) => a[0] - b[0]); if (!due.length || due[0][0] > to) break; const [at, f] = due.shift(); t = at; f(); } t = to; };
  const ac = { get currentTime() { return t / 1000; }, createBufferSource: () => ({ connect() {}, start(at) { heard.push([Math.round(at ? at * 1000 : t), this.buffer.text]); }, stop() { heard.push([Math.round(t), 'cut']); } }), decodeAudioData: async (text) => ({ text, duration: LONG }) };
  const speech = { getVoices: () => voices, speak(u) { if (works === 'throws') throw new Error('no'); speaking = u; if (!works) return; after(() => { if (speaking !== u) return; u.onstart(); heard.push([Math.round(t), `(${u.text})`]); if (works !== 'endless') after(() => { if (speaking === u) { speaking = null; u.onend(); } }, 600); }, 100); }, cancel() { const u = speaking; speaking = null; u?.onerror?.(); } };
  globalThis.fetch = async (url) => ({ ok: true, arrayBuffer: async () => lines.find((l) => lineFile(l) === url) ?? Promise.reject(new Error('404')) });
  let on = true; const v = announcer({ ac: () => ac, sound: () => (on ? { ac, out: null, volume: 0.5 } : null), after, quiet, now: () => t, speech, Words: class { constructor(text) { this.text = text; } } });
  return { v, run, heard, said: () => heard.map((h) => h[1]).filter((x) => x !== 'cut'), at: () => heard.filter((h) => h[1] !== 'cut'), mute() { on = false; }, async ready(modes = true) { const warn = console.warn; console.warn = () => {}; v.load([]); if (modes) for (const m in MODE_LINES) v.mode(m); await this.fetched(); console.warn = warn; return this; }, fetched: () => new Promise((r) => setImmediate(r)) };
}
{ // the name: in the recording for a bot, by the browser for a person, and "Rampage" where neither can be
  const tell = async (name, o, n = 5) => { const e = await ears(o).ready(); e.v.streak(name, n); e.run(9000); return e.said(); }, RAMPAGE_TAIL = 'is on a rampage';
  for (const b of BOTS) assert.deepEqual(await tell(b), [`${b} is on a rampage`]);
  for (const [n, { is, alone }] of Object.entries(STREAKS)) { assert.deepEqual(await tell('Ben', {}, +n), ['(Ben)', is]); assert.deepEqual(await tell('Ben', { voices: [] }, +n), [alone]); }
  { const e = await ears().ready(); e.v.streak('Segfault', 10); e.run(9000); assert.deepEqual(e.said(), ['(Segfault)', 'is dominating'], 'whoever comes in after five has not fetched it yet');
    const f = await ears().ready(); f.v.streak('Segfault', 5); await f.fetched(); f.run(5000); f.v.streak('Segfault', 10); await f.fetched(); f.run(5000); f.v.streak('Segfault', 15); await f.fetched(); f.run(5000); f.v.streak('Segfault', 20); f.run(5000); assert.deepEqual(f.said(), [5, 10, 15, 20].map((n) => streakLine('Segfault', n))); }
  assert.deepEqual(await tell('Prm_ichael-'), ['(Prm ichael)', RAMPAGE_TAIL]); assert.deepEqual(await tell('Zoë 2'), ['(Zoë 2)', RAMPAGE_TAIL]);
  for (const [what, name, o] of [['no voice', 'Ben', { voices: [] }], ['only a voice from the network', 'Ben', { voices: [{ localService: false, lang: 'en-US' }] }], ['no English voice', 'Ben', { voices: [{ localService: true, lang: 'de-DE' }] }], ['it never begins', 'Ben', { works: false }], ['it throws', 'Ben', { works: 'throws' }], ['nothing to read', '___'], ['a number', '12345678'], ['letters it has no sound for', 'Иван']]) { const warn = console.warn; console.warn = () => {}; assert.deepEqual(await tell(name, o), ['Rampage'], what); console.warn = warn; }
  assert.deepEqual(await tell('Ben', { works: 'endless' }), ['(Ben)', RAMPAGE_TAIL], 'a browser that does not say when it is done');
  assert.deepEqual(await tell('Ben', { lines: LINES.filter((l) => l !== RAMPAGE_TAIL) }), ['Rampage'], 'the rest of the sentence has not loaded');
  assert.equal(readable('a.b'), 'a b'); assert.equal(voiceFor([{ localService: true, lang: 'en-GB', name: 1 }, { localService: true, lang: 'en-US', name: 2, default: true }]).name, 2);
}
{ // no two at once: who waits, who cuts, who is left out
  let e = await ears().ready(); e.v.kill('First blood'); e.v.streak('Segfault', 5); e.run(1000); e.v.aside('Overdrive'); e.run(1200); e.v.kill('Double kill'); e.run(6000);
  assert.deepEqual(e.said(), ['First blood', 'Segfault is on a rampage', 'Double kill'], 'the rampage waits for the line before, my next kill waits for the rampage, and a power-up is not said late'); { const at = e.at(); for (let i = 1; i < at.length; i++) assert(at[i][0] - at[i - 1][0] >= LONG * 1000, 'one over another'); }
  e = await ears().ready(); e.v.kill('First blood'); e.run(300); e.v.kill('Double kill'); e.run(3000); assert.deepEqual(e.at().map((h) => h[0]), [0, 300], 'my own kills are said at once');
  e = await ears().ready(); e.v.kill('Double kill'); e.v.streak('Ben', 5); e.run(300); e.v.kill('Triple kill'); e.run(9000); assert.deepEqual(e.said(), ['Double kill', 'Triple kill', '(Ben)', 'is on a rampage'], 'my own line first and at once, and the streak after it'); { const at = e.at(); assert.deepEqual([at[0][0], at[1][0]], [0, 300]); assert(at[2][0] >= 300 + LONG * 1000); }
  e = await ears().ready(); e.v.streak('Segfault', 5); e.run(500); e.v.kill('Double kill'); e.run(500); e.v.kill('Triple kill'); e.run(9000); assert.deepEqual(e.said(), ['Segfault is on a rampage', 'Triple kill'], 'of those that waited for a streak only the newest is said');
  e = await ears().ready(); e.v.streak('Ben', 5); for (const l of MULTI.slice(0, 7)) { e.v.kill(l); e.run(1800); } e.run(20000); { const own = e.at().filter(([, l]) => MULTI.includes(l)), due = MULTI.map((_, i) => i * 1800); assert.deepEqual(own.map(([, l]) => l), MULTI.slice(1, 7)); for (const [t, l] of own) assert(t - due[MULTI.indexOf(l)] < 1500, `"${l}" comes ${t - due[MULTI.indexOf(l)]} ms after the kill`); }
  e = await ears().ready(); e.run(500); e.v.kill('Viginti-quadra kill'); assert.deepEqual(e.said(), [], 'the names past ten are not fetched at the start of a match'); await e.fetched(); e.v.kill('Viginti-quadra kill'); e.v.streak('Segfault', 5); e.run(9000);
  assert.deepEqual(e.at(), [[500, 'Viginti'], [500 + LONG * 1000, 'Quadra kill'], [e.at()[2][0], 'Segfault is on a rampage']], 'a name in two pieces, one right after the other'); assert(e.at()[2][0] >= 500 + 2 * LONG * 1000, 'the streak waits for both');
  e = await ears().ready(); e.v.kill('Quadra kill'); await e.fetched(); e.run(9000); e.v.kill('Undeca kill'); assert.deepEqual(e.said(), ['Quadra kill'], 'four in a row are no reason to fetch them'); e.v.kill('Penta kill'); await e.fetched(); e.run(9000); e.v.kill('Undeca kill'); assert.deepEqual(e.said(), ['Quadra kill', 'Penta kill', 'Undeca kill'], 'five are');
  e.run(9000); e.heard.length = 0; e.v.kill('Viginti-un kill'); e.run(300); e.v.kill('Viginti-duo kill'); assert.deepEqual(e.heard.map((h) => h[1]).slice(1), ['Viginti', 'Un kill', 'cut', 'cut', 'Viginti', 'Duo kill'], 'the next kill cuts off both pieces');
  e = await ears().ready(); e.v.streak('Segfault', 5); e.run(100); e.v.kill('Double kill'); e.run(1000); e.v.say('You win'); e.run(1900); e.v.say('Orbit'); e.run(9000); assert.deepEqual(e.said(), ['Segfault is on a rampage', 'You win', 'Orbit'], 'a kill from long ago');
  e = await ears().ready(); e.v.streak('Ben', 5); e.run(200); e.v.say('You win'); e.run(6000); assert.deepEqual(e.said(), ['(Ben)', 'You win'], 'the end of the match takes the name off, and nothing follows it');
  e = await ears().ready(); e.v.say('Orbit'); e.v.streak('Ben', 5); e.v.turn('Bomb defused'); e.v.clear(); e.run(6000); assert.deepEqual(e.said(), ['Orbit'], 'what waited belongs to the match that is over');
  e = await ears({ quiet: () => true }).ready(); e.v.streak('Ben', 5); e.v.kill('Double kill'); e.v.aside('Overdrive'); e.v.turn('Bomb defused'); e.run(6000); assert.deepEqual(e.said(), [], 'the last ten seconds of an Outbreak round are counted');
  e = await ears().ready(); e.mute(); e.v.streak('Ben', 5); e.v.streak('Segfault', 5); e.v.kill('Double kill'); e.run(6000); assert.deepEqual(e.heard, [], 'the sound is off');
  e = await ears().ready(); e.v.turn('The bomb went off'); e.v.turn('You won the round'); e.run(6000); assert.deepEqual(e.said(), ['The bomb went off', 'You won the round']);
  e = await ears().ready(); e.v.say('Mode X', 'Fight'); e.v.say('You'); e.run(3000); assert.deepEqual(e.said(), ['Fight'], '"Fight" is the general line for a level only');
  { const { bomb } = MODE_LINES, all = [...known]; e = ears({ lines: all }); await e.ready(false); e.v.turn(bomb[5]); e.run(1000); assert.deepEqual(e.said(), []); e.v.mode('bomb'); await e.fetched(); e.run(1000); assert.deepEqual(e.said(), [bomb[5]], 'the first line of a mode waits until it is fetched'); }
  let t = 0; const due = [], out = [], q = inTurn({ busy: () => 9000 - t, say: (l) => out.push(l), after: (f, ms) => due.push([t + ms, f]), now: () => t }); q.say('old'); while (due.length && t < 20000) { const [at, f] = due.shift(); t = at; f(); } assert.deepEqual(out, [], 'old news');
}
{ // the server counts: five without dying, and everybody is told the same
  let now = 1e12; const real = Date.now; Date.now = () => now; const DT = 1 / 60, kills = [], flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
  const st = { mode: 'deathmatch', bots: 0 }, game = create(st, flat, { send() {}, cast(m) { if (m.t === 'kill') kills.push(m); } }), run = (s) => { for (let i = 0; i < s / DT; i++) { now += DT * 1000; game.tick(DT, now); } };
  const [a, b] = ['A', 'B'].map((n) => { const { id } = game.join(n, `key-${n}`); game.enter(id, false); return st.players[id]; });
  const frag = (by, who) => { const n = kills.length; Object.assign(by, { p: [0, 0.01, 0], v: [0, 0, 0], ready: 0, cool: {}, dead: false, hp: 100, hist: [] }); Object.assign(who, { p: [0, 0.01, -10], v: [0, 0, 0], hist: [], dead: false, hp: 1, respawn: 0 }); by.ammo.rail = 9; game.message(by.id, { t: 'fire', w: 'rail', d: [0, 0, -1] }); run(0.1); assert(kills.length > n, 'no kill'); return kills.at(-1).n; };
  run(0.2); assert.deepEqual([1, 2, 3, 4, 5, 6].map(() => frag(a, b)), [1, 2, 3, 4, 5, 6]); assert.equal(frag(b, a), 1, 'whoever was killed five times begins at one'); assert.equal(frag(a, b), 1, 'a death ends the row');
  frag(a, b); Object.assign(a, { p: [0, 0.01, 0], hp: 1, ready: 0, cool: {} }); a.ammo.rocket = 9; game.message(a.id, { t: 'fire', w: 'rocket', d: [0, -1, 0] }); run(0.3); assert.equal(kills.at(-1).by, a.id); assert.equal(kills.at(-1).who, a.id); assert.equal(kills.at(-1).n, undefined, 'blowing yourself up is no kill'); assert.equal(frag(a, b), 1, 'and ends the row');
  Date.now = real;
}
console.log('the announcer: a streak is told to everybody, by name; where the name cannot be said "Rampage" is, quick kills are counted in Latin without an end, and no line is said over another');
process.exit(0);
