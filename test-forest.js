// Mirewood (level-forest.js): its trails, pickups and routes, its bogs, and how far bots see through its fog.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import * as sim from './sim.js';
import { graph, route } from './paths.js';
S.checkLevel(level);
const l = S.allLevels(level).find((x) => x.id === 'mirewood'); S.setLevel(l);
const DT = 1 / 125, idle = { f: 0, s: 0, jump: false, yaw: 0 }, east = { ...idle, f: 1, yaw: -Math.PI / 2 }, bad = [];
const body = (p) => ({ p: [p[0], p[1] + 0.05, p[2]], v: [0, 0, 0], ground: false });
const run = (e, input, sec, each, dt = DT) => { for (let i = 0; i < sec / dt; i++) { S.move(e, input, dt); each?.(e); } return e; };
const pace = (e) => Math.hypot(e.v[0], e.v[2]), show = (p) => p.map((v) => v.toFixed(1));

// every trail can be walked both ways
for (const way of l.ways) for (const path of [way, [...way].reverse()]) {
  const e = run(body(path[0]), idle, 0.5);
  if (Math.abs(e.p[1] - path[0][1]) > 1) { bad.push(`trail start ${show(path[0])} is at ${show(e.p)}`); continue; }
  for (const to of path.slice(1)) {
    let t = 0, d; while ((d = Math.hypot(to[0] - e.p[0], to[2] - e.p[2])) > 0.7 && t < 20) { S.move(e, { ...idle, f: 1, yaw: Math.atan2(e.p[0] - to[0], e.p[2] - to[2]) }, DT); t += DT; }
    if (d > 0.7 || Math.abs(e.p[1] - to[1]) > 1.2) { bad.push(`trail ${show(path[0])}: stuck at ${show(e.p)} heading for ${show(to)}`); break; }
  }
}
for (const [what, list] of [['spawn', l.spawns], ['item', l.items.map((i) => i.p)]]) for (const s of list) {
  if (S.blocked([s[0], s[1] + 0.05, s[2]])) { bad.push(`${what} ${s} is inside something`); continue; }
  const e = run(body(s), idle, 1); if (!e.ground || Math.abs(e.p[1] - s[1]) > 0.3) bad.push(`${what} ${s} settles at ${show(e.p)}`);
}
for (const s of l.spawns) if (S.wet([s[0], s[1], s[2]])) bad.push(`spawn ${s} is in a bog`);
const g = graph(l);
for (const s of l.spawns) for (const i of l.items) if (!route(g, s, i.p) || !route(g, i.p, s)) bad.push(`no way between ${s} and ${i.p}`);
assert.deepEqual(bad, []);

{ // the bogs. The widest one, 34 m from the middle: in from its north bank
  const from = [30, S.ground.height(30, 21), 21], south = { ...idle, f: 1, yaw: Math.PI };
  const open = { ...l, id: 'bare', boxes: l.boxes.slice(0, 4) }; S.setLevel(open); // without its trees, so nothing but water is in the way
  for (const [who, dt] of [['browser', 1 / 125], ['server', 1 / 60]]) {
    const wade = (input, extra) => { // steady speed over the last half second of 0.9 s in the water, starting well inside
      const e = Object.assign(run(body([34, S.ground.height(34, 30), 30]), idle, 0.4, null, dt), extra); assert(S.wet(e.p), 'not in the water');
      const at = [...e.p]; run(e, input, 0.9, null, dt); assert(S.wet(e.p) || !e.ground, `left the water at ${show(e.p)}`); return Math.hypot(e.p[0] - at[0], e.p[2] - at[2]) / 0.9;
    };
    const dry = pace(run(run(body([24, S.ground.height(24, 0), 0]), idle, 0.4, null, dt), { ...idle, f: 1, yaw: 0 }, 0.6, null, dt)), slow = wade(south), hop = wade({ ...south, jump: true }), low = wade({ ...south, crouch: true }), fast = wade(south, { swift: true });
    console.log(`${who}: ${dry.toFixed(1)} m/s on dry ground, ${slow.toFixed(1)} wading, ${hop.toFixed(1)} hopping, ${low.toFixed(1)} crouched, ${fast.toFixed(1)} wading with the speed power-up`);
    assert(Math.abs(dry - S.SPEED) < 0.6, 'slow on dry ground'); assert(slow > 6 && slow < S.SPEED * S.BOG_SPEED + 0.1, 'the bog does not slow'); assert(hop < slow * 1.06, 'hopping is quicker than wading'); assert(low > slow * 0.9, 'crouching stops in a bog'); assert(fast > slow * 1.2, 'the power-up does nothing');
  }
  const e = run(body(from), idle, 0.4); e.v[2] = S.SPEED; run(e, { ...south, jump: true }, 0.4); assert(!e.ground && pace(e) > 12, `a jump from the bank is slowed: ${pace(e)}`); // over it at a run
  const thrown = run(body([34, S.ground.height(34, 30), 30]), idle, 0.4); thrown.v = [0, 9, 20]; thrown.ground = false; thrown.flung = true; run(thrown, idle, 0.3); assert(pace(thrown) > 19, 'a blast or a pad does not carry over water');
  // the browser's step and the server's end in the same place
  const [a, b] = [1 / 125, 1 / 60].map((dt) => run(run(body([34, S.ground.height(34, 30), 30]), idle, 0.4, null, dt), east, 1, null, dt)); assert(Math.hypot(a.p[0] - b.p[0], a.p[2] - b.p[2]) < 0.35, `${show(a.p)} and ${show(b.p)}`);
  S.setLevel(level); assert(!S.wet([34, -1, 30]) && S.SIGHT === Infinity && !S.fog, 'a bog or fog stayed after changing level');
}

