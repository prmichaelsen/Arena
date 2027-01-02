// Territories: three or five circles. A team takes one by being in it without an enemy for TAKE seconds, and scores a point a second for
// every circle it holds, also with nobody left there.
import { inside } from './mode-hill.js';
export const TAKE = 3;

export function territories(st, { here, fighters, spots, gain, cast }) {
  const m = st.m, zones = () => spots('zones'), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  return {
    begin() { m.own = zones().map(() => ({ team: -1, by: -1, k: 0 })); }, // team: whose it is; by, k: who is taking it, and how far they are
    tick(dt) {
      const all = fighters().filter(here);
      zones().forEach((z, i) => {
        const o = m.own[i], who = all.filter((p) => inside(p, z)), teams = [0, 1].filter((t) => who.some((p) => p.team === t)); o.fight = teams.length > 1;
        if (teams.length === 1 && teams[0] !== o.team) { if (o.by !== teams[0]) { o.by = teams[0]; o.k = 0; } o.k += dt / TAKE; if (o.k >= 1) { cast({ t: 'territory', on: i, team: o.by, from: o.team }); Object.assign(o, { team: o.by, by: -1, k: 0 }); } } // told to both teams: public/territory-voice.js
        else if (!o.fight && o.k > 0) { o.k = Math.max(0, o.k - dt / TAKE); if (!o.k) o.by = -1; } // nobody goes on with it
        if (o.team >= 0) gain(o.team, dt);
      });
    },
    view: () => ({ marks: zones().map((z, i) => ({ k: 'zone', name: 'ABCDE'[i], p: z.p, r: z.r, team: m.own[i].fight ? -2 : m.own[i].team, take: Math.round(m.own[i].k * 100) || undefined, taker: m.own[i].k > 0 ? m.own[i].by : undefined })) }),
    // to a circle their team does not hold, the nearest first but not all to the same one; with all held they spread out over them
    goal(b) {
      const all = zones().map((z, i) => ({ z, i, d: flat(z.p, b.p) + ((b.id * 5 + i * 3 + b.deaths) % 4) * 14 + (m.own[i].team === b.team ? 400 : 0) })), open = all.filter(({ i }) => m.own[i].team !== b.team);
      const { z } = open.length ? open.sort((x, y) => x.d - y.d)[0] : all[(b.id + b.deaths) % all.length]; return { p: z.p, r: z.r * 0.7, push: true };
    },
  };
}
