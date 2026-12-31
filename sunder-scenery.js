// Sunder's landmarks and ground colours: a different great shape over each area, so a player
// can tell where they are from far off. Only the picture: nothing here stops a move or a shot,
// so everything is high overhead, outside the walkable ground, flat on it, or under a deck.
// Each entry is { c: colour, kind: how shapes.js draws it, pts: a flat convex face }.
// How far each area of level-sunder.js is moved from the coordinates it is written in, [east, south].
// To pull an area closer or push it away, change its line: its walkways' ends move with it by hand.
export const AT = { open: [0, 0], dam: [40, 0], damS: [40, -12], gate: [40, 22], shelf: [34, 24], spire: [-8, 24], raft: [0, 6],
  ridgeW: [14, 20], ridgeE: [6, 4], yard: [30, -24], zig: [-36, -6], arch: [-42, 10] };

export function scenery(lift, gravity) {
  const out = [];
  let o = AT.open;
  const at = (k) => { o = AT[k]; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const mid = (ps) => [0, 1, 2].map((i) => ps.reduce((s, p) => s + p[i], 0) / ps.length);
  // a face that looks away from `from`
  const face = (c, kind, pts, from) => {
    const u = sub(pts[1], pts[0]), v = sub(pts[2], pts[0]), d = sub(mid(pts), from);
    const n = (u[1] * v[2] - u[2] * v[1]) * d[0] + (u[2] * v[0] - u[0] * v[2]) * d[1] + (u[0] * v[1] - u[1] * v[0]) * d[2];
    out.push({ c, kind, pts: (n < 0 ? [...pts].reverse() : pts).map(([x, y, z]) => [x + o[0], y, z + o[1]].map((v) => Math.round(v * 100) / 100)) });
  };
  // a solid between two four-cornered ends
  const block = (c, kind, a, b) => {
    const o = mid([...a, ...b]);
    face(c, kind, a, o); face(c, kind, b, o);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; face(c, kind, [a[i], a[j], b[j], b[i]], o); }
  };
  const rect = (x, y, z, w, d) => [[x - w / 2, y, z - d / 2], [x + w / 2, y, z - d / 2], [x + w / 2, y, z + d / 2], [x - w / 2, y, z + d / 2]];
  const spike = (c, kind, base, tip) => { const o = mid([...base, tip]); face(c, kind, base, o); base.forEach((p, i) => face(c, kind, [p, base[(i + 1) % base.length], tip], o)); };
  const gem = (c, kind, x, y, z, w, up, down) => { const r = [[x - w, y, z], [x, y, z - w], [x + w, y, z], [x, y, z + w]]; for (const tip of [[x, y + up, z], [x, y - down, z]]) r.forEach((p, i) => face(c, kind, [p, r[(i + 1) % 4], tip], [x, y, z])); };
  // a thick ring round (x,y,z): `flat` lies level, else it stands facing south
  const ring = (c, kind, [x, y, z], r, wide, deep, flat, sides = 24, from = 0, to = 1) => {
    const n = Math.max(1, Math.round(sides * (to - from)));
    for (let i = 0; i < n; i++) {
      const [a, b] = [i, i + 1].map((k) => (from + (to - from) * k / n) * Math.PI * 2);
      const end = (t) => [[r, 0], [r + wide, 0], [r + wide, deep], [r, deep]].map(([q, h]) => flat ? [x + Math.cos(t) * q, y + h, z + Math.sin(t) * q] : [x + Math.cos(t) * q, y + Math.sin(t) * q, z + h - deep / 2]);
      block(c, kind, end(a), end(b));
    }
  };
  const DAM = 0xff5a3c, SHELF = 0x9fb4e8, SPIRE = 0x9b6bff, RIDGE = 0x00a8bb, RAFT = 0x00e5ff, YARD = 0x7cff4f, ZIG = 0xffc23f, ARCH = 0xff2bd6;

  // ---------- Dam: three fins of unequal height on the wall, and drain lights down its face ----------
  at('dam');
  for (const [z, top, lean] of [[-70, 58, -5], [-44, 46, -3], [22, 38, 4]]) {
    block(DAM, 'wall', rect(-157, 26, z, 5, 9), rect(-157, top, z + lean, 2, 2.4));
    spike(DAM, 'lit', rect(-157, top, z + lean, 2, 2.4), [-157, top + 7, z + lean * 1.4]);
  }
  for (const z of [-75, -45, -15, 15, 45]) face(DAM, 'lit', [[-153.95, 15.5, z - 0.35], [-153.95, 24.5, z - 0.35], [-153.95, 24.5, z + 0.35], [-153.95, 15.5, z + 0.35]], [-160, 20, z]);

  // ---------- Shelf: a great standing ring behind the top terrace ----------
  at('shelf');
  ring(SHELF, 'wall', [-83, 26, -116], 13, 3, 2.5, false, 32);
  ring(SHELF, 'lit', [-83, 26, -116], 12.4, 0.35, 2.8, false, 32);
  for (const x of [-96, -70]) block(SHELF, 'wall', rect(x, -6, -116, 3, 3), rect(x + (x < -83 ? 1 : -1), 17, -116, 2, 2));

  // ---------- Spire: a needle with two halos ----------
  at('spire');
  spike(SPIRE, 'lit', rect(32, 33, -98, 1.6, 1.6), [32, 78, -98]);
  spike(SPIRE, 'wall', rect(32, 33, -98, 1.6, 1.6), [32, 27.5, -98]);
  ring(SPIRE, 'lit', [32, 38, -98], 9, 0.8, 0.5, true, 32);
  ring(SPIRE, 'lit', [32, 50, -98], 5, 0.6, 0.4, true, 24);

  // ---------- Ridge: broken rock hanging over it ----------
  for (const [x, y, z, w, up, down] of [[-76, 24, -44, 3, 3, 7], [-64, 30, -34, 4.5, 4, 10], [-50, 22, -26, 2, 2, 5], [-12, 27, 6, 4, 5, 9], [0, 21, 17, 2.2, 2, 5], [15, 31, 26, 3.5, 3, 8], [27, 23, 33, 1.8, 2, 4]]) {
    at(x < -40 ? 'ridgeW' : 'ridgeE');
    gem(RIDGE, 'wall', x, y, z, w, up, down);
    gem(RIDGE, 'lit', x, y + up + 1.2, z, w * 0.18, 0.8, 0.8);
  }

  // ---------- Raft: a keel under it and a beam of light above ----------
  at('raft');
  spike(RAFT, 'wall', rect(-10, 10.9, -35, 7, 7), [-10, 6.5, -35]);
  block(RAFT, 'lit', rect(-10, 24, -35, 0.5, 0.5), rect(-10, 140, -35, 0.5, 0.5));
  gem(RAFT, 'lit', -10, 22, -35, 1.6, 2.4, 2.4);

  // ---------- Yard: a load hanging from the crane ----------
  at('yard');
  block(YARD, 'dark', rect(-62, 26, 57.5, 0.2, 0.2), rect(-62, 30, 57.5, 0.2, 0.2));
  block(YARD, 'wall', rect(-62, 22.5, 57.5, 6, 3), rect(-62, 26, 57.5, 6, 3));
  for (const y of [23, 25.3]) block(YARD, 'lit', rect(-62, y, 57.5, 6.2, 3.2), rect(-62, y + 0.2, 57.5, 6.2, 3.2));
  gem(YARD, 'lit', -88.5, 34, 57.5, 1.8, 2.6, 2.6);

  // ---------- Ziggurat: a golden stone floating over the shrine ----------
  at('zig');
  gem(ZIG, 'wall', 122, 38, 58, 5, 9, 9);
  ring(ZIG, 'lit', [122, 38, 58], 7.5, 0.5, 0.4, true, 32);
  ring(ZIG, 'lit', [122, 38, 58], 9.5, 0.5, 0.4, false, 32);

  // ---------- Aqueduct: the arches under it, and a broken crown round the Stump ----------
  at('arch');
  for (const [za, zb] of [[-52, -36], [-32, -12], [-8, 4]]) {
    const n = 12, at = (i) => { const t = Math.PI * i / n; return [za + (zb - za) * (1 - Math.cos(t)) / 2, 5 + 5 * Math.sin(t)]; };
    for (const x of [131.4, 134.6]) for (let i = 0; i < n; i++) {
      const [z0, y0] = at(i), [z1, y1] = at(i + 1), end = (z, y) => [[x - 0.4, y, z], [x + 0.4, y, z], [x + 0.4, y + 0.7, z], [x - 0.4, y + 0.7, z]];
      block(ARCH, 'wall', end(z0, y0), end(z1, y1));
      face(ARCH, 'lit', [[x + (x > 133 ? 0.42 : -0.42), y0, z0], [x + (x > 133 ? 0.42 : -0.42), y1, z1], [x + (x > 133 ? 0.42 : -0.42), y1 + 0.18, z1], [x + (x > 133 ? 0.42 : -0.42), y0 + 0.18, z0]], [133, y0, z0]);
    }
  }
  for (const [x, z, top, ox, oz] of [[175, -32, 38, 3, -2], [176, -21, 33, 4, 0], [175, -10, 29, 2, 2], [159, -38, 34, 0, -3]]) {
    block(ARCH, 'wall', rect(x, 6, z, 2.4, 2.4), rect(x + ox, top, z + oz, 1.2, 1.2));
    spike(ARCH, 'lit', rect(x + ox, top, z + oz, 1.2, 1.2), [x + ox * 1.5, top + 5, z + oz * 1.5]);
  }

  // the grav lift in the middle: pink rings up the first part of its throw, toward the pink tower
  at('open');
  for (const [t, r] of [[0.12, 3.6], [0.24, 3.2], [0.36, 2.8], [0.48, 2.4]]) {
    const [x, y, z] = [0, 1, 2].map((i) => lift.p[i] + lift.v[i] * t - (i === 1 ? gravity * t * t / 2 : 0));
    for (let i = 0; i < 20; i++) {
      const [a, b] = [i, i + 1].map((k) => k / 20 * Math.PI * 2);
      const end = (u) => [[r, 0], [r + 0.3, 0], [r + 0.3, 0.3], [r, 0.3]].map(([q, h]) => [x + h, y + Math.sin(u) * q, z + Math.cos(u) * q]);
      block(ARCH, 'lit', end(a), end(b));
    }
  }

  // ---------- the ground: each area tinted, with its own sign ----------
  const flat = (c, kind, pts) => face(c, kind, pts, [mid(pts)[0], -9, mid(pts)[2]]);
  const patch = (c, x0, x1, z0, z1) => {
    flat(c, 'paint', [[x0, 0.012, z0], [x1, 0.012, z0], [x1, 0.012, z1], [x0, 0.012, z1]]);
    for (const [a, b, d, e] of [[x0, x1, z0, z0 + 0.5], [x0, x1, z1 - 0.5, z1], [x0, x0 + 0.5, z0, z1], [x1 - 0.5, x1, z0, z1]]) flat(c, 'lit', [[a, 0.03, d], [b, 0.03, d], [b, 0.03, e], [a, 0.03, e]]);
  };
  // a sign of `sides` corners, lying on the ground
  const sign = (c, x, z, r, sides, turn = 0) => {
    for (const [q, wide] of [[r, 0.7], [r * 0.6, 0.35]]) for (let i = 0; i < sides; i++) {
      const [a, b] = [i, i + 1].map((k) => turn + k * Math.PI * 2 / sides);
      flat(c, 'lit', [[q, a], [q + wide, a], [q + wide, b], [q, b]].map(([s, t]) => [x + Math.cos(t) * s, 0.04, z + Math.sin(t) * s]));
    }
  };
  at('dam');
  patch(DAM, -153, -124, -70, 54); sign(DAM, -138, -15, 9, 3);
  at('shelf');
  patch(SHELF, -122, -44, -66, -52); sign(SHELF, -70, -59, 5, 24);
  at('spire');
  patch(SPIRE, -2, 66, -134, -76); sign(SPIRE, 12, -88, 9, 5, -Math.PI / 2);
  at('yard');
  patch(YARD, -108, -44, 30, 110); sign(YARD, -82, 72, 13, 4, Math.PI / 4);
  at('zig');
  patch(ZIG, 72, 154, 22, 96); sign(ZIG, 138, 88, 8, 4);
  at('arch');
  patch(ARCH, 112, 172, -56, 14); sign(ARCH, 150, 2, 9, 8);
  at('raft');
  sign(RAFT, -10, -35, 12, 6);
  at('ridgeW');
  sign(RIDGE, -28, -8, 6, 3, Math.PI);
  return out;
}
