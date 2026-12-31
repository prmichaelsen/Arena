// @scry.entry
// id: code.arena-kit-bots-tool~73b04261
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:weapon-kits", "weapon-kits", "topic:bots", "bots"]
// summary: >
//   Plays bot-only ArenaCraft matches without a server with each set of weapons (Normal, Shotty Snipers, Railgun Insta-kill) and prints for every level frags a
//   minute, how many seconds a bot lives, how many shots hit and what killed. Also: bot benchmark, kit-bots.js, insta-kill bots too deadly, how long do I live.
// rationale: >
//   Bots with a gun that kills in one hit had to be toned down by measuring.
// applies: >
//   changing how bots play Shotty Snipers or Railgun Insta-kill, adding a kit, adding a level
// seeded_questions:
//   - "How deadly are ArenaCraft's bots in Railgun Insta-kill?"
//   - "kit-bots.js frags per minute"
// @scry.entry.end
//   node tools/kit-bots.js [seconds] [level,level] [skill] [mode] [bots] [kit,kit]
import * as S from '../public/shared.js';
import { KITS } from '../public/kits.js';
import level from '../level.js';
import { create } from '../sim.js';

const [secs = 300, only, skill = 'normal', mode = 'deathmatch', bots = 5, kits] = process.argv.slice(2), DT = 1 / 60;
let now = 1e12, seed = 1; Date.now = () => now;
Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
console.log('level      kit     frags/min  a life  hits  killed by');
for (const { id } of S.allLevels(level)) {
  if (only && only !== 'all' && !only.split(',').includes(id)) continue;
  for (const kit of kits?.split(',') ?? Object.keys(KITS)) {
    seed = 7919; let frags = 0, deaths = 0, shots = 0, hits = 0; const by = {};
    const st = { level: id, kit, mode, skill, bots: +bots, botsHere: +bots }, game = create(st, level, {
      send(to, m) { if (m.t === 'hit') hits++; },
      cast(m) { if (m.t === 'rail' && !m.n) shots++; if (m.t === 'kill') { deaths++; if (m.by !== m.who) frags++; by[m.w] = (by[m.w] || 0) + 1; } } });
    for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); }
    console.log(id.padEnd(10), kit.padEnd(7), (frags / secs * 60).toFixed(1).padStart(9), `${(bots * secs / Math.max(1, deaths)).toFixed(0)}s`.padStart(7), `${Math.round(100 * hits / Math.max(1, shots))}%`.padStart(5), '', Object.entries(by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join(', '));
  }
}
