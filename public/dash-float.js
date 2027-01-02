// Whoever fires the Dash Beam is lighter for a while: from the moment they fire until `floatFor` ms after the dash is over, `float` of
// their gravity is gone (weapons.dash in level.js; 0.2 is a fifth, and 0 turns all of this off). The dash itself is a straight line
// that gravity never bent, so it is the jump or fall after it that shows. shared.js calls both, for the player's page and for the server alike.

// What a dash leaves on the body that fired it, as plain data. The next dash puts a new one in its place, so two never add up.
export const floating = (w) => w.float > 0 && w.floatFor > 0 ? { share: w.float, left: w.floatFor / 1000 } : undefined;

// How much of gravity pulls at `e` over the next `dt` seconds, 1 for all of it, and the time runs down. move() asks, and it only gets
// there once the dash is over. Who is thrown by a jump pad has their full weight, or they would fly past the place it is aimed at.
// `e.float` is replaced and never changed, so that a copy of a body can be tried out with the same one.
export function weight(e, dt) {
  const f = e.float; if (!f || !(dt > 0)) return 1;
  const left = f.left - dt; if (left > 1e-9) e.float = { ...f, left }; else delete e.float;
  return e.flung ? 1 : 1 - f.share * Math.min(1, f.left / dt);
}

export const floatOk = (w) => (w.float === undefined || (w.float >= 0 && w.float <= 0.9)) && (w.floatFor === undefined || (w.floatFor >= 0 && w.floatFor <= 10000));
