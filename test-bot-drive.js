// Bots at the wheel (bot-drive.js) shoot only where the vehicle's gun can point: on a hover bike along its nose, so they
// turn it to whoever they fight; from a buggy anywhere, because its gun turns on the roof.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import * as V from './public/vehicles.js';
import { create } from './sim.js';
import level from './level.js';

const real = Date.now; let now = real(); Date.now = () => now;
const off = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))), yawOf = (d) => Math.atan2(-d[0], -d[2]);
function play(id, kind, sec) {
  const base = S.allLevels(level).find((l) => l.id === id), yard = { ...level, ...base, levels: undefined, vehicles: base.vehicles.map((v) => ({ ...v, kind })) }; S.setLevel(yard);
  const out = { shots: 0, nose: 0, look: 0, across: 0, short: 0, far: 0, t: 0 }, st = { bots: 8, driving: true };
  const sim = create(st, yard, { send() {}, cast(m) {
    const d = m.w === 'bolts' && m.t === 'rocket' ? m.v : m.w === 'buggyrail' && m.t === 'rail' ? m.b.map((x, i) => x - m.a[i]) : null, p = d && st.players[m.by], c = p?.car && st.cars.list[p.car.id - 1]; if (!c) return;
    out.shots++; if (m.t === 'rail' && Math.hypot(...d) < 0.5) { out.short++; return; } // into the rock it stands against: places are sent in whole centimetres, so its direction is lost
    const yaw = yawOf(d); out.nose = Math.max(out.nose, off(yaw, c.yaw)); out.look = Math.max(out.look, off(yaw, p.yaw)); if (off(yaw, yawOf(c.v)) > 1) out.across++;
  } });
  for (let i = 0; i < 60 * sec; i++) { now += 1000 / 60; sim.tick(1 / 60, now); for (const c of st.cars.list) if (c.seats[0] && !c.back) { out.t += 1 / 60; out.far += Math.hypot(c.v[0], c.v[2]) / 60; } }
  return out;
}
for (const id of ['gulch', 'sirocco']) {
  const r = play(id, 'bike', 300); assert(V.KINDS.bike.fixed < 0.25);
  assert(r.nose <= V.KINDS.bike.fixed + 0.01, `${id}: a bot shot ${r.nose} rad off its bike's nose`); // 0.01: speeds are sent in whole centimetres
  assert(r.shots > 60, `${id}: only ${r.shots} shots`); assert(r.across > 0, `${id}: they never turn the nose to somebody beside or behind them`);
  assert(r.far / r.t > 12, `${id}: they ride at ${r.far / r.t} m/s`); console.log(`bots on ${id}'s bikes ok: ${r.shots} shots, at most ${(r.nose * 180 / Math.PI).toFixed(1)}° off the nose, at ${Math.round(r.far / r.t)} m/s`);
}
const buggy = play('gulch', 'buggy', 240); assert(!V.KINDS.buggy.fixed); assert(buggy.shots > 10 && buggy.nose > 1, 'the gun on the roof no longer turns');
assert(buggy.short <= buggy.shots * 0.02, `${buggy.short} of ${buggy.shots} beams end where they start: barrels in the rock?`); assert(buggy.look < 0.15, `a buggy's shot leaves ${buggy.look} rad from where its gun is seen to point`); console.log('bots in a buggy ok');
Date.now = real;
