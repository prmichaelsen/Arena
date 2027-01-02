// @scry.entry
// id: code.arena-side-shots~61998d45
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:gunfire", "gunfire", "topic:room-settings", "room-settings", "side-shots"]
// summary: >
//   The marks at the left and right edge of the screen in ArenaCraft when somebody nearby fires on that side: which guns are heard how far (HEARD,
//   20 to 40 m), which side a shot is on, and how strong its mark is. A room setting of the host, "Show which side gunfire comes from", on unless
//   turned off (sideshots in dials.js; the originator, question 1792). The marks are drawn by edge-marks.js. Also: side-shots.js, side indicator, nearby gunfire, sound direction,
//   HEARD, sideOf, heard, shot from the left, shot behind me.
// rationale: >
//   The game's sounds play equally on both sides, so nobody can hear which side a shot came from. Only the page needs this: the server and the
//   bots know nothing of it.
// applies: >
//   adding a gun (say here how far it is heard), changing how near a shot has to be to show, changing what shots ahead or behind do
// seeded_questions:
//   - "How near does a shot have to be to show at the edge of the screen in ArenaCraft?"
//   - "What does a shot from straight behind show?"
//   - "arena side indicator gunfire left right distance"
// @scry.entry.end

import { bearing } from './edge-marks.js';

// How many metres off a gun still shows, by how loud it is: quiet 20, most 30, loud 40. People run 18 m a second.
export const HEARD = {
  cone: 20, plasma: 20, bolts: 20,
  rifle: 30, rail: 30, laser: 30, grenade: 30,
  shotgun: 40, rocket: 40, gravity: 40, sniper: 40, pulse: 40, dash: 40, buggyrail: 40,
};
const OTHER = 30, AHEAD = Math.PI / 6, BESIDE = 2; // a gun not in the list; the angle to each side that counts as ahead; nearer than this in metres it has no side

// Which side of somebody at `me`, looking along `yaw`, `at` is on: -1 left, 1 right, 0 neither, which is ahead, where they are looking, or right
// above or below. Everything further round is on the side of the shorter turn towards it, up to straight behind. `half`: half the width of the view,
// as an angle, for a narrow one: what is off the screen of a phone held upright is not ahead.
export function sideOf(me, yaw, at, half = AHEAD) {
  if (Math.hypot(at[0] - me[0], at[2] - me[2]) < BESIDE) return 0;
  const a = bearing(me, yaw, at); return Math.abs(a) <= Math.min(AHEAD, half) ? 0 : a < 0 ? -1 : 1;
}
// The mark of a shot, or null: its side, and how strong it is, from 1 close by to 0.4 as far off as it shows.
export function heard(gun, at, me, yaw, half) {
  const far = Math.hypot(...at.map((x, i) => x - me[i])), reach = HEARD[gun] ?? OTHER; if (far > reach) return null;
  const side = sideOf(me, yaw, at, half); return side ? { side, strength: 1 - 0.6 * far / reach } : null;
}
// `marks`: edgeMarks. `view()`: null while nothing is to show (setting off, dead, watching), or { me, yaw, half }.
// Two rings of a sound that comes in from the edge, the smaller one further out. Up is outwards, as in BOW of edge-marks.js.
export const RINGS = 'M-34-3C-20 15 20 15 34-3C20 9-20 9-34-3ZM-18-13C-10-2 10-2 18-13C10-7-10-7-18-13Z';
const LASTS = 650, AGAIN = 70; // ms a mark stays; and how soon after one the same side is drawn again, as a gun that fires ten times a second keeps it lit
export function sideShots(marks, view, clock = () => performance.now(), small = () => Math.min(innerWidth, innerHeight) < 560) {
  const drawn = { [-1]: { t: -1e9, strength: 0 }, 1: { t: -1e9, strength: 0 } };
  return (gun, at) => {
    const v = at && view(); if (!v) return;
    const s = heard(gun, at, v.me, v.yaw, v.half), now = clock(); if (!s) return;
    const was = drawn[s.side]; if (now - was.t < AGAIN && was.strength >= s.strength) return;
    was.t = now; was.strength = s.strength;
    // at the very edge up to 18 by 9, and on a wider screen a little nearer the middle, where it is still seen; on a phone beside its buttons, not on them
    marks.show({ key: s.side < 0 ? 'shot-left' : 'shot-right', angle: s.side * Math.PI / 2, color: '#eaf6ff', strength: s.strength, ms: LASTS, path: RINGS, ...(small() ? { inset: 16, size: 0.7, flat: 1.75 } : { inset: 24, flat: 2 }) });
  };
}
