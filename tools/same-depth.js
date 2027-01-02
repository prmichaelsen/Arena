// @scry.entry
// id: code.arena-same-depth-search~ab2e12c9
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:z-fighting", "z-fighting", "topic:rendering", "rendering"]
// summary: >
//   Finds every place where two drawn surfaces of an ArenaCraft level lie in one plane and cover each other, so that they flicker, and says where, how big
//   and between which pieces. Leaves out what nobody can see and what looks the same. `node tools/same-depth.js <level>` lists them. Also: same-depth.js,
//   find(), coplanar faces, overlapping triangles, z-fighting audit, z flashing.
// rationale: >
//   Flicker is easy to miss by eye: 13 levels have a million triangles, and it shows only from some places.
// applies: >
//   auditing a level for flicker, somebody reports flashing surfaces, reading what test-same-depth.js found
// seeded_questions:
//   - "How do I find flickering surfaces on a level?"
//   - "coplanar overlap scan arena"
//   - "z-fighting tool"
// @scry.entry.end
// Finds places where two drawn surfaces lie in the same plane and cover each other: the graphics card cannot tell which is in front, and the
// picture flickers between them. `find(soups)` takes triangles as they are drawn and gives the places. test-same-depth.js runs it on every level.
// A soup: { name, pos: Float32Array with 9 numbers a triangle, in the world's metres, both: seen from both sides, flat: writes no depth (glass,
//   glow), lift: its polygonOffset, look(t, p): what they are made of and the numbers that colour
//   them there; where two surfaces have the same, nobody can tell them apart }.
export const NEAR = 0.005; // metres between two surfaces that still flicker: from 60 m away the depth in the picture is no finer
const CELL = 4, ALIKE = Math.cos(1.2 * Math.PI / 180), LEVEL = Math.cos(0.1 * Math.PI / 180), CROSSING = 0.1; // two that lean a little to each other cross in a line, and only close beside it do they flicker

const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// The part of polygon `poly` ([x, y, z] corners) on the side of a plane where f(p) >= 0; f is linear.
function cut(poly, f) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = f(a), fb = f(b);
    if (fa >= 0) out.push(a);
    if (fa >= 0 !== fb >= 0) { const k = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]); }
  }
  return out;
}
const areaOf = (poly, n) => { let s = 0; for (let i = 2; i < poly.length; i++) s += dot(n, cross(poly[i - 1].map((v, k) => v - poly[0][k]), poly[i].map((v, k) => v - poly[0][k]))); return Math.abs(s) / 2; };
const same = (p, q) => p.every((a) => q.some((b) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2]));
const middle = (poly) => [0, 1, 2].map((k) => poly.reduce((s, p) => s + p[k], 0) / poly.length);

// Every triangle big enough to matter, with its plane, sorted into cubes of CELL metres.
export function lay(soups, least = 1e-4) {
  const tris = [], cells = new Map();
  soups.forEach((s, m) => {
    for (let t = 0; t < s.pos.length / 9; t++) {
      const q = s.pos.subarray(t * 9, t * 9 + 9), a = [q[0], q[1], q[2]], b = [q[3], q[4], q[5]], c = [q[6], q[7], q[8]];
      const n = cross([b[0] - a[0], b[1] - a[1], b[2] - a[2]], [c[0] - a[0], c[1] - a[1], c[2] - a[2]]), l = Math.hypot(...n); if (!(l / 2 > least)) continue;
      const i = tris.length, lo = [0, 1, 2].map((k) => Math.min(a[k], b[k], c[k])), hi = [0, 1, 2].map((k) => Math.max(a[k], b[k], c[k])); n[0] /= l; n[1] /= l; n[2] /= l;
      tris.push({ m, t, p: [a, b, c], n, d: dot(n, a), lo, hi, area: l / 2 });
      const r = CELL * 0.5 * (Math.abs(n[0]) + Math.abs(n[1]) + Math.abs(n[2])) + 0.05, d = dot(n, a);
      for (let x = Math.floor((lo[0] - 0.02) / CELL); x <= Math.floor((hi[0] + 0.02) / CELL); x++) for (let y = Math.floor((lo[1] - 0.02) / CELL); y <= Math.floor((hi[1] + 0.02) / CELL); y++) for (let z = Math.floor((lo[2] - 0.02) / CELL); z <= Math.floor((hi[2] + 0.02) / CELL); z++) {
        if (Math.abs(n[0] * (x + 0.5) * CELL + n[1] * (y + 0.5) * CELL + n[2] * (z + 0.5) * CELL - d) > r) continue;
        const k = ((x + 512) * 1024 + y + 512) * 1024 + z + 512, had = cells.get(k); if (had) had.push(i); else cells.set(k, [i]);
      }
    }
  });
  return { tris, cells };
}

