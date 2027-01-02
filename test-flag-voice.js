// @scry.entry
// id: code.arena-flag-voice-test~37db1c79
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:capture-the-flag", "capture-the-flag", "topic:announcer", "announcer", "topic:two-tabs", "two-tabs", "topic:tests", "tests"]
// summary: >
//   Plays Capture the Flag in the simulator with one person who has ArenaCraft open in two tabs, a player on each team, and checks that every take, drop, return and capture is announced once, by the tab that is played in, and by both when two people play. Also: test-flag-voice.js, doubled flag line, paused page, both teams' lines at once.
// applies: >
//   changing when a flag is announced, a red test-flag-voice.js
// seeded_questions:
//   - "Is it tested that one grab gives one announcer line?"
//   - "test for two tabs of ArenaCraft in one room"
// @scry.entry.end
// `node test-flag-voice.js`. Drives sim.js directly, without a server or a browser.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { flagVoice } from './public/flag-voice.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const DT = 1 / 60, FAR = [0, 0.01, -80], MID = [0, 0.01, 50];
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [], crates: [], belts: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };

// Two players in one room, each with a page of their own that hears what the server sends and announces it.
function room() {
  const pages = [], st = { mode: 'flag', bots: 0 }, game = create(st, flat, { send() {}, cast(m) { for (const p of pages) p.hear(m); } });
  const open = (name) => {
    const { id } = game.join(name, `key-${pages.length}`), who = new Map(), page = { id, heard: [], feed: [] };
    const told = flagVoice({ voice: { has: () => 1, say: (l) => page.heard.push(l) }, out: () => !!who.get(id)?.paused, side: () => who.get(id)?.side, name: () => name, note: (t) => page.feed.push(t), now: () => now });
    page.hear = (m) => { if (m.t === 'who') for (const w of m.ps) who.set(w.id, { ...who.get(w.id), ...w }); if (m.t === 's') for (const r of m.ps) Object.assign(who.get(r[0]) ?? {}, { paused: r[10] }); if (m.t === 'flag') told.news(m); }; // as game.js does
    page.side = () => who.get(id)?.side; pages.push(page); game.enter(id, false); return page;
  };
  const run = (secs) => { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); } };
  const put = (page, at) => Object.assign(st.players[page.id], { p: [...at], v: [0, 0, 0], hist: [], dead: false, hp: 100 }), stands = () => st.m.flags.map((f) => [...f.p]);
  return { game, open, run, put, stands };
}
// the lines wait for each other with a timer: it is run by hand
const real = globalThis.setTimeout; let due = []; globalThis.setTimeout = (f) => { due.push(f); return due.length; };
const settle = () => { while (due.length) { now += 1100; due.shift()(); } };

for (const second of ['paused', 'playing']) for (const t of [0, 1]) {
  const r = room(), a = r.open('Pat'), b = r.open('Pat'); r.run(0.1); assert.notEqual(a.side(), b.side(), 'the two are dealt to opposite teams');
  const [me, other] = a.side() === t ? [a, b] : [b, a], line = () => [me, other].map((p) => p.heard.splice(0));
  if (second === 'paused') r.game.message(other.id, { t: 'pause', on: true }); r.run(0.1);
  const at = r.stands(), go = r.put, both = (mine, theirs) => [[mine], second === 'paused' ? [] : [theirs]];
  go(other, FAR); go(me, at[1 - t]); r.run(0.1); settle(); assert.deepEqual(line(), both('Enemy flag taken', 'Your flag was taken'), `team ${t} takes it, the other page is ${second}`);
  go(me, at[t]); r.run(0.1); settle(); assert.deepEqual(line(), both('Flag captured', 'Enemy captured your flag'), `team ${t} brings it home, the other page is ${second}`);
  go(me, at[1 - t]); r.run(0.1); settle(); line(); go(me, MID); r.run(0.1); r.game.message(me.id, { t: 'pause', on: true }); r.run(0.1); settle(); { const [, theirs] = line(); assert.deepEqual(theirs, second === 'paused' ? [] : ['Your flag was dropped']); }
  assert.equal(me.feed.length, 4); assert.deepEqual(other.feed.length, 4, 'a paused page still writes it in the feed');
}
globalThis.setTimeout = real;
{ // the page itself asks whether its player is paused, for the flags and for what else is told of a match; the big screen has no player
  const js = fs.readFileSync(new URL('public/game.js', import.meta.url), 'utf8');
  assert.match(js, /const out = \(\) => !watching && !!people\.get\(myId\)\?\.paused;/); assert.match(js, /quiet: \(\) => out\(\) \|\| /); assert.match(js, /flagVoice\(\{ voice, out, /);
}
console.log('one take, drop or capture is announced once: by the page that is played in, and by each page when two people play');
