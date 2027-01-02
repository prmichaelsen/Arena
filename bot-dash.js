// The infected bots of Outbreak and their Dash Beam (mode-outbreak.js). They run at the nearest survivor, and as soon as one they see is within
// a dash they throw themselves at them, aiming where the survivor will be when they get there. What a dash does grows with how far it has come,
// so it is the first one, from far off, that hurts most. None dashes off the level: the whole dash is tried out first, and where it would leave them.
import * as S from './public/shared.js';

const STILL = { f: 0, s: 0, jump: false, crouch: false, yaw: 0 };
// how long one takes to come that far, in seconds
export const dashTime = (w, dist) => dist / w.range * w.lasts / 1000;
// Is someone that far off within a dash along `aim`? The beams go out to the sides, so the dash itself has to get there.
export const inDash = (b, w, aim, dist) => dist < S.dashFar(w, aim, b.swift);
// Would a dash along `aim` leave them on something? It is played out to where they stand still, or fall for more than three seconds.
export function safeDash(b, w, aim) {
  if (S.ground && !S.chasm) return true; // sloped ground everywhere: there is nothing to fall into
  const e = { p: [...b.p], v: [0, 0, 0], ground: b.ground, swift: b.swift, unaided: true }; S.dash(e, w, aim);
  for (let i = 0; i < 200; i++) { S.move(e, STILL, 1 / 60); if (e.p[1] < S.LOST) return false; if (!e.dash && e.ground && Math.hypot(e.v[0], e.v[2]) < 1) return true; }
  return false;
}
