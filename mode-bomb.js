// Bomb: one team attacks and one defends. There is one bomb. It lies where the attackers start, and the first of them to touch it carries
// it: only they can plant it, by standing on site A or B for PLANT seconds. Dying, leaving or getting into a vehicle drops it where they
// are (over the edge: where they last stood), for any attacker to pick up; left lying for LIE ms it is back at the start, and it flashes before that. Planted, it goes off after FUSE ms unless a defender
// stands by it for DEFUSE seconds. Leaving or dying starts either over. No bomb planted in ROUND ms and the defenders win the round.
// After every round there is a break (round-break.js), in which the teams swap. What the page shows of it is in public/bomb.js.
import * as S from './public/shared.js';
import { inside } from './mode-hill.js';
import { breaks } from './round-break.js';
export const PLANT = 4, DEFUSE = 3, FUSE = 30000, ROUND = 90000, REACH = 2.5, LIE = 30000, TOUCH = 1.8; // metres: how near a defender stands to defuse it, and how near is touching it
const ESCORT = 7; // metres: how near the other bots of the team keep to whoever has it
// Where the attackers and the bomb start: the level's start that is as far as there is from the site that is nearer. tools/bomb-sites.js measures the ways from there.
export const opening = (sites) => { const far = (s) => Math.min(...sites.map((z) => Math.hypot(s[0] - z.p[0], s[2] - z.p[2]))); return S.spawns.reduce((a, b) => (far(b) > far(a) ? b : a)).slice(0, 3); };
export const BOMB = { name: 'BOMB', damage: 400, radius: 14, push: 30, self: 1, colour: 0xffa030 };

