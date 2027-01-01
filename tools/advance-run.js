// How long a bot needs from a place to a circle of Advance with nobody in its way, in seconds, or Infinity when it is not there after `most`:
// what a way on foot is worth shows only when somebody goes it, with its jump pads and lifts. Leaves the level `id` set.
import { inside } from '../mode-hill.js';
import level from '../level.js';
import { create } from '../sim.js';

export function runner(id) {
  const clock = Date.now, luck = Math.random; let now = 1e12;
  const st = { level: id, mode: 'advance', bots: 2, botsHere: 2, skill: 'hard' }, game = create(st, level, { send() {}, cast() {} });
  const ours = (f) => { Date.now = () => now; let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; try { return f(); } finally { Date.now = clock; Math.random = luck; } };
  const tick = () => game.tick(1 / 60, now += 1000 / 60);
  ours(() => { for (let i = 0; i < 90; i++) tick(); });
  return (s, z, i, most = 15) => ours(() => {
    const [b, other] = Object.values(st.players).filter((p) => p.team !== undefined).sort((a, c) => (c.team === st.m.attack) - (a.team === st.m.attack));
    Object.assign(other, { dead: true, respawn: Infinity });
    Object.assign(b, { p: [s[0], s[1] + 0.05, s[2]], v: [0, 0, 0], dead: false, hp: 100, has: {}, ai: {}, hist: [], dash: null, shoved: null, yaw: Math.atan2(s[0] - z.p[0], s[2] - z.p[2]), epoch: b.epoch + 1 });
    for (let t = 0; t < most * 60; t++) { Object.assign(st.m, { on: i, k: 0, rest: 0, until: now + 1e6, ends: now + 1e7 }); tick(); if (b.dead) return Infinity; if (inside(b, z)) return t / 60; }
    return Infinity;
  });
}
