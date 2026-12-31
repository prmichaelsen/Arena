// How a Newbie bot carries itself: like somebody new to the game. It aims badly and late, seldom jumps or steps aside, stops
// now and then to look round, sets off for somewhere and changes its mind, and goes on flying when it has a jetpack.
// What lies on the map it uses as every other bot does. `sim.js` asks `newbie()` what a bot has a mind to do; the bots of
// the other difficulties never come here. What it is up to is plain data in the bot's `ai.mood`.
export const NEWBIE = {
  react: 1800, rest: [1800, 4200], miss: 4, lead: 0, turn: 3.5, // as in SKILLS: worse than Easy in every one
  jump: 0.02, // chance to jump in a fight, each quarter of a second; 0.15 for the others
  mood: true,
};
const busy = [3500, 9000]; // ms it gets on with things between two stops
const stop = [900, 2600]; // ms it stands and looks round
const glance = [450, 1100]; // ms it looks one way
const aside = [500, 1200], square = [1500, 4000]; // ms it steps to the side in a fight, and stands or walks straight between
const stray = [2500, 6000]; // ms it goes on to wherever it was going although there is someone to fight
const FORGETS = 0.6, STRAYS = 0.4, CLOSE = 14; // chances after a stop: to go somewhere else, and to stray; nobody strays with a fighter this near
const some = ([a, b]) => a + Math.random() * (b - a);

// Asked at every step. `free`: it is on its feet, not running for something on the map and not at a sniper's perch.
// `far`: metres to whoever it sees, or Infinity. Returns
//   still: it stands where it is; look: the way it looks then; aside: whether it steps to the side in a fight;
//   strays: it leaves the fight be and walks on; forgets: it is to pick somewhere else to go.
export function newbie(b, now, { free, far }) {
  const m = b.ai.mood ??= { stop: now + some(busy), hp: b.hp }, hit = b.hp < m.hp;
  m.hp = b.hp;
  if (now >= (m.turn ?? 0)) { m.aside = !m.aside; m.turn = now + some(m.aside ? aside : square); }
  let forgets = false;
  if (m.until && (hit || !free || now >= m.until)) { // a hit wakes it up
    m.until = 0; m.stop = now + some(busy);
    if (free && !hit) { forgets = Math.random() < FORGETS; if (Math.random() < STRAYS) m.stray = now + some(stray); }
  } else if (!m.until && now >= m.stop) {
    if (free && !hit) { m.until = now + some(stop); m.glance = 0; } else m.stop = now + 500;
  }
  if (hit) m.stray = 0;
  if (m.until && now >= m.glance) { m.look = b.yaw + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 1.6); m.glance = now + some(glance); }
  return { still: !!m.until, look: m.look, aside: m.aside, strays: now < (m.stray ?? 0) && far > CLOSE, forgets };
}
