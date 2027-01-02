// The Range Beam's crosshair: four arcs of an alien ring, as wide as the beam really is, and how far away what you aim at is.
// In the gun's colour when the beam would reach it, white and glowing when that is a player, dim and reddish when it is too far.
import { WIDE, rayWorld, stature } from './shared.js';

// What a cone weapon `w` fired from `eye` along `d` meets: { far, ok, who }, or null for open sky.
// The same rule as cone() in sim.js. others: [{ p: feet, low }]. `pad`: how much bigger projectile assist makes them.
// Only those in plain sight count, so it gives nobody away.
export function reachOf(eye, d, w, others, pad = 0, ray = rayWorld) {
  const slope = Math.tan(w.angle); let best = null;
  for (const e of others) {
    if (e.plate) { // a practice board (board.js)
      const { q, along, off } = e.plate.closest(eye, d, w.range), to = q.map((x, i) => x - eye[i]), far = Math.hypot(...to);
      if (along > 0 && !(best && far >= best.far) && off <= along * slope + pad && ray(eye, to.map((x) => x / far)) > far - 0.05) best = { far, ok: far <= w.range + pad, who: true };
      continue;
    }
    const tall = e.h ?? stature({ low: e.low }), body = (e.half ?? WIDE) + pad;
    for (const up of [0.2, tall / 2, tall - 0.2]) {
      const to = [e.p[0] - eye[0], e.p[1] + up - eye[1], e.p[2] - eye[2]], far = Math.hypot(...to), along = to[0] * d[0] + to[1] * d[1] + to[2] * d[2];
      if (along <= 0 || (best && far >= best.far) || Math.sqrt(Math.max(0, far * far - along * along)) > along * slope + body) continue;
      if (ray(eye, to.map((x) => x / far)) > far - 0.05) best = { far, ok: far <= w.range + body, who: true };
    }
  }
  if (best) return best;
  const far = ray(eye, d);
  return far < 300 ? { far, ok: far <= w.range, who: false } : null;
}

// Its picture: a stencil drawn on Replicate, coloured here, behind the gun (behind.js). agent/design/mocks/range-reticle keeps the three looks not used.
// The metres are text on the page. Made here and not in index.html, so that a page already open gets it with the new code.
const PICTURE = '/assets/reach-circuit.png', FAR = '#ffb0a0', EDGE = '#000'; // the dark edge is for bright walls and sky
export function reachSight(layer) {
  document.getElementById('reach')?.remove();
  const el = document.createElement('div'), text = document.createElement('div'), arcs = layer.part(PICTURE, [1, 4, 12]); el.id = 'reach'; el.className = 'hud';
  Object.assign(el.style, { left: '50%', top: '50%', display: 'none', transform: 'translate(-50%,-50%)' });
  Object.assign(text.style, { position: 'absolute', left: '50%', bottom: 'calc(17% + 8px)', transform: 'translateX(-50%)', whiteSpace: 'pre', textAlign: 'center', fontSize: '16px', fontWeight: 700, textShadow: '0 0 3px #000, 0 1px 4px #000' }); // just above the bottom arc
  el.append(text); document.getElementById('cross').after(el);
  let was = '';
  return {
    hide() { arcs.hide(); if (was !== '') { was = ''; el.style.display = 'none'; } },
    // px: how far from the middle its outer edge is on this screen; narrow: the words on two lines and a little to the right, clear of the gun in third person
    show(r, px, colour, narrow = false) {
      const c = r?.ok ? (r.who ? '#fff' : colour) : FAR;
      arcs.show(px, { ink: c, rims: r?.ok && r.who ? [EDGE, colour, colour] : [EDGE], show: r?.ok ? 1 : 0.5 });
      const split = narrow ? '\n' : ' · ', words = !r ? `nothing${narrow ? '\n' : ' '}in reach` : r.ok ? `${Math.max(1, Math.round(r.far))} m` : `${Math.ceil(r.far)} m${split}too far`, is = `${words}|${Math.round(px)}|${r?.ok}|${r?.who}`;
      if (is === was) return; was = is;
      Object.assign(el.style, { display: 'block', width: `${2 * Math.round(px)}px`, height: `${2 * Math.round(px)}px` });
      text.style.color = c; text.textContent = words; text.style.transform = `translateX(${narrow ? -25 : -50}%)`;
    },
  };
}
