// Exploding crates: any shot that meets one, or any blast that reaches one, sets it off. Its own blast hurts whoever
// is near, and reaches other crates a moment later. A crate comes back after a while, once nobody is in the way.
// Everything lives in st.crates, plain data that outlasts a swap of this file: `back`, when each crate that is gone
// returns (0 while it stands), and `lit`, the ones about to go off, as crate number -> { at, by }.
import * as S from './public/shared.js';

// Whoever is this close to a crate's side when it goes, in metres, and in sight of it, dies, whatever their health.
export const KILL = 2;
// What it does to people further off, as a gun's blast in level.js: 100 at its middle, less with the distance, none at `radius`
// metres. `kill` is KILL measured from the middle, as `radius` is.
export const BLAST = { name: 'CRATE', damage: 100, radius: 6, push: 16, self: 0.5, colour: 0xff6a1f, kill: KILL + S.CRATE / 2 };
export const BACK = 20000, ROOM = 3; // ms before one returns, and how far off everyone must be, in metres
const SPREAD = [80, 40]; // ms before a blast sets off another crate: at least, and more for each metre between them

export function blastCrates(st, explode) {
  const fresh = () => { st.crates = { level: st.level, back: S.crates.map(() => 0), lit: {} }; };
  if (st.crates?.level !== st.level || st.crates.back.length !== S.crates.length) fresh(); // the level was edited
  const middle = (b) => [0, 1, 2].map((i) => (b.min[i] + b.max[i]) / 2);
  const off = (b, p) => Math.hypot(...[0, 1, 2].map((i) => Math.max(b.min[i] - p[i], p[i] - b.max[i], 0)));
  const up = (i) => !st.crates.back[i];
  const gone = () => st.crates.back.reduce((n, t, i) => (t ? n | 1 << i : n), 0);
  const place = () => S.setCrates(gone());
  const light = (i, ms, by) => { st.crates.lit[i] ??= { at: Date.now() + ms, by }; };
  function blow(i, by) {
    if (!up(i)) return;
    st.crates.back[i] = Date.now() + BACK; delete st.crates.lit[i]; place(); // gone before the blast, so it cannot set itself off
    explode({ id: 0, by, w: BLAST, crate: i }, middle(S.crates[i]));
  }
  return {
    gone, place,
    reset() { fresh(); place(); },
    // a beam that ended `far` metres along its line, at a wall or at a crate
    shot(o, d, far, by) { S.crates.forEach((b, i) => { if (up(i) && S.rayBox(o, d, b.min, b.max) <= far + 1e-6) blow(i, by); }); },
    // a blast at `at`
    shake(at, radius, by) { S.crates.forEach((b, i) => { const d = off(b, at); if (up(i) && d < radius && !S.paned(at, middle(b))) light(i, d < 0.1 ? 0 : SPREAD[0] + SPREAD[1] * d, by); }); },
    // a cone from `o` along `aim`, which opens by `slope` metres each metre: the middle of the crate in it, with no wall between
    sweep(o, aim, range, slope, by) {
      S.crates.forEach((b, i) => {
        const to = middle(b).map((x, k) => x - o[k]), far = Math.hypot(...to), along = to.reduce((n, x, k) => n + x * aim[k], 0);
        if (!up(i) || along <= 0 || off(b, o) > range || Math.sqrt(Math.max(0, far * far - along * along)) > along * slope + S.CRATE / 2) return;
        const d = to.map((x) => x / far); if (S.rayWorld(o, d) >= S.rayBox(o, d, b.min, b.max) - 0.01) blow(i, by);
      });
    },
    tick(now, people) {
      for (const [i, { at, by }] of Object.entries(st.crates.lit)) if (now >= at) blow(+i, by);
      // someone who has paused or dropped out comes back where they were, so they count too
      S.crates.forEach((b, i) => { if (!up(i) && now >= st.crates.back[i] && !people.some((p) => !p.dead && off(b, p.p) < ROOM)) { st.crates.back[i] = 0; place(); } });
    },
  };
}
