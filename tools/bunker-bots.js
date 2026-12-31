// Where bots go in Sirocco's two bunkers, and where they get stuck: bot-only matches, faster than life.
// node tools/bunker-bots.js [minutes] [bots]
import * as S from '../public/shared.js';
import { create } from '../sim.js';
import level from '../level.js';
import { part } from '../sirocco-bunker.js';

const [minutes = 30, bots = 10] = process.argv.slice(2).map(Number);
S.checkLevel(level); S.setLevel(S.allLevels(level).find((l) => l.id === 'sirocco'));
const real = Date.now; let now = 9e11; Date.now = () => now;
let kills = 0; const st = { level: 'sirocco', bots }, sim = create(st, level, { cast(m) { if (m.t === 'kill') kills++; }, send() {} }), all = {}, since = {}, was = {}; let lived = 0;
const of = (k) => (all[k] ??= { time: 0, visits: 0, stuck: 0, idle: 0, longest: 0, at: null });
for (let i = 0; i < 3600 * minutes; i++) {
  now += 1000 / 60; sim.tick(1 / 60, now); if (i % 30) continue;
  for (const p of Object.values(st.players)) {
    if (p.dead) { delete since[p.id]; was[p.id] = null; continue; }
    lived += 0.5; const k = p.car ? 'driving' : part(p.p) ?? 'open ground', o = of(k); o.time += 0.5; if (was[p.id] !== k) o.visits++; was[p.id] = k;
    const a = since[p.id] ??= { p: [...p.p], t: now };
    if (Math.hypot(...p.p.map((v, c) => v - a.p[c])) > 3 || (p.holds && p.ammo.sniper > 0)) { a.p = [...p.p]; a.t = now; } // whoever snipes from a perch stands still on purpose
    if (now - a.t > 5000) { o.stuck += 0.5; if (!p.ai.foe) o.idle += 0.5; } if (now - a.t > o.longest) { o.longest = now - a.t; o.at = p.p.map((v) => Math.round(v * 10) / 10); }
  }
}
Date.now = real;
console.log(`${minutes} minutes, ${bots} bots, ${kills} kills. Seconds lived, visits, seconds within 3 m for over 5 s, of those with nobody to fight, longest`);
for (const [k, o] of Object.entries(all).sort((a, b) => b[1].time - a[1].time)) console.log(k.padEnd(13), String(Math.round(o.time)).padStart(6), `${(o.time / lived * 100).toFixed(1)}%`.padStart(6), String(o.visits).padStart(5), String(o.stuck).padStart(6), String(o.idle).padStart(6), (o.longest / 1000).toFixed(1).padStart(6), o.at?.join(', '));
