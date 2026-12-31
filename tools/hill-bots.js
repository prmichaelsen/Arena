// @scry.entry
// id: code.arena-hill-bots-tool~aaac44f3
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:king-of-the-hill", "king-of-the-hill", "topic:bots", "bots"]
// summary: >
//   Plays bot-only King of the Hill matches without a server and prints, for each level, how much time bots spend in the circle, how much of it somebody is there, and frags a minute. ROOT measures another checkout, PLACES=1 adds a line for each place of the hill. Also: hill on one platform, bot benchmark, before and after, measure bots.
// applies: >
//   measuring a change to the bots in King of the Hill
// seeded_questions:
//   - "How do I measure how well bots hold the hill?"
//   - "hill-bots.js before after"
// @scry.entry.end
// How well do bots play King of the Hill? Bots only, on Normal, on every level or the ones named:
//   node tools/hill-bots.js [seconds] [matches] [level,level]
// in: share of the time bots spend in the circle (dead ones do not count). held: share of the circle's time with at least one bot in it.
// alone: share of it that scores. frags: per minute, all bots together. ROOT=<checkout> measures another version.
// PLACES=1 adds a line for each place: how often the hill was there, and `first`, the seconds until the first bot got there.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(process.env.ROOT ?? path.join(import.meta.dirname, '..')), load = (f) => import(pathToFileURL(path.join(root, f)));
const [secs = 240, matches = 2, only] = process.argv.slice(2), DT = 1 / 60;
const S = await load('public/shared.js'), { create } = await load('sim.js'), { inside } = await load('mode-hill.js'), { default: level } = await load('level.js');
let now = 1e12, seed = 1; Date.now = () => now;
Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const pc = (x) => `${Math.round(x * 100)}%`.padStart(5), all = { bot: 0, in: 0, t: 0, held: 0, alone: 0, frags: 0 };
console.log('level         in  held alone  frags/min');
for (const { id } of S.allLevels(level)) {
  if (only && !only.split(',').includes(id)) continue;
  const n = { bot: 0, in: 0, t: 0, held: 0, alone: 0, frags: 0 }, spots = new Map();
  for (let k = 1; k <= matches; k++) {
    seed = k * 7919; let zone = null, was = '', since = 0, came = false;
    const st = { level: id, mode: 'hill', skill: 'normal', botsHere: 5 }, game = create(st, level, { send() {}, cast(m) { if (m.t === 'kill' && m.by !== m.who) n.frags++; if (m.t === 's') zone = m.gm?.marks[0]; } });
    for (let i = 0; i < secs / DT; i++) {
      now += DT * 1000; game.tick(DT, now);
      if (i < 15 / DT || st.overUntil || !zone) continue; // the bots come in one by one
      const bots = Object.values(st.players).filter((p) => p.bot && !p.dead && !p.dummy && !p.flyer && !p.wander), who = bots.filter((p) => inside(p, zone)).length;
      n.t += DT; n.bot += bots.length * DT; n.in += who * DT; if (who) n.held += DT; if (who === 1) n.alone += DT;
      if (!process.env.PLACES) continue;
      const key = zone.p.join(', '), q = spots.get(key) ?? { t: 0, held: 0, bot: 0, in: 0, times: 0, first: 0 }; spots.set(key, q);
      if (key !== was) { was = key; since = q.t; came = false; q.times++; }
      if (who && !came) { came = true; q.first += q.t - since; }
      q.t += DT; q.bot += bots.length * DT; q.in += who * DT; if (who) q.held += DT;
    }
  }
  for (const k in n) all[k] += n[k];
  console.log(id.padEnd(10), pc(n.in / n.bot), pc(n.held / n.t), pc(n.alone / n.t), (n.frags / n.t * 60).toFixed(1).padStart(8));
  for (const [key, q] of spots) console.log(`  ${key}`.padEnd(22), 'in', pc(q.in / q.bot), 'held', pc(q.held / q.t), `first ${(q.first / q.times).toFixed(0)} s, ${q.times} times`);
}
console.log('all'.padEnd(10), pc(all.in / all.bot), pc(all.held / all.t), pc(all.alone / all.t), (all.frags / all.t * 60).toFixed(1).padStart(8));
