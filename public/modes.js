// The match modes and the two teams, for the server (teams.js, modes.js, sim.js) and the page alike.
// `teams`: magenta plays against cyan. `limit`: how many points end the match, as a multiple of the level's frag limit;
// `to`: how many points, for a mode that does not count frags. `time`: seconds a match lasts at most.
// How a mode plays is in its own file: mode-hill.js and so on.

// Both are as light as each other to the eye (OKLab lightness 0.76), so neither stands out more. `mark` is the shape by
// the name, for whoever cannot tell the colours apart.
export const TEAMS = [
  { name: 'Magenta', colour: 0xff70e4, mark: 'diamond' },
  { name: 'Cyan', colour: 0x10c4ec, mark: 'triangle' },
];
export const MODES = {
  deathmatch: { name: 'Deathmatch', about: 'Everyone for themselves. First to the frag limit wins.' },
  hill: { name: 'King of the Hill', to: 60, time: 480, unit: 'seconds', about: 'Stand in the glowing circle alone and you score a point a second. With someone else in it, nobody scores. It moves every 40 seconds. First to 60, or the most after 8 minutes.' },
  relic: { name: 'Relic', to: 60, time: 480, unit: 'seconds', about: 'Pick up the relic and you score a point for every second you hold it. Everyone can see where you are, and you drop it when you die. First to 60, or the most after 8 minutes.' },
  titan: { name: 'Titan', to: 15, time: 480, unit: 'points', about: 'One player is the Titan: bigger, and three times as tough. Only the Titan scores, a point for every frag. Kill the Titan for a point, and you are the next one. First to 15, or the most after 8 minutes.' },
  outbreak: { name: 'Outbreak', to: 240, time: 600, unit: 'seconds', about: 'Some start infected: fast, with claws and no guns. Whoever they kill turns too. You score a point for every second you survive. A round ends when all are infected or after 75 seconds, and others start infected in the next. First to 240, or the most after 10 minutes.' },
  teams: { name: 'Teams', teams: true, limit: 2, about: 'Magenta against cyan. Your shots pass through teammates, and every frag scores for your team.' },
};
export const isMode = (id) => typeof id === 'string' && Object.hasOwn(MODES, id);
export const limitOf = (id, frags) => MODES[id]?.to ?? frags * (MODES[id]?.limit ?? 1);

// Titan: how much bigger one is, and what share of the damage gets through, with the most one hit can do before that.
export const BIG = 1.35, TOUGH = 1 / 3, MOST = 100;
// Outbreak: what the infected have instead of guns, how much faster they run, what share of the damage they take, and what colour both sides are.
// It is in S.WEAPONS on every level but in no list of guns there (setLevel in shared.js), so nobody finds one or starts with one.
export const CLAW = { name: 'CLAWS', kind: 'pulse', reload: 450, damage: 100, radius: 3.5, push: 3, colour: 0x8dff2a, how: 'Left-click to claw at everyone right beside you.' };
export const RUN = 1.3, HIDE = 0.4, SICK = 0x7dff2e, WELL = 0xe6ecff;
export const HILL_R = 5;
