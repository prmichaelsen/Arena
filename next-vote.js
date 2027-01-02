// @scry.entry
// id: code.arena-next-vote~7e9e9377
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:match-vote", "match-vote", "topic:match-modes", "match-modes"]
// summary: >
//   The vote between two matches of ArenaCraft, on the server: which eight pairs of a mode and a level are offered, who may vote, how long it
//   lasts and what wins. It is open for 30 s, or until 5 s after everyone has voted, in which votes can still change. Also: next match, map
//   vote, post-match vote, options(), suits(), tie, nobody votes, bots do not vote, play again, last countdown, LAST, VOTE.
// applies: >
//   changing what is offered after a match, how long the vote lasts or what happens at a tie, adding a level or a mode
// seeded_questions:
//   - "How is the next match chosen in ArenaCraft?"
//   - "Which maps and modes can come up in the vote after a match?"
//   - "How long is the vote after a match open?"
//   - "arena vote tie nobody votes"
// @scry.entry.end
// The vote between two matches. First the result stands for SHOW ms, then everyone picks one of eight matches for VOTE ms. Once
// all have picked, the last countdown runs: LAST ms, or what is left of VOTE, in which they may still change their minds. It runs once, whatever
// they change in it, and whoever joins during it has the rest of it. The most votes win; a tie is drawn by lot; without a vote the same match is played again.
// What is offered: the match just played, and random pairs of a mode and a level, all of them team modes after a team match and none of
// them after any other. Everything is in st.vote, plain data that outlasts a swap: { from, o: [{ mode, level, kit }], by: { id: which }, last: whether the last countdown runs }.
// `kit`: the weapons (kits.js), left out for Normal. The match just played keeps its own, and of the others one card has each other set of weapons.
import { MODES, plays } from './public/modes.js';
import { KITS, isKit } from './public/kits.js';
import { hasFlags } from './flag-places.js';
import { hasHills } from './hill-places.js';
import { hasPlaces } from './mode-places.js';

export const SHOW = 3000, VOTE = 30000, LAST = 5000, OPTIONS = 8;
const NEEDS = { firefight: () => true, flag: hasFlags, hill: hasHills, deathmatch: () => true, teams: () => true }; // the other modes use the places in mode-places.js

// Whether a mode is offered on a level: the level has places for it, and bots, and is not still being built. The Sandbox has none, so it only comes up when it was just played.
// A test level is never offered (trial-levels.js): people choose it from the menu, and like the Sandbox it only comes up when it was just played.
export const suits = (mode, level) => !level.hidden && !level.trial && !level.noBots && !level.unfinished && plays(mode, level) && (NEEDS[mode] ?? hasPlaces)(level.id);

// The matches to pick from, the one just played last. No mode and no level comes up more than twice, as long as there are enough others.
export function options(last, levels, luck = Math.random) {
  const team = !!MODES[last.mode].teams, same = (a, b) => a.mode === b.mode && a.level === b.level;
  const all = Object.keys(MODES).filter((m) => !!MODES[m].teams === team).flatMap((mode) => levels.filter((l) => suits(mode, l)).map((l) => ({ mode, level: l.id }))).filter((o) => !same(o, last));
  for (let i = all.length - 1; i > 0; i--) { const j = Math.floor(luck() * (i + 1)); [all[i], all[j]] = [all[j], all[i]]; }
  const out = [last], often = (k, o) => out.filter((x) => x[k] === o[k]).length;
  for (const most of [2, Infinity]) for (const o of all) if (out.length < OPTIONS && !out.includes(o) && often('mode', o) < most && often('level', o) < most) out.push(o);
  const others = out.slice(1), free = others.map((_, i) => i);
  for (const kit of Object.keys(KITS)) if (KITS[kit].guns && free.length) { const [i] = free.splice(Math.floor(luck() * free.length), 1); others[i] = { ...others[i], kit }; }
  return [...others, last];
}

export function nextVote(st, { people, levels }) { // people(): who can vote: no bots, and nobody who has lost their connection
  const open = (now) => !!st.vote && !!st.overUntil && now >= st.vote.from && now <= st.overUntil;
  const votes = () => { const there = new Set(people().map((p) => p.id)); return Object.entries(st.vote.by).map(([id, i]) => [+id, i]).filter(([id]) => there.has(id)); };
  return {
    // a match is over: until when, or null when there is nobody to vote
    begin(now) {
      st.vote = people().length ? { from: now + SHOW, o: options({ mode: st.mode, level: st.level, ...(KITS[st.kit]?.guns ? { kit: st.kit } : {}) }, levels), by: {} } : null;
      return st.vote && now + SHOW + VOTE;
    },
    get on() { return !!st.vote && !!st.overUntil; },
    // people may change their minds
    pick(p, i, now) {
      if (p.bot || !open(now) || !Number.isInteger(i) || !st.vote.o[i]) return;
      st.vote.by[p.id] = i;
    },
    // every step: once all have picked, also because the one they waited for has left or paused, the last countdown starts
    tick(now) {
      if (!open(now) || st.vote.last || !votes().length || !people().every((o) => o.paused || st.vote.by[o.id] !== undefined)) return;
      st.vote.last = true; st.overUntil = Math.min(st.overUntil, now + LAST);
    },
    // { mode, level, kit, n: votes, tied }
    result(luck = Math.random) {
      const { o } = st.vote, count = o.map(() => 0); for (const [, i] of votes()) count[i]++;
      const n = Math.max(...count), best = n ? o.filter((_, i) => count[i] === n) : [o.at(-1)], it = best[Math.floor(luck() * best.length)];
      return { ...(MODES[it.mode] && levels.some((l) => l.id === it.level) && (!it.kit || isKit(it.kit)) ? it : { mode: st.mode, level: st.level, kit: st.kit }), n, tied: best.length > 1 }; // a level may have gone in a swap
    },
    // for the page, while it is open
    view: (now) => (open(now) ? { left: st.overUntil - now, last: st.vote.last, o: st.vote.o.map((x) => [x.mode, x.level, ...(x.kit ? [x.kit] : [])]), by: votes() } : undefined),
  };
}
