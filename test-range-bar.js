// How long the Range Beam fires from a full bar (`burst` and `refill` in level.js, which refills while it fires).
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';
S.checkLevel(level); S.setLevel(level);

const real = Date.now, w = level.weapons.cone; let now = real(); Date.now = () => now;
try {
  const shots = [], st = { level: 'pocket', bots: 0 }, sim = create(st, level, { cast(m) { if (m.t === 'cone') shots.push({ at: now, k: m.k }); }, send() {} });
  const { id } = sim.join('Me', 'Me'); sim.enter(id, false); const me = st.players[id];
  // Hold it for `ms`. A page only fires when it draws, so its shots come a little further apart than `reload`: `apart` ms.
  const hold = (ms, apart, haste = 1) => {
    now += 60000; me.p = [-15, 0.01, 15]; me.ammo.cone = 1; me.has = haste < 1 ? { haste: now + 1e6 } : {}; shots.length = 0;
    const from = now; let bar, next = now;
    while (now < from + ms) { if (now >= next && !S.charge(w, bar, now, haste).dry) { bar = S.drain(w, bar, now, haste); next = now + apart; sim.message(id, { t: 'fire', w: 'cone', d: [0, 0, -1] }); } now += 1; }
    const gap = shots.findIndex((s, i) => i && s.at - shots[i - 1].at > apart * 1.3);
    return { lasts: (gap < 0 ? ms : shots[gap - 1].at - from) / 1000, from, shots: [...shots] };
  };
  const took = [100, 108, 117].map((apart) => hold(12000, apart).lasts); // the fastest there is, a usual screen, a slow one
  assert(took.every((s) => s > 4.3 && s < 6.2) && Math.abs(took[1] - 5) < 0.4, `a full bar lasts about five seconds: ${took}`);
  const { shots: all, from, lasts } = hold(12000, 108), full = all.filter((s) => s.k === 1 && s.at - from <= lasts * 1000);
  assert((full.at(-1).at - full[0].at) / 1000 > 2.5, `most of it at full damage: ${full.length} shots`);
  // empty, it cools within a second or so and only sputters, for as long as the button is held
  const late = all.filter((s) => s.at - from > (lasts + 2) * 1000); assert(late.length > 5 && late.every((s) => s.k < 0.2), `empty, it is still hot: ${late.map((s) => s.k)}`);
  // let go after a long hold and it is cold again within about half a second, as after a short one
  hold(4000, 108); now += 750; sim.message(id, { t: 'fire', w: 'cone', d: [0, 0, -1] }); assert.equal(shots.at(-1).k, 0, 'still hot after letting go');
  const quick = hold(6000, 54, 0.5); assert(quick.shots.at(-1).k === 1, 'with Overdrive it stays hot');
  console.log(`range beam bar ok: a full one lasts ${took.map((s) => s.toFixed(1)).join(', ')} s at 100, 108 and 117 ms a shot`);
} finally { Date.now = real; }
