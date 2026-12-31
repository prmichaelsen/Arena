// The dash beam: how far and which way it goes, what stops it, whom its beams hit and how hard, and its ten dashes.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';
S.checkLevel(level);
const w = level.weapons.dash, idle = { f: 0, s: 0, jump: false, yaw: 0 };
const floor = { min: [-200, -1, -200], max: [200, 0, 200], c: 0 }, box = (a, b) => ({ min: a, max: b, c: 0 });
const flat = { ...level, levels: undefined, id: 'flat', name: 'Flat', boxes: [floor], pads: [], items: [], spawns: [[150, 0, 150]], noBots: true };
const near = (a, b, by, why) => assert(Math.abs(a - b) <= by, `${why}: ${a}, expected ${b}`);
const go = (p, d, dt = 1 / 125, extra = {}) => { const e = { p: [...p], v: [0, 0, 0], ground: false, ...extra }; S.dash(e, w, d); let t = 0; while (e.dash && t < 2) { S.move(e, idle, dt); t += dt; } return { e, t, far: Math.hypot(...e.p.map((x, i) => x - p[i])), by: e.p.map((x, i) => x - p[i]) }; };

S.setLevel(flat);
for (const dt of [1 / 125, 1 / 60, 1 / 30]) for (const [yaw, pitch] of [[0, 0], [1, 0], [2.5, 0.6], [-2, 1.5], [0.4, -0.2]]) { // the same at every frame rate
  const d = S.dir(yaw, pitch), { far, by, t } = go([0, 50, 0], d, dt);
  near(far, w.range, 0.02, `how far at ${yaw} ${pitch}`); by.forEach((x, i) => near(x, d[i] * w.range, 0.02, 'a straight line where it is aimed')); near(t, w.lasts / 1000, dt, 'how long');
}
{ const { far, by } = go([0, 1e-4, 0], S.dir(0, -0.9)); near(far, w.range, 0.02, 'aiming down from the ground goes along it'); near(by[1], 0, 0.01, 'and stays on it'); }
{ const { e } = go([0, 3, 0], S.dir(0, -1.2)); near(e.p[1], 0, 0.01, 'the floor stops a dash down at it'); assert(!e.dash && Math.abs(e.p[2]) < 2); }
{ // a strike: aimed down in the air it goes further in the same time, more the steeper, and from the ground or upward nothing changes
  const down = [0, 15, 30, 45, 60, 80].map((a) => go([0, 100, 0], S.dir(0.3, -a * Math.PI / 180))), far = down.map((x) => x.far);
  near(far[0], w.range, 0.02, 'level'); near(far[1], w.range, 0.02, '15 degrees is still level'); assert(far[2] > far[1] + 2 && far[3] > far[2] + 2 && far[4] > far[3] + 2, `further the steeper: ${far}`); near(far[4], w.range * 1.6, 0.03, '60 degrees'); near(far[5], far[4], 0.03, 'no more after that');
  for (const { t } of down) near(t, w.lasts / 1000, 1 / 125, 'in the same time, so faster');
  near(go([0, 50, 0], S.dir(0, 0.8)).far, w.range, 0.02, 'up'); near(go([0, 1e-4, 0], S.dir(0, -0.8)).far, w.range, 0.02, 'aimed down from the ground it is a level dash');
  const { e } = go([0, 3, 0], S.dir(0, -Math.PI / 4)); near(e.p[1], 0, 0.01, 'a dive that meets the floor'); assert(-e.p[2] > w.range + 3, `goes on along it: ${e.p}`);
}
{ // the speed power-up doubles it, a strike too
  for (const pitch of [0, 0.7, -Math.PI / 4]) near(go([0, 100, 0], S.dir(1, pitch), 1 / 60, { swift: true }).far, 2 * go([0, 100, 0], S.dir(1, pitch)).far, 0.05, `twice as far at ${pitch}`);
  console.log(`metres: level ${go([0, 100, 0], S.dir(0, 0)).far.toFixed(1)}, with speed ${go([0, 100, 0], S.dir(0, 0), 1 / 125, { swift: true }).far.toFixed(1)}, strike at 60 degrees ${go([0, 100, 0], S.dir(0, -Math.PI / 3)).far.toFixed(1)}, with speed ${go([0, 100, 0], S.dir(0, -Math.PI / 3), 1 / 125, { swift: true }).far.toFixed(1)}`);
}
S.setLevel({ ...flat, boxes: [floor, box([-20, 0, -8], [20, 10, -7]), box([30, 0, -8], [50, 0.6, -5]), box([30, 0, -30], [50, 1.2, -8]), box([60, 8, -50], [90, 9, 50])], pads: [{ p: [100, 0, -5], v: [0, 15, 0] }] });
{ const { e, t, by } = go([0, 1e-4, 0], [0, 0, -1]); near(by[2], -(7 - S.HALF), 0.01, 'a wall stops it'); assert(t < 0.2 && e.v[2] === 0, 'and it is over there'); }
{ const { by } = go([0, 1e-4, 0], [0, 0, -1], 1 / 30, { swift: true }); near(by[2], -(7 - S.HALF), 0.01, 'at double speed too'); }
{ const { by } = go([0, 1e-4, -6.5], S.dir(-Math.PI / 2 + 0.2, 0)); assert(by[0] > 13, `only brushing a wall does not stop it: ${by}`); }
{ const { e } = go([40, 1e-4, 0], [0, 0, -1]); near(e.p[2], -w.range, 0.02, 'up steps'); near(e.p[1], 1.2, 0.01, 'and on top of them'); }
{ const { e } = go([75, 1e-4, 0], [0, 1, 0]); near(e.p[1], 8 - S.HEIGHT, 0.01, 'a ceiling stops it'); }
{ const { e } = go([100, 1e-4, 0], [0, 0, -1]); assert(!e.dash && e.v[1] === 15 && e.flung, 'a jump pad throws you out of it'); }
{ const e = go([0, 50, 0], [1, 0, 0]).e; near(Math.hypot(...e.v), 10, 0.01, 'some speed is left at the end'); S.move(e, idle, 1 / 60); assert(e.v[1] < 0, 'and you fall again'); }
{ // sloped ground: along the flat and up the slope without going under it, and it still ends
  const h = []; for (let j = 0; j < 41; j++) for (let i = 0; i < 81; i++) h.push(Math.max(0, (i * 2 - 80) / 2));
  S.setLevel({ ...flat, boxes: [box([-60, 0, -5], [-50, 3, 5])], ground: { x: -80, z: -40, step: 2, w: 81, d: 41, h } });
  for (const pitch of [0, -0.6, 0.2]) { const e = { p: [-3, 1e-3, 0], v: [0, 0, 0], ground: true }; S.dash(e, w, S.dir(-Math.PI / 2, pitch)); for (let i = 0; i < 60; i++) { S.move(e, idle, 1 / 125); assert(e.p[1] >= S.ground.height(e.p[0], e.p[2]) - 0.01, `under the ground at ${e.p}`); } assert(!e.dash && e.p[0] > 9 && e.p[1] > 4, `up the slope: ${e.p}`); }
}
{ // on the real levels, the longest dashes from every start, every way: never inside anything, nor under the ground
  // A dash slides round the corner of a cliff in small pieces, so the straight line from tick to tick cuts that corner:
  // by how many metres into the slope. Infinity when what the line met is not the ground
  const cut = (o, d, k) => {
    const at = (i) => o.map((x, a) => x + d[a] * i), [x, y, z] = at(k); if (!S.ground?.over(x, z) || Math.abs(S.ground.height(x, z) - y) > 0.01) return Infinity;
    return Math.max(...Array.from({ length: 21 }, (_, i) => { const p = at(i / 20); return (S.ground.height(p[0], p[2]) - p[1]) / Math.max(1, Math.hypot(...S.ground.slope(p[0], p[2]))); }));
  };
  let n = 0;
  for (const id of ['sunder', 'vantage', 'gulch', 'sandbox']) {
    const l = S.allLevels(level).find((x) => x.id === id); S.setLevel(l);
    for (const s of l.spawns) for (let y = 0; y < 16; y++) for (const [up, pitch] of [[0.05, 0], [0.05, 0.3], [6, -0.8], [6, -0.3]]) {
      const from = [s[0], s[1] + up, s[2]]; if (S.blocked(from)) continue;
      const e = { p: from, v: [0, 0, 0], ground: false, swift: true }; S.dash(e, w, S.dir(y * Math.PI / 8, pitch)); n++;
      for (let i = 0; e.dash && i < 60; i++) {
        const was = [...e.p]; S.move(e, idle, 1 / 60);
        assert(!S.blocked(e.p), `inside something on ${id} at ${e.p}`); assert(!S.ground?.over(e.p[0], e.p[2]) || e.p[1] > S.ground.height(e.p[0], e.p[2]) - 0.05, `under the ground on ${id} at ${e.p}`);
        for (const k of [0, 2]) assert(e.p[k] > S.bounds.min[k] && e.p[k] < S.bounds.max[k], `out of ${id} at ${e.p}`);
        if (e.p.some((x, k) => Math.abs(x - was[k]) > 1e-6) && !e.ground) {
          const d = e.p.map((x, k) => x - was[k]), m = Math.hypot(...d), chest = [was[0], was[1] + 0.9, was[2]], met = S.rayWorld(chest, d.map((x) => x / m));
          assert(pitch !== 0.3 || met > m - 0.5 || e.p[1] - was[1] > 0.5 || cut(chest, d, met / m) < S.HALF, `through a wall on ${id}, ${was} to ${e.p}`);
        }
      }
    }
    if (id === 'gulch') assert(S.ground, 'the canyon has its ground');
  }
  assert(n > 500, `only ${n} tried`); S.setLevel(flat);
}
console.log('dashing: distance, aim, strikes, speed, walls, steps, slopes, levels ok');

