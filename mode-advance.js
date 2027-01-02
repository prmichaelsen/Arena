// Advance: one team attacks the level's circles, one after another: A opens B, B opens C. There are three, and six on Sunder. A circle falls when attackers have been in it with
// no defender for TAKE seconds in all; what they have done stays done when they are driven off. They have HALF ms, and MORE ms on top for
// every circle taken. Then there is a break (round-break.js), and the teams swap. More circles taken wins, and with as many the faster team.
import { inside } from './mode-hill.js';
import { starts } from './advance-starts.js';
import { breaks } from './round-break.js';
import { LETTERS } from './public/modes.js';
export const TAKE = 8, HALF = 120000, MORE = 45000;

export function advance(st, { here, fighters, spots, gain, cast, respawn, stop, winTeam }) {
  const m = st.m, line = () => spots('line'), zone = () => line()[Math.min(m.on, line().length - 1)];
  const rest = breaks(m, { ready: (at) => half(at), stop });
  function half(now, first) { // now: when it starts, which for the second is at the end of the break
    m.half = (m.half ?? 0) + 1; m.attack = first ? Math.floor(Math.random() * 2) : 1 - m.attack; Object.assign(m, { on: 0, k: 0, from: now, until: now + HALF });
    if (!first) for (const p of fighters()) respawn(p);
    cast({ t: 'advance', what: 'half', attack: m.attack, n: m.half });
  }
  // what a team has done in its half: circles, how much of the next, and how fast
  const done = (now) => ({ team: m.attack, n: m.on + m.k, ms: now - m.from });
  function end(now) {
    (m.did ??= []).push(done(now));
    if (m.half < 2) { cast({ t: 'advance', what: 'end', attack: m.attack, on: m.on, of: line().length }); return rest.begin(now); }
    stop();
    const [a, b] = m.did, d = Math.abs(a.n - b.n) > 0.01 ? a.n - b.n : a.n >= line().length ? b.ms - a.ms : 0; winTeam(d > 0 ? a.team : d < 0 ? b.team : -1);
  }
  return {
    begin(now) { m.half = 0; m.did = []; half(now, true); },
    tick(dt, now) {
      if (rest.tick(now)) return;
      const who = fighters().filter((p) => here(p) && inside(p, zone())), hit = who.some((p) => p.team === m.attack), held = who.some((p) => p.team !== m.attack); m.fight = hit && held;
      if (hit && !held) m.k += dt / TAKE;
      if (m.k >= 1) { gain(m.attack, 1); cast({ t: 'advance', what: 'taken', attack: m.attack, on: m.on, of: line().length }); m.on++; m.k = 0; m.until += MORE; if (m.on >= line().length) return end(now); }
      if (now >= m.until && !hit) end(now); // while attackers are in the circle it goes on
    },
    harm: rest.harm, between: rest.on,
    // the attackers start well away from the circle that is open, the defenders near it but never in it (advance-starts.js); both face it
    near(p) { const i = Math.min(m.on, line().length - 1); return { among: starts(st.level, line(), i, p.team === m.attack), face: line()[i].p }; },
    view: (now) => ({ attack: m.attack, round: m.rest ? 0 : Math.max(0, m.until - now), go: rest.go(now), name: LETTERS[Math.min(m.on, line().length - 1)],
      marks: line().map((z, i) => ({ k: 'zone', name: LETTERS[i], p: z.p, r: z.r, team: i < m.on ? m.attack : i === m.on && m.fight ? -2 : 1 - m.attack, off: i !== m.on || undefined, take: i === m.on ? Math.round(m.k * 100) || undefined : undefined, taker: i === m.on && m.k > 0 ? m.attack : undefined })) }),
    goal: (b) => ({ p: zone().p, r: b.team === m.attack ? zone().r * 0.7 : zone().r * (b.id % 2 ? 0.7 : 1.6), push: b.team === m.attack }),
  };
}
