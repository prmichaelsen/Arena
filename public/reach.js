// The Range Beam's crosshair: four arcs of an alien ring, as wide as the beam really is, and how far away what you aim at is.
// In the gun's colour when the beam would reach it, white and glowing when that is a player, dim and reddish when it is too far.
import { EYE, HALF, HEIGHT, LOW, rayWorld } from './shared.js';

// What a cone weapon `w` fired from `eye` along `d` meets: { far, ok, who }, or null for open sky.
// The same rule as cone() in sim.js. others: [{ p: feet, low }]. `pad`: how much bigger projectile assist makes them.
// Only those in plain sight count, so it gives nobody away.
export function reachOf(eye, d, w, others, pad = 0, ray = rayWorld) {
  const slope = Math.tan(w.angle), body = HALF + pad; let best = null;
  for (const e of others) {
    const tall = e.low ? LOW : HEIGHT;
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

// Its picture: a stencil drawn on Replicate, coloured here. agent/design/mocks/range-reticle keeps the three looks not used.
// Made here and not in index.html, so that a page already open gets it with the new code.
const PICTURE = '/assets/reach-circuit.png', FAR = '#ffb0a0';
export function reachSight() {
  document.getElementById('reach')?.remove();
  const el = document.createElement('div'), arcs = document.createElement('div'), ink = document.createElement('div'), text = document.createElement('div'); el.id = 'reach'; el.className = 'hud';
  Object.assign(el.style, { left: '50%', top: '50%', display: 'none', transform: 'translate(-50%,-50%)' });
  Object.assign(arcs.style, { position: 'absolute', inset: 0 }); // the glow goes round the stencil, so it cannot be on the same element
  Object.assign(ink.style, { position: 'absolute', inset: 0, webkitMask: `url(${PICTURE}) center / 100% 100%`, mask: `url(${PICTURE}) center / 100% 100%` });
  Object.assign(text.style, { position: 'absolute', left: '50%', bottom: 'calc(17% + 8px)', transform: 'translateX(-50%)', whiteSpace: 'nowrap', fontSize: '16px', fontWeight: 700, textShadow: '0 0 3px #000, 0 1px 4px #000' }); // just above the bottom arc
  arcs.append(ink); el.append(arcs, text); document.getElementById('cross').after(el);
  let was = '';
  return {
    hide() { if (was !== '') { was = ''; el.style.display = 'none'; } },
    // px: how far from the middle its outer edge is on this screen
    show(r, px, colour) {
      const words = !r ? 'nothing in reach' : r.ok ? `${Math.max(1, Math.round(r.far))} m` : `${Math.ceil(r.far)} m · too far`, is = `${words}|${Math.round(px)}|${r?.ok}|${r?.who}`;
      if (is === was) return; was = is;
      const c = r?.ok ? (r.who ? '#fff' : colour) : FAR, edge = 'drop-shadow(0 0 1px #000)'; // the dark edge is for bright walls and sky
      Object.assign(el.style, { display: 'block', width: `${2 * Math.round(px)}px`, height: `${2 * Math.round(px)}px` });
      ink.style.background = c; arcs.style.opacity = r?.ok ? 1 : 0.5;
      arcs.style.filter = r?.ok && r.who ? `${edge} drop-shadow(0 0 4px ${colour}) drop-shadow(0 0 12px ${colour})` : edge;
      text.style.color = c; text.textContent = words;
    },
  };
}