const real = Date.now; let now = real(); Date.now = () => now;
try {
  const casts = [], sent = [];
  const game = (boxes = [floor]) => { const st = { level: 'flat', bots: 0 }, sim = create(st, { ...flat, boxes }, { cast: (m) => casts.push(m), send: (id, m) => sent.push({ id, ...m }) }); const join = (name) => { const { id } = sim.join(name, name); sim.enter(id, false); return st.players[id]; }; return { st, sim, join, tick: (n = 1) => { while (n--) { now += 1000 / 60; sim.tick(1 / 60, now); } } }; };
  const wall = box([-60, 0, -5], [-50.5, 6, -4]), g = game([floor, wall]), me = g.join('Dasher'), foe = g.join('Foe');
  const D = [0, 0, -1], fire = (d = D) => g.sim.message(me.id, { t: 'fire', w: 'dash', d });
  const ready = (at) => { now += 5000; Object.assign(me, { p: [0, 1e-4, 0], v: [0, 0, 0], dash: null, hp: 100, dead: false }); Object.assign(foe, { p: at, v: [0, 0, 0], hist: [], hp: 100, dead: false }); };
  const hurtAt = (at) => { me.ammo.dash = 5; ready(at); foe.hp = 1000; fire(); g.tick(30); return 1000 - foe.hp; };

  ready([50, 0, 50]); fire(); g.tick(30); assert.equal(me.p[2], 0, 'nothing before it is picked up'); assert(!casts.some((m) => m.t === 'dash'));
  me.ammo.dash = w.ammo;
  const climb = [1.5, 5, 9, 13, 17, 18.5].map((d) => hurtAt([0, 1e-4, -d]));
  assert(climb[0] >= w.least && climb[0] < 32 && climb.at(-1) === w.damage && climb.every((n, i) => !i || n >= climb[i - 1]) && climb[2] > climb[0] + 20 && climb[3] > climb[2], `damage climbs: ${climb}`);
  assert.equal(S.dashDamage(w, 0), 20); assert.equal(S.dashDamage(w, 1), 100);
  assert.equal(hurtAt([0, 1e-4, -20.5]), 0, 'out of reach');
  assert.equal(hurtAt([2.7, 1e-4, -2]), 0, 'the beams are still short at the start'); const passed = hurtAt([2.7, 1e-4, -15]); assert(passed > 70, `and long near the end: ${passed}`); assert.equal(hurtAt([-2.7, 1e-4, -15]), passed, 'on both sides');
  assert.equal(hurtAt([6.2, 1e-4, -16]), 0, 'no longer than their length');
  assert(hurtAt([4.3, 1e-4, -15]) > 70, 'and further out than the first ones reached'); assert.equal(hurtAt([4.3, 1e-4, -18.3]), 0, 'the tips trail behind: they curve back'); assert(hurtAt([1, 1e-4, -18.3]) > 70, 'while the middle gets there'); assert(S.wingBack(w, w.wing) === w.bow && S.wingBack(w, 0) === 0); assert.equal(hurtAt([0, 1e-4, 3]), 0, 'nothing behind');
  assert.equal(hurtAt([0, 5, -10]), 0, 'nor far above'); assert.equal(me.hp, 100, 'never whoever dashes');
  { // once in a dash, though the beams are on them for several ticks, and again in the next
    me.ammo.dash = 5; ready([1, 1e-4, -8]); foe.hp = 1000; sent.length = 0; fire(); g.tick(30); assert.equal(sent.filter((m) => m.id === me.id && m.t === 'hit').length, 1, 'one hit in one dash');
    now += w.reload; me.p = [0, 1e-4, 0]; foe.p = [1, 1e-4, -8]; foe.hist = []; fire(); g.tick(30); assert.equal(sent.filter((m) => m.t === 'hit').length, 2, 'one more in the next');
  }
  { // both of two people, and nobody through a wall
    const more = g.join('Other'); ready([2, 1e-4, -9]); more.p = [-2, 1e-4, -9]; more.hist = []; more.hp = foe.hp = 1000; fire(); g.tick(30); assert(foe.hp < 1000 && more.hp < 1000, 'both beams hit'); more.p = [150, 0, 100];
    ready([-52, 1e-4, -3]); me.p = [-52, 1e-4, -8]; foe.hp = 1000; fire([1, 0, 0]); g.tick(30); assert.equal(foe.hp, 1000, 'a wall is in the way');
  }
  { // a judged dash kills from full health, in the gun's name
    ready([0, 1e-4, -18]); casts.length = 0; const was = me.frags; fire(); g.tick(30); assert(foe.dead && me.frags === was + 1); assert.equal(casts.find((m) => m.t === 'kill').w, 'DASH BEAM');
  }
  { // ten dashes, no more
    ready([150, 0, 150]); me.ammo = { dash: w.ammo }; casts.length = 0; for (let i = 0; i < 14; i++) { me.p = [0, 1e-4, 0]; fire(); fire(); g.tick(60); }
    assert.equal(casts.filter((m) => m.t === 'dash').length, 10, 'ten dashes'); assert.equal(me.ammo.dash, 0);
    me.ammo.dash = 5; me.has = { haste: now + 60000 }; now += 5000; fire(); g.tick(20); casts.length = 0; now += w.reload / 2 - 20 * 1000 / 60; fire(); assert(casts.some((m) => m.t === 'dash'), 'Overdrive halves the wait'); me.has = {};
  }
  { // the server says where they are until it is over, and it and the browser agree on the end
    ready([150, 0, 150]); g.tick(30); const e = go([0, 1e-4, 0], S.dir(0.3, 0.4)).e; casts.length = 0; fire(S.dir(0.3, 0.4)); const m = casts.find((x) => x.t === 'dash'); near(m.ms, w.lasts, 16, 'others are told how long it lasts');
    const report = (p, q) => g.sim.message(me.id, { t: 'm', e: me.epoch, p, v: [0, 0, 0], yaw: 0, pitch: 0, w: 'dash', ...(q && { q }) });
    g.tick(5); const mid = [...me.p]; report([90, 0, 90], 1); report([90, 0, 90]); assert.deepEqual(me.p, mid, 'reports in mid-dash do not move them'); g.tick(5); assert(Math.abs(me.p[2]) > Math.abs(mid[2]) + 2, 'others see them on the way');
    while (me.dash) g.tick(); me.p.forEach((x, i) => near(x, e.p[i], 0.05, 'the same end on both sides')); report([90, 0, 90], 1); assert(me.p[0] < 50, 'nor a late one'); report(e.p); assert.deepEqual(me.p, e.p, 'then the browser leads again');
    now += 5000; fire(); g.tick(3); g.sim.message(me.id, { t: 'pause', on: true }); g.tick(); assert(!me.dash, 'pausing ends it');
  }
} finally { Date.now = real; S.setLevel(level); }
for (const l of S.allLevels(level)) assert.equal(l.items.filter((i) => i.gun === 'dash').length, { sandbox: 1, vantage: 2, vantage2: 2, vantage3: 2 }[l.id] ?? 0, `dash beam on ${l.name}`);
console.log('dash beam ok: damage climbs, one hit a dash, ten dashes');