// Whether somebody can stand or fly where they see a place: a way out of it that is free for `room` metres, or ends at the front of something.
function seen({ tris, cells }, soups, at, n, room = 1.2) {
  let free = 0; const u = Math.abs(n[1]) < 0.9 ? cross(n, [0, 1, 0]) : cross(n, [1, 0, 0]), w = cross(n, u), from = at.map((v, k) => v + n[k] * 0.012);
  for (let i = 0; i < 40; i++) {
    const a = i * 2.39996, s = 0.95 * Math.sqrt((i + 0.5) / 40), c = Math.sqrt(1 - s * s), d = [0, 1, 2].map((k) => n[k] * c + (u[k] * Math.cos(a) + w[k] * Math.sin(a)) * s);
    const len = Math.hypot(...d); for (let k = 0; k < 3; k++) d[k] /= len;
    let hit = 90, back = false; const done = new Set();
    for (let g = 0; g <= hit + 1; g += 1) {
      const k = ((Math.floor((from[0] + d[0] * g) / CELL) + 512) * 1024 + Math.floor((from[1] + d[1] * g) / CELL) + 512) * 1024 + Math.floor((from[2] + d[2] * g) / CELL) + 512; if (done.has(k)) continue; done.add(k);
      for (const j of cells.get(k) ?? []) {
        const t = tris[j]; if (soups[t.m].flat) continue; const q = dot(t.n, d); if (Math.abs(q) < 1e-6) continue;
        const e = (t.d - dot(t.n, from)) / q; if (e < 0 || e >= hit) continue;
        const p = [from[0] + d[0] * e, from[1] + d[1] * e, from[2] + d[2] * e]; let inside = true;
        for (let h = 0; h < 3 && inside; h++) { const A = t.p[h], B = t.p[(h + 1) % 3]; inside = dot(cross([B[0] - A[0], B[1] - A[1], B[2] - A[2]], [p[0] - A[0], p[1] - A[1], p[2] - A[2]]), t.n) >= -1e-7; }
        if (inside) { hit = e; back = q > 0 && !soups[t.m].both; }
      }
    }
    if (!back && hit >= room) free++;
  }
  return free / 40;
}

