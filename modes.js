// Runs the match mode that is on: its points, its time limit and who has won. How each mode plays is in its own file, as an
// object of the functions below, all optional. What must survive a swap of the code is in st.m, plain data.
//   begin(now), tick(dt, now), end()    a match starts, runs, stops
//   joined(p, now)       someone came in while it runs
//   killed(who, by)      someone died; `by` is themselves when nobody did it
//   harm(p, amount, weapon)   how much of some damage gets through
//   between()            whether nothing counts just now: a break between two rounds (round-break.js)
//   mates(a, b), side(p), colour(p)     who cannot hurt whom, and what the page is told of it
//   near(p)              { p, k }: where someone who comes back should be near, and how much each metre counts;
//                        or { among, face }: the only places they may start at, and what they look at
//   view(now)            what the page is shown: { marks, ... }
//   goal(b, now)         where a bot should be: { p, r: how near will do, push: also past enemies it sees, hold: a circle to stay in while it fights }, or null
//   out(p, now)          whether somebody who died has to wait, instead of coming back after a moment
//   fill()               how many fighters bots top the team up to, instead of the level's number
//   wounded(creature, by, n), slain(creature, by)     a creature was hurt or died (creatures.js)
//   bias(b, e)           how much nearer an enemy counts when a bot picks one: below 1 is sooner
import * as S from './public/shared.js';
import { MODES, limitOf } from './public/modes.js';
import { places } from './mode-places.js';
import { hills } from './hill-places.js';
import { flags } from './flag-places.js';
import { hill } from './mode-hill.js';
import { relic } from './mode-relic.js';
import { titan } from './mode-titan.js';
import { outbreak } from './mode-outbreak.js';
import { territories } from './mode-territories.js';
import { bomb } from './mode-bomb.js';
import { advance } from './mode-advance.js';
import { flag } from './mode-flag.js';
import { firefight } from './mode-firefight.js';

const PLAY = { hill, relic, titan, outbreak, territories, bomb, advance, flag, firefight };

export function matchModes(st, ctx) { // ctx: { fighters, human, here, cast, respawn, stop, explode, beasts, level(), win(p), winTeam(t), over(what) }; in winTeam -1 is a draw; over: for a mode with an end of its own
  let play = null, of = null, where = {}, whereOf = null;
  const spots = (use = '') => { if (whereOf !== S.boxes) { whereOf = S.boxes; where = {}; } return where[use] ??= use === 'hills' ? hills(st.level) : use === 'flags' ? flags(st.level) : places(st.level, use); };
  const gain = (team, n) => { st.score[team] += n; };
  // whole points, but in a mode that shows tenths to the thousandth: then its real total decides who is ahead, and the page puts them in the same order
  const points = (p) => { const n = st.m?.pts?.[p.id] ?? 0; return MODES[st.mode]?.tenths ? Math.floor(n * 1000) / 1000 : Math.floor(n); };
  const add = (p, n) => { st.m.pts[p.id] = (st.m.pts[p.id] ?? 0) + n; };
  const make = () => { of = st.m; play = PLAY[st.mode]?.(st, { S, ...ctx, spots, add, gain }) ?? null; };
  const now_ = () => { if (of !== st.m) make(); return st.m ? play : null; };
  const begin = (now = Date.now()) => {
    now_()?.end?.();
    st.m = PLAY[st.mode] ? { id: st.mode, level: st.level, ends: now + (MODES[st.mode].time ?? 0) * 1000, pts: {} } : null;
    now_()?.begin?.(now);
  };
  return {
    begin, points,
    get on() { return !!now_(); },
    ask: (what, ...a) => now_()?.[what]?.(...a), // one of the functions above, or undefined when the mode has none
    tick(dt, now) {
      if (!!st.m !== !!PLAY[st.mode] || (st.m && (st.m.id !== st.mode || st.m.level !== st.level))) begin(now);
      const m = now_(); if (!m || st.overUntil) return;
      m.tick?.(dt, now); if (st.overUntil || MODES[st.mode].own) return;
      if (MODES[st.mode].teams) { const [a, b] = st.score, d = a - b; if (Math.max(a, b) >= limitOf(st.mode) || now >= st.m.ends) ctx.winTeam(Math.abs(d) < 0.001 ? -1 : d > 0 ? 0 : 1); return; }
      const top = ctx.fighters().sort((a, b) => points(b) - points(a) || b.frags - a.frags || a.deaths - b.deaths)[0];
      if (top && (points(top) >= limitOf(st.mode) || now >= st.m.ends)) ctx.win(top);
    },
    view(now) { const m = now_(); return m ? { left: MODES[st.mode].own ? null : Math.max(0, st.m.ends - now), ...(MODES[st.mode].teams ? {} : { pts: ctx.fighters().map((p) => [p.id, points(p)]) }), ...m.view?.(now) } : undefined; },
  };
}
