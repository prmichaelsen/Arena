// In third person, a bar beside the gun in your soldier's hands for as long as that gun cools down, refills or is being charged. In first
// person the strips on the gun in front of you say the same; on your soldier's gun, seen from right behind, they are a few dots. It has the
// colours and the states of the bar at the bottom of the screen (reloadbar.js), and it is gone as soon as the gun is ready.
import { paint } from './reloadbar.js';

// Whether it is there. third: seen from behind, alive and playing; filled: 0 to 1; whole: the ms of this wait; held: the gun has a store
// that drains, or is being charged. A gun that fires faster than about three times a second gets none: it would only flicker (chargeAt in guns.js).
export const running = ({ third, filled, whole = 0, held = false, charge = null }) => !!third && (charge !== null || (filled < 1 && (held || whole >= 300)));

// How far below the middle of the screen it stands, in px: beside the gun, whose place goes by the longer side of the screen (resize in
// game.js), or right above the card in the lower third (its upper edge, `card`) where a small screen has no room for both. Never on the crosshair.
export const below = (w, h, card = Infinity) => Math.round(Math.max(15, Math.min(0.085 * Math.max(w, h), card - h / 2 - 14)));

export const CSS = `#cooling { position: fixed; pointer-events: none; left: 50%; top: 50%; width: clamp(64px, 7.5vmax, 160px); height: clamp(6px, .7vmax, 12px); transform: translateX(-50%); background: #05070fb0; outline: 2px solid #05070fd0 } #cooling[hidden], body:not(.in) #cooling { display: none }
#cooling i { display: block; height: 100%; background: var(--fill, #00e5ff) } #cooling.boost { box-shadow: 0 0 12px 4px #ffc21fd0 }
#cooling.dry i { background: repeating-linear-gradient(115deg, var(--fill) 0 7px, #5a0c0c 7px 13px); animation: dry .5s ease-in-out infinite alternate }
#cooling.rainbow i { background: linear-gradient(90deg, #ff4040, #ff9a1f, #fff04a, #4dff6a, #3fb4ff, #b45cff) 0 0 / var(--whole, 100%) 100% } #cooling.full { box-shadow: 0 0 14px 2px #fff } #cooling.full i { animation: full .16s steps(2, start) infinite }`;

// Gives a function to call every frame: show(how, gun, states), with `how` for running() and `states` as paint() has them. It makes its own
// element, so that a page opened before there was one has it too.
export function thirdBar(doc = document) {
  let style = doc.getElementById('cooling-look'); if (!style) { style = doc.createElement('style'); style.id = 'cooling-look'; doc.head.append(style); } if (style.textContent !== CSS) style.textContent = CSS;
  let el = doc.getElementById('cooling'); if (!el) { el = doc.createElement('div'); el.id = 'cooling'; el.append(doc.createElement('i')); doc.getElementById('cross').after(el); }
  el.hidden = true; let stood = -1e9;
  return (how, gun, states, now = performance.now()) => {
    const on = running({ ...how, charge: states.charge }); if (el.hidden === on) { el.hidden = !on; stood = -1e9; } if (!on) return;
    paint(el, gun, how.filled, states);
    if (now - stood < 100) return; // where it stands: looked at ten times a second
    stood = now; const win = doc.defaultView, card = doc.getElementById('hold'); el.style.marginTop = `${below(win.innerWidth, win.innerHeight, card && !card.hidden ? card.getBoundingClientRect().top : Infinity)}px`;
  };
}
