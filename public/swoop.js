// How a level with `look: 'swoop'` (Vantage V2 and V3) is drawn: platforms and bridges as one build, a floor in half
// steps, and a hull that tapers away under the edge. The shapes come from vantage2-plan.js, which the boxes people stand on
// are cut from too. The canopies, piers, bridge spans, the tower, the claws of the rim and the cover are Meshy models
// (agent/design/mocks/vantage-v2/); until they have loaded, or if they do not, plain blocks stand in their place.
import * as THREE from 'three';
import { fetchModel } from './stands.js';
import { BUILDS, RAIL, slopes, ramps, rampWide, rampHigh, floor, rounded, lightAt, VIOLETS, ribs, PIECES, CLAWS, HALF_SIZE, CORNER } from './vantage2-plan.js';
import { outline, flat, wall, loops, field, rounder, fewer } from './swoop-shapes.js';

const PLATE = 0.045;
// What it is painted in: by the level's `build`.
//   shell, walk, dark: hulls, rims and kerbs; what people walk on; seams and undersides. skin: what the models' own picture is multiplied with, red, green and blue
//   warm, cool: the light along the half steps, down into a lounge and up onto a rise. lights: the light along the edges, by place (lightAt), and `glow` how it leans in the pits
//   floor: the floor is the same surface as the top of the bridges, and this is how much of its red, green and blue each part keeps: another tone down in the lounges, brighter in the courts and pits
//   lining, lit: the walls of the pits, and the glow they have of their own. sheen: what a shell shines in where it is seen from the side
const PAINTS = {
  v2: { shell: 0x9ba3b0, walk: 0x5d6b84, dark: 0x3a4352, skin: [0.52, 0.52, 0.52], warm: [0.85, 0.46, 0.14], cool: [0.36, 0.56, 0.75], glow: [0.62, 0.8, 0.95], cover: 0xbfe4ff, lining: 0xa3abbb, lit: 0x6f86a8,
    floor: { plain: [1, 1, 1], rim: [1.04, 1.04, 1.05], step: [1.08, 1.02, 0.98], lounge: [1.28, 1.04, 0.92], rise: [1.1, 1.11, 1.12], court: [1.12, 1.12, 1.12], pit: [1.32, 1.3, 1.26] } },
  // violets that lean to blue, and no magenta or cyan in its lights, so that both teams stand out from it
  v3: { shell: 0x8a55c8, walk: 0x452a70, dark: 0x1a1130, skin: [0.35, 0.125, 0.8], warm: [0.72, 0.42, 1], cool: [0.4, 0.34, 1], glow: [0.7, 0.45, 1], cover: 0xa078ff, lining: 0x9a62dc, lit: 0x6a3fb8, sheen: 0x5a55d8, lights: VIOLETS,
    floor: { plain: [1, 1, 1], rim: [1.06, 1.05, 1.05], step: [1.08, 1.1, 1.06], lounge: [1.2, 1.24, 1.14], rise: [1.12, 1.14, 1.1], court: [1.14, 1.14, 1.12], pit: [1.34, 1.36, 1.26] } },
};
const FAR = { pier: 38, nest: 38, span: 42 }, FAR_ELSE = 55, VEC = new THREE.Vector3();
// The rim of every deck, from its top inwards and down: metres outside its edge, metres below its top, what it is made of from there on.
const RIM = [[-0.45, 0.055, 'shell'], [-0.12, -0.02, 'shell'], [0, -0.2, 'shell'], [0, -0.34, 'light'], [0, -0.46, 'shell'], [-0.2, -0.72, 'shell'], [-0.9, -0.98, 'dark'], [-1.6, -1.04, 'dark']];

// The top of every deck, from its rim inwards: a kerb with a line of light sunk in it, a pale margin, a groove, and the raised plate people walk on. Inside its edge, above the deck.
const KERB = [[-0.25, -0.02, 'shell'], [-0.45, 0.05, 'shell'], [-0.62, 0.06, 'dark'], [-0.65, 0.022, 'light'], [-0.77, 0.022, 'dark'], [-0.8, 0.06, 'shell'], [-0.98, 0.05, 'shell'], [-1.06, 0.006, 'shell'], [-1.42, 0.006, 'dark'], [-1.52, 0.006, 'shell'], [-1.62, PLATE, 'shell'], [-1.76, PLATE - 0.006, 'shell']];

