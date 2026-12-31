// The Range Beam slows whoever is caught in its cone (`slow` and `slowFor` in level.js).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';
S.checkLevel(level); S.setLevel(level);
const idle = { f: 0, s: 0, jump: false, yaw: 0 };

{ // the Range Beam slows whoever is in it, people and bots, by the same amount for one beam or two, and not through a wall
  const real = Date.now, w = level.weapons.cone; let now = real(); Date.now = () => now;
  try {
    // the page has one handler for each message: two of the same name, and the later one silently wins
    const src = readFileSync(new URL('./public/game.js', import.meta.url), 'utf8').split('const on = {')[1].split('\n  };')[0], names = [...src.matchAll(/^    (\w+)\(/gm)].map((x) => x[1]);
    assert(names.includes('beamed') && new Set(names).size === names.length, `messages the page handles: ${names}`);
    const st = { level: 'pocket', bots: 0 }, page = {}, sim = create(st, level, { cast() {}, send(id, m) { if (m.t === 'beamed') { page[id].slowed = m.k; page[id].till = now + m.ms; page[id].told++; } } });
    const join = (name) => { const { id } = sim.join(name, name); page[id] = { told: 0 }; sim.enter(id, false); return st.players[id]; };
    const me = join('Me'), two = join('Two'), her = join('Her'), full = S.SPEED, slow = full * w.slow, at = [-15, 0.01, 15];
    const pace = (e) => Math.hypot(e.v[0], e.v[2]), near = (n, want, what) => assert(Math.abs(n - want) < 0.03 * full, `${what}: ${n}, not ${want}`);
    // she runs from side to side 8 m ahead, as her own browser would move her, for `ms`; `by` fire, and she is told what the server says
    const e = page[her.id]; let by = [], way = 1, wide = 1.2;
    const fresh = (z = 7) => { now += 9000; Object.assign(e, { p: [at[0], at[1], at[2] - 15 + z], v: [0, 0, 0], ground: true, flung: false, slowed: 1, till: 0, told: 0, swift: false }); for (const p of [me, two]) { p.p = [...at]; p.ammo.cone = 1; } };
    const go = (ms, input = {}, each) => { for (let t = 0; t < ms; t += 10) {
      now += 10; if (e.p[0] > at[0] + wide) way = -1; if (e.p[0] < at[0] - wide) way = 1;
      if (now >= e.till) e.slowed = 1; S.move(e, { ...idle, f: 1, yaw: -way * Math.PI / 2, ...input }, 0.01); her.p = [...e.p]; her.hp = 100;
      for (const p of by) if (now >= p.ready) sim.message(p.id, { t: 'fire', w: 'cone', d: [0, 0, -1] });
      each?.(t); } };
    const most = (ms, input) => { let top = 0; go(ms, input, () => { top = Math.max(top, pace(e)); }); return top; };
    fresh(); near(most(600), full, 'before the beam'); by = [me]; go(150); near(most(1000), slow, 'in the beam');
    by = []; const off = now; let back = 0; e.p[0] = at[0] - 1; way = 1; wide = 9; go(20); go(480, {}, () => { if (!back && pace(e) > 0.97 * full) back = now - off; }); assert(back > 150 && back <= w.slowFor + 60, `full speed again after ${back} ms`); wide = 1.2;
    fresh(); by = [me, two]; go(150); near(most(1000), slow, 'in two beams');
    fresh(); by = [me]; e.swift = true; go(150); near(most(1000), slow * S.SPEED_BOOST, 'with the speed power-up'); e.swift = false;
    fresh(); go(400, { crouch: true }); near(most(300, { crouch: true }), slow * S.LOW_SPEED, 'crouched');
    { // hopping is no way round it, also for someone who comes in at full speed; put back in the middle of the cone all the time
      let top = 0; const stay = () => { if (Math.abs(e.p[0] - at[0]) > 1.2) e.p[0] = at[0]; top = Math.max(top, pace(e)); }; wide = 9;
      fresh(); by = []; go(400, {}, stay); near(top, full, 'coming in'); by = [me]; go(1300, { jump: true }, stay); top = 0; go(1000, { jump: true }, stay); near(top, slow, 'hopping'); wide = 1.2;
    }
    { fresh(); by = []; go(400); const was = pace(e); go(10, { jump: true }); e.slowed = w.slow; e.till = now + 200; let least = 99; for (let i = 0; i < 15; i++) { S.move(e, { ...idle, jump: true, f: 1, yaw: Math.atan2(-e.v[0], -e.v[2]) }, 0.01); least = Math.min(least, pace(e)); } near(least, was, 'a jump already in the air'); }
    { fresh(); by = [me]; me.p = [-10, 0.01, -4]; at[0] = -10; e.p = [-10, 0.01, -14]; assert(S.rayWorld([-10, 1.6, -4], [0, 0, -1]) < 10); go(150); near(most(600), full, 'behind a wall'); assert.equal(e.told, 0, 'told nothing behind a wall'); }
    for (const p of [me, two, her]) p.away = now + 1e9; // and a bot, moved by the server
    st.bots = 1; for (let i = 0; i < 40; i++) { now += 1000 / 60; sim.tick(1 / 60, now); } const bot = Object.values(st.players).find((p) => p.bot && !p.dummy); assert(bot, 'no bot');
    me.away = 0; me.paused = 0; me.dead = false; const paces = { false: [], true: [] };
    for (const on of [false, true]) for (let i = 0, kept = 0; i < 20000 && paces[on].length < 400; i++) { // its speed, once it has been on its feet for a quarter of a second
      now += 1000 / 60; me.hp = 100; bot.hp = 100; bot.has = {}; me.ammo.cone = 1; me.bars = {}; me.p = on ? [bot.p[0], bot.p[1] + 0.01, bot.p[2] + 3] : [0, 60, 0];
      if (on && now >= me.ready) sim.message(me.id, { t: 'fire', w: 'cone', d: [0, -0.2, -1] });
      sim.tick(1 / 60, now); kept = bot.ground && !bot.flung && !S.beltAt(bot.p) && (bot.slowed < 1) === on ? kept + 1 : 0; if (kept > 15) paces[on].push(pace(bot));
    }
    assert(paces.true.length === 400, `a slowed bot on its feet: ${paces.true.length}`); const top = { free: Math.max(...paces.false), held: Math.max(...paces.true) }; // turning as it runs can add a little to either
    assert(top.free > 0.97 * full && top.held > 0.97 * slow && top.held < 0.88 * full, `a bot's best pace: ${top.free} free, ${top.held} in the beam`);
    { // the figures that walk about in the Sandbox, where anyone can try it
      const st = { level: 'sandbox', bots: 0 }, sim = create(st, level, { cast() {}, send() {} }), { id } = sim.join('Me', 'Me'); sim.enter(id, false); const me = st.players[id], paces = { false: [], true: [] };
      for (let i = 0; i < 60; i++) { now += 1000 / 60; sim.tick(1 / 60, now); } const her = Object.values(st.players).find((p) => p.wander === 'gun:rail'); assert(her, 'no walking figure');
      for (const on of [false, true]) for (let i = 0; i < 180; i++) {
        now += 1000 / 60; me.hp = 100; me.ammo.cone = 1; me.bars = {}; me.p = on ? [her.p[0], her.p[1] + 0.01, her.p[2] + 3] : [0, 0.05, 56];
        if (on && now >= me.ready) sim.message(id, { t: 'fire', w: 'cone', d: [0, -0.2, -1] });
        sim.tick(1 / 60, now); if (her.ground && i > 20) paces[on].push(pace(her));
      }
      const mid = (l) => l.sort((a, b) => a - b)[l.length >> 1], ratio = mid(paces.true) / mid(paces.false); assert(Math.abs(ratio - w.slow) < 0.03, `a walking figure in the beam keeps ${ratio} of its pace`);
    }
    console.log(`range beam slows ok: ${slow} m/s in it, ${full} again after ${back} ms`);
  } finally { Date.now = real; S.setLevel(level); }
}
