// Gulch, the canyon level: every place that matters can be reached and left on foot, and bots fight there without
// sticking or falling through the ground.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import { graph } from './paths.js';
import { create } from './sim.js';
import level from './level.js';

S.checkLevel(level);
const l = S.allLevels(level).find((x) => x.id === 'gulch'); S.setLevel(l);
const g = graph(l), back = g.nodes.map(() => new Set()); g.links.forEach((to, i) => to.forEach((j) => back[j].add(i)));
const spread = (links) => { const from = g.nodes.findIndex((n) => Math.hypot(n[0] - l.track[0][0], n[2] - l.track[0][2]) < 3), seen = new Set([from]), next = [from]; while (next.length) for (const j of links[next.pop()]) if (!seen.has(j)) { seen.add(j); next.push(j); } return seen; };
const out = spread(g.links), home = spread(back);
const node = (p) => g.nodes.map((n, i) => [Math.hypot(n[0] - p[0], n[1] - p[1], n[2] - p[2]), i]).sort((a, b) => a[0] - b[0])[0];
for (const p of [...l.spawns, ...l.items.map((i) => i.p), ...l.pads.map((i) => i.to)]) {
  assert(!S.blocked([p[0], p[1] + 0.05, p[2]]), `${p} is inside something`);
  if (l.boxes.some((b) => p[1] > 6 && Math.abs(b.max[1] - p[1]) < 0.1 && b.min[0] < p[0] && b.max[0] > p[0] && b.max[0] - b.min[0] === 11)) continue; // on the ruin's roof: only for those who can get up there
  const [far, i] = node(p); assert(far < 2.6 && out.has(i) && home.has(i), `${p} cannot be reached and left on foot`);
}
for (const pad of l.pads) { // each pad lands its rider on the mesa it is aimed at
  const e = { p: [pad.p[0], pad.p[1] + 0.1, pad.p[2]], v: [0, 0, 0], ground: false }; let thrown = false;
  for (let i = 0; i < 125 * 6; i++) { if (S.move(e, { f: 0, s: 0, jump: false, yaw: 0 }, 1 / 125) === 'pad') thrown = true; if (thrown && e.ground) break; }
  assert(thrown && Math.hypot(e.p[0] - pad.to[0], e.p[2] - pad.to[2]) < 3 && e.p[1] > 8, `the pad at ${pad.p} lands at ${e.p}`);
}
{ // two minutes of bots
  const real = Date.now; let now = real(), kills = 0, longest = 0; Date.now = () => now;
  try {
    const st = { level: 'gulch', bots: 8 }, sim = create(st, level, { cast(m) { if (m.t === 'kill') kills++; }, send() {} }), since = {};
    for (let i = 0; i < 60 * 120; i++) {
      now += 1000 / 60; sim.tick(1 / 60, now); if (i % 30) continue;
      for (const p of Object.values(st.players)) {
        if (p.dead) continue;
        assert(p.p[1] > S.ground.height(p.p[0], p.p[2]) - 0.05, `${p.name} is under the ground at ${p.p}`);
        const a = since[p.id] ??= { p: [...p.p], t: now };
        if (Math.hypot(p.p[0] - a.p[0], p.p[2] - a.p[2]) > 3 || (p.holds && p.ammo.sniper > 0)) { a.p = [...p.p]; a.t = now; }
        longest = Math.max(longest, now - a.t);
      }
    }
    assert(kills > 15, `bots only managed ${kills} kills in two minutes`); assert(longest < 20000, `a bot stood still for ${longest} ms`);
    console.log(`canyon ok: ${g.nodes.length} route points, ${kills} kills in two minutes, nobody still for more than ${Math.round(longest / 1000)} s`);
  } finally { Date.now = real; }
}
