// The Energy Laser comes back as late as the sniper on every map that is played on; in the Sandbox everything is back soon.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';

const all = S.allLevels(level), of = (l, gun) => l.items.filter((i) => i.gun === gun), vantage = all.find((l) => l.id === 'vantage3');
const sniper = of(vantage, 'sniper')[0].wait;
assert.equal(sniper, 90000);
assert.equal(of(vantage, 'laser').length, 2);
for (const l of all) for (const i of of(l, 'laser')) assert.equal(i.wait, l.id === 'sandbox' ? 3000 : sniper, `the Energy Laser on ${l.name}`);

// And in a match on Vantage: taken, it is gone for 90 s and then there again.
const real = Date.now; let now = 1e12; Date.now = () => now;
try {
  const st = { level: 'vantage3', bots: 0 }, game = create(st, level, { send() {}, cast() {} });
  const p = st.players[game.join('Tester', 'a key').id], tick = () => { now += 1000 / 60; game.tick(1 / 60, now); };
  game.enter(p.id, false);
  const n = S.items.findIndex((i) => i.gun === 'laser'), at = S.items[n].p, stand = () => { p.p = [...at]; p.v = [0, 0, 0]; };
  stand(); tick(); assert(p.ammo.laser > 0, 'taken');
  const taken = now; p.ammo.laser = 0;
  while (!p.ammo.laser && now < taken + 120000) { stand(); tick(); }
  assert(Math.abs(now - taken - sniper) < 100, `back after ${(now - taken) / 1000} s`);
  console.log(`energy laser ok: on Vantage it is back ${Math.round((now - taken) / 1000)} s after it is taken, like the sniper`);
} finally { Date.now = real; S.setLevel(level); }
