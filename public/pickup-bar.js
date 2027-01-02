// @scry.entry
// id: code.arena-pickup-bar~45bd541b
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:pickups", "pickups", "pickup-bar", "pickup-choice"]
// summary: >
//   What ArenaCraft shows at the bottom right while the next press takes the gun just picked up ("Switch on next press"): the gun's name, the
//   button, and a bar in the gun's colour that is empty at the moment the press stops taking it. On a touch screen it is at the bottom of the joystick's half, so at the left
//   unless the player swapped the sides (touch-sides.js). Also where it stands: in the corner, or above
//   whatever has the corner (TAKEN). Also: pickup-bar.js, pickup text, one-second bar, countdown, perch(), HUD info slot, overlap, #pick,
//   bottom right, toast.
// rationale: >
//   Without it nobody sees how much of the second is left, or remembers that the setting is on.
// applies: >
//   changing the text or bar of a picked up gun, adding something to the bottom right of ArenaCraft's screen, building a shared slot for messages
// seeded_questions:
//   - "What shows how long I have to switch to a picked up gun in ArenaCraft?"
//   - "How do messages at the bottom right of ArenaCraft's screen keep off each other?"
//   - "arena pickup bar bottom right"
// depends_on:
//   - "code.arena-pickup-choice~c2d46283"
// @scry.entry.end
import { paint } from './reloadbar.js';

// What else can be at the bottom right: health and gun (an upright phone, third person), the line about a vehicle, how to use the gun in hand, the buttons.
const TAKEN = '#dash, #ride, #how, #touch button', GAP = 8;

// How far above the bottom of the page `box` stands so that it covers none of `taken`, when its own place is `low` above it. All but `low` as
// getBoundingClientRect() has them. It only ever goes up.
export function perch(box, taken, low, h) {
  let up = low; const tall = box.bottom - box.top;
  for (const r of taken.filter((t) => t.right > t.left && t.bottom > t.top && t.left < box.right + GAP && t.right > box.left - GAP).sort((a, b) => b.bottom - a.bottom))
    if (r.top < h - up + GAP && r.bottom > h - up - tall - GAP) up = Math.max(up, h - r.top + GAP);
  return Math.round(up);
}

// `el`: the name, the button and the bar, one under the other. While the setting is on it keeps its place without being seen, so that the marks
// of objectives leave that free (hudOf in way-arrows.js).
export function pickupBar(el, doc = document) {
  const [name, button, bar] = el.children; let gun = null, placed = -1e9;
  const say = (e, text) => { if (e.textContent !== text) e.textContent = text; };
  // `on`: the setting is "Switch on next press". `got`: waiting() of pickup-choice.js, or null. `press`: gives the words for the button.
  return function frame(now, on, got, weapons, press) {
    if (el.hidden === on) el.hidden = !on;
    if (!on) { gun = null; return; }
    if (got) { say(name, weapons[got.gun].name); say(button, `${press()} to use it`); paint(bar, weapons[got.gun], got.left); }
    if ((got?.gun ?? null) !== gun || now - placed > 100) {
      placed = now; gun = got?.gun ?? null; const low = Math.round(parseFloat(doc.defaultView.getComputedStyle(el).marginBottom)) || 0;
      const up = `${perch(el.getBoundingClientRect(), [...doc.querySelectorAll(TAKEN)].map((e) => e.getBoundingClientRect()), low, doc.defaultView.innerHeight) - low}px`;
      if (el.style.bottom !== up) el.style.bottom = up;
    }
    const seen = got ? 'visible' : ''; if (el.style.visibility !== seen) el.style.visibility = seen;
  };
}