export function swoop(world, boxes, art, ready, build = 'v2') {
  const { deck, uppers, rails, sloped } = BUILDS[build], T = PAINTS[build], FLOOR = T.floor, light = (x, z) => lightAt(x, z, T.lights);
  const out = { shell: [], light: [], dark: [], walk: [], floor: [], pit: [] }, tint = { light: [], floor: [] }, inside = [];
  const lay = (pts, c) => { out.floor.push(...pts); for (let i = 0; i < pts.length; i += 3) tint.floor.push(...c); };
  const add = (kind, pts, colour) => { out[kind].push(...pts); if (kind === 'light') for (let i = 0; i < pts.length; i += 3) tint.light.push(...(colour ?? light(pts[i], pts[i + 2]))); };

  // ---------- decks: a flat top, and the rim round it ----------
  // where people walk onto a deck from a ramp or from the floor its kerb lies down, so that the way in is level: middle, and half its size along x and z
  const bridges = boxes.filter((x) => x.part === 'bridge').map((b) => ({ b, x: (b.min[0] + b.max[0]) / 2, z: (b.min[2] + b.max[2]) / 2, w: b.max[0] - b.min[0], d: b.max[2] - b.min[2] })); // over the trenches
  const mouths = [...ramps.map((r) => [r.b[0], r.a[2], 0.6, r.wide / 2 - 0.7]), ...bridges.flatMap(({ x, z, w, d }) => [z - d / 2, z + d / 2].map((at) => [x, at, w / 2 - 0.9, 0.6]))];
  const level = (x, z) => { let k = 1; for (const [mx, mz, hx, hz] of mouths) k = Math.min(k, Math.max(Math.abs(x - mx) - hx, Math.abs(z - mz) - hz, 0) / 0.8); return k; };
  const plate = (l, thick = 1) => {
    const inner = field(l, 2, -1.7); for (const [p, d] of inner.top) { out.walk.push(p[0], p[1] + PLATE * level(p[0], p[2]), p[2]); inside.push(d); }
    for (const [p] of field(l, 4, RIM.at(-1)[0] + 0.2).top.toReversed()) out.dark.push(p[0], p[1] - 1.02 * thick, p[2]); // its underside
    const strips = (rows, loop, from) => { for (let r = 1; r < rows.length; r++) add(rows[r - 1][2], wall(loop.map((q) => { const k = level(q.x, q.z); return [rows[r - 1], rows[r]].map(([o, y]) => [q.x + q.nx * (o - from), q.y + (y > 0 ? y * k : y * thick), q.z + q.nz * (o - from)]); }), rows === KERB)); };
    for (const e of field(l, 2, RIM[0][0]).edges) strips(RIM, fewer(rounder(l, e, RIM[0][0])), RIM[0][0]);
    for (const e of inner.edges) strips(KERB, fewer(rounder(l, e, -1.1)), -1.1);
  };
  plate(deck); uppers.forEach((l) => plate(l));
  for (const { b, x: cx, z: cz, w, d } of bridges) plate({ sd: (x, z) => rounded(x, z, cx, cz, w / 2, d / 2, 0.6), y: () => b.max[1] + 0.02, area: [b.min[0] - 2, b.max[0] + 2, b.min[2] - 2, b.max[2] + 2] }, 0.6);
  for (const r of ramps) { // ribbons
    const n = 14, at = (t, side, o, y) => { const half = rampWide(r, t) / 2 + o; return [r.a[0] + (r.b[0] - r.a[0]) * t, rampHigh(r, t) + 0.02 + y, r.a[2] + side * half]; }, way = Math.sign(r.b[0] - r.a[0]);
    for (let i = 0; i < n; i++) {
      const t = i / n, u = (i + 1) / n;
      const quad = (kind, a, b, c, d) => { const p = [a, b, c, a, c, d]; add(kind, p.flat()); return p; };
      const up = (y, t) => (y > 0 ? y * Math.min(1, t * 9, (1 - t) * 9) : y); // the kerb and the plate grow out of the floor, and go down again at the top
      for (const rows of [RIM, KERB]) for (const s of [way, -way]) for (let k = 1; k < rows.length; k++) { const [o, y, kind] = rows[k - 1], [p, q] = rows[k], e = [at(t, s, o, up(y, t)), at(u, s, o, up(y, u)), at(u, s, p, up(q, u)), at(t, s, p, up(q, t))]; quad(kind, ...((s === way) === (rows === RIM) ? e.reverse() : e)); }
      const o = -1.7, top = [at(t, way, o, up(PLATE, t)), at(u, way, o, up(PLATE, u)), at(u, -way, o, up(PLATE, u)), at(t, -way, o, up(PLATE, t))]; quad('walk', ...top); for (let k = 0; k < 6; k++) inside.push(-9);
      const [io, iy] = RIM.at(-1); quad('dark', at(t, -way, io, iy), at(u, -way, io, iy), at(u, way, io, iy), at(t, way, io, iy));
    }
  }

  // joints across the walkways: a bevelled bar every few metres, with a stud of light at each end
  for (const { x, z, along, half, slope, y } of ribs(deck)) {
    const at = (a, b, h) => (along === 'x' ? [x + a, y + a * slope + h, z + b] : [x - b, y + a * slope + h, z + a]), quad = (kind, a, b, c, d) => add(kind, [a, b, c, a, c, d].flat());
    const [w, v, h0, h1] = [0.2, 0.13, PLATE - 0.005, PLATE + 0.03]; quad('shell', at(-w, half, h0), at(-v, half, h1), at(-v, -half, h1), at(-w, -half, h0)); quad('shell', at(-v, half, h1), at(v, half, h1), at(v, -half, h1), at(-v, -half, h1)); quad('shell', at(v, half, h1), at(w, half, h0), at(w, -half, h0), at(v, -half, h1));
    for (const s of [1, -1]) { const b = s * (half - 0.32); quad('light', at(-0.08, b + 0.22, h1 + 0.004), at(0.08, b + 0.22, h1 + 0.004), at(0.08, b - 0.22, h1 + 0.004), at(-0.08, b - 0.22, h1 + 0.004)); }
  }

  // the thin rails: a post every 2 m or so, a bar with a line of light on it, and a thinner bar half way up
  for (const l of rails) {
    const minus = (a, b) => a.map((v, i) => v - b[i]), post = (p) => { const w = 0.03, c = [[-w, -w], [w, -w], [w, w], [-w, w]]; for (let i = 0; i < 4; i++) { const [a, b] = [c[i], c[(i + 1) % 4]], at = ([x, z], y) => [p[0] + x, p[1] + y, p[2] + z], q = [at(a, 0), at(a, RAIL.high - 0.04), at(b, RAIL.high - 0.04), at(b, 0)]; add('dark', [0, 1, 2, 0, 2, 3].flatMap((k) => q[k])); } };
    const bar = (a, b, lo, hi, w, top) => { const d = minus(b, a), n = Math.hypot(d[0], d[2]) || 1, s = [-d[2] / n * w, 0, d[0] / n * w], at = (p, k, h) => [p[0] + s[0] * k, p[1] + h, p[2] + s[2] * k], quad = (kind, ...q) => add(kind, [0, 1, 2, 0, 2, 3].flatMap((k) => q[k]));
      quad(top, at(a, 1, hi), at(b, 1, hi), at(b, -1, hi), at(a, -1, hi)); quad('shell', at(a, -1, lo), at(b, -1, lo), at(b, 1, lo), at(a, 1, lo)); quad('shell', at(a, 1, lo), at(b, 1, lo), at(b, 1, hi), at(a, 1, hi)); quad('shell', at(a, -1, hi), at(b, -1, hi), at(b, -1, lo), at(a, -1, lo)); };
    let since = 1e9; for (let i = 0; i < l.length; i++) {
      if (i) { const [a, b] = [l[i - 1], l[i]], long = Math.hypot(...minus(b, a)); bar(a, b, RAIL.high - 0.05, RAIL.high, 0.035, 'light'); bar(a, b, 0.52, 0.55, 0.02, 'shell'); const n = Math.floor(long / 2.2); for (let k = 1; k <= n; k++) if (k / n < 1) post(a.map((v, j) => v + (b[j] - v) * k / n)); since += long; }
      if (since > 1.6 || i === l.length - 1) { post(l[i]); since = 0; }
    }
  }

  // ---------- the floor ----------
  const courts = boxes.filter((b) => b.part === 'court');
  (function spread(s, lounge, up) {
    const base = s.h === 0 && !lounge, holes = s.in.map((c) => outline(...c.at)); if (base) holes.push(...loops(courts));
    lay(flat(outline(...s.at), holes, s.h), base ? FLOOR.plain : !lounge ? FLOOR.rim : up ? FLOOR.rise : s.h < -0.5 ? FLOOR.lounge : FLOOR.step);
    for (const c of s.in) {
      const ring = outline(...c.at), up = c.h > s.h, rises = c.h > 0, [low, high] = [Math.min(c.h, s.h), Math.max(c.h, s.h)], deep = (!base && !lounge) || rises ? T.cool.map((v) => v * (c.h > 1 ? 0.45 : 0.8)) : T.warm; // the hills have many steps, so theirs are dim
      const strip = (kind, o0, y0, o1, y1, colour) => add(kind, wall(ring.map((q) => [[q.x + q.nx * o0, y0, q.z + q.nz * o0], [q.x + q.nx * o1, y1, q.z + q.nz * o1]]), !up), colour), d = up ? 1 : -1;
      strip('shell', 0, high + 0.012, 0.03 * d, high - 0.1); strip('light', 0.03 * d, high - 0.1, 0.03 * d, high - 0.17, deep); strip('dark', 0.03 * d, high - 0.17, 0.02 * d, low); // the light runs along every half step
      strip('shell', -0.22 * d, high + 0.012, 0, high + 0.012); // a pale edge, so that a step is seen from above
      spread(c, lounge || base, rises);
    }
  })(floor, false, false);
  // The courts and the pits in them are lined with pale panels, with a band of light under every edge that shines on them: they were too dark to see into.
  const glow = (x, z, k) => light(x, z).map((v, i) => (v * 0.55 + T.glow[i] * 0.45) * k);
  for (const loop of loops(courts)) { // the walls of the courts, down from the floor
    const strip = (kind, o0, y0, o1, y1, colour) => add(kind, wall(loop.map((q) => [[q.x - q.nx * o0, y0, q.z - q.nz * o0], [q.x - q.nx * o1, y1, q.z - q.nz * o1]]), true), colour);
    strip('shell', 0, 0, 0.02, -0.14); strip('light', 0.02, -0.14, 0.02, -0.24, glow(loop[0].x, loop[0].z, 1)); if (!sloped) strip('pit', 0, -0.24, 0, -7);
    add('shell', wall(loop.map((q) => [[q.x + q.nx * 0.3, 0.012, q.z + q.nz * 0.3], [q.x, 0.012, q.z]]), true));
  }
  for (const b of courts) {
    const [x0, , z0] = b.min, [x1, y, z1] = b.max, c = [[x0, z1], [x1, z1], [x1, z0], [x0, z0]];
    lay([0, 1, 2, 0, 2, 3].flatMap((i) => [c[i][0], y, c[i][1]]), y < -3 ? FLOOR.pit : FLOOR.court);
    if (sloped) continue;
    if (b.rim?.length) add('pit', wall([...c, c[0]].map(([x, z]) => [[x, y, z], [x, -7, z]])));
    for (const [ax, az, bx, bz] of b.rim ?? []) { // its edges over a lower floor: pale on top, and a band of light on the side
      const t = ax === bx, across = t ? [0.09, 0] : [0, 0.09], p = [[ax - across[0], az - across[1]], [ax + across[0], az + across[1]], [bx + across[0], bz + across[1]], [bx - across[0], bz - across[1]]], q = [0, 1, 2, 0, 2, 3, 0, 2, 1, 0, 3, 2]; add('shell', q.flatMap((i) => [p[i][0], y + 0.015, p[i][1]]));
      for (const s of [1, -1]) { const o = 0.015 * s, w = [[ax + (t ? o : 0), az + (t ? 0 : o)], [bx + (t ? o : 0), bz + (t ? 0 : o)]].map(([x, z]) => [[x, y - 0.07, z], [x, y - 0.13, z]]), c = glow(ax, az, 0.85); add('light', wall(w), c); add('light', wall(w, true), c); }
    }
  }

  if (sloped) for (const { a, b, n, hi, lo, run, ends } of slopes(courts)) { // the same as slopes to run up: a pale line and a band of light along the top, and closed at the side where it can be seen
    const u = [Math.abs(n[1]), Math.abs(n[0])], at = (p, along, out, y) => [p[0] + u[0] * along + n[0] * out, y, p[1] + u[1] * along + n[1] * out], [w0, w1] = ends.map((e) => (e === 'wide' ? 1 : 0)), steep = run / (hi - lo);
    const face = (kind, q, way, colour) => { const [p, r, s] = q, e = r.map((v, i) => v - p[i]), f = s.map((v, i) => v - p[i]), out = (e[1] * f[2] - e[2] * f[1]) * way[0] + (e[2] * f[0] - e[0] * f[2]) * way[1] + (e[0] * f[1] - e[1] * f[0]) * way[2]; if (out < 0) q = q.toReversed(); add(kind, (q.length > 3 ? [0, 1, 2, 0, 2, 3] : [0, 1, 2]).flatMap((i) => q[i]), colour); };
    const y = hi === 0 ? hi - 0.24 : hi, o = hi === 0 ? 0.02 : 0, look = [n[0], 0.5, n[1]], [e0, e1] = [w0 * run, w1 * run];
    face('pit', [at(a, -w0 * o, o, y), at(b, w1 * o, o, y), at(b, e1, run, lo), at(a, -e0, run, lo)], look);
    if (run) ends.forEach((e, i) => { const p = [a, b][i], s = i ? 1 : -1; if (e === 'shut') face('pit', [at(p, 0, 0, hi), at(p, 0, run, lo), at(p, 0, 0, lo)], [u[0] * s, 0, u[1] * s]); });
    if (hi < 0) {
      const [t, d] = [0.07, 0.13], c = glow(a[0], a[1], 0.85); face('light', [at(a, 0, t * steep + 0.015, hi - t), at(b, 0, t * steep + 0.015, hi - t), at(b, 0, d * steep + 0.015, hi - d), at(a, 0, d * steep + 0.015, hi - d)], look, c);
      face('shell', [at(a, 0, 0, hi + 0.015), at(b, 0, 0, hi + 0.015), at(b, 0, -0.18, hi + 0.015), at(a, 0, -0.18, hi + 0.015)], [0, 1, 0]);
    }
  }

  // ---------- the hull: a lip, a dark seam with light in it, then long curves in and down to a point ----------
  const HULL = [[0, -0.9, 'shell'], [0.5, -1.05, 'shell'], [1.3, -1.8, 'shell'], [1.5, -2.9, 'shell'], [0.9, -3.9, 'dark'], [-0.4, -4.1, 'light'], [-0.5, -4.6, 'dark'], [0.6, -5, 'shell'], [0.2, -7, 'shell'], [-3, -11, 'shell'], [-9, -15, 'shell'], [-18, -18.5, 'dark'], [-19, -19.6, 'light'], [-19.4, -20.2, 'dark'], [-20, -21, 'shell'],
    [-34, -26, 'shell'], [-52, -30.5, 'dark'], [-53, -31.6, 'light'], [-53.5, -32.2, 'dark'], [-55, -33, 'shell'], [-80, -40, 'shell'], [-104, -49, 'dark'], [-105, -50.4, 'light'], [-105.4, -51, 'dark'], [-108, -53, 'shell'], [-122, -70, 'shell'], [-131, -98, 'shell'], [-136.6, -150, 'shell']];
  const ring = ([o]) => outline(0, 0, HALF_SIZE + o, HALF_SIZE + o, Math.max(CORNER + o * 0.75, 0.3 + (HALF_SIZE + o) * 0.6 * Math.min(1, -Math.min(o, 0) / 90)), ...(sloped ? [9, 4] : [16, 12])); // rounder and rounder on the way down
  for (let i = 1; i < HULL.length; i++) { const a = ring(HULL[i - 1]), b = ring(HULL[i]); add(HULL[i - 1][2], wall(a.map((p, k) => [[p.x, HULL[i - 1][1], p.z], [b[k].x, HULL[i][1], b[k].z]]))); }

  // the shoulders of the claws: they come out of the edge, curl over it and go down into the claw, with a light along the top
  const OVER = [[-0.6, -1.02], [0.8, -0.96], [2, -1.02], [3, -1.3], [3.7, -1.85], [4.05, -2.6], [4.1, -3.6]];
  for (const { x, z, nx, nz } of CLAWS) {
    const at = ([o, y], side) => [x + nx * o - nz * side, y, z + nz * o + nx * side], half = (i) => 1.55 + 0.2 * Math.min(i, 2);
    for (let i = 1; i < OVER.length; i++) {
      const [a, b] = [OVER[i - 1], OVER[i]], [h, k] = [half(i - 1), half(i)], low = ([o, y]) => [Math.min(o, 3.2), y - 1.6];
      const quad = (kind, ...q) => add(kind, [q[0], q[1], q[2], q[0], q[2], q[3]].flat());
      quad('shell', at(a, 0.16), at(a, h), at(b, k), at(b, 0.16)); quad('shell', at(a, -h), at(a, -0.16), at(b, -0.16), at(b, -k));
      const up = ([o, y]) => [o, y + 0.02]; quad('light', at(up(a), -0.16), at(up(a), 0.16), at(up(b), 0.16), at(up(b), -0.16));
      quad('shell', at(a, h), at(low(a), h), at(low(b), k), at(b, k)); quad('shell', at(b, -k), at(low(b), -k), at(low(a), -h), at(a, -h));
    }
  }

  // ---------- into the world ----------
  const geometry = (pos) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); return g; };
  const mapped = (g, per, up /* for walls */) => { const p = g.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = (p.getX(i) + (up ? p.getZ(i) : 0)) / per; uv[i * 2 + 1] = (up ? p.getY(i) : p.getZ(i)) / per; } g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g; };
  const put = (g, m) => { const x = new THREE.Mesh(g, m); world.add(x); return x; };
  // In nine squares of the map, so that those out of view are not drawn. `more`: other values that belong to the points, { name: [list, how many for each] }
  const squares = (pos, m, more = {}, done = (g) => g) => {
    const part = new Map(); for (let i = 0; i < pos.length; i += 9) { const k = [0, 2].map((a) => Math.max(-1, Math.min(1, Math.round((pos[i + a] + pos[i + 3 + a] + pos[i + 6 + a]) / 3 / 75)))).join(' '); if (!part.has(k)) part.set(k, []); part.get(k).push(i); }
    for (const list of part.values()) { const take = (l, n) => { const x = new Float32Array(list.length * 3 * n); list.forEach((i, j) => { for (let c = 0; c < 3 * n; c++) x[j * 3 * n + c] = l[i / 3 * n + c]; }); return new THREE.BufferAttribute(x, n); }, g = new THREE.BufferGeometry(); g.setAttribute('position', take(pos, 3)); for (const [k, [l, n]] of Object.entries(more)) g.setAttribute(k, take(l, n)); g.computeVertexNormals(); put(done(g), m); }
  };
  squares(out.shell, shiny(new THREE.MeshLambertMaterial({ color: T.shell }), T)); squares(out.dark, new THREE.MeshLambertMaterial({ color: T.dark }));
  squares(out.light, new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color().setScalar(0.85) }), { color: [tint.light, 3] });
  squares(out.walk, walkway(art, T), { inside: [inside, 1] }, (g) => mapped(g, 6));
  const ground = mapped(geometry(out.floor), 6); ground.computeVertexNormals(); ground.setAttribute('color', new THREE.Float32BufferAttribute(tint.floor, 3)); ground.setAttribute('inside', new THREE.Float32BufferAttribute(new Float32Array(out.floor.length / 3).fill(-9), 1)); put(ground, walkway(art, T, true)); // -9: no margin and no seams
  const lining = mapped(geometry(out.pit), 6, true); lining.computeVertexNormals(); put(lining, new THREE.MeshLambertMaterial({ color: T.lining, map: art, emissive: T.lit, emissiveMap: art, emissiveIntensity: 0.26 }));

  // ---------- the models ----------
  const plain = new THREE.Group(); world.add(plain);
  const blocks = boxes.filter((b) => b.part === 'piece' || b.part === 'cover');
  const stand = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: T.shell }), blocks.length); stand.frustumCulled = false;
  blocks.forEach((b, i) => { const s = b.max.map((v, k) => v - b.min[k]); stand.setMatrixAt(i, new THREE.Matrix4().makeScale(...s).setPosition(...b.min.map((v, k) => v + s[k] / 2))); }); plain.add(stand);
  const cover = blocks.filter((b) => b.part === 'cover').flatMap(pods), fins = CLAWS.map(({ x, z, nx, nz }) => placed({ at: [x - nx * 4.2, -28.6, z - nz * 4.2], size: [16, 26.6, 3.4], turn: Math.atan2(-nz, nx) })), names = [...new Set(PIECES.map((p) => p.piece)), 'low', 'tall', 'fin'];
  Promise.all(names.map((n) => fetchModel(`v2-${n}-b`))).then((all) => {
    if (!world.parent) return; // the level has changed meanwhile
    const file = Object.fromEntries(names.map((n, i) => { const m = {}; all[i].scene.traverse((x) => { if (x.isMesh) m[x.name] = x; }); return [n, m]; }));
    const skin = (n, k, colour) => shiny(new THREE.MeshLambertMaterial({ map: file[n][k].material.map, color: new THREE.Color(...T.skin), emissiveMap: file[n][k].material.emissiveMap, emissive: colour, emissiveIntensity: 0.95 }), T); // near and far each have a picture of their own
    for (const p of PIECES) {
      const lod = new THREE.LOD(), glows = new THREE.Color(...light(p.at[0], p.at[2])).lerp(new THREE.Color(0xffffff), 0.25);
      for (const [k, from] of [['near', 0], ['far', FAR[p.piece] ?? FAR_ELSE]]) lod.addLevel(new THREE.Mesh(file[p.piece][k].geometry, skin(p.piece, k, glows)), from, 0.05);
      lod.matrixAutoUpdate = false; lod.matrix.copy(placed(p)); world.add(lod);
    }
    const many = (n, list) => { // in groups of those that stand near one another, each drawn coarser from afar, and not at all when out of view
      const m = { near: skin(n, 'near', new THREE.Color(T.cover)), far: skin(n, 'far', new THREE.Color(T.cover)) };
      for (const [at, g] of groups(list, 30)) {
        const lod = new THREE.LOD(); lod.position.copy(at); [['near', 0], ['far', n === 'fin' ? 70 : 44]].forEach(([k, from]) => { const x = new THREE.InstancedMesh(file[n][k].geometry, m[k], g.length); g.forEach((q, i) => x.setMatrixAt(i, q)); x.computeBoundingSphere(); lod.addLevel(x, from, 0.05); }); world.add(lod);
      }
    };
    many('low', cover.filter((c) => c.piece === 'low').map((c) => c.m)); many('tall', cover.filter((c) => c.piece === 'tall').map((c) => c.m)); many('fin', fins);
    stand.dispose(); stand.geometry.dispose(); stand.material.dispose(); world.remove(plain);
    if (ready) names.flatMap((n) => ['near', 'far'].flatMap((k) => [file[n][k].material.map, file[n][k].material.emissiveMap])).forEach((t, i) => setTimeout(() => world.parent && ready(t), 40 * i)); // sent to the graphics card now, one at a time, and not when a piece first comes into view: that was a jerk in the middle of a fight
  }).catch((e) => console.warn('Vantage V2 stays in plain blocks', e));
}

