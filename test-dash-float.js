// The Dash Beam makes whoever fired it lighter: `float` and `floatFor` in level.js, public/dash-float.js.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';
S.checkLevel(level);
const w = level.weapons.dash, off = { ...w, float: 0 }, idle = { f: 0, s: 0, jump: false, yaw: 0 }, UP = S.dir(0, 0.6), G = level.rules.gravity;
const floor = { min: [-200, -1, -200], max: [200, 0, 200], c: 0 }, flat = { ...level, levels: undefined, id: 'flat', name: 'Flat', boxes: [floor], pads: [], items: [], spawns: [[150, 0, 150]], noBots: true };
const near = (a, b, by, why) => assert(Math.abs(a - b) <= by, `${why}: ${a}, expected ${b}`);
const body = (p = [0, 120, 0]) => ({ p: [...p], v: [0, 0, 0], ground: false });
const pull = (e, dt) => { const was = e.v[1]; S.move(e, idle, dt); return (was - e.v[1]) / dt / G; }; // the share of gravity that worked on them in that step
const over = (e, dt) => { let t = 0; while (e.dash) { S.move(e, idle, dt); t += dt; } return t; };
assert(w.float === 0.2 && w.floatFor === 1000, 'a fifth, for a second');
S.setLevel(flat);

for (const dt of [1 / 125, 1 / 60, 1 / 30]) { // at every frame rate
  const e = body(); near(pull(e, dt), 1, 1e-6, 'before any dash'); S.dash(e, w, UP);
  assert.equal(e.float.share, w.float, 'lighter from the moment it is fired'); near(over(e, dt), w.lasts / 1000, dt + 1e-6, 'the dash lasts as long as ever'); near(e.float.left, w.floatFor / 1000, 1e-9, 'and its second starts when the dash is over');
  let t = 0, lost = 0; for (; t < 0.999 - dt; t += dt) { const k = pull(e, dt); near(k, 0.8, 1e-6, `${t} s after the dash`); lost += (1 - k) * dt; }
  while (t < 1.2) { lost += (1 - pull(e, dt)) * dt; t += dt; } near(lost, w.float * w.floatFor / 1000, 1e-6, 'a whole second of it, however the steps fall');
  near(pull(e, dt), 1, 1e-6, 'and their full weight after that'); assert(!('float' in e));
}
{ // the dash goes where it went before, and the fall after it is slower
  const a = body(), b = body(); S.dash(a, w, UP); S.dash(b, off, UP); over(a, 1 / 125); over(b, 1 / 125); assert.deepEqual(a.p, b.p, 'the same dash'); assert.deepEqual(a.v, b.v);
  const from = a.p[1]; for (let i = 0; i < 125; i++) { S.move(a, idle, 1 / 125); S.move(b, idle, 1 / 125); } near(a.p[1] - b.p[1], w.float * G / 2, 0.05, 'metres higher a second later'); console.log(`a second after a dash: ${(a.p[1] - from).toFixed(1)} m, without it ${(b.p[1] - from).toFixed(1)} m`);
}
{ // 0 turns it off, and so does leaving both values out
  for (const x of [off, { ...w, floatFor: 0 }, { ...w, float: undefined, floatFor: undefined }]) { const e = body(); S.dash(e, x, UP); assert(!e.float); over(e, 1 / 60); for (let i = 0; i < 90; i++) near(pull(e, 1 / 60), 1, 1e-6, 'never lighter'); }
  for (const x of [{ float: -0.1 }, { float: 1 }, { float: NaN }, { float: 0.2, floatFor: -1 }]) assert.throws(() => S.checkLevel({ ...level, weapons: { ...level.weapons, dash: { ...w, ...x } } }), /float/);
}
{ // a second dash starts the second again and does not add to it
  const e = body(); S.dash(e, w, UP); over(e, 1 / 60); for (let i = 0; i < 30; i++) S.move(e, idle, 1 / 60); near(e.float.left, 0.5, 0.001, 'half of it gone');
  S.dash(e, w, UP); over(e, 1 / 60); let n = 0; for (; n < 200; n++) { const k = pull(e, 1 / 60); if (k > 0.999) break; assert(k > 0.799, `never less than 80%: ${k}`); } near(n / 60, 1, 0.02, 'one second again');
}
{ // a jump in that second goes higher; a jump pad throws them as far as anybody
  const top = (x) => { const e = { p: [0, 1e-4, 0], v: [0, 0, 0], ground: true }; S.dash(e, x, [0, 0, -1]); over(e, 1 / 125); assert(e.ground); let most = 0; S.move(e, { ...idle, jump: true }, 1 / 125); while (!e.ground) { most = Math.max(most, e.p[1]); S.move(e, idle, 1 / 125); } return most; };
  near(top(w) / top(off), 1 / 0.8, 0.02, 'a quarter higher'); console.log(`a jump right after a dash: ${top(w).toFixed(1)} m high, without it ${top(off).toFixed(1)} m`);
  S.setLevel({ ...flat, pads: [{ p: [0, 0, -5], v: [0, 15, 4] }] });
  const land = (x) => { const e = { p: [0, 1e-4, 0], v: [0, 0, 0], ground: true }; S.dash(e, x, [0, 0, -1]); let i = 0; while (!e.flung) S.move(e, idle, 1 / 125); while (!e.ground && i++ < 1000) S.move(e, idle, 1 / 125); return e.p; };
  assert.deepEqual(land(w), land(off), 'a jump pad throws them where it is aimed'); S.setLevel(flat);
}
const real = Date.now; let now = real(); Date.now = () => now;
try { // on the server: a bot that dashed falls as a player does on their own page, nobody else is lighter, and it ends with them
  const st = { level: 'flat', bots: 0 }, sim = create(st, { ...flat, noBots: false }, { cast() {}, send() {} }), tick = (n = 1) => { while (n--) { now += 1000 / 60; sim.tick(1 / 60, now); } };
  const join = (name) => { const { id } = sim.join(name, name); sim.enter(id, false); return st.players[id]; }, me = join('Me'), her = join('Her');
  const go = (me) => {
    now += 5000; Object.assign(me, { p: [0, 60, 0], v: [0, 0, 0], dash: null, float: undefined, hp: 100, dead: false, ready: 0, ai: { thrown: true } }); me.ammo.dash = 5;
    sim.message(me.id, { t: 'fire', w: 'dash', d: UP }); assert(me.dash, 'it dashes'); for (let i = 0; me.dash && i < 60; i++) tick(); assert(!me.dash);
  };
  go(me); const page = body([0, 60, 0]); S.dash(page, w, UP); over(page, 1 / 60); me.p.forEach((x, i) => near(x, page.p[i], 0.01, 'both end in the same place'));
  assert(!her.float, 'only whoever fired'); assert.deepEqual(me.float, page.float, 'and both have the same second left');
  // a bot is moved by sim.js: its height follows the page's all the way through that second and after it
  st.bots = 1; tick(60); const bot = Object.values(st.players).find((p) => p.bot); assert(bot, 'a bot has come'); her.p = [150, 0, 150]; me.p = [150, 0, 140];
  go(bot); for (let i = 0; i < 80; i++) { tick(); S.move(page, idle, 1 / 60); near(bot.p[1], page.p[1], 0.05, `a bot ${i} ticks after its dash`); } assert(!bot.float); st.bots = 0;
  go(me); assert(me.float); me.hp = 0; me.dead = true; me.respawn = now; for (let i = 0; i < 300 && me.dead; i++) tick(); if (me.dead) sim.enter(me.id, false); assert(!me.dead && !me.float, 'whoever starts again has their full weight');
} finally { Date.now = real; S.setLevel(level); }
{ // the page drops it wherever it drops a dash: a new start, a seat, a pause
  const src = readFileSync(new URL('./public/game.js', import.meta.url), 'utf8'), n = src.split('delete me.dash;').length - 1; assert(n >= 4); assert.equal(src.split('delete me.dash; delete me.float;').length - 1, n);
  assert(!/float/i.test(readFileSync(new URL('./public/dials.js', import.meta.url), 'utf8').replace(/parseFloat|Float32\w*/g, '')), 'a value of the gun, not a setting of the room');
}
console.log('dash float ok: 80% gravity for a second after a dash, no adding up, off at 0');
