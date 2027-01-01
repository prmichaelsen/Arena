// Newbie bots, the difficulty below Easy: played matches, on a clock and luck of our own so that every run is the same.
// `node test-newbie.js` checks; `node test-newbie.js --all` prints the same numbers for every difficulty and checks nothing.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';
import { NEWBIE } from './newbie.js';

let now = 1e12, seed = 0;
Date.now = () => now;
Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const DT = 1 / 60, trial = structuredClone(level);
for (const l of [trial, ...trial.levels]) l.rules = { ...l.rules, fragLimit: 1e9 };

// Six bots play, and what they did is added up. `give`: a power-up they always have.
function play(skill, id, seconds, give) {
  seed = 11;
  const n = { secs: 0, fight: 0, jumps: 0, aside: 0, still: 0, rests: 0, minds: 0, flights: 0, aloft: 0, shots: 0, sniped: 0, frags: 0, lost: 0, took: {} }, was = {};
  const st = { level: id, skill, bots: 6 };
  const game = create(st, trial, { send() {}, cast(m) {
    if (['rail', 'rocket', 'cone', 'pulse'].includes(m.t) && st.players[m.by]) { n.shots++; if (m.w === 'sniper') n.sniped++; }
    if (m.t === 'item') { const it = S.items[m.i], what = it.gun ?? it.power ?? 'health'; n.took[what] = (n.took[what] ?? 0) + 1; }
    if (m.t === 'kill') { if (m.w === 'VOID') n.lost++; else n.frags++; }
  } });
  for (let i = 0; i < seconds / DT; i++) {
    now += DT * 1000;
    if (give) for (const p of Object.values(st.players)) p.has = { [give]: now + 30000 };
    game.tick(DT, now);
    for (const p of Object.values(st.players)) {
      if (p.dead || !p.bot) { delete was[p.id]; continue; }
      const w = was[p.id] ??= {}, a = p.ai, fly = !!a.fly, speed = Math.hypot(p.v[0], p.v[2]);
      n.secs += DT;
      if (fly) { n.aloft += DT; if (!w.fly) n.flights++; }
      // a jump on foot; one across a gap is not counted
      if (w.ground && !p.ground && !fly && !p.flung && !a.hop && p.v[1] > S.JUMP * 0.8) n.jumps++;
      if (a.foe && p.ground && !fly && !a.perch) { n.fight += DT; if (Math.abs(Math.cos(p.yaw) * p.v[0] - Math.sin(p.yaw) * p.v[2]) > S.SPEED * 0.5) n.aside += DT; }
      if (p.ground && !a.perch && speed < 0.5) { n.still += DT; w.still = (w.still ?? 0) + DT; } else { if (w.still > 0.6) n.rests++; w.still = 0; }
      const goal = a.goal && !a.foe && String(a.goal); if (goal && w.goal && goal !== w.goal && Math.hypot(...w.to.map((x, k) => x - p.p[k])) > 5) n.minds++; if (goal) { w.goal = goal; w.to = a.goal; }
      w.fly = fly; w.ground = p.ground;
    }
  }
  const min = n.secs / 60, per = (x) => +(x / min).toFixed(2), share = (x, of) => +(x / (of || 1)).toFixed(3);
  return { jumps: per(n.jumps), aside: share(n.aside, n.fight), still: share(n.still, n.secs), rests: per(n.rests), minds: per(n.minds), flights: per(n.flights), aloft: share(n.aloft, n.secs), flight: +(n.aloft / (n.flights || 1)).toFixed(1), shots: per(n.shots), sniped: n.sniped, frags: per(n.frags), lost: per(n.lost), took: n.took };
}

// Damage a minute that four bots do to somebody running to and fro, as in test.js.
function hurt(skill, minutes) {
  seed = 5;
  const st = { skill }; let total = 0, me = 0, e = 0;
  const sim = create(st, level, { cast() {}, send(to, m) { if (to === me && m.t === 'spawn') e = m.e; } });
  me = sim.join('Runner', 'k').id; sim.enter(me, false);
  for (let i = 0; i < 60 * 60 * minutes; i++) {
    now += 1000 / 60; const p = st.players[me];
    if (!p.dead) { const v = 8 * Math.sign(Math.sin(i / 50)); sim.message(me, { t: 'm', e, p: [v * Math.abs((i % 157) - 78) / 78, 0, 24], v: [v, 0, 0], yaw: 0, pitch: 0 }); }
    const before = p.hp; sim.tick(DT, now); if (p.hp < before) total += before - p.hp; if (p.hp < 40 && !p.dead) p.hp = 100;
  }
  return Math.round(total / minutes);
}

if (process.argv.includes('--all')) {
  for (const s of ['newbie', 'easy', 'normal', 'hard', 'brutal']) {
    console.log(s, 'damage a minute to a runner', hurt(s, 4));
    for (const id of ['orbit', 'foundry', 'vantage3', 'sunder', 'canyon', 'forest']) if (S.allLevels(level).some((l) => l.id === id)) console.log(' ', id, JSON.stringify(play(s, id, 120)));
    for (const id of ['vantage3', 'sunder']) console.log('  jetpack', id, JSON.stringify(play(s, id, 120, 'jetpack')));
  }
  process.exit(0);
}

