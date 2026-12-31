// How the boxes look on a level with `look: 'works'` (Sunder): a derelict industrial works. Steel
// decks with hazard stripes on I-beams, riveted columns, shipping containers, concrete walls and,
// far outside the arena, chimneys and storage tanks. The pictures are assets/works-*.jpg.
// Like shapes.js this is only the picture: what can be touched stays within a few centimetres of
// the plain box, and anything further out is under a platform, where nobody walks.

const LIT = 'lit', DARK = 'dark', WALL = 'wall', FLOOR = 'floor';
const RIBS = 'ribs', CONC = 'conc', STRIPE = 'stripe', HUGE = 'huge', FAR = 'far';
const LAMP = 0xffb347, STEEL = 0x8a93a5;

// `list(colour, kind)` gives the array of corners for that colour and kind.
export function works(boxes, list) {
  chimneys(boxes, list);
  for (const b of boxes) {
    const [x0, y0, z0] = b.min, [x1, y1, z1] = b.max, w = x1 - x0, h = y1 - y0, d = z1 - z0, thin = Math.min(w, d), long = Math.max(w, d);
    const put = (kind, ...p) => { // a flat convex face, corners anticlockwise from outside
      const out = list(kind === LIT ? LAMP : b.c, kind);
      for (let i = 2; i < p.length; i++) out.push(...p[0], ...p[i - 1], ...p[i]);
    };
    // the four sides: `at(along, out, y)` gives a point, `out` metres outside the box
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    const sides = [
      { len: w, at: (s, o, y) => [cx + s, y, z1 + o] }, { len: d, at: (s, o, y) => [x1 + o, y, cz - s] },
      { len: w, at: (s, o, y) => [cx - s, y, z0 - o] }, { len: d, at: (s, o, y) => [x0 - o, y, cz + s] },
    ];
    // an upright rectangle on a side, from s0 to s1 along it and lo to hi up
    const on = (side, kind, s0, s1, lo, hi, out = 0) => put(kind, side.at(s0, out, lo), side.at(s1, out, lo), side.at(s1, out, hi), side.at(s0, out, hi));
    const lid = (kind, y) => put(kind, [x0, y, z1], [x1, y, z1], [x1, y, z0], [x0, y, z0]);
    const under = (kind, y) => put(kind, [x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
    const skirt = (kind, lo, hi, out = 0) => { for (const s of sides) on(s, kind, -s.len / 2 - out, s.len / 2 + out, lo, hi, out); };
    // a solid drawn inside the box's own outline
    const block = (kind, a0, b0, a1, b1, lo, hi) => {
      put(kind, [a0, lo, b1], [a1, lo, b1], [a1, hi, b1], [a0, hi, b1]); put(kind, [a1, lo, b0], [a0, lo, b0], [a0, hi, b0], [a1, hi, b0]);
      put(kind, [a1, lo, b1], [a1, lo, b0], [a1, hi, b0], [a1, hi, b1]); put(kind, [a0, lo, b0], [a0, lo, b1], [a0, hi, b1], [a0, hi, b0]);
      put(kind, [a0, hi, b1], [a1, hi, b1], [a1, hi, b0], [a0, hi, b0]); put(kind, [a0, lo, b0], [a1, lo, b0], [a1, lo, b1], [a0, lo, b1]);
    };
    const bands = (lo, hi, every, out = 0.03, wide = 0.16) => { // upright ribs or posts round the box
      for (const s of sides) { const n = Math.max(1, Math.round(s.len / every));
        for (let i = 0; i <= n; i++) { const q = Math.max(-s.len / 2, Math.min(s.len / 2 - wide, (i / n) * s.len - s.len / 2 - wide / 2)); on(s, DARK, q, q + wide, lo, hi, out); } }
    };

    if (b.rim) { // ---------- a piece of the ground ----------
      lid(FLOOR, y1); skirt(CONC, y0, y1);
    } else if (h <= 1.1 && thin >= 2) { // ---------- a deck ----------
      lid(FLOOR, y1); under(DARK, y0);
      const cap = Math.min(0.22, h * 0.3);
      skirt(STRIPE, y1 - cap, y1); skirt(WALL, y0, y1 - cap);
      // I-beams across the underside, as deep as the room below allows
      const below = Math.min(...boxes.filter((o) => o !== b && o.max[1] <= y0 && o.min[0] < x1 && o.max[0] > x0 && o.min[2] < z1 && o.max[2] > z0
        && (o.rim || (o.max[0] - o.min[0]) * (o.max[2] - o.min[2]) > 0.3 * w * d)).map((o) => y0 - o.max[1]), Infinity);
      const deep = below < Infinity ? 0.17 : Math.min(thin * 0.18, 1.4), along = w >= d, n = Math.max(1, Math.round(long / 6));
      for (let i = 0; i < n; i++) {
        const c = (along ? x0 : z0) + ((i + 0.5) / n) * long, t = 0.18;
        const beam = (half, lo, hi) => (along ? block(DARK, c - half, z0 + 0.2, c + half, z1 - 0.2, lo, hi) : block(DARK, x0 + 0.2, c - half, x1 - 0.2, c + half, lo, hi));
        beam(t * 0.35, y0 - deep, y0); beam(t, y0 - deep - 0.08, y0 - deep);
      }
      // girders down the two long edges, and a work lamp every so often
      if (below === Infinity) for (const k of [0, 1]) {
        if (along) block(WALL, x0 + 0.1, k ? z1 - 0.35 : z0 + 0.1, x1 - 0.1, k ? z1 - 0.1 : z0 + 0.35, y0 - deep * 0.7, y0);
        else block(WALL, k ? x1 - 0.35 : x0 + 0.1, z0 + 0.1, k ? x1 - 0.1 : x0 + 0.35, z1 - 0.1, y0 - deep * 0.7, y0);
      }
      for (const s of sides) for (let i = 0, k = Math.floor(s.len / 9); i < k; i++) { const q = ((i + 0.5) / k - 0.5) * s.len; on(s, LIT, q - 0.3, q + 0.3, y0 + 0.2, y0 + 0.34, 0.02); }
    } else if (h > 1.5 * long) { // ---------- a column ----------
      block(WALL, x0, z0, x1, z1, y0, y1);
      bands(y0, y1, long, 0.03, Math.min(0.4, thin * 0.18));
      skirt(STRIPE, y0 + 0.1, y0 + 1, 0.04);
      for (let y = y0 + 5; y < y1 - 1; y += 4) skirt(DARK, y, y + 0.22, 0.05);
      skirt(DARK, y1 - 0.3, y1, 0.05); lid(DARK, y1);
    } else if (thin < 1.3 && h < 1.6) { // ---------- a stair or a rail ----------
      lid(FLOOR, y1); skirt(DARK, y0, y1 - 0.07); skirt(STRIPE, y1 - 0.07, y1); under(DARK, y0);
    } else if (h >= 6 || long >= 14) { // ---------- a big wall ----------
      block(CONC, x0, z0, x1, z1, y0, y1);
      skirt(STRIPE, y1 - 0.45, y1 - 0.1, 0.02); skirt(DARK, y0, y0 + 0.5, 0.03);
    } else if (long >= 4.5 || h >= 2.2) { // ---------- a shipping container ----------
      block(RIBS, x0, z0, x1, z1, y0, y1);
      skirt(DARK, y1 - 0.16, y1, 0.03); skirt(DARK, y0, y0 + 0.16, 0.03);
      bands(y0, y1, 100, 0.035, 0.18);
    } else { // ---------- a steel crate or a concrete block ----------
      block(WALL, x0, z0, x1, z1, y0, y1);
      bands(y0, y1, 100, 0.025, 0.14); skirt(STRIPE, y1 - 0.24, y1 - 0.06, 0.03); skirt(DARK, y0, y0 + 0.12, 0.03);
    }
  }
}

// Round the arena and far out of reach: chimneys with red lamps and squat storage tanks.
function chimneys(boxes, list) {
  const reach = Math.max(...boxes.flatMap((b) => [-b.min[0], b.max[0], -b.min[2], b.max[2]]));
  const tube = (colour, kind, x, z, y0, y1, r0, r1, sides = 12) => {
    const out = list(colour, kind), at = (i, y, r) => [x + Math.cos(i / sides * 2 * Math.PI) * r, y, z - Math.sin(i / sides * 2 * Math.PI) * r];
    for (let i = 0; i < sides; i++) {
      const a = at(i, y0, r0), b = at(i + 1, y0, r0), c = at(i + 1, y1, r1), d = at(i, y1, r1), top = [x, y1, z];
      out.push(...a, ...b, ...c, ...a, ...c, ...d, ...d, ...c, ...top);
    }
  };
  for (let i = 0; i < 10; i++) {
    const a = (i + 0.3) * Math.PI / 5, far = reach + 45 + (i % 3) * 30, x = Math.cos(a) * far, z = Math.sin(a) * far;
    if (i % 2) { // a chimney in three lifts, a lamp on each shoulder
      const tall = 55 + (i * 17) % 40;
      tube(STEEL, HUGE, x, z, -30, tall * 0.4, 5.5, 4.6); tube(STEEL, HUGE, x, z, tall * 0.4, tall, 4.2, 3.2);
      for (const y of [tall * 0.4, tall * 0.72, tall - 3]) { tube(STEEL, HUGE, x, z, y, y + 1.6, 5, 5); tube(0xff3b30, FAR, x, z, y + 1.6, y + 2, 5.05, 5.05); }
    } else { // two tanks and the pipe between them
      for (const k of [-1, 1]) {
        const tx = x - Math.sin(a) * k * 11, tz = z + Math.cos(a) * k * 11, tall = 14 + ((i + k + 9) % 4) * 4;
        tube(STEEL, HUGE, tx, tz, -30, tall, 9, 9, 16); tube(STEEL, HUGE, tx, tz, tall, tall + 3, 9, 2, 16); tube(LAMP, FAR, tx, tz, tall - 1.4, tall - 1, 9.08, 9.08, 16);
      }
    }
  }
}
