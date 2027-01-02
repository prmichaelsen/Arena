// @scry.entry
// id: code.arena-last-ten-test~340e94a8
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:match-clock", "match-clock"]
// summary: >
//   Plays the end of a match or a round in every mode of ArenaCraft and checks that its clock lands once on each second from 10 to 0 and never before, that
//   every mode with a time limit has such a clock, and that the rest of the line can change meanwhile. Also: test-last-ten.js, goalClock, counter, lastTen.
// applies: >
//   changing last-ten.js, adding a match mode or changing the lines at the top of the screen
// seeded_questions:
//   - "What checks the last ten seconds of the match clock?"
//   - "test-last-ten.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { counter, goalClock, lastTen } from './public/last-ten.js';
import { MODES } from './public/modes.js';
import { clockText, pointsLine, status } from './public/objective.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
// As much of a page as the lines need. `landed`: every number that was put on the page as a new element.
const landed = [], doc = { getElementById: () => ({}) }; // its styles are there
class Node { // text or an element
  constructor(data) { this.data = data; this.kids = []; this.dataset = {}; this.ownerDocument = doc; }
  get textContent() { return this.data ?? this.kids.map((k) => k.textContent).join(''); } set textContent(t) { if (this.tag) { this.data = t; landed.push(t); } else this.replaceChildren(new Node(t)); }
  append(k) { k.parentNode = this; this.kids.push(k); } replaceChildren(...k) { for (const x of this.kids) x.parentNode = null; this.kids = []; k.forEach((x) => this.append(x)); }
  replaceWith(k) { const all = this.parentNode.kids; k.parentNode = this.parentNode; all[all.indexOf(this)] = k; this.parentNode = null; } setAttribute(k, v) { this[k] = v; }
}
doc.createTextNode = (t) => new Node(t); doc.createElement = () => Object.assign(new Node(''), { tag: true });
const ALL = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1, 0].map((n) => clockText(n * 1000));

// The end of a match, or of a round, in the real rules, drawn ten times a second as the page does.
function play(mode, which) { // which: 'left' for the match, 'round' for the round
  let gm = null, over = false; const st = { mode, level: 'sandbox' }, game = create(st, level, { send() {}, cast(m) { if (m.t === 's') gm = m.gm ?? null; if (m.t === 'over') over = true; } });
  const a = game.join('Ann', 'key-a'), b = game.join('Ben', 'key-b'); game.enter(a.id, false); game.enter(b.id, false);
  const run = (ms, each) => { for (const end = now + ms; now < end;) { now += 1000 / 60; game.tick(1 / 60, now); each?.(); } };
  run(300); if (!gm) return null;
  now += gm[which] - 12000; if (which === 'left' && gm.round) run(200); // near its end at one go
  const top = new Node(), low = new Node(), score = lastTen(top), goal = lastTen(low), early = []; let i = 0, said = []; landed.length = 0;
  run(14000, () => {
    if (i++ % 6) return;
    if (gm.pts) score(pointsLine(mode, gm, a.id, String), gm.left, over, now);
    const text = over ? '' : status(mode, gm, String, a.id, 0), ms = text ? goalClock(mode, gm) : null; if (ms !== null) assert(text.endsWith(`  ·  ${clockText(ms)}`), `${mode}: the line ends with the clock that counts: ${text}`);
    goal(text, ms, over, now); if (gm[which] > 10000 && landed.length) early.push(gm[which]); said = [top.textContent, low.textContent];
  });
  assert.deepEqual(early, [], `${mode}: not before ten seconds`); return { landed: [...landed], said, over };
}
for (const mode of Object.keys(MODES)) {
  const timed = !!MODES[mode].time, which = ['outbreak', 'bomb', 'advance'].includes(mode) ? 'round' : 'left', r = play(mode, which);
  assert.equal(!!r, timed, `${mode}: a clock, and a time limit`); if (!r) continue;
  assert.deepEqual(r.landed, ALL, `${mode}: every second from 10 to 0 lands once`);
  if (which === 'left') assert(r.over, `${mode}: and with 0:00 the match is over`); else assert(!/0:00$/.test(r.said[1]), `${mode}: after 0:00 the line goes on: ${r.said[1]}`);
}
assert.deepEqual(play('outbreak', 'left').landed.filter((t) => t === '0:00').length, 1, 'the match clock of Outbreak counts too');

const T = (ms) => `first to 60  ·  ${clockText(ms)}`;
{ // the number stays the same element while the rest of its line changes
  const node = new Node(), draw = lastTen(node); landed.length = 0;
  draw(`A${T(4900)}`, 4900, false, 0); const el = node.kids[1]; draw(`B${T(4200)}`, 4200, false, 700); assert.equal(node.kids[1], el); assert.equal(node.textContent, `B${T(4200)}`); assert.deepEqual(landed, ['0:05']);
  node.textContent = 'something else'; draw(T(4100), 4100, false, 800); assert.equal(node.textContent, T(4100), 'it takes the line back');
  draw(T(50000), 50000, false, 900); assert.equal(node.textContent, T(50000)); assert.equal(node.kids.length, 1, 'more time: as always again');
}
{ // a match that is won, or a round that ends, before its time
  const won = counter(); assert.equal(won(T(3400), 3400, false, 0).n, 4); for (const ms of [3300, 1500, 300, 0]) assert.equal(won(T(ms), ms, true, 0).n, null, 'its clock runs on and means nothing');
  const early = counter(); early(T(3400), 3400, false, 0); assert.deepEqual(early('next round', null, false, 100), { text: 'next round', n: null });
  const out = counter(); out(T(90), 90, false, 0); assert.equal(out('next round', null, false, 100).text, T(0)); assert.equal(out('next round', null, false, 1000).text, 'next round');
  const slow = counter(); slow(T(900), 900, false, 0); assert.equal(slow('next round', null, false, 1100).text, T(0), 'a page that draws seldom too');
}
assert.equal(goalClock('hill', { left: 5000, marks: [{ k: 'zone', left: 3000 }] }), null, 'the hill moving is not the end of a match');
assert.equal(goalClock('bomb', { round: 5000, planted: true }), null, 'the time is over the bomb then');
const src = (f) => fs.readFileSync(new URL(`public/${f}`, import.meta.url), 'utf8');
assert.match(src('game.js'), /scoreClock\(pointsLine\(/); assert.match(src('game.js'), /roundClock\(second, /); assert.match(src('bomb.js'), /land\(n\.cloneNode\(\), m\.secs\)/);
console.log('every clock of a match or a round lands on each of its last ten seconds, and only then');
