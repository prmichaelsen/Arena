// @scry.entry
// id: code.arena-flag-mode~1fc7a32d
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:capture-the-flag", "capture-the-flag", "topic:bots", "bots"]
// summary: >
//   The rules of ArenaCraft's Capture the Flag and what its bots do: take, carry, drop, return, score; guards, attackers who go round by the side, escorts. Also: CTF, flag carrier, guards, LIE 30 s, own flag must be home to score (a room setting, flaghome in dials.js, on at first; off, a flag counts while the own one is away), vehicle drops the flag, round, outward, homeward.
// applies: >
//   changing the rules of Capture the Flag, changing how bots attack or defend a flag
// seeded_questions:
//   - "When does a flag count in ArenaCraft's Capture the Flag?"
//   - "Can you score while your own flag is taken?"
//   - "How many bots guard the flag?"
//   - "ctf bots attack defend carrier"
// @scry.entry.end
// Capture the Flag: each team has a flag on a stand at its base (flag-places.js). Whoever touches the other team's flag carries it, and
// brings it to their own stand while their own flag is on it: that is a point. With the room setting `flaghome` off it counts without their own flag too. A carrier who dies drops it where they are, as does one
// who gets into a vehicle. A dropped flag goes home when someone of its own team touches it, or by itself after LIE ms.
import { FLAG_HOME } from './public/modes.js';

export const LIE = 30000, REACH = 1.8; // metres: how near is touching a flag. How near to the stand is home: FLAG_HOME
const GUARD = 9, ESCORT = 7, ERRAND = 25; // metres: how far a guard strays from its flag, how near its friends keep to a carrier, and how far a carrier goes out of its way for its own flag

export function flag(st, { S, here, fighters, spots, gain, cast }) {
  const m = st.m, stands = () => spots('flags'), base = (t) => stands()[t].p, flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  const touches = (p, at, r) => here(p) && !p.car && flat(p.p, at) < r && Math.abs(p.p[1] - at[1]) < 2.2;
  const counts = (t) => m.flags[t].home || st.dials?.flaghome === 0; // whether team t scores by coming home now
  const say = (what, team, by = 0) => cast({ t: 'flag', what, team, by }); // team: whose flag it is
  const home = (t) => { m.flags[t] = { p: [...base(t)], by: 0, home: true, left: 0 }; };
  function drop(t, now) { // where whoever had it was last
    const f = m.flags[t], [x, y, z] = f.p, down = S.rayWorld([x, y + 0.5, z], [0, -1, 0]) - 0.5, by = f.by;
    if (down > 30 || y < S.bounds.min[1] || y - down < S.LOST || S.stormy(f.p)) { home(t); say('back', t); return; } // over the edge, in a blizzard or in a death bog
    Object.assign(f, { p: [x, y - down, z], by: 0, left: now + LIE }); say('drop', t, by);
  }
  // The jobs of a team's bots: of every four the second guards and the others go for the flag. So one alone attacks, and of two one stays.
  const guards = (b) => { const n = fighters().filter((p) => p.bot && p.team === b.team).map((p) => p.id).sort((x, y) => x - y).indexOf(b.id); return n % 4 === 1; };
  // Not all by the same way, or both teams only meet in the middle: two of three go round by a place off to the side of the straight line, another one each
  // life. `key` is where in b.ai it is kept, which is forgotten when they die: one way out and one way home.
  function round(b, key, to, now) {
    const w = b.ai[key] ??= pick(b, to, now); if (!w.p) return null;
    if (now > w.until || flat(w.p, b.p) < 7 || flat(to, b.p) < flat(to, w.p)) { w.p = null; return null; }
    return { p: w.p, r: 5, push: true };
  }
  function pick(b, to, now) {
    const from = b.p, long = flat(from, to), k = Math.floor(Math.random() * 3); if (!k || long < 150) return { p: null };
    const by = [...S.spawns.map((v) => v.slice(0, 3)), ...spots().map((z) => z.p)].filter((v) => { const on = ((v[0] - from[0]) * (to[0] - from[0]) + (v[2] - from[2]) * (to[2] - from[2])) / long ** 2, off = Math.sqrt(Math.max(0, flat(from, v) ** 2 - (on * long) ** 2)); return on > 0.25 && on < 0.8 && off > long * 0.15 && flat(from, v) + flat(v, to) < long * 1.5; });
    return { p: by[Math.floor(Math.random() * by.length)] ?? null, until: now + 5000 + long * 150 };
  }
  return {
    begin() { m.flags = []; home(0); home(1); },
    tick(dt, now) {
      const all = fighters();
      m.flags.forEach((f, t) => { // dead, gone, paused, in a vehicle or on the other side now: all drop it
        const h = st.players[f.by]; if (!f.by) return;
        if (h && here(h) && !h.car && h.team === 1 - t) f.p = [...h.p]; else { if (h) f.p = [...h.p]; drop(t, now); }
      });
      for (const t of [0, 1]) {
        const f = m.flags[t]; // carried by the other team
        if (f.by && counts(1 - t) && touches(st.players[f.by], base(1 - t), FLAG_HOME)) { const by = f.by; gain(1 - t, 1); home(t); say('score', t, by); continue; }
        if (f.by) continue;
        const by = all.filter((p) => touches(p, f.p, REACH) && !(f.home && p.team === t)).sort((a, b) => flat(a.p, f.p) - flat(b.p, f.p))[0];
        if (by && by.team === t) { home(t); say('return', t, by.id); }
        else if (by) { Object.assign(f, { by: by.id, home: false, left: 0, p: [...by.p] }); say('take', t, by.id); }
        else if (f.left && now > f.left) { home(t); say('back', t); }
      }
    },
    // everyone comes back near their own flag, unless an enemy is there
    near: (p) => ({ p: base(p.team), k: 0.15 }),
    view: (now) => ({ free: st.dials?.flaghome === 0 || undefined, marks: m.flags.map((f, t) => ({ k: 'flag', team: t, base: base(t), home: f.home || undefined, ...(f.by ? { by: f.by } : { p: f.p.map((x) => Math.round(x * 100) / 100) }), left: f.left ? Math.max(0, f.left - now) : undefined })) }),
    goal(b, now) {
      const mine = m.flags[b.team], theirs = m.flags[1 - b.team], at = base(b.team), lies = !mine.by && !mine.home, get = (p) => ({ p, r: 0.4, push: true });
      if (theirs.by === b.id) return counts(b.team) ? { ...(round(b, 'homeward', at, now) ?? get(at)), carry: true } : lies && flat(mine.p, b.p) < ERRAND ? get(mine.p) : { p: at, r: GUARD, push: true, carry: true }; // home, or there to wait until its own flag is back
      if (guards(b)) return mine.home ? { p: at, r: GUARD } : lies ? get(mine.p) : { p: mine.p, r: 3, push: true };
      if (lies && flat(mine.p, b.p) < ERRAND) return get(mine.p);
      if (!theirs.by) return round(b, 'outward', theirs.p, now) ?? get(theirs.p);
      return mine.by ? { p: mine.p, r: 3, push: true } : { p: theirs.p, r: ESCORT, push: true }; // their own flag is being carried off: after it. Else beside whoever has the other one
    },
    bias: (b, e) => (e.id === m.flags[b.team].by ? 0.4 : 1),
  };
}
