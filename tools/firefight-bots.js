// @scry.entry
// id: code.arena-firefight-bots~a7fc954d
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arenacraft", "arenacraft", "topic:firefight", "firefight", "balance", "bots", "tool"]
// summary: >
//   Plays whole matches of ArenaCraft's firefight with bots in place of people and prints how many are won, how long they last, the lives lost and how far the vein
//   got. Also: tools/firefight-bots.js, balance of the waves, seconds a wave, creatures cut off, grown, fell, one person with three helpers, runs round the level,
//   longest wave, share of time that crabs near people stand, scuttle and sprint.
// applies: >
//   balancing the waves, trying the firefight on another level, changing a stage's numbers
// seeded_questions:
//   - "How do I balance ArenaCraft's firefight with bots?"
//   - "How often do bots win the firefight?"
// @scry.entry.end
// node tools/firefight-bots.js <level> <people> <skill> [matches] [helpers] [set]
//   people: how many, or several as 1,2,4,8; helpers: bots beside them, which cost no lives, or `auto` for as many as the game adds; set: the room's own numbers, as health=150,pause=20
//   e.g. node tools/firefight-bots.js firefight-yard 1,2,4,8 normal 10
import level from '../level.js';
import * as S from '../public/shared.js';
import { create } from '../sim.js';
import { WAVES, lengthOf } from '../public/firefight.js';
import { nestWays } from '../firefight-ways.js';

const [id = 'firefight-yard', sizes = '1,2,4,8', skill = 'normal', runs = 10, helpers = 0, set = ''] = process.argv.slice(2), DT = 1 / 60, LONGEST = 40 * 60, NEAR = 45; // NEAR: m from a person within which it counts how fast the crabs go
const on = S.allLevels(level).find((l) => l.id === id); if (!on?.nests) { console.error(`no level ${id} with nests`); process.exit(1); }
const ways = nestWays(on), lost = ways.filter((w) => !Number.isFinite(w.vein + w.end)); for (const w of lost) console.log(`NO WAY for a ${w.stage} from ${w.nest}: ${w.vein} m to the vein, ${w.end} m to its end`);
const clock = Date.now; let seed = 1, now = 1e12; Date.now = () => now; Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const fire = Object.fromEntries(set.split(',').filter(Boolean).map((x) => x.split('=')).map(([k, v]) => [k, +v]));

function match(n, run) {
  seed = 1000 * n + run; const extra = helpers === 'auto' ? Math.max(0, 4 - n) : +helpers, said = [], st = { level: id, mode: 'firefight', skill, bots: n + extra, fire }, sim = create(st, level, { send() {}, cast: (m) => { if (m.t === 'firefight' || m.t === 'over' || (m.t === 'slain' && m.w === 'VOID') || (m.t === 'kill' && m.w === 'VOID')) said.push({ ...m, at: now }); } });
  const all = () => Object.values(st.players), from = now, real = clock(), pace = { still: 0, scuttle: 0, sprint: 0, air: 0 }; let most = 0, worst = 0;
  for (let i = 0; i < LONGEST / DT; i++) {
    now += DT * 1000; const t = clock(); sim.tick(DT, now); worst = Math.max(worst, clock() - t);
    if (i < 3000) { let k = 0; for (const p of all()) if (p.bot && !p.beast && k++ < n) p.standin = true; }
    if (i % 6 === 0) for (const c of all()) if (c.beast === 'crab' && all().some((p) => !p.beast && !p.dead && Math.hypot(...p.p.map((v, a) => v - c.p[a])) < NEAR)) { const v = Math.hypot(c.v[0], c.v[2]); pace[!c.ground ? 'air' : v < 1 ? 'still' : v < 8 ? 'scuttle' : 'sprint']++; }
    if (i % 30 === 0) most = Math.max(most, all().filter((p) => p.beast).length);
    if (said.at(-1)?.t === 'over') break;
  }
  const over = said.find((m) => m.t === 'over'), m = st.m, took = []; let begun = 0; for (const s of said) { if (s.what === 'wave') begun = s.at; if (s.what === 'clear' || s.t === 'over') took.push((s.at - begun) / 1000); }
  return { why: over?.fire.why ?? 'slow', won: !!over?.fire.won, mins: (now - from) / 60000, wave: m.wave, deaths: m.deaths, lives: m.lives, top: m.top, grown: m.grown, freed: m.freed, most, took, pace, fell: said.filter((s) => s.t === 'slain').length, bots: said.filter((s) => s.t === 'kill').length, ms: (clock() - real) / ((now - from) / 1000 / DT), worst };
}
console.log(`${on.name}, ${skill} bots, ${helpers} helpers${set ? `, ${set}` : ''}. The vein's way is ${lengthOf(on.vein).toFixed(0)} m`);
console.log('people  matches  won  lost: vein lives slow  minutes  lives lost  vein most, m (mean)  cut off  grown  fell: creatures bots  alive at once  ms a step  seconds a wave, 1 to ' + WAVES.length + ', and the longest;  crabs near people: stand, 1 to 8 m/s, faster, in the air');
for (const n of sizes.split(',').map(Number)) {
  const all = Array.from({ length: +runs }, (_, i) => match(n, i)), mean = (f) => all.reduce((s, r) => s + f(r), 0) / all.length, count = (why) => all.filter((r) => r.why === why).length, c = (x, w, d) => (d === undefined ? String(x) : x.toFixed(d)).padStart(w);
  const secs = WAVES.map((_, i) => { const l = all.map((r) => r.took[i]).filter(Number.isFinite); return l.length ? Math.round(l.reduce((a, b) => a + b) / l.length) : '-'; });
  const share = () => { const sum = ['still', 'scuttle', 'sprint', 'air'].map((k) => all.reduce((s, r) => s + r.pace[k], 0)), of = sum.reduce((a, b) => a + b) || 1; return sum.map((x) => `${Math.round(100 * x / of)}%`).join(' '); };
  console.log(c(n, 6), c(all.length, 8), c(all.filter((r) => r.won).length, 4), c(count('vein'), 11), c(count('lives'), 5), c(count('slow'), 4), c(mean((r) => r.mins), 8, 1), c(mean((r) => r.deaths), 11, 1), c(`${Math.max(...all.map((r) => r.top)).toFixed(0)} (${mean((r) => r.top).toFixed(0)})`, 20), c(mean((r) => r.freed), 8, 1), c(mean((r) => r.grown), 6, 1), c(mean((r) => r.fell), 16, 1), c(mean((r) => r.bots), 4, 1), c(Math.max(...all.map((r) => r.most)), 14), c(mean((r) => r.ms), 10, 2), ' ', secs.join(' '), ' longest', Math.round(Math.max(...all.flatMap((r) => r.took))), ' ', share());
}
