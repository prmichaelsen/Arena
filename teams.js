// The two teams of a team mode: who is on which, that they cannot hurt each other, and their score. Everything lives in
// st.players[..].team (0 magenta, 1 cyan, or nothing outside a team mode) and st.score, plain data that outlasts a swap.
import { MODES, TEAMS } from './public/modes.js';

export function twoTeams(st, { fighters }) { // fighters(): everyone who plays, so no dummies and the like
  const on = () => !!MODES[st.mode]?.teams;
  const size = (t, but, only = () => true) => fighters().filter((p) => p !== but && p.team === t && only(p)).length;
  // People first go where there are fewer people, so that friends who join a match are not all on one side with only bots on the
  // other; bots then make up the numbers. Without a difference, to the smaller team.
  function place(p) {
    if (!on()) { delete p.team; return; }
    const people = (o) => !o.bot, less = (a, b) => (a < b ? 0 : b < a ? 1 : -1);
    const by = [p.bot ? -1 : less(size(0, p, people), size(1, p, people)), less(size(0, p), size(1, p))].find((t) => t >= 0);
    p.team = by ?? (Math.random() < 0.5 ? 0 : 1);
  }
  const bigger = () => { const d = size(0) - size(1); return Math.abs(d) > 1 ? (d > 0 ? 0 : 1) : -1; };
  return {
    on, place,
    mates: (a, b) => !!a && !!b && a !== b && a.team !== undefined && a.team === b.team,
    colour: (p) => TEAMS[p.team]?.colour ?? p.colour,
    // a new match: everyone is placed anew, people first
    deal() { const every = fighters(); st.score = [0, 0]; for (const p of every) delete p.team; for (const p of [...every].sort((a, b) => a.bot - b.bot)) place(p); },
    score(p) { if (MODES[st.mode]?.frags && st.score && p.team !== undefined) st.score[p.team]++; },
    // bots so that the teams come out even: one more when the number would be odd
    want: (total, people) => (on() && total ? Math.max(total, people) + Math.max(total, people) % 2 : total),
    // which bot goes when there is one too many: from the team that has more
    extra(bots) { if (!on()) return bots.at(-1); const d = size(0) - size(1); return bots.findLast((b) => (d ? b.team === (d > 0 ? 0 : 1) : false)) ?? bots.at(-1); },
    // someone left and the teams are two or more apart: this bot changes sides, one that is dead if there is one
    turncoat() { if (!on()) return null; for (const p of fighters()) if (p.team === undefined) place(p); const t = bigger(), bots = t < 0 ? [] : fighters().filter((p) => p.bot && p.team === t); const b = bots.find((p) => p.dead) ?? bots[0]; if (b) b.team = 1 - t; return b ?? null; },
  };
}
