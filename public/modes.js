// The match modes and the two teams, for the server (teams.js, sim.js) and the page alike.
// `teams`: magenta plays against cyan. `limit`: how many points end the match, as a multiple of the level's frag limit.

// Both are as light as each other to the eye (OKLab lightness 0.76), so neither stands out more. `mark` is the shape by
// the name, for whoever cannot tell the colours apart.
export const TEAMS = [
  { name: 'Magenta', colour: 0xff70e4, mark: 'diamond' },
  { name: 'Cyan', colour: 0x10c4ec, mark: 'triangle' },
];
export const MODES = {
  deathmatch: { name: 'Deathmatch', about: 'Everyone for themselves. First to the frag limit wins.' },
  teams: { name: 'Teams', teams: true, limit: 2, about: 'Magenta against cyan. Your shots pass through teammates, and every frag scores for your team.' },
};
export const isMode = (id) => typeof id === 'string' && Object.hasOwn(MODES, id);
export const limitOf = (id, frags) => frags * (MODES[id]?.limit ?? 1);
