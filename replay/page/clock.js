// The time the game thinks it is. A replay must be able to stand still, run at half speed and be drawn one picture after
// another for a video, so the game's clocks and timers run on the match's time and not on the browser's. This file has to be
// loaded before any of the game's. `real` is what the browser had; the page's own controls use that.
export const real = { now: performance.now.bind(performance), setTimeout: setTimeout.bind(globalThis), clearTimeout: clearTimeout.bind(globalThis), setInterval: setInterval.bind(globalThis) };
let timers = new Map(), ids = 1e9;
export const clock = {
  run: real.now(), // what performance.now() says: only ever goes forward
  wall: Date.now(), // what Date.now() says: the time on the server when this was played
  step(ms) {
    const to = clock.run + ms;
    for (let i = 0; i < 10000; i++) { // in the order they are due; the limit is for one that sets itself again at once
      let id = 0, next = null; for (const [k, t] of timers) if (t.at <= to && (!next || t.at < next.at)) { id = k; next = t; }
      if (!next) break;
      clock.run = Math.max(clock.run, next.at);
      if (next.every) next.at += next.every; else timers.delete(id);
      try { next.f(...next.args); } catch (e) { console.error(e); }
    }
    clock.run = to;
  },
  clear() { timers = new Map(); },
};
const later = (every) => (f, ms = 0, ...args) => { const wait = Math.max(every ? 4 : 0, +ms || 0); timers.set(++ids, { f, args, at: clock.run + wait, every: every ? wait : 0 }); return ids; };
const never = (id) => { timers.delete(id); };
export function takeOver(g = globalThis) {
  g.performance.now = () => clock.run; g.Date.now = () => Math.round(clock.wall);
  g.setTimeout = later(false); g.setInterval = later(true); g.clearTimeout = g.clearInterval = (id) => { never(id); real.clearTimeout(id); };
}
