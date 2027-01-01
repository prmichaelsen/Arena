// Vantage V2: Vantage's layout with its platforms, stairs and walkways joined into a few flowing structures, half steps in
// the floor and an edge that tapers away. Asked for on 2026-12-31; Vantage itself stays as it is.
// It is made from the level Vantage returns: cover, pickups, spawns, pads, routes and sunken courts are read from there, so
// whatever changes there changes here. The new shapes are in public/vantage2-plan.js and the picture in public/swoop.js.
// Every box is `bare` (swoop.js draws it) and `part` says what it belongs to.
import { BUILDS, RAIL, slopes, ramps, rampWide, rampHigh, floorAt, PIECES, LOUNGES, CLAWS, HALF_SIZE } from './public/vantage2-plan.js';
import { SOLID } from './vantage2-solid.js';

const GREY = 0x55617c, PEARL = 0x9aa8c4, SHADE = (h) => (h > 0 ? 0x3d5478 : h < 0 ? 0x263853 : 0x2f4468); // colours for the menu's plan

// Covers a shape on a grid of squares 1 m wide with as few rectangles as it can; they may lie over one another. `on` has a 1
// for each square that belongs to it, w across and d down.
function rects(on, w, d) {
  const left = Uint8Array.from(on), tall = new Int32Array(w + 1), all = [], out = [];
  for (let j = 0; j < d; j++) { // every rectangle that cannot be made any larger
    const stack = [];
    for (let i = 0; i <= w; i++) {
      tall[i] = i < w && on[j * w + i] ? tall[i] + 1 : 0; let from = i;
      while (stack.length && stack.at(-1)[1] >= tall[i]) {
        const [s, h] = stack.pop(); from = s; if (h === tall[i]) continue;
        let grows = j + 1 < d; for (let x = s; grows && x < i; x++) if (!on[(j + 1) * w + x]) grows = false;
        if (!grows) all.push([(i - s) * h, s, i, j + 1 - h, j + 1]);
      }
      if (tall[i]) stack.push([from, tall[i]]);
    }
  }
  const fresh = ([, a, b, c, e]) => { let n = 0; for (let j = c; j < e; j++) for (let i = a; i < b; i++) n += left[j * w + i]; return n; };
  all.sort((p, q) => q[0] - p[0]);
  while (all.length) { // the one that covers most of what is still open; a count only ever goes down, so an old one is a limit
    let best = null, most = 0;
    for (const r of all) { if (r[0] <= most) break; r[0] = fresh(r); if (r[0] > most) { most = r[0]; best = r; } }
    if (!best) break;
    out.push(best.slice(1)); for (let j = best[3]; j < best[4]; j++) left.fill(0, j * w + best[1], j * w + best[2]);
    all.sort((p, q) => q[0] - p[0]); while (all.length && !all.at(-1)[0]) all.pop();
  }
  return out;
}
// Boxes for a floor of several heights. `at(x, z)` gives a height or null. With `runs`, each height runs on under the higher
// ones, so its outline stays simple.
function floors([x0, x1, z0, z1], at, bottom, more, runs) {
  const w = x1 - x0, d = z1 - z0, h = Array.from({ length: w * d }, (_, k) => at(x0 + k % w + 0.5, z0 + Math.floor(k / w) + 0.5));
  return [...new Set(h)].filter((v) => v !== null).sort((a, b) => a - b).flatMap((top) => rects(h.map((v) => (v !== null && (runs ? v >= top : v === top) ? 1 : 0)), w, d)
    .map(([a, b, c, e]) => ({ min: [x0 + a, bottom(top), z0 + c], max: [x0 + b, top, z0 + e], bare: true, ...more(top) })));
}
const fifth = (v) => Math.round(v * 5) / 5;

