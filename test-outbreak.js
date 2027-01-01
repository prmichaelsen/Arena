// The Dash Beam of the infected in Outbreak: unlimited, theirs alone, kept from the guns on the map, and bots that use it without falling off.
// `node test-outbreak.js`. Drives sim.js directly; that a round spreads and ends is in test-modes.js.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { SICK_GUN } from './public/modes.js';
import { KITS } from './public/kits.js';
import { dashTime, safeDash } from './bot-dash.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
let seed = +(process.env.SEED ?? 1); Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60, W = level.weapons[SICK_GUN];
const flat = { ...level, id: 'sandbox', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], items: [{ p: [30, 0, 30], gun: 'grenade', wait: 1000 }, { p: [30, 0, -30], gun: 'dash', wait: 1000 }], crates: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
function arena(l, st) {
  const log = [], game = create(st, l, { send: (to, m) => log.push({ to, ...m }), cast: (m) => log.push(m.t === 'kill' ? { ...m, sick: !!st.players[m.who]?.sick } : m) });
  const run = (secs, each) => { for (let i = 0; i < secs / DT; i++) { now += DT * 1000; game.tick(DT, now); each?.(); } };
  return { st, game, log, run, all: () => Object.values(st.players), join: (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return st.players[id]; },
    fire: (p, w, d = [0, 0, -1]) => game.message(p.id, { t: 'fire', w, d }) };
}
const put = (p, at, more) => Object.assign(p, { p: [...at], v: [0, 0, 0], hist: [], ready: 0, cool: {}, dead: false, dash: null, ...more });
assert(W.ammo && W.kind === 'dash', 'elsewhere it holds a few shots');

for (const kit of Object.keys(KITS)) {
  const a = arena(flat, { mode: 'outbreak', kit, bots: 0 }), four = ['A', 'B', 'C', 'D'].map((n) => a.join(n)); a.st.nextMode = { id: 'outbreak', at: now }; a.run(0.1);
  const z = four.find((p) => p.sick), p = four.find((q) => !q.sick), apart = () => four.forEach((q, i) => put(q, [i * 20 - 30, 0.01, 60], { hp: 100 }));
  const dashes = () => a.log.filter((m) => m.t === 'dash').length, seen = (q) => a.log.findLast((m) => m.t === 's').ps.find((r) => r[0] === q.id);
  // as often as the gun's own wait allows, without end
  apart(); a.log.length = 0; for (let i = 0; i < 40; i++) { put(z, [0, 0.01, -60]); z.ready = 0; a.fire(z, 'dash'); a.run(0.05); } assert.equal(dashes(), 40, `${kit}: 40 dashes, four times what the gun holds`);
  put(z, [0, 0.01, -60]); a.log.length = 0; for (let t = 0; t < 9; t += DT) { a.fire(z, 'dash'); a.run(DT); } assert(Math.abs(dashes() - 9000 / W.reload) <= 1, `${kit}: ${dashes()} dashes in 9 s`);
  assert.equal(seen(z)[13], 'dash', 'others see it in their hands');
  // no other gun, neither their own nor one from the map
  apart(); a.log.length = 0; for (const at of [[30, 0.01, 30], [30, 0.01, -30]]) { put(z, at); a.run(0.1); } assert(!a.log.some((m) => m.t === 'item'), `${kit}: guns on the map stay where they are`); assert.deepEqual(z.ammo, {});
  for (const w of Object.keys(level.weapons)) if (w !== 'dash') { z.ready = 0; a.fire(z, w); } assert(!a.log.some((m) => ['rail', 'rocket', 'pulse', 'cone', 'dash'].includes(m.t)), `${kit}: nothing but the Dash Beam`);
  // survivors have none, unless they find one, and theirs runs out
  put(p, [0, 0.01, 0]); a.fire(p, 'dash'); assert(!p.dash, `${kit}: a survivor has none`);
  if (kit === 'normal') { put(p, [30, 0.01, -30]); a.run(0.1); assert.equal(p.ammo.dash, W.ammo); put(p, [0, 0.01, 0]); a.fire(p, 'dash'); assert.equal(p.ammo.dash, W.ammo - 1, 'a survivor who finds one has the usual shots'); }
  // whoever turns has it at once, and no longer once a new round makes them a survivor again
  apart(); put(z, [0, 0.01, 0]); put(p, [0, 0.01, -12], { hp: 50 }); a.fire(z, 'dash'); a.run(0.5); assert(p.sick, `${kit}: a kill infects`); assert.equal(a.log.findLast((m) => m.t === 'kill').w, W.name);
  a.run(2.5); assert(!p.dead); put(p, [0, 0.01, 0]); a.fire(p, 'dash'); assert(p.dash, `${kit}: whoever turned dashes`);
  // the page gets the gun with the level, and lists it only where it lies on the map
  const page = JSON.parse(JSON.stringify(a.game.level)); S.setLevel(page); assert.equal(S.WEAPONS.dash.kind, 'dash'); assert.equal(Object.keys(S.WEAPONS).includes('dash'), !KITS[kit].guns, kit);
}
console.log('the infected have the Dash Beam, without end and with nothing beside it, with every set of weapons');

{ // in deathmatch it is as it was
  const a = arena(flat, { bots: 0 }), p = a.join('P'); put(p, [30, 0.01, -30]); a.run(0.1); a.log.length = 0; for (let i = 0; i < 15; i++) { put(p, [0, 0.01, 0]); a.fire(p, 'dash'); a.run(0.5); } assert.equal(a.log.filter((m) => m.t === 'dash').length, W.ammo); 
}
{ // a dash off the edge is not for bots, one that ends on the floor is
  S.setLevel({ ...flat, boxes: [{ min: [-20, -1, -20], max: [20, 0, 20], c: 0 }, { min: [-20, -1, -90], max: [20, 0, -60], c: 0 }] }); const b = (z) => ({ p: [0, 0.01, z], ground: true });
  assert(safeDash(b(10), W, [0, 0, -1])); assert(!safeDash(b(-10), W, [0, 0, -1])); assert.equal(dashTime(W, W.range), W.lasts / 1000);
}
{ // bots close in, dash, infect, and stay on the level, on small levels, on big ones and on those with a void beside them
  for (const id of ['orbit', 'foundry', 'pocket', 'vantage3', 'gulch', 'sandbox']) {
    const a = arena(level, { level: id, mode: 'outbreak', bots: 8, botsHere: 8 }); let worst = 0; const was = new Map();
    a.run(150, () => { for (const p of a.all()) if (p.bot && p.sick && !p.dead) { const q = was.get(p.id) ?? { p: [...p.p], at: now }; if (Math.hypot(...p.p.map((x, i) => x - q.p[i])) > 2 || a.st.m.rest) was.set(p.id, { p: [...p.p], at: now }); else { was.set(p.id, q); worst = Math.max(worst, now - q.at); } } else was.delete(p.id); });
    const n = (t, f = () => true) => a.log.filter((m) => m.t === t && f(m)).length, turned = n('outbreak', (m) => m.what === 'turned'), fell = n('kill', (m) => m.w === 'VOID' && m.sick && m.by === m.who); // not those a survivor knocked off
    const still = worst / 1000; assert(n('dash') > 20 && turned >= 2, `${id}: ${n('dash')} dashes, ${turned} infected`); assert(fell <= 2, `${id}: ${fell} fell off`); assert(still < 20, `${id}: an infected bot stood still for ${still} s`);
    console.log(`  ${id}: ${n('dash')} dashes, ${turned} infected, ${fell} fell off, longest rest ${still.toFixed(1)} s`);
  }
  console.log('bots run at the survivors and dash at them');
}
