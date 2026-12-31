// The crosshair of a gun that bends its shot (`lock` in level.js, bend.js): three rings, one inside the other, each as big as it
// really is on this screen. The ring someone is in lights up, and its light runs round it as you charge: a whole ring of light
// is a full charge. Drawn on Replicate: agent/design/mocks/rainbow-laser, where the two looks that are not used are kept.
// Behind the gun: behind.js.
const LOOK = 'talon', PARTS = [['outer', '#a56bff', 26], ['middle', '#4db4ff', -17], ['inner', '#3cffdc', 9]]; // colour, and seconds for one turn

export function lockSight(layer) {
  document.getElementById('lock')?.remove(); // what an older version of the page drew them with
  const parts = PARTS.map(([part, colour, turn]) => { const url = `/assets/lock-${LOOK}-${part}.png`; return { dim: layer.part(url, [1]), lit: layer.part(url, [2, 7]), colour, turn, angle: 0, glow: 0 }; });
  let last = 0;
  return {
    hide() { for (const p of parts) { p.dim.hide(); p.lit.hide(); } },
    // px: the rings' sizes on this screen, the outer first; on: the ring someone is in, or -1; k: the charge, or null when not charging
    show(px, on, k, now) {
      const dt = Math.min(100, now - last); last = now;
      parts.forEach((p, i) => {
        const mine = i === on, whole = k >= 1;
        p.angle = (p.angle + dt * 0.36 / p.turn * (1 + 5 * (k ?? 0))) % 360; // they turn, the faster the more it is charged
        p.glow += ((mine ? 1 : 0) - p.glow) * (1 - Math.exp(-dt / 45));
        const turn = p.angle * Math.PI / 180;
        p.dim.show(px[i], { ink: p.colour, turn, show: mine ? 1 : 0.62 });
        p.lit.show(px[i], { ink: '#fff', rims: [p.colour, p.colour], turn, full: k === null || whole ? 1 : k, show: p.glow < 0.02 ? 0 : p.glow * (k === null ? 0.55 : whole && now % 160 < 80 ? 0.7 : 1) });
      });
    },
  };
}
