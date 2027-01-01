// How Outbreak goes with bots alone: `node tools/outbreak-bots.js [bots] [seconds] [skill] [level ...]`. For each level: how many survivors a round
// starts with and how many of them are left at its end, how many rounds end with everyone infected, how often the infected attack for each one they
// kill, and how many of them fall off the level a minute.
import level from '../level.js';
import * as S from '../public/shared.js';
import { create } from '../sim.js';

const [bots = 8, secs = 400, skill = 'normal', ...ids] = process.argv.slice(2), DT = 1 / 60, real = Date.now.bind(Date);
let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
console.log('level       rounds  start  left  all infected  attacks/kill  falls/min  ms/tick');
for (const id of ids.length ? ids : S.allLevels(level).map((l) => l.id)) {
  const st = { level: id, mode: 'outbreak', skill, bots: +bots, botsHere: +bots }, n = { rounds: 0, left: 0, none: 0, attacks: 0, kills: 0, falls: 0 }; let from = 0, ticks = 0;
  const sick = (i) => st.players[i]?.sick;
  const game = create(st, level, { send() {}, cast(m) {
    if (m.t === 'outbreak' && m.what === 'end') { n.rounds++; n.left += m.left; n.none += !m.left; }
    if (m.t === 'outbreak' && m.what === 'turned') n.kills++;
    if ((m.t === 'dash' || m.t === 'pulse') && sick(m.by)) n.attacks++;
    if (m.t === 'kill' && m.w === 'VOID' && sick(m.who)) n.falls++;
  } });
  const t0 = real(); while (ticks * DT < secs) { now += DT * 1000; game.tick(DT, now); ticks++; }
  from = bots - Math.max(1, Math.round(bots / 4)); const f = (x, d = 1, w = 7) => x.toFixed(d).padStart(w);
  console.log(id.padEnd(10), f(n.rounds, 0), f(from, 0, 6), f(n.left / n.rounds, 1, 5), f(n.none / n.rounds * 100, 0, 12) + '%', f(n.attacks / (n.kills || 1), 1, 13), f(n.falls / secs * 60, 1, 10), f((real() - t0) / ticks, 2, 8));
}
