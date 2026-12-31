// Where the objectives of the match modes are on each level: flat open places that people and bots pass through anyway,
// picked from where bots went in four minutes of deathmatch. Heights are looked up, so a level can be moved up or down a little.
// `r`: how wide a circle is there, for a small level. test-modes.js checks that each has room and can be walked to.
import * as S from './public/shared.js';
import { HILL_R } from './public/modes.js';

const PLACES = {
  orbit: { at: [[0, 0, -3], [18, 0, 0], [0, 0, 39], [-24, 0, -15], [-39, 0, 0], [-9, 0, 24], [0, 0, -39]] },
  foundry: { r: 4.5, at: [[-24, 0, 6], [-3, 0, 9], [24, 0, -3], [3, 0, -3], [-18, 0, 18], [24, 0, -15]] },
  moonshot: { r: 4.5, at: [[33, 6, -18], [-33, 6, -18], [3, 6, 39], [0, 16, 0], [-9, 0, -9], [9, 0, 9]] },
  pocket: { r: 4, at: [[27, 3, 0], [-27, 3, 0], [3, 0, -6], [-3, 0, 6], [12, 0, 6], [-12, 0, -6]] },
  vantage: { at: [[-6, 8, 9], [0, -3, 45], [0, -3, -45], [57, 10, 96], [-57, 10, -96], [15, 8, -96], [-84, 0, 21], [84, 0, -21]] },
  sunder: { at: [[33, 0, 15], [15, 0, 48], [-57, 0, 18], [30, 0, -30], [-15, 0, -36], [-33, 0, 57], [78, 0, -30], [-93, 0, -9]] },
  gulch: { at: [[15, 0, -15], [0, 0, 21], [51, -1, 51], [-63, 1, -57], [60, 0, -63], [-66, 9, 15], [24, 0, -42], [90, 0, 21]] },
  mirewood: { at: [[-12, 1, 18], [18, 1, -18], [39, 0, 39], [-45, 0, -24], [54, 0, 12], [-42, 1, 33], [-18, 1, -39]] },
  sandbox: { at: [[-10, 0, -18], [11, 0, -18], [0, 0, 27]] },
};
// for the level in play (S.setLevel): [{ p, r }]. A level without a list uses the places people start.
export function places(id) {
  const l = PLACES[id] ?? { at: S.spawns.slice(0, 8) };
  return l.at.map(([x, y, z]) => ({ p: [x, Math.round((y + 1.5 - S.rayWorld([x, y + 1.5, z], [0, -1, 0])) * 100) / 100, z], r: l.r ?? HILL_R }));
}
