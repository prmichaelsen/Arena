// Titan: one player is bigger and tougher. Only the Titan's frags score; whoever kills the Titan gets a point and is the next.
import { COLD } from './public/storm.js';
import { BIG, MOST, TOUGH } from './public/modes.js';
const FIRST = 4000; // ms before the first Titan of a match, and before a new one when the Titan has left

export function titan(st, { here, fighters, add, cast }) {
  const m = st.m, now_ = () => st.players[m.by];
  function crown(p, why) {
    const old = now_(); if (old) delete old.big;
    m.by = p?.id ?? 0; if (!p) return;
    p.big = BIG; p.hp = Math.max(p.hp, 100); m.at = 0; cast({ t: 'titan', by: p.id, why });
  }
  return {
    begin(now) { for (const p of fighters()) delete p.big; m.by = 0; m.at = now + FIRST; },
    tick(dt, now) {
      const t = now_();
      if (m.by && (!t || t.paused || t.away)) { crown(null); m.at = now + FIRST; } // left: someone else's turn
      if (!m.by && now > (m.at || 0)) { const all = fighters().filter(here); if (all.length > 1) crown(all[Math.floor(Math.random() * all.length)], 'chosen'); }
    },
    // the Titan's death hands it on: to whoever did it, or by lot when nobody did
    killed(who, by) {
      if (who.id === m.by) { crown(by !== who && !by.dead && !by.away ? by : null, 'killed'); if (by !== who) add(by, 1); if (!m.by) m.at = Date.now() + FIRST; }
      else if (by.id === m.by && by !== who) add(by, 1);
    },
    harm: (p, amount, weapon) => (p.id === m.by && weapon !== 'VOID' && weapon !== COLD ? Math.min(amount, MOST) * TOUGH : amount),
    view: () => ({ marks: m.by ? [{ k: 'titan', by: m.by }] : [] }),
    goal(b) { // everyone is after the Titan, and the Titan after whoever is nearest
      const t = now_(); if (!t) return null; if (t !== b) return here(t) ? { p: t.p, r: 14 } : null;
      const near = fighters().filter((e) => e !== b && here(e)).sort((x, y) => Math.hypot(...x.p.map((v, i) => v - b.p[i])) - Math.hypot(...y.p.map((v, i) => v - b.p[i])))[0];
      return near ? { p: near.p, r: 12 } : null;
    },
    bias: (b, e) => (e.id === m.by ? 0.4 : 1),
    end() { for (const p of fighters()) delete p.big; },
  };
}
