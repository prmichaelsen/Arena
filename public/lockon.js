// The crosshair of a gun that bends its shot (`lock` in level.js, bend.js): three rings, one inside the other, each as big as it
// really is on this screen. The ring someone is in lights up, and its light runs round it as you charge: a whole ring of light
// is a full charge. Drawn on Replicate: agent/design/mocks/rainbow-laser, where the two looks that are not used are kept.
const LOOK = 'talon', PARTS = [['outer', '#a56bff', 26], ['middle', '#4db4ff', -17], ['inner', '#3cffdc', 9]]; // colour, and seconds for one turn

// Made here and not in index.html, so that a page already open gets it with the new code.
export function lockSight() {
  document.getElementById('lock')?.remove();
  const el = document.createElement('div'); el.id = 'lock'; el.className = 'hud'; Object.assign(el.style, { left: '50%', top: '50%', display: 'none' });
  const parts = PARTS.map(([part, colour, turn]) => {
    const [ring, light, dim, lit] = Array.from({ length: 4 }, () => document.createElement('div')), url = `url(/assets/lock-${LOOK}-${part}.png)`;
    Object.assign(ring.style, { position: 'absolute', transform: 'translate(-50%,-50%)' });
    for (const d of [light, dim, lit]) Object.assign(d.style, { position: 'absolute', inset: 0 });
    for (const [d, c] of [[dim, colour], [lit, '#fff']]) Object.assign(d.style, { background: c, webkitMask: `${url} center / 100% 100%`, mask: `${url} center / 100% 100%` });
    light.style.filter = `drop-shadow(0 0 2px ${colour}) drop-shadow(0 0 7px ${colour})`;
    const cut = document.createElement('div'); Object.assign(cut.style, { position: 'absolute', inset: 0 }); cut.append(lit); light.append(cut); ring.append(dim, light); el.append(ring);
    return { ring, light, dim, lit, cut, turn, size: 0, glow: 0 };
  });
  document.getElementById('cross').after(el);
  let shown = false, last = 0;
  return {
    hide() { if (shown) { shown = false; el.style.display = 'none'; } },
    // px: the rings' sizes on this screen, the outer first; on: the ring someone is in, or -1; k: the charge, or null when not charging
    show(px, on, k, now) {
      if (!shown) { shown = true; el.style.display = 'block'; }
      const dt = Math.min(100, now - last); last = now;
      parts.forEach((p, i) => {
        const size = Math.round(px[i] * 2), mine = i === on, full = k >= 1;
        if (size !== p.size) { p.size = size; p.ring.style.width = p.ring.style.height = `${size}px`; }
        p.angle = ((p.angle ?? 0) + dt * 0.36 / p.turn * (1 + 5 * (k ?? 0))) % 360; // they turn, the faster the more it is charged
        for (const d of [p.dim, p.lit]) d.style.transform = `rotate(${p.angle.toFixed(1)}deg)`;
        p.glow += ((mine ? 1 : 0) - p.glow) * (1 - Math.exp(-dt / 45)); p.light.style.opacity = p.glow < 0.02 ? 0 : p.glow * (k === null ? 0.55 : full && now % 160 < 80 ? 0.7 : 1);
        p.dim.style.opacity = mine ? 1 : 0.62;
        const part = k === null || full ? '' : `conic-gradient(#000 ${(k * 360).toFixed(0)}deg, transparent 0)`; if (p.part !== part) { p.part = part; p.cut.style.webkitMask = p.cut.style.mask = part; }
      });
    },
  };
}