{ // it hits less; over 12 other seeds it did 31% to 79% of what Easy does
  const soft = hurt('newbie', 3), easy = hurt('easy', 3);
  assert(soft > 50 && soft < easy * 0.9, `damage a minute to a runner: newbie ${soft}, easy ${easy}`);
  console.log(`newbie bots hit less: ${soft} damage a minute to a runner, easy ${easy}`);
}
{ // it jumps and steps aside less, stands about, and still picks things up and frags
  for (const id of ['orbit', 'vantage3']) {
    const n = play('newbie', id, 90), e = play('easy', id, 90);
    assert(n.jumps < e.jumps * 0.6 && n.aside < e.aside * 0.75, `on ${id}, jumps ${n.jumps} and ${e.jumps}, aside ${n.aside} and ${e.aside}`);
    assert(n.still > 0.1 && n.still < 0.6 && n.rests > 3 && n.rests > e.rests * 5, `on ${id} it stands still ${n.still} of the time, ${n.rests} times a minute; easy ${e.still}, ${e.rests}`);
    assert(n.frags > 0 && Object.values(n.took).reduce((a, b) => a + b, 0) > 8 && n.lost < 1, `on ${id}: ${JSON.stringify(n)}`);
    console.log(`newbie bots on ${id}: ${n.jumps} jumps a minute (easy ${e.jumps}), stepping aside ${Math.round(n.aside * 100)}% of a fight (${Math.round(e.aside * 100)}%), standing ${Math.round(n.still * 100)}% of the time (${Math.round(e.still * 100)}%)`);
  }
}
{ // with a jetpack it stays up longer than anybody
  const up = (s) => { const r = ['vantage3', 'sunder'].map((id) => play(s, id, 60, 'jetpack')); return { aloft: (r[0].aloft + r[1].aloft) / 2, flight: (r[0].flight + r[1].flight) / 2, lost: r[0].lost + r[1].lost }; };
  const n = up('newbie'), e = up('easy'), b = up('brutal');
  assert(n.aloft > e.aloft * 1.8 && n.flight > b.flight * 1.2 && n.lost < 1, `in the air: newbie ${JSON.stringify(n)}, easy ${JSON.stringify(e)}, brutal ${JSON.stringify(b)}`);
  console.log(`newbie bots with a jetpack: in the air ${Math.round(n.aloft * 100)}% of the time (easy ${Math.round(e.aloft * 100)}%), ${n.flight.toFixed(1)} s a flight (brutal ${b.flight.toFixed(1)} s)`);
}
{ // it runs for a jetpack and a sniper it can see, and uses them; with the sniper it waits as long as SNIPE in sim.js asks, and more
  const J = [40, 0, 0], N = [-40, 0, 0], w = level.weapons.sniper; seed = 3;
  const field = { ...level, id: 'field', levels: [], boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], spawns: [[0, 0, 30], [0, 0, -30], [20, 0, 20], [-20, 0, -20]], items: [{ p: J, power: 'jetpack', wait: 1000 }, { p: N, gun: 'sniper', wait: 1000 }], rules: { ...level.rules, fragLimit: 1e9 } };
  delete field.ways; delete field.track;
  const shots = [], st = { bots: 2, skill: 'newbie' }, game = create(st, field, { send() {}, cast(m) { if (m.t === 'rail' && m.w === 'sniper') shots.push({ by: m.by, at: now }); } });
  const tick = () => { now += DT * 1000; game.tick(DT, now); for (const p of Object.values(st.players)) p.hp = 1e6; };
  for (let i = 0; i < 1800 && Object.values(st.players).length < 2; i++) tick();
  const [bot, other] = Object.values(st.players);
  const put = (p) => { st.itemAt = []; for (const b of [bot, other]) Object.assign(b, { p: b === bot ? p : [-p[0], 0.05, 60], v: [0, 0, 0], ai: {}, ammo: {}, has: {} }); }; // the other one too far off to be first
  const during = (secs, what) => { for (let i = 0; i < secs / DT; i++) { tick(); if (what()) return true; } return false; };
  put([J[0], 0.05, 15]);
  assert(during(10, () => bot.has.jetpack > now), 'it did not fetch the jetpack 15 m off');
  assert(during(15, () => bot.ai.fly && bot.p[1] > 1.5), 'it did not fly with it');
  for (const holds of [true, false]) {
    put([N[0], 0.05, 15]); bot.holds = holds; shots.length = 0;
    assert(during(10, () => bot.ammo.sniper > 0), 'it did not fetch the sniper 15 m off');
    assert(during(300, () => { if (!bot.ammo.sniper) bot.ammo.sniper = 5; return shots.filter((s) => s.by === bot.id).length > 2; }), `${holds ? 'holding' : 'running'}, it fired the sniper ${shots.length} times in five minutes`);
    const at = shots.filter((s) => s.by === bot.id).map((s) => s.at), gap = Math.min(...at.slice(1).map((t, i) => t - at[i]));
    assert(gap >= w.reload + NEWBIE.rest[0] + 1000 - 20, `${gap} ms between two shots with the sniper`);
  }
  console.log('newbie bots fetch the jetpack and the sniper, and use both');
}
{ // the host can choose it, and the menu lists it first, below Easy
  const st = {}, game = create(st, level, { send() {}, cast() {} }), { id } = game.join('Ann', 'k'); game.enter(id, false);
  game.message(id, { t: 'skill', id: 'newbie' }); assert.equal(st.skill, 'newbie');
  const page = (await import('node:fs')).readFileSync(new URL('./public/index.html', import.meta.url), 'utf8');
  assert.deepEqual([...page.match(/id="set-bots">(.*?)<\/select>/)[1].matchAll(/value="(\w+)"/g)].map((m) => m[1]), ['newbie', 'easy', 'normal', 'hard', 'brutal']);
  console.log('newbie is in the menu, below easy');
}
