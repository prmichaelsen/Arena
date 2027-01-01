// @scry.entry
// id: code.arena-gone-levels~92ae9475
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:levels", "levels", "topic:removed-level", "removed-level"]
// summary: >
//   What a room, a choice or a vote gets that names an ArenaCraft level which was taken out of the game: the level that took its place. The
//   first Vantage and Vantage V2 became Vantage V3 on 2027-01-01, which is called Vantage since that day and has the id vantage3. Also: GONE, levelOf, updateSaved, saved room, old page, removed map, level id fallback, rename a level.
// applies: >
//   taking a level out of ArenaCraft, renaming a level's id, a room that comes back on the wrong level
// seeded_questions:
//   - "What happens to a saved room on a level that was removed?"
//   - "How do I take a level out of ArenaCraft?"
//   - "arena removed level fallback vantage"
// @scry.entry.end
// Levels that are gone, and which one took the place of each. A room saved on one, a choice made on a page from before, and a vote that was open
// at the time go on with that one. test-gone-levels.js checks it.
const GONE = new Map([['vantage', 'vantage3'], ['vantage2', 'vantage3']]);

// The level in `levels` with this id, or the one that took its place; undefined when there is neither.
export const levelOf = (levels, id) => levels.find((l) => l.id === id) ?? levels.find((l) => l.id === GONE.get(id));

// Brings a room's state from before up to date: the level it is on, the one chosen next, and the matches on offer.
export function updateSaved(st, levels) {
  const now = (id) => levelOf(levels, id)?.id ?? id;
  if (st.level !== undefined) st.level = now(st.level);
  if (st.next) { st.next.id = now(st.next.id); if (st.next.id === st.level) st.next = null; }
  if (!st.vote || st.vote.o.every((o) => now(o.level) === o.level)) return;
  // two of them may be the same match now: they become one, with the votes of both. The last one stays last, as it is the match just played.
  const all = st.vote.o.map((o) => ({ ...o, level: now(o.level) })), key = (o) => `${o.mode} ${o.level} ${o.kit ?? ''}`, last = all.map((o) => all.findLastIndex((x) => key(x) === key(o)));
  const kept = all.filter((_, i) => last[i] === i), to = last.map((i) => kept.indexOf(all[i]));
  st.vote.o = kept; for (const id of Object.keys(st.vote.by)) st.vote.by[id] = to[st.vote.by[id]];
}