export function vantage2(vantage, build = 'v2') {
  const { deck, uppers, rails, sloped } = BUILDS[build];
  const size = (b) => b.max.map((v, i) => v - b.min[i]), courts = vantage.boxes.filter((b) => b.rim && b.max[1] < 0), boxes = [];
  const court = (x, z) => courts.find((b) => x > b.min[0] && x < b.max[0] && z > b.min[2] && z < b.max[2]);
  // the floor with its half steps, round the courts, which are Vantage's
  boxes.push(...floors([-HALF_SIZE, HALF_SIZE, -HALF_SIZE, HALF_SIZE], (x, z) => (court(x, z) ? null : floorAt(x, z)), () => -7, (h) => ({ c: SHADE(h), part: 'floor' }), true));
  boxes.push(...courts.map(({ min, max, c, rim }) => ({ min, max, c, rim, bare: true, part: 'court' })));
  if (sloped) for (const { a, b, n, hi, lo, run, ends } of slopes(courts)) if (run) { // steps of 0.75 m, close enough together to be run up like a slope
    const many = Math.round((hi - lo) / 0.75);
    for (let i = 1; i <= many; i++) { const far = run * i / many, wide = ends.map((e) => (e === 'wide' ? far : 0)), x = [a[0] - (n[1] ? wide[0] : 0), b[0] + (n[1] ? wide[1] : 0)], z = [a[1] - (n[0] ? wide[0] : 0), b[1] + (n[0] ? wide[1] : 0)]; if (n[0]) x[n[0] > 0 ? 1 : 0] += n[0] * far; else z[n[1] > 0 ? 1 : 0] += n[1] * far;
      boxes.push({ min: [x[0], lo - 0.5, z[0]], max: [x[1], hi - (hi - lo) * (i - 0.5) / many, z[1]], c: SHADE(lo), bare: true, edge: true, part: 'slope' }); }
  }
  const ground = (x, z) => court(x, z)?.max[1] ?? floorAt(x, z);

  // the platforms and walkways, what stands on them, and the ways up
  for (const l of [deck, ...uppers]) boxes.push(...floors(l.area, (x, z) => (l.sd(x, z) < 0 ? fifth(l.y(x, z)) : null), (h) => h - 1.1, () => ({ c: PEARL, part: 'deck' })));
  for (const r of ramps) {
    const n = Math.ceil((r.b[1] - r.a[1]) / 0.4), long = r.b[0] - r.a[0];
    for (let i = 0; i < n; i++) {
      const top = rampHigh(r, (i + 0.5) / n), wide = rampWide(r, (i + 0.5) / n) / 2, xs = [r.a[0] + long * i / n, r.a[0] + long * (i + 1) / n].sort((a, b) => a - b);
      boxes.push({ min: [xs[0], Math.max(r.a[1], top - 1) - 0.05, r.a[2] - wide], max: [xs[1], top, r.a[2] + wide], c: PEARL, bare: true, part: 'ramp' });
    }
  }
  for (const p of PIECES) for (const s of SOLID[p.piece] ?? []) {
    const [mx, mz] = p.mirror ?? [1, 1], cos = Math.round(Math.cos(p.turn)), sin = Math.round(Math.sin(p.turn));
    const place = (x, z) => { x *= p.size[0] * mx; z *= p.size[2] * mz; return [p.at[0] + x * cos + z * sin, p.at[2] - x * sin + z * cos]; };
    const [a, b] = [place(s[0], s[2]), place(s[3], s[5])];
    boxes.push({ min: [Math.min(a[0], b[0]), p.at[1] + s[1] * p.size[1], Math.min(a[1], b[1])], max: [Math.max(a[0], b[0]), p.at[1] + s[4] * p.size[1], Math.max(a[1], b[1])], c: GREY, bare: true, part: 'piece' });
  }

  for (const { x, z, nx, nz } of CLAWS) { // the shoulder of a claw can be stood on, as far as it is level
    const mid = [x + nx * 1.1, z + nz * 1.1], w = Math.abs(nx) * 1.5 + Math.abs(nz) * 1.6, d = Math.abs(nz) * 1.5 + Math.abs(nx) * 1.6; boxes.push({ min: [mid[0] - w, -2.4, mid[1] - d], max: [mid[0] + w, -1, mid[1] + d], c: PEARL, bare: true, edge: true, part: 'claw' });
  }

  // cover: Vantage's, each stack made one piece
  const cover = [], moved = (b) => (build === 'v3' && b.min[1] === 17 ? Math.sign(b.min[2]) * 1.6 : 0); // on V3 the cover on top of the tower stands at the new edge, out of the way of whoever comes up
  for (const b of vantage.boxes) {
    const [w, h, d] = size(b); if (b.rim || h < 1.04 || h > 4.6 || (b.c === GREY && (w !== h || d !== h))) continue;
    const under = cover.find((o) => Math.abs(o.max[1] - b.min[1]) < 0.01 && b.min[0] >= o.min[0] && b.max[0] <= o.max[0] && b.min[2] >= o.min[2] && b.max[2] <= o.max[2]);
    if (under) under.max[1] = b.max[1]; else cover.push({ min: [b.min[0], b.min[1], b.min[2] + moved(b)], max: [b.max[0], b.max[1], b.max[2] + moved(b)], c: b.c, bare: true, part: 'cover' });
  }
  const bridges = vantage.boxes.filter((b) => !b.rim && size(b)[1] === 0.6).map(({ min, max }) => ({ min, max, c: PEARL, bare: true, part: 'bridge' })); // over the trenches
  boxes.push(...cover, ...bridges);
  for (const l of rails) for (let i = 1; i < l.length; i++) { // short boxes, so that they follow a slope or a curve closely
    const [a, b] = [l[i - 1], l[i]], flat = a[1] === b[1], long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = flat && Math.min(Math.abs(b[0] - a[0]), Math.abs(b[2] - a[2])) < 0.02 ? 1 : Math.ceil(long / (flat ? 0.5 : 1));
    for (let k = 0; k < n; k++) { const p = (t) => a.map((v, j) => v + (b[j] - v) * t), [q, r] = [p(k / n), p((k + 1) / n)], x = [q[0], r[0]].sort((m, o) => m - o), z = [q[2], r[2]].sort((m, o) => m - o); boxes.push({ min: [x[0] - 0.05, Math.min(q[1], r[1]), z[0] - 0.05], max: [x[1] + 0.05, Math.max(q[1], r[1]) + RAIL.stops + (flat ? 0 : 0.2), z[1] + 0.05], c: PEARL, bare: true, edge: true, rail: true, part: 'rail' }); }
  }

  // routes for bots: Vantage's, and one across every lounge, rise and hill
  const ways = [...vantage.ways];
  for (const s of LOUNGES) for (const k of [1, -1]) {
    const [cx, cz, hw, hd] = s.at, y = (x, z) => ground(x * k, z * k), pts = [[cx - hw - 1.2, cz + 1], [cx - hw * 0.45, cz + hd * 0.45], [cx + hw * 0.45, cz + hd * 0.45], [cx + hw + 1.2, cz + 1]];
    ways.push(pts.map(([x, z]) => [x * k, y(x, z), z * k]));
  }
  for (const k of [1, -1]) for (const path of [[[-16.2, 8, 2], [-16.2, 8, 8.5], [3, 17, 8.5], [3, 17, 3]], [[-19, -3, 50.5], [-28, -3, 50.5], [-27.5, -3, 44], [-18.5, -6, 44], [-18.5, -6, 41.5]]]) ways.push(path.map(([x, y, z]) => [x * k, y, z * k])); // onto the tower's stair, and to the health in the west pit
  return { ...vantage, id: 'vantage2', name: 'Vantage V2', build, about: 'Vantage as one flowing build: sweeping bridges, sunken lounges and an edge that tapers into space.', look: 'swoop', card: 'card-vantage2-1.jpg', boxes, ways };
}

// Vantage V3 (asked for on 2026-12-31): V2 in violet, with more room and thin rails at the top of the centre tower, and violet jump pads. The rest is V2's, so what changes there changes here.
const LIFT = 0xd6a8ff; // of the carets on a pad; alien.js draws the rest of it
export const vantage3 = (vantage) => { const l = vantage2(vantage, 'v3'); return { ...l, id: 'vantage3', name: 'Vantage V3', card: 'card-vantage3-2.jpg', about: 'Vantage V2 in violet, with railed ramps to the top of the centre tower and more room up there.', pads: l.pads.map((p) => ({ ...p, colour: LIFT })) }; };
