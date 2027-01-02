// @scry.entry
// id: code.arena-board-on-death-test~0ce3c774
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arenacraft", "arenacraft", "topic:scoreboard", "scoreboard", "topic:testing", "testing", "topic:respawn", "respawn"]
// summary: >
//   Plays matches on the server's own code and gives each player's messages to the page's scoreboard: it is there in the first picture after a death, for the
//   one who died only, and gone in the first one after they are back, 1.8 s later; whoever is out of a firefight keeps it until the wave ends.
//   Every match mode. Also: test-board-on-death.js, fell(), scorePanel(), board on death, respawn wait, lift the large text.
// rationale: The originator asked on 2027-01-02 that the scoreboard shows every time you die, without a longer wait.
// applies: changing when the scoreboard shows, changing the wait before a respawn, adding a match mode that keeps the dead out
// seeded_questions:
//   - "What checks that the scoreboard opens when a player dies?"
//   - "test-board-on-death.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import { MODES } from './public/modes.js';
import { EVERY, fell, scorePanel } from './public/score-panel.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = 1; Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60, WAIT = 1800;

// What a player's page makes of the messages it gets, as game.js does it.
function screen(me, held = {}) {
  const node = { style: {}, replaceChildren() {}, getBoundingClientRect: () => ({ top: 300 }) }, s = { me, held, fallen: false, over: false, top: null };
  const panel = scorePanel(node, { open: () => held.Tab || s.over || s.fallen, corner: () => s.corner ?? '', down: () => s.fallen && !s.over, lift: (top) => { s.top = top; }, fill: () => 1 });
  s.hear = (m) => { s.fallen = fell(s.fallen, m, me.id); if (m.t === 'over') s.over = true; if (m.t === 'start') s.over = false; };
  s.picture = () => { panel.frame(now); return node.style.display === 'block'; };
  return s;
}
function match(id, mode, names = ['Ann', 'Bob']) {
  const screens = new Map(), st = { level: id, mode, bots: 0, botsHere: 0 };
  const play = create(st, level, { send: (to, m) => screens.get(to)?.hear(m), cast: (m) => { for (const s of screens.values()) s.hear(m); } });
  const all = names.map((n) => { const { id: k } = play.join(n, `key-${n}`), s = screen(st.players[k]); screens.set(k, s); play.enter(k, false); return s; });
  const tick = () => { now += DT * 1000; play.tick(DT, now); };
  const kill = (s) => { s.me.p = [s.me.p[0], -900, s.me.p[2]]; s.me.v = [0, 0, 0]; }; // below the level: the void has them in the next step
  return { st, all, tick, kill };
}
const pictureAfter = (a, until, most, what) => { for (let t = 0; t < most; t += DT * 1000) { a.tick(); if (until()) return t; } assert.fail(what); };