// A shell that shines in another colour where it turns away from whoever looks at it, like the wing case of a beetle.
function shiny(m, { sheen }) {
  if (sheen === undefined) return m;
  m.onBeforeCompile = (s) => {
    s.uniforms.sheen = { value: new THREE.Color(sheen) };
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 sheen;').replace('#include <opaque_fragment>', 'outgoingLight += sheen * diffuseColor.b * pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 2.5);\n#include <opaque_fragment>');
  };
  m.customProgramCacheKey = () => 'swoop-sheen';
  return m;
}

// The top of the decks: a darker walk with a pale margin that follows the edge, and thin seams that run along it further in.
function walkway(art, T, tinted) {
  const m = new THREE.MeshLambertMaterial({ color: 0xffffff, map: art, vertexColors: !!tinted }); // tinted: the floor, which takes on a colour in some places
  m.onBeforeCompile = (s) => {
    s.uniforms.pearl = { value: new THREE.Color(T.shell) }; s.uniforms.walk = { value: new THREE.Color(T.walk) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float inside; varying float vIn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvIn = -inside;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vIn; uniform vec3 pearl, walk;').replace('#include <map_fragment>', `
      vec3 grain = texture2D(map, vMapUv).rgb; float g = dot(grain, vec3(0.3333)), w = fwidth(vIn) + 0.004;
      float on = smoothstep(1.25 - w, 1.25 + w, vIn);
      diffuseColor.rgb = mix(pearl, walk * (0.72 + 0.75 * g), on);
      float seam = 1.0 - smoothstep(0.04, 0.04 + w, abs(vIn - 1.25)); seam = max(seam, 0.6 * (1.0 - smoothstep(0.03, 0.03 + w, abs(mod(vIn - 1.25, 3.2) - 1.6))) * on);
      diffuseColor.rgb *= 1.0 - 0.75 * seam;`);
  };
  m.customProgramCacheKey = () => 'swoop-walk';
  return m;
}

// Where a piece of the plan stands, as a matrix for a model that is 1 by 1 by 1. A span leans along its length by its slope.
function placed({ at, size, turn, slope = 0, mirror = [1, 1] }) {
  const lean = new THREE.Matrix4().set(1, 0, 0, 0, 0, 1, slope, 0, 0, 0, 1, 0, 0, 0, 0, 1);
  return new THREE.Matrix4().makeTranslation(...at).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(lean).multiply(new THREE.Matrix4().makeScale(size[0] * mirror[0], size[1], size[2] * mirror[1]));
}
// A piece of cover as one model, or as several in a row when it is long and thin.
function pods({ min, max }) {
  const [w, h, d] = max.map((v, i) => v - min[i]), along = w > d, long = Math.max(w, d), thin = Math.min(w, d), piece = h < 1.8 ? 'low' : 'tall', n = Math.max(1, Math.round(long / (Math.max(thin, 1.1) * 2.1)));
  return Array.from({ length: n }, (_, i) => { const s = (i + 0.5) / n * long; return { piece, m: placed({ at: along ? [min[0] + s, min[1], (min[2] + max[2]) / 2] : [(min[0] + max[0]) / 2, min[1], min[2] + s], size: [thin, h, long / n + (n > 1 ? 0.06 : 0)], turn: along ? Math.PI / 2 : 0 }) }; });
}
// Splits a list of places into groups of those in the same square of the map: [[its middle, the places from there]].
function groups(list, wide) {
  const g = new Map();
  for (const m of list) { VEC.setFromMatrixPosition(m); const at = new THREE.Vector3(Math.round(VEC.x / wide) * wide, 0, Math.round(VEC.z / wide) * wide), k = `${at.x} ${at.z}`; if (!g.has(k)) g.set(k, [at, []]); g.get(k)[1].push(m.clone().premultiply(new THREE.Matrix4().makeTranslation(-at.x, 0, -at.z))); }
  return [...g.values()];
}