// Gives [{ a, b (names), at, n, area, gap, seen, count }], the largest first. `least`: square metres that count; `hidden(p, n)`: nobody gets to see the surface there that looks the way n.
export function find(soups, { near: wide = NEAR, least = 0.01, all = false, hidden = () => false } = {}) {
  const laid = lay(soups), { tris, cells } = laid, spots = new Map(), done = new Set();
  for (const list of cells.values()) {
    // in the same cube, by direction, so that few pairs are looked at
    const ways = new Map();
    for (const i of list) { const n = tris[i].n, k = `${Math.round(n[0] * 8)} ${Math.round(n[1] * 8)} ${Math.round(n[2] * 8)}`; if (ways.has(k)) ways.get(k).push(i); else ways.set(k, [i]); }
    const pair = (i, j) => {
      if (i === j) return; if (i > j) [i, j] = [j, i];
      const A = tris[i], B = tris[j], sa = soups[A.m], sb = soups[B.m]; if ((sa.flat && sb.flat) || (sa.lift ?? 0) !== (sb.lift ?? 0)) return;
      const along = dot(A.n, B.n); if (Math.abs(along) < ALIKE || (along < 0 && !sa.both && !sb.both)) return;
      for (let k = 0; k < 3; k++) if (A.lo[k] > B.hi[k] + wide || B.lo[k] > A.hi[k] + wide) return;
      const key = i * 4194304 + j; if (done.has(key)) return;
      const near = Math.abs(along) > LEVEL ? wide : wide * CROSSING; if (same(A.p, B.p) || (A.m === B.m && near < wide)) return; // the very same triangle twice: the one drawn last always wins. Round things of one piece cross themselves
      if (!B.p.some((p) => dot(A.n, p) - A.d < near) || !B.p.some((p) => dot(A.n, p) - A.d > -near)) return;
      done.add(key);
      let poly = B.p; for (let h = 0; h < 3 && poly.length > 2; h++) { const P = A.p[h], Q = A.p[(h + 1) % 3], e = cross(A.n, [Q[0] - P[0], Q[1] - P[1], Q[2] - P[2]]); poly = cut(poly, (p) => dot(e, [p[0] - P[0], p[1] - P[1], p[2] - P[2]])); }
      if (poly.length > 2) poly = cut(poly, (p) => near - (dot(A.n, p) - A.d)); if (poly.length > 2) poly = cut(poly, (p) => near + dot(A.n, p) - A.d);
      if (poly.length < 3) return; const area = areaOf(poly, A.n); if (area < 2e-4) return;
      const at = middle(poly); if (!all && sa.look && sb.look) { const x = sa.look(A.t, at), y = sb.look(B.t, at); if (x[0] === y[0] && x.length === y.length && x.every((v, k) => !k || Math.abs(v - y[k]) < 0.02)) return; }
      const gap = Math.max(...poly.map((p) => Math.abs(dot(A.n, p) - A.d)));
      const [s, t] = sa.name < sb.name ? [sa.name, sb.name] : [sb.name, sa.name], flat = A.n.map((v) => Math.round(v * 16)).join(' '), k = `${s}|${t}|${flat}|${Math.round(dot(A.n, at) * 20)}`;
      let of = spots.get(k); if (!of) spots.set(k, of = []); of.push({ a: s, b: t, at, n: A.n, area, gap, lo: [0, 1, 2].map((q) => Math.min(...poly.map((p) => p[q]))), hi: [0, 1, 2].map((q) => Math.max(...poly.map((p) => p[q]))) });
    };
    for (const [k, mine] of ways) {
      const [x, y, z] = k.split(' ').map(Number);
      for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) for (const sign of [1, -1]) {
        const o = `${sign * (x + a) + 0} ${sign * (y + b) + 0} ${sign * (z + c) + 0}`, other = ways.get(o); if (!other || o < k) continue;
        for (const i of mine) for (const j of other) pair(i, j);
      }
    }
  }
  // touching pieces of one overlap become one place
  const places = [];
  for (const of of spots.values()) {
    const left = new Set(of);
    for (const first of left) {
      left.delete(first); const group = [first], box = { lo: [...first.lo], hi: [...first.hi] };
      for (let grown = true; grown;) { grown = false; for (const o of left) if ([0, 1, 2].every((k) => o.lo[k] <= box.hi[k] + 0.3 && o.hi[k] >= box.lo[k] - 0.3)) { left.delete(o); group.push(o); for (let k = 0; k < 3; k++) { box.lo[k] = Math.min(box.lo[k], o.lo[k]); box.hi[k] = Math.max(box.hi[k], o.hi[k]); } grown = true; } }
      const area = group.reduce((s, g) => s + g.area, 0); if (area < least) continue;
      group.sort((p, q) => q.area - p.area); let eye = null, open = 0; const both = soups.find((s) => s.name === first.a).both || soups.find((s) => s.name === first.b).both;
      for (const g of group.slice(0, 8)) { if (hidden(g.at, g.n)) continue; const k = Math.max(seen(laid, soups, g.at, g.n), both ? seen(laid, soups, g.at, g.n.map((v) => -v)) : 0); if (k > open) { open = k; eye = g; } if (open > 0.3) break; }
      if (!eye && !all) continue;
      places.push({ a: first.a, b: first.b, at: (eye ?? group[0]).at, n: first.n, area, gap: Math.max(...group.map((g) => g.gap)), open, count: group.length, ...box });
    }
  }
  return places.sort((p, q) => q.area - p.area);
}

// ---------- by hand: node tools/same-depth.js <level> [metres between them that still count] ----------
if (process.argv[1]?.endsWith('tools/same-depth.js')) {
  const { world, soups, buried } = await import('./drawn-level.js'), { allLevels } = await import('../public/shared.js'), { default: level } = await import('../level.js');
  for (const l of allLevels(level)) if (!process.argv[2] || process.argv[2] === l.id) {
    const places = find(soups(await world(l)), { hidden: buried, near: +(process.argv[3] ?? NEAR) }); console.log(`${l.name}: ${places.length}`);
    for (const p of places) console.log(`  ${p.area.toFixed(2)} m2 at X ${p.at[0].toFixed(1)}, height ${p.at[1].toFixed(2)}, Z ${p.at[2].toFixed(1)}, ${(p.gap * 1000).toFixed(1)} mm apart: ${p.a} and ${p.b}`);
  }
}