for (const mode of Object.keys(MODES)) { // everybody for themselves, in teams, and with an aim: the same
  const fire = mode === 'firefight', id = S.allLevels(level).find((l) => (fire ? l.nests?.length && l.vein : !l.hidden && !l.steps)).id, a = match(id, mode), [ann, bob] = a.all;
  for (let i = 0; i < 30; i++) a.tick();
  assert.equal(a.st.mode, mode); assert(!ann.me.dead && !ann.picture() && !bob.picture(), `${mode}: shut while you play`);
  for (let life = 0; life < 2; life++) {
    a.kill(ann); pictureAfter(a, () => ann.me.dead, 1000, `${mode}: nobody died`); const died = now;
    assert(ann.picture(), `${mode}: open in the first picture after the death`); assert.equal(ann.top, 300, 'and the large text is above it'); assert(!bob.picture(), `${mode}: the other one sees nothing of it`);
    pictureAfter(a, () => { const there = ann.picture(); assert.equal(there, ann.me.dead, `${mode}: open as long as you are dead, and no longer`); assert(!bob.picture()); return !ann.me.dead; }, 4000, `${mode}: never back`);
    assert(Math.abs(now - died - WAIT) < 50, `${mode}: the wait is still 1.8 s, not ${now - died} ms`);
    for (let i = 0; i < 30; i++) { a.tick(); assert(!ann.picture()); } assert.equal(ann.top, null, 'the large text is back in its place');
  }
}
{ // out of a firefight, the only mode that keeps the dead waiting for longer: open until the wave ends
  const a = match(S.allLevels(level).find((l) => l.nests?.length && l.vein).id, 'firefight'), [ann, bob] = a.all; for (let i = 0; i < 30; i++) a.tick();
  pictureAfter(a, () => a.st.m.wave === 1 && !a.st.m.rest, 120000, 'no wave came'); a.st.m.lives = 0; a.kill(ann); pictureAfter(a, () => ann.me.dead, 1000, 'nobody died');
  for (let t = 0; t < 10000; t += DT * 1000) { bob.me.hp = 100; a.tick(); assert(ann.picture(), 'open while she is out'); assert(!bob.picture()); } assert(ann.me.dead && a.st.m.down[ann.me.id]);
  a.st.m.left = []; pictureAfter(a, () => { bob.me.hp = 100; for (const p of Object.values(a.st.players)) if (p.beast) delete a.st.players[p.id]; a.st.m.left = []; assert.equal(ann.picture(), ann.me.dead); return !ann.me.dead; }, 20000, 'the wave never ended'); assert(!ann.picture(), 'shut once she is back');
}
{ // the score button goes on working, before, during and after
  const held = { Tab: true }, s = screen({ id: 1 }, held), see = () => { now += 1000 / 60; return s.picture(); };
  s.hear({ t: 'kill', who: 1, by: 2 }); assert(see()); s.hear({ t: 'spawn' }); assert(see(), 'held as you come back: it stays'); held.Tab = false; assert(!see(), 'and goes when you let go');
  s.hear({ t: 'kill', who: 2, by: 1 }); assert(!see(), 'somebody else died'); s.hear({ t: 'kill', who: 1, by: 2 }); assert(see());
  s.hear({ t: 'over' }); assert(see(), 'the match ends meanwhile'); s.hear({ t: 'start' }); s.hear({ t: 'spawn' }); assert(!see(), 'and the next one starts');
}
{ // coming in, and coming back after the connection was gone
  assert.equal(fell(false, { t: 'hi', resumed: false }, 1), false, 'no board before the first life'); assert.equal(fell(true, { t: 'hi', resumed: false }, 1), false);
  assert.equal(fell(true, { t: 'hi', resumed: true }, 1), true); assert.equal(fell(false, { t: 'resume', dead: true }, 1), true); assert.equal(fell(true, { t: 'resume', dead: false }, 1), false); assert.equal(fell(undefined, { t: 's' }, 1), false);
}
{ // through a teammate's eyes: in the corner, out of the way of what they see, and the large text is in its own place
  const s = screen({ id: 1 }); s.hear({ t: 'kill', who: 1 }); now += EVERY; s.picture(); assert.equal(s.top, 300); s.corner = '150px'; for (let i = 0; i < 5; i++) { now += EVERY; assert(s.picture()); } assert.equal(s.top, null);
}
{ // the large text stays above for as long as it fades, or it would jump
  const s = screen({ id: 1 }); s.hear({ t: 'kill', who: 1 }); now += EVERY; s.picture(); s.hear({ t: 'spawn' }); now += 200; s.picture(); assert.equal(s.top, 300); now += 200; s.picture(); assert.equal(s.top, null);
}
{ // game.js does the same with the messages it gets
  const js = fs.readFileSync(new URL('./public/game.js', import.meta.url), 'utf8'); assert.match(js, /message\(m\) \{ fallen = fell\(fallen, m, myId\); on\[m\.t\]/); assert.match(js, /\(fallen && locked\(\)\)\)/); assert.match(js, /alive, fallen, joined, clock/, 'a new version of the page goes on with it');
}
console.log('board on death ok');
