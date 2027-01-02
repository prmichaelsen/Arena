// The match modes and the two teams, for the server (teams.js, modes.js, sim.js) and the page alike.
// `teams`: magenta plays against cyan; `frags`: and every frag is a point for the team. `limit`: how many points end the match, as a multiple of the level's frag limit;
// `to`: how many points, for a mode that does not count frags. `tenths`: its points are shown with one decimal, like 7.6. `time`: seconds a match lasts at most.
// `needs`: what a level must have for it. `own`: it says itself when a match is over, and nobody wins by points.
// How a mode plays is in its own file: mode-hill.js and so on.

// Both are as light as each other to the eye (OKLab lightness 0.76), so neither stands out more. `mark` is the shape by
// the name, for whoever cannot tell the colours apart.
export const TEAMS = [
  { name: 'Magenta', colour: 0xff70e4, mark: 'diamond' },
  { name: 'Cyan', colour: 0x10c4ec, mark: 'triangle' },
];
export const MODES = {
  deathmatch: { name: 'Deathmatch', about: 'Everyone for themselves. First to the frag limit wins.' },
  hill: { name: 'King of the Hill', to: 60, tenths: true, time: 480, unit: 'seconds', about: 'Stand in the glowing circle alone and you score a point a second. With someone else in it, nobody scores. It moves every 40 seconds. First to 60, or the most after 8 minutes.' },
  relic: { name: 'Relic', to: 60, time: 480, unit: 'seconds', about: 'Pick up the relic and you score a point for every second you hold it. Everyone can see where you are, and you drop it when you die. First to 60, or the most after 8 minutes.' },
  titan: { name: 'Titan', to: 15, time: 480, unit: 'points', about: 'One player is the Titan: bigger, and three times as tough. Only the Titan scores, a point for every frag. Kill the Titan for a point, and you are the next one. First to 15, or the most after 8 minutes.' },
  outbreak: { name: 'Outbreak', to: 240, time: 600, unit: 'seconds', about: 'Some start infected: fast, with a Dash Beam that never runs out and no other gun. They see where every survivor is, and whoever they kill turns too. You score a point for every second you survive. A round ends when all are infected or after 75 seconds, and others start infected in the next. First to 240, or the most after 10 minutes.' },
  teams: { name: 'Teams', teams: true, frags: true, limit: 2, about: 'Magenta against cyan. Your shots pass through teammates, and every frag scores for your team.' },
  flag: { name: 'Capture the Flag', teams: true, to: 3, time: 600, about: 'Magenta against cyan. Touch the other team’s flag to take it and bring it to your own flag, which has to be on its stand unless the host turns that off. Die and you drop it. Touch your own flag where it lies and it is home again. First to 3, or the most after 10 minutes.' },
  territories: { name: 'Territories', teams: true, to: 500, time: 480, about: 'Magenta against cyan. Stand in a circle for 3 seconds without an enemy to take it. Your team scores a point a second for every circle it holds. First to 500, or the most after 8 minutes.' },
  bomb: { name: 'Bomb', teams: true, to: 4, time: 900, about: 'Magenta against cyan. There is one bomb. An attacker who touches it carries it, and plants it by standing on site A or B for 4 seconds. Whoever dies drops it, and after 30 seconds on the ground it is back where they started. Then the attackers keep the defenders off it for 30 seconds. Defenders stop them, or stand by the bomb for 3 seconds to defuse it. The teams swap after every round, and 4 rounds win.' },
  advance: { name: 'Advance', teams: true, to: 9, time: 900, about: 'Magenta against cyan. Attackers take circle A, which opens B, and so on to the last. Defenders fall back each time. Then the teams swap: whoever takes more of them wins, or the faster team if both take them all. There are three circles, and six on Sunder. Gulch suits it best.' },
  firefight: { name: 'Firefight', needs: ['nests', 'vein'], own: true, about: 'Everyone together against the creatures. They come in waves and feed the vein, which grows towards your base. Hold it back until the last wave is cleared. The team shares its lives: with none left, whoever dies waits for the next wave.' },
};
export const plays = (id, level) => (MODES[id].needs ?? []).every((k) => level[k]?.length); // whether a level has what the mode needs
export const isMode = (id) => typeof id === 'string' && Object.hasOwn(MODES, id);
export const limitOf = (id, frags) => MODES[id]?.to ?? frags * (MODES[id]?.limit ?? 1);
// Somebody's points as the page writes them. Cut off, never rounded up, so that 60.0 is not there before the match is won
export const pointsText = (id, n) => (MODES[id]?.tenths ? (Math.floor(n * 10 + 1e-6) / 10).toFixed(1) : String(n));

// Titan: how much bigger one is, and what share of the damage gets through, with the most one hit can do before that.
export const BIG = 1.35, TOUGH = 1 / 3, MOST = 100;
// Outbreak: what the infected have instead of guns, how much faster they run, what share of the damage they take, and what colour both sides are.
// It is the level's Dash Beam, and theirs never runs out. In a match with a kit (kits.js) it is in no list of guns, so nobody else has one.
export const SICK_GUN = 'dash';
export const RUN = 1.3, HIDE = 0.4, SICK = 0x7dff2e, WELL = 0xe6ecff;
// how wide the circles are, to each side: those of Territories, Bomb and Advance, and the one of King of the Hill
export const HILL_R = 5, HILL_WIDE = 6.25;
export const LETTERS = 'ABCDEF'; // the circles of Advance, in the order they are taken
// Capture the Flag: how near to your own stand you bring the enemy's flag home. It is the ring on the ground there
export const FLAG_HOME = 2.5;
