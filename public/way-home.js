// @scry.entry
// id: code.arena-way-home~9876d24c
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "topic:blizzard", "blizzard", "topic:hud", "hud", "way-home"]
// summary: >
//   The big arrow with "Return to map" that ArenaCraft shows whoever is in the blizzard outside the ice level, or in the Sandbox's: it lies flat over the
//   crosshair and points the shortest way out. Also: way-home.js, wayHome(), #home, .lost, return to map, out of bounds arrow, which way back, whiteout.
// rationale: >
//   In a whiteout every direction looks the same, so people who walked out could not find the way back (asked for on 2027-01-02).
// applies: >
//   changing the arrow back to the map, giving the death bog or another edge of a level one, moving what stands over the crosshair
// seeded_questions:
//   - "What shows the way back out of ArenaCraft's blizzard?"
//   - "return to map arrow"
// @scry.entry.end
// Where it stands, and how big it is, is in index.html under #home. The direction comes from home() in storm.js.
import { home } from './storm.js';

const ARROW = 'M50 4 94 54H67V96H33V54H6Z';

// `el` is #home. What comes back is called every frame with the level's blizzard, or null, and where I am and look: { p, yaw }, or null when I am not playing.
export function wayHome(el, doc = document) {
  const svg = doc.createElementNS('http://www.w3.org/2000/svg', 'svg'), path = doc.createElementNS('http://www.w3.org/2000/svg', 'path'); let seen = null;
  svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('aria-hidden', 'true'); path.setAttribute('d', ARROW); svg.append(path); el.firstElementChild.replaceChildren(svg);
  return function frame(storm, me) {
    const way = me ? home(storm, me.p[0], me.p[2], me.yaw) : null, on = way !== null;
    if (on !== seen) { seen = on; el.hidden = !on; doc.body.classList.toggle('lost', on); } // lost: what is written large goes under the crosshair meanwhile
    if (on) svg.style.transform = `rotateX(48deg) rotateZ(${(way * 180 / Math.PI).toFixed(1)}deg)`; // it lies on the ground, as it were: up is ahead, down is behind me
  };
}
