// Outbreak: a round starts with one in four infected. The infected have a Dash Beam that never runs out, and run faster; whoever they kill turns. Survivors score
// a point a second. All infected, or ROUND ms gone: a break (round-break.js) and a new round, in which those who have started infected least often start.
import { NATURE } from './public/death-bog.js';
import { HIDE, SICK, SICK_GUN, WELL } from './public/modes.js';
import { breaks } from './round-break.js';
export const ROUND = 75000;

export function outbreak(st, { here, fighters, add, cast, respawn, stop }) {
  const m = st.m, sick = () => fighters().filter((p) => p.sick), well = () => fighters().filter((p) => !p.sick && !p.away && !p.paused);
  const turn = (p) => { p.sick = true; p.ammo = {}; p.hold = SICK_GUN; p.has = {}; p.charging = null; };
  const rest = breaks(m, { ready: (at) => round(at), stop });
  function round(now, first_) { // now: when it starts, which for all but the first is at the end of the break; first_: a match begins, which brings everyone back anyway
    const all = fighters(), n = Math.max(1, Math.round(all.length / 4)); m.round = (m.round ?? 0) + 1; m.until = now + ROUND; m.began ??= {};
    for (const p of all) delete p.sick;
    const first = all.map((p) => ({ p, k: (m.began[p.id] ?? 0) + Math.random() * 0.5 })).sort((a, b) => a.k - b.k).slice(0, all.length > 1 ? n : 0);
    for (const { p } of first) { m.began[p.id] = (m.began[p.id] ?? 0) + 1; p.sick = true; }
    if (!first_) for (const p of all) respawn(p);
    cast({ t: 'outbreak', what: 'round', n: m.round, first: first.map(({ p }) => p.id) });
  }
  return {
    begin(now) { m.round = 0; m.began = {}; round(now, true); },
    // someone who comes in during a round joins the infected, so that it can end; at its very start, the survivors
    joined(p, now) { if (m.until - now < ROUND - 5000 && well().length > 1) p.sick = true; },
    tick(dt, now) {
      if (rest.tick(now)) return;
      for (const p of well()) if (here(p)) add(p, dt);
      if (!sick().length && fighters().length > 1) { const all = well(), p = all[Math.floor(Math.random() * all.length)]; if (p) { turn(p); cast({ t: 'outbreak', what: 'turned', who: p.id, left: well().length }); respawn(p); } } // the last infected has left
      const left = well().length;
      if (now >= m.until || (!left && sick().length)) { cast({ t: 'outbreak', what: 'end', left }); rest.begin(now); }
    },
    killed(who, by) { if (by !== who && by.sick && !who.sick) { turn(who); cast({ t: 'outbreak', what: 'turned', who: who.id, by: by.id, left: well().length }); } },
    mates: (a, b) => a !== b && !!a.sick === !!b.sick,
    harm: (p, amount, weapon) => (rest.on() ? 0 : p.sick && !NATURE.includes(weapon) ? amount * HIDE : amount), between: rest.on,
    colour: (p) => (p.sick ? SICK : WELL), side: (p) => (p.sick ? 'sick' : 'well'),
    view: (now) => ({ sick: sick().length, well: well().length, round: m.rest ? 0 : Math.max(0, m.until - now), go: rest.go(now), marks: [] }),
    goal(b) { // the infected run at whoever is nearest, wherever they are
      if (!b.sick) return null;
      const near = well().filter(here).sort((x, y) => Math.hypot(...x.p.map((v, i) => v - b.p[i])) - Math.hypot(...y.p.map((v, i) => v - b.p[i])))[0];
      return near ? { p: near.p, r: 2, push: true } : null;
    },
    end() { for (const p of fighters()) delete p.sick; },
  };
}
