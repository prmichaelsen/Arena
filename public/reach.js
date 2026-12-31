// The Range Beam's crosshair: a ring as wide as the beam really is, and how far away what you aim at is.
// Bright and closed when the beam would reach it, dim and broken when it would not.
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

// Its picture. Made here and not in index.html, so that a page already open gets it with the new code.
export function reachSight() {
  document.getElementById('reach')?.remove();
  const el = document.createElement('div'), text = document.createElement('div'); el.id = 'reach'; el.className = 'hud';
  Object.assign(el.style, { left: '50%', top: '50%', display: 'none', boxSizing: 'border-box', borderRadius: '50%', transform: 'translate(-50%,-50%)' });
  Object.assign(text.style, { position: 'absolute', left: '50%', bottom: '10px', transform: 'translateX(-50%)', whiteSpace: 'nowrap', fontSize: '16px', fontWeight: 700, textShadow: '0 0 3px #000, 0 1px 4px #000' });
  el.append(text); document.getElementById('cross').after(el);
  let was = '';
  return {
    hide() { if (was !== '') { was = ''; el.style.display = 'none'; } },
    // px: the ring's radius on this screen
    show(r, px, colour) {
      const words = !r ? 'nothing in reach' : r.ok ? `${Math.max(1, Math.round(r.far))} m` : `${Math.ceil(r.far)} m · too far`, is = `${words}|${Math.round(px)}|${r?.ok}|${r?.who}`;
      if (is === was) return; was = is;
      const c = r?.ok ? (r.who ? '#fff' : colour) : '#ffffff80';
      Object.assign(el.style, { display: 'block', width: `${2 * Math.round(px)}px`, height: `${2 * Math.round(px)}px`, border: `${r?.ok ? (r.who ? 4 : 2) : 2}px ${r?.ok ? 'solid' : 'dashed'} ${c}`, boxShadow: r?.ok && r.who ? `0 0 14px ${colour}, inset 0 0 14px ${colour}` : 'none' });
      text.style.color = r?.ok ? c : '#ffb0a0'; text.textContent = words;
    },
  };
}
