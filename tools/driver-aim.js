// @scry.entry
// id: code.arena-driver-aim-tool~7e2a08f7
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "topic:bots", "bots", "hover-bike"]
// summary: >
//   Plays bot-only matches without a server and prints how far off the vehicle's nose bots at the wheel shoot, how many shots go behind it, and their kills and speed. ROOT measures another checkout. Also: driver-aim.js, bots fire backwards, shot angle, before and after.
// applies: >
//   measuring a change to how bots drive or shoot from a vehicle
// seeded_questions:
//   - "How do I measure where bots on a hover bike shoot?"
//   - "driver-aim.js before after"
// @scry.entry.end
// How far off the vehicle's nose do bots at the wheel shoot, and what do they hit? Bots only, on Normal:
//   node tools/driver-aim.js [seconds] [matches] [level,level] [kind]
// off: the angle between a shot and the way the vehicle points, seen from above. kills: with the vehicle's gun. rammed: by driving
// into someone. speed: along the way it goes. `kind` puts that vehicle in every place of the level. ROOT=<checkout> measures another version.
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const root = path.resolve(process.env.ROOT ?? path.join(import.meta.dirname, '..')), load = (f) => import(pathToFileURL(path.join(root, f)));
const [secs = 300, matches = 3, only = 'gulch,sirocco', kind] = process.argv.slice(2), DT = 1 / 60, skill = process.env.SKILL ?? 'normal';
const S = await load('public/shared.js'), { create } = await load('sim.js'), { default: level } = await load('level.js'), { KINDS } = await load('public/vehicles.js');
let now = 1e12, seed = 1; Date.now = () => now;
Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const deg = (x) => `${x.toFixed(1)}°`, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
for (const id of only.split(',')) {
  const base = S.allLevels(level).find((l) => l.id === id), yard = { ...level, ...base, levels: undefined, vehicles: base.vehicles.map((v) => ({ ...v, kind: kind ?? v.kind })) }, by = {};
  for (let k = 1; k <= matches; k++) {
    seed = k * 7919; S.setLevel(yard);
    const st = { bots: 8, driving: true, skill }, at = (kind) => (by[kind] ??= { off: [], t: 0, far: 0, kills: 0, rammed: 0 });
    const game = create(st, yard, { send() {}, cast(m) {
      if (m.t === 'kill') { const K = Object.keys(KINDS).find((k) => KINDS[k].name === m.w); if (K) at(K).rammed++; if (m.w === 'PLASMA BOLTS') at('bike').kills++; if (m.w === 'BUGGY RAIL') at('buggy').kills++; }
      if (m.w !== 'bolts' && m.w !== 'buggyrail') return;
      const p = st.players[m.by], c = p?.car && st.cars.list[p.car.id - 1]; if (!c) return;
      const d = m.t === 'rocket' ? m.v : m.t === 'rail' ? m.b.map((x, i) => x - m.a[i]) : null; if (d) at(c.kind).off.push(Math.abs(wrap(Math.atan2(-d[0], -d[2]) - c.yaw)) * 180 / Math.PI);
    } });
    for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); for (const c of st.cars.list) if (c.seats[0] && !c.back) { at(c.kind).t += DT; at(c.kind).far += Math.hypot(c.v[0], c.v[2]) * DT; } }
  }
  for (const [k, { off, t, far, kills, rammed }] of Object.entries(by)) {
    off.sort((a, b) => a - b); const share = (over) => `${Math.round(off.filter((x) => x > over).length / off.length * 100)}%`;
    console.log(`${id} ${k}: driven ${Math.round(t)} s at ${(far / t).toFixed(1)} m/s, ${off.length} shots, off by ${deg(off[off.length >> 1] ?? 0)} in the middle and ${deg(off.at(-1) ?? 0)} at most, ${share(10)} over 10°, ${share(90)} behind it; ${kills} kills, ${rammed} rammed`);
  }
}
