// Advance: one team attacks three circles, one after another: A opens B, and B opens C. A circle falls when attackers have been in it with
// no defender for TAKE seconds in all; what they have done stays done when they are driven off. They have HALF ms, and MORE ms on top for
// every circle taken. Then the teams swap. More circles taken wins, and with as many the faster team.
import { inside } from './mode-hill.js';
export const TAKE = 8, HALF = 120000, MORE = 45000, REST = 6000;

export function advance(st, { here, fighters, spots, gain, cast, respawn, stop, winTeam }) {
  const m = st.m, line = () => spots('line'), zone = () => line()[Math.min(m.on, line().length - 1)], past = (a, b) => a.map((x, i) => (i === 1 ? x : 2 * x - b[i])); // the point as far behind a as b is before it
  function half(now, first) {
    m.half = (m.half ?? 0) + 1; m.attack = first ? Math.floor(Math.random() * 2) : 1 - m.attack; Object.assign(m, { on: 0, k: 0, from: now, until: now + HALF, rest: 0 });
    if (!first) for (const p of fighters()) respawn(p);
    cast({ t: 'advance', what: 'half', attack: m.attack, n: m.half });
  }
  // what a team has done in its half: circles, how much of the next, and how fast
  const done = (now) => ({ team: m.attack, n: m.on + m.k, ms: now - m.from });
  function end(now) {
    (m.did ??= []).push(done(now)); stop();
    if (m.half < 2) { m.rest = now + REST; cast({ t: 'advance', what: 'end', attack: m.attack, on: m.on }); return; }
    const [a, b] = m.did, d = Math.abs(a.n - b.n) > 0.01 ? a.n - b.n : a.n >= line().length ? b.ms - a.ms : 0; winTeam(d > 0 ? a.team : d < 0 ? b.team : -1);
  }
  return {
    begin(now) { m.half = 0; m.did = []; half(now, true); },
    tick(dt, now) {
      if (m.rest) { if (now > m.rest) half(now); return; }
      const who = fighters().filter((p) => here(p) && inside(p, zone())), hit = who.some((p) => p.team === m.attack), held = who.some((p) => p.team !== m.attack); m.fight = hit && held;
      if (hit && !held) m.k += dt / TAKE;
      if (m.k >= 1) { gain(m.attack, 1); cast({ t: 'advance', what: 'taken', attack: m.attack, on: m.on }); m.on++; m.k = 0; m.until += MORE; if (m.on >= line().length) return end(now); }
      if (now >= m.until && !hit) end(now); // while attackers are in the circle it goes on
    },
    harm: (p, amount) => (m.rest ? 0 : amount),
    // the attackers start behind the circle they took last, the defenders behind the one that is next
    near(p) { const l = line().map((z) => z.p), i = Math.min(m.on, l.length - 1); return p.team === m.attack ? { p: i ? l[i - 1] : past(l[0], l[1]), k: 0.8 } : { p: l[i + 1] ?? past(l[i], l[i - 1]), k: 0.8 }; },
    view: (now) => ({ attack: m.attack, round: m.rest ? 0 : Math.max(0, m.until - now), name: 'ABC'[Math.min(m.on, 2)],
      marks: line().map((z, i) => ({ k: 'zone', name: 'ABC'[i], p: z.p, r: z.r, team: i < m.on ? m.attack : i === m.on && m.fight ? -2 : 1 - m.attack, off: i !== m.on || undefined, take: i === m.on ? Math.round(m.k * 100) || undefined : undefined })) }),
    goal: (b) => ({ p: zone().p, r: b.team === m.attack ? zone().r * 0.7 : zone().r * (b.id % 2 ? 0.7 : 1.6), push: b.team === m.attack }),
  };
}
