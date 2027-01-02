// Relic: one on the level. Whoever holds it scores a point a second and is shown to everyone; it drops where they die.
// Left lying for BACK ms, or lost in space, it goes to another of the level's places.
export const BACK = 20000;
const REACH = 1.8;

export function relic(st, { S, here, fighters, spots, add, cast }) {
  const m = st.m, holder = () => st.players[m.by];
  function home() { const all = spots(), next = all.filter((z) => !m.p || Math.hypot(...z.p.map((x, i) => x - m.p[i])) > 8), z = next[Math.floor(Math.random() * next.length)] ?? all[0]; m.p = [...z.p]; m.by = 0; m.left = 0; }
  function drop(p, now) {
    const [x, y, z] = p.p, down = S.rayWorld([x, y + 0.5, z], [0, -1, 0]) - 0.5;
    cast({ t: 'relic', what: 'drop', by: p.id });
    if (down > 30 || y < S.bounds.min[1] || y - down < S.LOST || S.stormy(p.p)) return home(); // over the edge, in a blizzard or in a death bog
    m.p = [x, y - down, z]; m.by = 0; m.left = now + BACK;
  }
  return {
    begin() { m.p = null; home(); },
    // dying, leaving, pausing: all drop it. Someone who is gone altogether leaves it where they were last
    tick(dt, now) {
      const h = holder();
      if (m.by && !h) { m.by = 0; m.left = now + BACK; if (!m.p) home(); }
      else if (h && !here(h)) drop(h, now);
      else if (h) { add(h, dt); m.p = [...h.p]; return; }
      if (m.left && now > m.left) { home(); cast({ t: 'relic', what: 'back' }); }
      const near = fighters().filter((p) => here(p) && !p.car && Math.hypot(p.p[0] - m.p[0], p.p[2] - m.p[2]) < REACH && Math.abs(p.p[1] - m.p[1]) < 2.2)[0];
      if (near) { m.by = near.id; m.left = 0; cast({ t: 'relic', what: 'take', by: near.id }); }
    },
    view: () => ({ marks: [m.by ? { k: 'relic', by: m.by } : { k: 'relic', p: m.p.map((x) => Math.round(x * 100) / 100) }] }),
    // on the ground: everyone runs for it. Held: everyone after the holder, who keeps moving about the level
    goal(b) { const h = holder(); return h === b ? null : h ? { p: h.p, r: 12 } : { p: m.p, r: 0.4, push: true }; },
    bias: (b, e) => (e.id === m.by ? 0.4 : 1),
  };
}
