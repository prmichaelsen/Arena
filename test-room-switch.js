// @scry.entry
// id: code.arena-room-switch-test~fa40df50
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:private-rooms", "private-rooms", "topic:full-screen", "full-screen"]
// summary: >
//   Runs the real main.js against a stand-in for the browser and checks that going into a private room, back out of it, and Back and
//   Forward never load the page, join the right room, and hear nothing more from the one that was left, and that a paused public game is left when another tab goes into a room. Also: test-room-switch.js,
//   popstate, pushState, keep.enter, fake browser, module hook.
// applies: >
//   changing main.js, the connection, rooms.js or what a room's address looks like
// seeded_questions:
//   - "What checks that changing rooms does not reload the page?"
//   - "test-room-switch.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { pathOf, personal, roomIn } from './public/rooms.js';

assert.equal(roomIn('/r/3f9a0c7be1'), '3f9a0c7be1'); assert.equal(roomIn('/r/abcd/'), 'abcd'); assert.equal(roomIn('/'), null); assert.equal(roomIn('/r/'), null);
for (const code of ['abcd', '3f9a0c7be1', null]) assert.equal(roomIn(pathOf(code)), code);
assert.deepEqual(personal({ muted: false, wide: true, tab: 'guide', people: [1], joined: true, wish: 'orbit', me: {} }), { muted: false, wide: true, tab: 'guide' });

// ---------- a browser, as far as main.js knows ----------
const wait = (ms = 20) => new Promise((r) => setTimeout(r, ms));
const entries = ['/']; let at = 0, loads = 0, heard = {}, slow = {}, offline = false, version = 1;
const location = { protocol: 'http:', host: 'x', search: '', get pathname() { return entries[at]; }, reload() { loads++; } };
const name = { value: 'Ann' }, ui = { innerHTML: 'as made' }, style = { textContent: '' };
const sockets = [], games = [];
class Socket {
  constructor() { this.readyState = 0; this.sent = []; sockets.push(this); }
  send(s) { this.sent.push(JSON.parse(s)); }
  open() { this.readyState = 1; this.onopen(); return this.sent.at(-1); }
  say(m) { this.onmessage({ data: JSON.stringify(m) }); }
  drop(code) { this.readyState = 3; this.onclose({ code }); }
  close() { this.closed = true; setTimeout(() => this.drop(1000)); } // as in a browser, it says so later
}
Object.assign(globalThis, {
  location, WebSocket: Socket, sessionStorage: { getItem: () => 'k'.repeat(32) }, requestAnimationFrame() {},
  history: { pushState(_, __, to) { entries.splice(++at, Infinity, to); } },
  addEventListener(what, f) { heard[what] = f; },
  document: { getElementById: (id) => ({ ui, name })[id], querySelector: () => style },
  DOMParser: class { parseFromString() { return { getElementById: () => ({ innerHTML: 'as made' }), querySelector: () => style }; } },
  async fetch(url) {
    if (offline) throw new Error('offline');
    const room = url.match(/room=(.*)/)?.[1]; if (slow[room]) await wait(slow[room]);
    return { ok: true, text: async () => '', json: async () => ({ v: version, level: { id: `level of ${room || 'public'}` } }) };
  },
  play(keep, v) {
    const g = { v, keep, room: keep.room, level: keep.level.id, was: keep.data, on: keep.connected(), ui: ui.innerHTML, got: [], note() {}, frame() {}, message: (m) => g.got.push(m.t),
      stop() { g.stopped = true; return { people: [1] }; }, leave() { g.stopped = true; return { wide: true }; }, dispose() { g.disposed = true; }, playing: () => !g.paused };
    games.push(g); ui.innerHTML = `written in by ${games.length}`; return g;
  },
});
registerHooks({ resolve: (what, context, next) => (what.startsWith('/v/') ? { url: `data:text/javascript,export const start = (keep) => play(keep, ${what.match(/\d+/)[0]})`, shortCircuit: true } : next(what, context)) });
await import('./public/main.js');
const go = async (by) => { at += by; heard.popstate(); await wait(); }; // the browser's Back and Forward
const now = () => games.at(-1), line = () => sockets.at(-1);

