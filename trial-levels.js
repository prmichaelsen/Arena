// @scry.entry
// id: code.arena-trial-levels~d55c52c6
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arenacraft", "arenacraft", "topic:levels", "levels", "topic:test-level", "test-level", "scope:dev", "dev", "firefight"]
// summary: >
//   Which server of ArenaCraft has its test levels. A level with `trial` can be chosen, marked TEST, on a server started with ARENA_TRIALS=on, as the dev copy is;
//   any other server, the public one among them, takes it out as it reads the levels, so that it is in no menu, vote or room there. Also: trial-levels.js,
//   forThis, ARENA_TRIALS, trial: 'firefight', firefight-yard, Firefight test yard, test level on dev only, keep a level off arena.us.org, NODE_ENV=production.
// rationale: >
//   The originator wanted the firefight's test level in dev's Levels menu and never on arena.us.org (question 1894).
// applies: >
//   letting people try a level on dev only, starting a server of your own to try the firefight, asking why a level is missing on a server
// seeded_questions:
//   - "How do I put a test level on dev.arena.us.org only?"
//   - "Why is firefight-yard missing on my own server?"
//   - "ARENA_TRIALS"
// @scry.entry.end
// `trial` names the match mode a level is there to try: choosing the level starts that mode. The vote after a match does not offer it, so that
// nobody comes to it without having chosen it (next-vote.js). After a match on it, it can be played again.
// The levels are left alone in level.js, where such a level is `hidden`, so that every test and tool finds it and no mode's tests ask for places on it.
// A server that runs as the public one does (deploy/arena.service) has none, whatever else is set.
export const trialsOn = (env = process.env) => env.ARENA_TRIALS === 'on' && env.NODE_ENV !== 'production';

// level.js's level as this server has it
export const forThis = (level, on = trialsOn()) => (!level.levels ? level /* a level.js with one level only, as in jet-test.js */ : { ...level, levels: level.levels.flatMap((l) => (!l.trial ? [l] : on ? [{ ...l, hidden: false }] : [])) });
