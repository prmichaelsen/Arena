// The two teams of a team mode: who is on which, that they cannot hurt each other, and their score. Everything lives in
// st.players[..].team (0 magenta, 1 cyan, or nothing outside a team mode) and st.score, plain data that outlasts a swap.
// The teams are even when as many FIGHT on both sides. Whoever has been paused or gone for SETTLE is still on their team and is not
// counted: a bot fights in their place until they are back. Bots come, go and change sides for that; people stay where they are.
import { MODES, TEAMS } from './public/modes.js';

const SETTLE = 5000; // ms: a look at the menu brings no bot

export function twoTeams(st, { fighters, most = Infinity }) { // fighters(): everyone who plays, so no dummies and the like; most: so many bots there can be
  const on = () => !!MODES[st.mode]?.teams;
  const out = (p) => !p.bot && p.out !== undefined && Date.now() - p.out >= SETTLE, people = (p) => !p.bot;
  const size = (t, but, only = () => true) => fighters().filter((p) => p !== but && p.team === t && !out(p) && only(p)).length;
  // People first go where there are fewer people, so that friends who join a match are not all on one side with only bots on the
  // other; bots then make up the numbers. Without a difference, to the smaller team.
  function place(p) {
    if (!on()) { delete p.team; return; }
    const less = (a, b) => (a < b ? 0 : b < a ? 1 : -1);
    const by = [p.bot ? -1 : less(size(0, p, people), size(1, p, people)), less(size(0, p), size(1, p))].find((t) => t >= 0);
    p.team = by ?? (Math.random() < 0.5 ? 0 : 1);
  }
  const bigger = () => { const d = size(0) - size(1); return Math.abs(d) > 1 ? (d > 0 ? 0 : 1) : -1; };
  const placed = () => { if (on()) for (const p of fighters()) if (p.team === undefined) place(p); };
  // the fewest bots, `n` or more, with which both teams are the same size
  function even(n) {
    placed(); const ahead = Math.abs(size(0, null, people) - size(1, null, people)); n = Math.max(n, ahead); n += (n - ahead) % 2;
    return n > most && n - 2 >= ahead ? n - 2 : n;
  }
  const carries = (b) => !!st.m && (st.m.by === b.id || !!st.m.flags?.some((f) => f.by === b.id)); // the bomb or a flag: not taken out of the match if another bot will do
  const pick = (bots) => bots.findLast((b) => b.dead && !carries(b)) ?? bots.findLast((b) => !carries(b)) ?? bots.at(-1);
  return {
    on, place,
    mates: (a, b) => !!a && !!b && a !== b && a.team !== undefined && a.team === b.team,
    colour: (p) => TEAMS[p.team]?.colour ?? p.colour,
    // a new match: everyone is placed anew, people who fight first
    deal() { const every = fighters(); st.score = [0, 0]; for (const p of every) delete p.team; const turn = (p) => (p.bot ? 2 : out(p) ? 1 : 0); for (const p of [...every].sort((a, b) => turn(a) - turn(b))) place(p); },
    score(p) { if (MODES[st.mode]?.frags && st.score && p.team !== undefined) st.score[p.team]++; },
    // who is paused or gone, and since when; called often
    notice(now) { for (const p of fighters()) if (people(p)) { if (p.paused || p.away) p.out ??= now; else delete p.out; } },
    // How many bots there are when the host has set a number: as many, and more only if the teams are uneven otherwise. None stays none.
    bots: (n) => (on() && n ? even(n) : n),
    // and when nobody has: up to so many fighters in all
    topUp: (total) => (total ? even(Math.max(0, total - size(0, null, people) - size(1, null, people))) : 0),
    // which bot goes when there is one too many: from the team that has more
    extra(bots) { if (!on()) return bots.at(-1); const d = size(0) - size(1); return pick(d ? bots.filter((b) => b.team === (d > 0 ? 0 : 1)) : bots) ?? bots.at(-1); },
    // the teams are two or more apart: this bot changes sides, one that is dead if there is one
    turncoat() { if (!on()) return null; placed(); const t = bigger(), b = t < 0 ? null : pick(fighters().filter((p) => p.bot && p.team === t)); if (b) b.team = 1 - t; return b ?? null; },
  };
}
