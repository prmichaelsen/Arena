// @scry.entry
// id: code.arena-flag-bots-tool~74e26964
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:capture-the-flag", "capture-the-flag", "topic:bots", "bots"]
// summary: >
//   Plays bot-only Capture the Flag without a server and prints, for each ArenaCraft level, how often the flags are taken, brought home and returned, how matches end and frags a minute. Also: bot benchmark, captures a minute, flag spots, how far apart are the flags.
// applies: >
//   moving a flag, changing how bots play Capture the Flag, adding a level
// seeded_questions:
//   - "How many flags do ArenaCraft bots capture in a match?"
//   - "flag-bots.js captures per level"
// @scry.entry.end
// How well do bots play Capture the Flag? Bots only, on Normal, on every level or the ones named:
//   node tools/flag-bots.js [seconds] [matches] [level,level] [bots]
// taken, home, back: how often a flag was taken, brought home for a point, and returned by its own team. m0, m1: points of magenta and
// cyan. Matches follow one another as in the game, so `ends` says how long each took.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(process.env.ROOT ?? path.join(import.meta.dirname, '..')), load = (f) => import(pathToFileURL(path.join(root, f)));
const [secs = 600, matches = 1, only, bots] = process.argv.slice(2), DT = 1 / 60;
const S = await load('public/shared.js'), { create } = await load('sim.js'), { default: level } = await load('level.js');
let now = 1e12, seed = 1; Date.now = () => now;
Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
console.log('level      bots taken  home  back   m0   m1  frags/min  ends');
for (const { id, fill, noBots } of S.allLevels(level)) {
  if (only && !only.split(',').includes(id)) continue;
  const n = { take: 0, score: 0, return: 0, team: [0, 0], frags: 0 }, ends = []; let count = 0;
  for (let k = 1; k <= matches; k++) {
    seed = k * 7919; let from = now;
    const st = { level: id, mode: 'flag', skill: 'normal', ...(bots ? { bots: +bots, botsHere: +bots } : noBots ? { botsHere: 6 } : {}) }, game = create(st, level, { send() {}, cast(m) {
      if (m.t === 'kill' && m.by !== m.who) n.frags++;
      if (m.t === 'flag') { if (m.what in n) n[m.what]++; if (m.what === 'score') n.team[1 - m.team]++; }
      if (m.t === 'over') ends.push(`${Math.round((now - from) / 1000)}s ${st.score.join('-')}`); if (m.t === 'start') from = now;
    } });
    for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); }
    count = Object.values(st.players).filter((p) => p.bot && !p.dummy && !p.flyer && !p.wander).length;
  }
  console.log(id.padEnd(10), ...[count, n.take, n.score, n.return, ...n.team].map((x) => String(x).padStart(4)), (n.frags / secs / matches * 60).toFixed(1).padStart(9), ' ', ends.join(', '));
}