export function bomb(st, { here, fighters, spots, gain, cast, respawn, stop, explode }) {
  const m = st.m, sites = () => spots('sites'), team = (t) => fighters().filter((p) => p.team === t && here(p)), flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
  const rest = breaks(m, { ready: (at) => round(at), stop });
  function round(now, first) { // now: when it starts, which for all but the first is at the end of the break
    m.round = (m.round ?? 0) + 1; m.attack = first ? Math.floor(Math.random() * 2) : 1 - m.attack; Object.assign(m, { until: now + ROUND, gone: false, planted: -1, work: 0, who: 0, plan: Math.floor(Math.random() * 2) }); home();
    if (!first) for (const p of fighters()) respawn(p);
    cast({ t: 'bomb', what: 'round', attack: m.attack, n: m.round });
  }
  const mid = () => [0, 1, 2].map((i) => sites().reduce((n, z) => n + z.p[i], 0) / sites().length);
  const start = () => opening(sites());
  // m.at: where the bomb is; m.by: who has it, 0 for nobody; m.left: when it goes back to the start; m.floor: the last ground its carrier was on
  const home = () => { Object.assign(m, { at: [...start()], by: 0, left: 0, floor: null }); };
  const under = ([x, y, z]) => { const down = S.rayWorld([x, y + 0.5, z], [0, -1, 0]) - 0.5; return down > 30 || y < S.bounds.min[1] || y - down < S.LOST || S.stormy([x, y, z]) ? null : [x, y - down, z]; };
  function carry(now) {
    if (!m.at) home(); // a match from before there was a bomb to carry
    const h = st.players[m.by];
    if (m.by && !(h && here(h) && !h.car && h.team === m.attack)) {
      const by = m.by; Object.assign(m, { at: under(h?.p ?? m.at) ?? m.floor ?? [...start()], by: 0, left: now + LIE }); cast({ t: 'bomb', what: 'drop', by }); // over the edge, in a blizzard or in a death bog: where they last stood
    } else if (m.by) { m.at = [...h.p]; const f = under(h.p); if (f && h.p[1] - f[1] < 0.3) m.floor = f; }
    if (m.by) return;
    const p = team(m.attack).filter((q) => !q.car && flat(q.p, m.at) < TOUCH && Math.abs(q.p[1] - m.at[1]) < 2.2).sort((a, b) => flat(a.p, m.at) - flat(b.p, m.at))[0];
    if (p) { Object.assign(m, { by: p.id, left: 0, at: [...p.p] }); cast({ t: 'bomb', what: 'take', by: p.id }); }
    else if (m.left && now > m.left) { home(); cast({ t: 'bomb', what: 'back' }); }
  }
  // of the attackers' bots the two nearest to a bomb that nobody has go for it
  const fetches = (b) => team(m.attack).filter((p) => p.bot).sort((p, q) => flat(p.p, m.at) - flat(q.p, m.at)).slice(0, 2).includes(b);
  function over(won, why, now) { gain(won, 1); m.work = 0; m.gone = why === 'boom'; cast({ t: 'bomb', what: why, won }); rest.begin(now); }
  // someone goes on with planting or defusing: they alone, until they leave or die
  function works(dt, all, near, secs) {
    let p = st.players[m.who]; if (!p || !here(p) || !near(p)) { m.work = 0; p = all.find(near); m.who = p?.id ?? 0; }
    if (p) m.work += dt / secs; return p && m.work >= 1 ? p : null;
  }
  return {
    begin(now) { m.round = 0; round(now, true); },
    tick(dt, now) {
      if (rest.tick(now)) return;
      if (m.planted < 0) {
        carry(now); const p = works(dt, team(m.attack), (p) => p.id === m.by && sites().some((z) => inside(p, z)), PLANT);
        if (p) { m.planted = sites().findIndex((z) => inside(p, z)); m.at = under(p.p) ?? [...p.p]; m.until = now + FUSE; m.by = m.left = m.work = 0; m.who = 0; cast({ t: 'bomb', what: 'planted', by: p.id, site: m.planted }); }
        else if (now >= m.until) over(1 - m.attack, 'held', now);
        return;
      }
      const p = works(dt, team(1 - m.attack), (p) => !p.car && flat(p.p, m.at) < REACH && Math.abs(p.p[1] - m.at[1]) < 2.5, DEFUSE);
      if (p) { cast({ t: 'bomb', what: 'defused', by: p.id }); m.planted = -1; over(1 - m.attack, 'safe', now); }
      else if (now >= m.until) { explode({ id: 0, by: 0, w: BOMB }, [m.at[0], m.at[1] + 0.6, m.at[2]]); over(m.attack, 'boom', now); }
    },
    harm: rest.harm, between: rest.on,
    // the attackers start far from the sites and the defenders by them
    near: (p) => ({ p: p.team === m.attack ? start() : mid(), k: 0.6 }),
    view: (now) => ({ attack: m.attack, round: m.rest ? 0 : Math.max(0, m.until - now), go: rest.go(now), planted: m.planted >= 0, work: Math.round(m.work * 100) || undefined, who: (Math.round(m.work * 100) && m.who) || undefined, // who: whoever plants or defuses it
      marks: [...(m.at && !m.gone ? [{ k: 'bomb', ...(m.by ? { by: m.by } : { p: m.at.map((x) => Math.round(x * 100) / 100) }), left: m.left ? Math.max(0, m.left - now) : undefined, planted: m.planted >= 0 || undefined, take: (m.planted >= 0 && Math.round(m.work * 100)) || undefined, off: m.rest && !m.set ? true : undefined }] : []), ...(m.planted >= 0 ? [] : sites().map((z, i) => ({ k: 'zone', name: 'AB'[i], p: z.p, r: z.r, team: 1 - m.attack, take: m.work && here(st.players[m.who] ?? { dead: true }) && inside(st.players[m.who], z) ? Math.round(m.work * 100) : undefined })))] }),
    goal(b) {
      const mine = b.team === m.attack;
      if (m.planted >= 0) return mine ? { p: m.at, r: 9 } : { p: m.at, r: 1.4, push: true };
      const to = (i) => ({ p: sites()[i % 2].p, r: sites()[i % 2].r * 0.6, push: true }), h = st.players[m.by];
      if (mine && m.by === b.id) return { ...to(m.plan), carry: true };
      if (mine && !h && m.at && fetches(b)) return { p: m.at, r: 0.4, push: true };
      if (mine) return (b.id + b.deaths) % 4 === 0 ? to(m.plan + 1) : h ? { p: h.p, r: ESCORT, push: true } : to(m.plan); // most of them beside whoever has it
      const z = sites()[(b.id + b.deaths) % 2]; return { p: z.p, r: z.r + 3 }; // half of the defenders at each
    },
  };
}
