// Where Sunder's exploding crates stand: in twos and threes on the ground, so that one sets off the next. Most are in
// the crate yard, the rest beside other places people fight. Each group takes the free ground nearest to where it is
// wanted, so a wall or a belt added to the level later moves it aside instead of ending up inside it.
import { CRATE } from './public/shared.js';

const GROUPS = [ // x, z, how many
  [-66, 18, 3], [-38, 14, 3], [-20, 40, 3], [-34, 62, 3], [-62, 68, 2], // the Yard, all round the belts
  [12, 58, 2], [22, -28, 3], [-82, -6, 2], [52, 4, 2], [104, 12, 2]]; // south middle, north middle, below the Dam, middle east, the open edge
const STEP = CRATE + 0.25; // between the middles of two side by side: too narrow a gap to walk into

// clear(x, z, w, d, h): is there room on the ground for a box that size, away from boxes, routes, spawns and pickups?
export function sunderCrates(clear) {
  const taken = [];
  return GROUPS.flatMap(([x, z, n]) => {
    const wide = n * STEP;
    for (let r = 0; r <= 20; r++) for (let a = 0; a < (r ? 16 : 1); a++) {
      const cx = Math.round(x + Math.cos(a * Math.PI / 8) * r), cz = Math.round(z + Math.sin(a * Math.PI / 8) * r);
      if (!clear(cx, cz, wide, 2 * STEP, CRATE) || taken.some(([i, k]) => Math.hypot(i - cx, k - cz) < 14)) continue;
      taken.push([cx, cz]);
      // a row of two, and the third behind them
      return [[-0.5, -0.5], [0.5, -0.5], [-0.5, 0.5]].slice(0, n).map(([i, k]) => ({ p: [cx + i * STEP, 0, cz + k * STEP] }));
    }
    return [];
  });
}