// before Fight: the other room is shown, and nobody is joined to anything
const { keep } = now(); keep.enter('abcd'); await wait();
assert.equal(location.pathname, '/r/ABCD'); assert.equal(now().room, 'abcd'); assert.equal(now().level, 'level of abcd'); assert.equal(sockets.length, 0); assert(!now().on);
assert.deepEqual(now().was, { wide: true }, 'only what is their own goes along'); assert.equal(now().ui, 'as made', 'the page starts clean');
await go(-1); assert.equal(now().room, null); assert.equal(games.length, 3);

// while playing: the old line is closed and the new room joined under the same name and key
keep.connect('Ann'); assert.equal(line().open().room, null); line().say({ t: 'hi', v: 1 });
const first = line(), before = now(); keep.enter('3f9a0c7be1'); await wait();
assert(first.closed && before.stopped); assert(now().on, 'the menu knows at once that we are in'); assert.equal(sockets.length, 2); assert.deepEqual(line().open(), { t: 'join', name: 'Ann', key: 'k'.repeat(32), watch: false, room: '3f9a0c7be1' });
first.say({ t: 'kill' }); await wait(500);
assert.deepEqual(now().got, [], 'nothing from the room that was left'); assert.equal(sockets.length, 2, 'and no reconnecting to it');
keep.enter('3f9a0c7be1'); await wait(); assert.equal(entries.length, 2, 'already there');
await go(-1); assert.equal(now().room, null); assert.equal(line().open().room, null);
await go(1); assert.equal(now().room, '3f9a0c7be1'); assert.equal(line().open().room, '3f9a0c7be1');
keep.enter(null); await wait(); assert.equal(location.pathname, '/'); assert.equal(line().open().room, null); assert.equal(entries.length, 3, 'the way out is a step of its own, so Back returns to the room');

// a dropped line still comes back, to the room we are in, and not to one left while it was down
line().drop(1006); let n = sockets.length; await wait(500); assert.equal(sockets.length, n + 1); assert.equal(line().open().room, null);
line().drop(1006); keep.enter('efgh'); await wait(); n = sockets.length; assert.equal(line().open().room, 'efgh'); await wait(500); assert.equal(sockets.length, n);
// turned away from a full room, Back joins the public game again
line().say({ t: 'full' }); line().drop(1000); assert(!keep.connected()); await go(-1); assert.equal(line().open().room, null);

// a slow answer does not win over a later wish
slow.late = 120; keep.enter('late'); await wait(10); await go(-1); await wait(200); assert.equal(now().room, null); assert.equal(location.pathname, '/');
// without an answer we go all the same
offline = true; keep.enter('dark'); await wait(); assert.equal(now().room, 'dark'); assert.equal(line().open().room, 'dark'); offline = false;
// a newer version of the game is fetched on the way
version = 2; await go(-1); await wait(); assert.equal(now().v, 2); assert.equal(now().room, null); assert.equal(now().level, 'level of public'); assert.deepEqual(now().was, { wide: true });
assert(games.slice(0, -3).every((g) => g.disposed), 'what was replaced is cleared away');
// another tab of this browser goes into a room: a paused public game here is left, and Fight joins it again. One that is being played is not
const other = new BroadcastChannel('arena-rooms'), told = []; other.onmessage = ({ data }) => told.push(data); other.unref?.();
line().open(); line().say({ t: 'hi', v: 2 }); await wait(); n = games.length; other.postMessage('in a room'); await wait(50); assert.equal(games.length, n, 'it is being played');
now().paused = true; const was = line(), rested = now(); other.postMessage('in a room'); await wait(50);
assert.deepEqual(was.sent.at(-1), { t: 'leave' }); assert(was.closed && rested.stopped); assert(!keep.connected()); assert.deepEqual(now().got, ['elsewhere'], 'and the menu says so'); assert.equal(now().room, null);
n = sockets.length; await wait(500); assert.equal(sockets.length, n, 'no coming back by itself'); keep.connect('Ann'); assert.equal(line().open().room, null); line().say({ t: 'hi', v: 2 }); await wait(50); assert.deepEqual(told, [], 'pressing Fight asks nobody');
line().drop(1006); await wait(500); line().open(); line().say({ t: 'hi', v: 2 }); await wait(50); assert.deepEqual(told, ['anyone in a room?'], 'coming back by itself does');
keep.enter('abcd'); await wait(); line().open(); line().say({ t: 'hi', v: 2 }); await wait(50); assert.deepEqual(told.splice(1), ['in a room'], 'and a room is told to the other tabs');
assert.equal(loads, 0, 'the page was never loaded again');
console.log('changing rooms ok');
process.exit(0);