// ---------- bots ----------
const realNow = Date.now; let clock = 1e12; Date.now = () => clock;
const world = (lv, state) => { const said = [], st = { level: 'mirewood', bots: 0, ...state }, game = sim.create(st, lv, { send() {}, cast: (m) => said.push(m) }); return { st, game, said, step: (n, each) => { for (let i = 0; i < n; i++) { clock += 1000 / 60; game.tick(1 / 60, clock); each?.(); } } }; };
{ // someone just beyond the fog's sight is not seen or shot at, and someone within it is. In the open, or trees would decide it
  const clear = structuredClone(level); const f = clear.levels.find((x) => x.id === 'mirewood');
  f.boxes = f.boxes.slice(0, 4); f.items = []; f.ground.h = f.ground.h.map(() => 1); f.bogs = []; f.ways = undefined; f.pads = [];
  for (const [far, seen] of [[l.fog.sight + 3, false], [l.fog.sight + 25, false], [l.fog.sight - 3, true]]) {
    const w = world(clear, { bots: 1 }); w.step(60);
    const id = w.game.join('Prey', 'prey-key-0123456789').id; w.game.enter(id, false);
    const me = w.st.players[id], bot = Object.values(w.st.players).find((p) => p.bot); let foe = false, shots = 0; w.said.length = 0;
    w.step(480, () => { // kept that far apart whatever the bot does
      bot.p = [0, 1.01, 0]; bot.v = [0, 0, 0]; me.p = [far, 1.01, 0]; me.hp = 100; me.dead = false; foe ||= bot.ai.foe === id;
    });
    shots = w.said.filter((m) => (m.t === 'rail' || m.t === 'rocket') && m.by === bot.id).length;
    assert.equal(foe, seen, `at ${far} m the bot ${foe ? 'saw' : 'did not see'} them`); assert.equal(shots > 0, seen, `at ${far} m the bot fired ${shots} times`);
    console.log(`${far} m away: ${foe ? `seen, ${shots} shots in 8 s` : 'not seen, no shots'}`);
  }
}
{ // four minutes of eight bots: they fight, and none stays stuck
  let seed = 5; const luck = Math.random; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const many = structuredClone(level); many.rules.fragLimit = 1e6;
  const w = world(many, { bots: 8 }), track = new Map(); let worst = 0, where = null, waded = 0, ticks = 0, far = 0; w.step(300);
  const t = performance.now();
  w.step(60 * 240, () => { for (const b of Object.values(w.st.players)) {
    if (b.dead) { track.delete(b.id); continue; }
    ticks++; if (S.wet(b.p)) waded++;
    assert(b.p[1] > S.ground.height(b.p[0], b.p[2]) - 0.05 && !S.blocked(b.p, 0.9), `bot inside something at ${show(b.p)}`);
    const k = track.get(b.id); if (!k || Math.hypot(b.p[0] - k.p[0], b.p[2] - k.p[2]) > 3) { track.set(b.id, { p: [...b.p], at: clock }); continue; }
    if (clock - k.at > worst) { worst = clock - k.at; where = show(b.p); }
    const foe = w.st.players[b.ai.foe]; if (foe && !foe.dead) far = Math.max(far, Math.hypot(foe.p[0] - b.p[0], foe.p[2] - b.p[2]));
  } });
  const ms = (performance.now() - t) / (60 * 240), kills = w.said.filter((m) => m.t === 'kill').length;
  console.log(`8 bots, 4 minutes: ${kills} kills, ${(waded / ticks * 100).toFixed(0)}% of the time in bogs, longest in one place ${(worst / 1000).toFixed(1)} s at ${where}, ${ms.toFixed(2)} ms a tick`);
  assert(kills > 40, 'they hardly fight'); assert(worst < 15000, 'a bot is stuck'); Math.random = luck;
}
Date.now = realNow;
console.log('mirewood ok');
