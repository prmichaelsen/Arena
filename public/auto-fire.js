// @scry.entry
// id: code.arena-auto-fire~55a1cda4
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:touch", "touch", "topic:auto-fire", "auto-fire", "topic:fairness", "fairness", "touch-controls"]
// summary: >
//   Auto fire for people who play ArenaCraft on a touch screen: the gun fires by itself while the crosshair is on an enemy they can see. Says which guns have it
//   (GUNS: rail, shotgun, assault rifle), how long the crosshair must be on somebody first, who counts as an enemy (enemy(), the one place for that), and when
//   somebody is hidden by a wall, fog, the blizzard or leaves. Nothing here is sent: a shot is the page's own, as one fired by hand. Also: auto-fire.js, GUNS, covers,
//   enemy, sightTo, onEnemy, trigger, LAPSE, wait before firing, reaction time, practice boards are no enemies, aim at an enemy, tap to fire, Instagib.
// rationale: >
//   One thumb aims and fires on a phone, so following somebody and shooting at once is hard. Mouse players share the rooms, so auto fire is slower than they are and
//   must not find people who are hidden.
// applies: >
//   changing which guns fire by themselves, adding a gun, adding something to st.players that is no enemy, adding fog or something else that hides people,
//   changing how fair auto fire is to mouse players
// seeded_questions:
//   - "Which guns does auto fire cover in ArenaCraft?"
//   - "How long must the crosshair be on an enemy before auto fire shoots?"
//   - "Where does ArenaCraft decide who counts as an enemy for auto fire?"
//   - "touch auto fire fog blizzard bushes"
// @scry.entry.end
import { closed, thick } from './storm.js';

// The guns, and for how many ms the crosshair has to be on somebody first. That is about how long a person takes to react, so auto fire never beats a quick mouse
// player to it. The wait starts again after every shot of the rail and the shotgun, once they are reloaded: at best the rail fires every 1.25 s in place of 1 s.
export const GUNS = { rail: 250, shotgun: 200, rifle: 150 };
export const LAPSE = 100; // ms the crosshair may slip off somebody without the wait starting again
const LONG = 100; // ms: a picture that took longer to draw counts as this much
const LIFE = 100; // the health of a whole person. A gun that takes it in one shot is fired by hand, as the sniper is: so is the rail in Instagib
export const covers = (gun, w) => !!w && Object.hasOwn(GUNS, gun) && w.kind === 'beam' && !w.charge && !w.swap && w.damage * (w.pellets ?? 1) < LIFE;

// Who counts as an enemy, and the only place that says so. w: somebody in the page's `people`. mate(w): on my side. aboard(id): in the vehicle I sit in.
// The Sandbox's dummies, flyers and walking figures count, so that auto fire can be tried there; so do creatures. Practice targets (`board`) do not: they are to be shot by hand.
export const enemy = (id, w, { me, mate, aboard }) => id !== me && !w.dead && !w.paused && !w.board && !mate(w) && !aboard(id);

// How far away somebody can still be made out through a fog that goes from `near` to `far`: the share of the way at which Mirewood's bots lose sight of people.
const SEEN = 0.62, CLEAR = { near: 90, far: 260 };
const through = ({ near, far }) => near + (far - near) * SEEN;
// How far somebody at p can be seen. fog: the picture's fog just now, which has closed in where I am in a blizzard; where they are in one, theirs counts as well.
export function sightTo(S, p, fog) {
  const k = S.storm ? thick(S.storm, p[0], p[2]) : 0;
  return Math.min(S.SIGHT, fog ? through(fog) : Infinity, k > 0 ? through(closed(S.storm, S.fog ?? CLEAR, k)) : Infinity);
}

// The id of the enemy that a shot from `o` along `d` would meet, or null.
// foes: [{ id, p: feet, h, half, hull(o, d) }], enemies only; `hull`: how far to the vehicle they ride in, which counts as them. metal(o, d): how far to any vehicle but mine, or a practice board.
// most: as far as the gun is good for. leaves(to): is there a leaf between the camera and that place?
export function onEnemy(S, { o, d, foes, metal = () => Infinity, most = Infinity, fog = null, leaves = () => false }) {
  let best = null, far = Infinity;
  for (const f of foes) { const t = Math.min(S.rayPlayer(o, d, f.p, f.h, 0, f.half), f.hull?.(o, d) ?? Infinity); if (t < far) { far = t; best = f; } } // 0: on them, and not just beside them
  if (!best || far > most || far > sightTo(S, best.p, fog) || far > S.rayWorld(o, d) || far > metal(o, d) + 1e-6) return null;
  return leaves(o.map((x, i) => x + d[i] * far)) ? null : best.id;
}

// The finger on the trigger. Ask it once a frame: does the gun fire now? foe: what onEnemy said; ready: the gun is reloaded.
export function trigger() {
  let gun = null, who = null, on = 0, off = 0, was = false, last = -Infinity; // on, off: ms on them so far, and off them since
  return {
    pull(now, g, foe, ready) {
      const dt = Math.min(LONG, now - last), counts = was; last = now; was = ready; // only time in which it was reloaded counts
      if (g !== gun) { gun = g; who = null; }
      if (foe === null) { off += dt; if (off > LAPSE) who = null; return false; }
      if (foe !== who) { who = foe; on = 0; } else if (counts) on += dt;
      off = 0; return ready && on >= GUNS[g];
    },
    fired(w) { if (!w.burst) { on = 0; was = false; } }, // a shot has left, by hand or not. The rifle goes on for as long as the crosshair stays
  };
}
