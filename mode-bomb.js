// Bomb: one team attacks and one defends. An attacker who stands on site A or B for PLANT seconds plants the bomb, which goes off after
// FUSE ms unless a defender stands by it for DEFUSE seconds. Leaving or dying starts either over. No bomb planted in ROUND ms and the
// defenders win the round. After every round the teams swap.
import { inside } from './mode-hill.js';
export const PLANT = 4, DEFUSE = 3, FUSE = 30000, ROUND = 75000, REST = 5000, REACH = 2.5;
export const BOMB = { name: 'BOMB', damage: 400, radius: 14, push: 30, self: 1, colour: 0xffa030 };

export function bomb(st, { S, here, fighters, spots, gain, cast, respawn, stop, explode }) {
  const m = st.m, sites = () => spots('sites'), team = (t) => fighters().filter((p) => p.team === t && here(p)), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  function round(now, first) {
    m.round = (m.round ?? 0) + 1; m.attack = first ? Math.floor(Math.random() * 2) : 1 - m.attack; Object.assign(m, { until: now + ROUND, rest: 0, planted: -1, at: null, work: 0, who: 0, plan: Math.floor(Math.random() * 2) });
    if (!first) for (const p of fighters()) respawn(p);
    cast({ t: 'bomb', what: 'round', attack: m.attack, n: m.round });
  }
  function over(won, why, now) { gain(won, 1); m.rest = now + REST; m.work = 0; cast({ t: 'bomb', what: why, won }); stop(); }
  // someone goes on with planting or defusing: they alone, until they leave or die
  function works(dt, all, near, secs) {
    let p = st.players[m.who]; if (!p || !here(p) || !near(p)) { m.work = 0; p = all.find(near); m.who = p?.id ?? 0; }
    if (p) m.work += dt / secs; return p && m.work >= 1 ? p : null;
  }
  return {
    begin(now) { m.round = 0; round(now, true); },
    tick(dt, now) {
      if (m.rest) { if (now > m.rest) round(now); return; }
      if (m.planted < 0) {
        const p = works(dt, team(m.attack), (p) => !p.car && sites().some((z) => inside(p, z)), PLANT);
        if (p) { m.planted = sites().findIndex((z) => inside(p, z)); m.at = [p.p[0], p.p[1] + 0.5 - S.rayWorld([p.p[0], p.p[1] + 0.5, p.p[2]], [0, -1, 0]), p.p[2]]; m.until = now + FUSE; m.work = 0; m.who = 0; cast({ t: 'bomb', what: 'planted', by: p.id, site: m.planted }); }
        else if (now >= m.until) over(1 - m.attack, 'held', now);
        return;
      }
      const p = works(dt, team(1 - m.attack), (p) => !p.car && flat(p.p, m.at) < REACH && Math.abs(p.p[1] - m.at[1]) < 2.5, DEFUSE);
      if (p) { cast({ t: 'bomb', what: 'defused', by: p.id }); m.planted = -1; over(1 - m.attack, 'safe', now); }
      else if (now >= m.until) { explode({ id: 0, by: 0, w: BOMB }, [m.at[0], m.at[1] + 0.6, m.at[2]]); over(m.attack, 'boom', now); }
    },
    harm: (p, amount) => (m.rest ? 0 : amount),
    // the attackers start far from the sites and the defenders by them
    near(p) {
      const mid = [0, 1, 2].map((i) => sites().reduce((n, z) => n + z.p[i], 0) / sites().length);
      return p.team === m.attack ? { p: S.spawns.reduce((a, b) => (flat(b, mid) > flat(a, mid) ? b : a)), k: 0.6 } : { p: mid, k: 0.6 };
    },
    view: (now) => ({ attack: m.attack, round: m.rest ? 0 : Math.max(0, m.until - now), planted: m.planted >= 0, work: Math.round(m.work * 100) || undefined,
      marks: m.planted >= 0 ? [{ k: 'bomb', p: m.at.map((x) => Math.round(x * 100) / 100), take: Math.round(m.work * 100) || undefined }] : sites().map((z, i) => ({ k: 'zone', name: 'AB'[i], p: z.p, r: z.r, team: 1 - m.attack, take: m.work && here(st.players[m.who] ?? { dead: true }) && inside(st.players[m.who], z) ? Math.round(m.work * 100) : undefined })) }),
    goal(b) {
      const mine = b.team === m.attack;
      if (m.planted >= 0) return mine ? { p: m.at, r: 9 } : { p: m.at, r: 1.4, push: true };
      if (mine) return { p: sites()[(m.plan + +((b.id + b.deaths) % 4 === 0)) % 2].p, r: sites()[0].r * 0.6, push: true }; // most of them to the same site
      return { p: sites()[(b.id + b.deaths) % 2].p, r: sites()[0].r + 3 }; // half of the defenders at each
    },
  };
}
