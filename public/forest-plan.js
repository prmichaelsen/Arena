// @scry.entry
// id: code.arena-forest-plan~95a5aa22
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:forest", "forest", "topic:treetops", "treetops", "topic:leaves", "leaves"]
// summary: >
//   Where the trunks, boughs, leaves and creepers of ArenaCraft's Mirewood and of its tree walkways are, from a fixed seed and without three.js, so that the
//   page that draws them and the rules that let people land on them (leaf-landing.js) have the same ones. Also says where leaves may not hang, so that
//   people on a walkway and on the ground can see each other. Also: forest-plan.js, plan(), greatTrees, greatTops, leafBunches, leafless, spray, crown,
//   bough, bunch of leaves, treetop, forest.js, walks.js.
// rationale: >
//   The leaves were placed in the drawing code, which the server cannot run. Every draw of chance is in its old order, so the forest looks as it did.
// applies: >
//   changing Mirewood's trees, boughs or leaves, asking where a bunch of leaves hangs, leaves hiding a walkway, adding trees people can land on
// seeded_questions:
//   - "Where does Mirewood place its leaf bunches?"
//   - "How does the server know where the leaves are?"
//   - "Why are there no leaves beside a tree walkway?"
//   - "forest-plan.js leafBunches leafless"
// @scry.entry.end
// Everything here calls put(name, at, turn, size, tint) for each piece: what the names are is in forest.js and walks.js. tone(h, s, l) makes a tint.
import { dice, rnd, some } from './chance.js';
import { topLeaves } from './treetops.js';

// Where leaves may not hang: (x, y, z, wide) says whether something `wide` metres across would hide a walkway, a platform or a throw. Treetops
// (`crown`) stay away from the whole strip, whatever their height, so that there is a clear view between it and the ground. The leaves on top of a trunk (treetops.js) are the exception.
export function leafless(walks, pads) {
  if (!walks) return () => false;
  const spots = []; // along every throw
  for (const p of pads) if (p.shelf) for (let t = 0; t < 2.2; t += 0.15) { const y = p.p[1] + p.v[1] * t - 8 * t * t; if (t > 1 && y < p.p[1] + 4) break; spots.push([p.p[0] + p.v[0] * t, y, p.p[2] + p.v[2] * t]); }
  return (x, y, z, wide, crown) => {
    const m = crown ? 4 + wide * 0.5 : 0.8 + wide * 0.5;
    return walks.floors.some((f) => x > f.x0 - m && x < f.x1 + m && z > f.z0 - m && z < f.z1 + m && (crown || (y > f.y - 1.2 - m && y < f.y + 2.4 + m))) || spots.some(([a, b, c]) => Math.hypot(x - a, z - c) < m + 0.5 && (crown || Math.abs(y - b - 1) < m + 1.5));
  };
}

// The forest: its trees, logs and stones and what grows on them. tops() adds the leaves over every trunk, and is called last, when the undergrowth is sown.
export function plan(S, wood, plantAt, tone) {
  dice(4711);
  const high = (x, z) => S.ground.height(x, z), E = wood.edge, foliage = () => tone(some(0.17, 0.33), some(0.12, 0.45), some(0.55, 0.85));
  const open = leafless(S.walks, S.pads), HANGS = new Set(['crown', 'spray', 'vine', 'branch']); // leaves keep clear of walkways in the trees
  const put = (name, at, turn, size, tint = 0xffffff) => {
    if (HANGS.has(name) && open(...at, name === 'vine' ? 1 : name === 'branch' ? 2 : Math.max(size[0], size[2]), name === 'crown')) return;
    plantAt(name, at, turn, size, tint);
  };
  const stand = []; // every trunk, for the leaves on its top
  const tree = (x, z, r, g, tall, dead) => {
    stand.push([x, z, r, g + tall, dead]);
    put(dead ? 'dead' : 'trunk', [x, g, z], [0, rnd() * 6.3, 0], [r * 1.1, tall, r * 1.1], tone(some(0.06, 0.12), 0.16, some(0.45, 0.8)));
    if (dead) { for (let i = 0; i < 3; i++) { const a = rnd() * 6.3, y = g + some(1.8, tall * 0.6); put('branch', [x, y, z], [0, a, some(0.1, 0.7)], [some(1, 2.2), 0.09, 0.09], 0xb0a898); if (rnd() < 0.6) put('vine', [x + Math.cos(a) * 0.9, y + 0.2, z - Math.sin(a) * 0.9], [0, rnd() * 6, 0], [some(0.5, 0.9), some(0.8, 1.7), 1], tone(0.2, 0.15, 0.75)); } return; }
    if (rnd() < 0.7) for (let i = 0, n = 1 + Math.floor(rnd() * 3); i < n; i++) { const a = rnd() * 6.3, y = g + some(1.5, 6); put('vine', [x + Math.sin(a) * r * 1.16, y, z + Math.cos(a) * r * 1.16], [0, a, 0], [r * some(0.9, 1.7), Math.min(y - g, some(1.6, 4)), 1], foliage()); } // ivy on the bark
    for (let i = 0, n = 3 + Math.floor(rnd() * 3); i < n; i++) { // boughs, with leaves at their ends and creepers hanging off them
      const a = rnd() * 6.3, y = g + some(4.4, 11), long = some(1.8, 4.2), up = some(-0.1, 0.45), ex = x + Math.cos(a) * long * 0.9, ez = z - Math.sin(a) * long * 0.9, ey = y + Math.sin(up) * long;
      put('branch', [x, y, z], [0, a, up], [long, r * 0.24, r * 0.24]); put('spray', [ex, ey, ez], [0, rnd() * 6, 0], [some(2.2, 3.8), 1.4, some(2.2, 3.8)], foliage());
      if (rnd() < 0.6) put('vine', [x + (ex - x) * 0.75, y + (ey - y) * 0.75, z + (ez - z) * 0.75], [0, rnd() * 6, 0], [some(0.6, 1.2), some(1.6, 4.2), 1], foliage());
    }
    const bunches = Array.from({ length: 4 }, () => [[x + some(-3, 3), g + some(10.5, Math.min(19, tall)), z + some(-3, 3)], [some(-0.3, 0.3), rnd() * 6, 0], [some(5, 8.5), 2.4, some(5, 8.5)], tone(some(0.2, 0.32), 0.3, some(0.35, 0.6))]);
    for (const b of bunches.sort((a, b) => a[0][1] - b[0][1]).slice(0, 2)) put('crown', ...b); // the lower two: the leaves on top, further down, stand in for the others, so that there is no more to draw
  };
  for (const [x, z, r, g, tall, dead] of wood.trees) tree(x, z, r, g, tall, dead);
  for (const [x, z, long, r, top, east] of wood.logs) { const s = [long, r * 1.02, r * 1.06], y = top - r * 1.02; put('log', [x, y, z], [0, east ? 0 : Math.PI / 2, 0], s, 0xb8b0a0); for (let i = 0; i < 3; i++) { const k = some(-0.8, 0.8) * long, o = r * (rnd() < 0.5 ? -1.05 : 1.05); put('fern', east ? [x + k, high(x + k, z + o), z + o] : [x + o, high(x + o, z + k), z + k], [0, rnd() * 6, 0], [1, 0.9, 1], foliage()); } }
  for (const [x, z, w, d, g, up] of wood.rocks) { put('rock', [x, g, z], [0, 0, 0], [w * 1.06, up, d * 1.06], tone(0.25, 0.08, some(0.5, 0.75))); if (rnd() < 0.5) put('vine', [x + w * 0.4, g + up, z + d * 1.06], [0.1, 0, 0], [1.1, up, 1], foliage()); }
  for (const [x, z, w, g, up] of wood.stones) {
    put('rock', [x, g, z], [0, 0, 0], [w * 1.05, up, w * 1.05], 0xa9b0ae); const a = Math.atan2(42 - x, -38 - z); // a rune facing the middle of the ring
    if (up > 2) for (const [q, y, sw, sh] of [[0, 0.62, 0.07, 0.24], [0.16, 0.7, 0.26, 0.02], [-0.14, 0.55, 0.22, 0.02]]) put('light', [x + Math.sin(a) * w * 1.13 + Math.cos(a) * q * w, g + up * y, z + Math.cos(a) * w * 1.13 - Math.sin(a) * q * w], [0, a, 0], [sw, sh * up, 0.12], 0xb48cff);
  }
  { const { x, z, r, g, top, steps } = wood.stump;
    for (const [dx, dz, i, up] of steps) { const a = 5.7 + i * 1.4; put('root', [x + dx * a, up - 1.6, z + dz * a], [0, 0, 0], [dx ? 0.8 : 1.6, 1.6, dx ? 1.6 : 0.8], 0x9a7a56); }
    for (let i = 0; i < 26; i++) { const t = i / 26 * 6.283 + some(0, 0.2); put('vine', [x + Math.cos(t) * r * 1.05, top + 0.03, z + Math.sin(t) * r * 1.05], [0, Math.PI / 2 - t, 0], [some(1, 1.8), some(0.8, 3.4), 1], foliage()); }
    for (let i = 0; i < 12; i++) { const t = rnd() * 6.283; put('shroom', [x + Math.cos(t) * r * 1.12, g + some(0.1, 2.6), z + Math.sin(t) * r * 1.12], [0, 0, 0], [0.5, 0.5, 0.5], 0xffc23f); } }
  { const { x0, x1, z, top, r } = wood.giant;
    for (let x = x0 + 1; x < x1; x += some(0.8, 1.8)) { const s = rnd() < 0.5 ? -1 : 1; put('vine', [x, top - 0.25, z + s * r * 1.01], [s * -0.05, s > 0 ? 0 : Math.PI, 0], [some(0.8, 1.7), some(1, 3.4), 1], foliage()); if (rnd() < 0.3) put('fern', [x, top, z + s * 1.2], [0, rnd() * 6, 0], [0.6, 0.6, 0.6], foliage()); } }

  // over the old metal: ivy down its sides
  for (const b of S.boxes) if (!b.bare) for (const [n, at, turn] of [[b.max[0] - b.min[0], (k) => [b.min[0] + k, b.max[2] + 0.06], 0], [b.max[0] - b.min[0], (k) => [b.min[0] + k, b.min[2] - 0.06], Math.PI], [b.max[2] - b.min[2], (k) => [b.max[0] + 0.06, b.min[2] + k], Math.PI / 2], [b.max[2] - b.min[2], (k) => [b.min[0] - 0.06, b.min[2] + k], -Math.PI / 2]])
    for (let k = some(0.3, 1); k < n - 0.2; k += some(0.7, 2.4)) { const [x, z] = at(k); put('vine', [x, b.max[1] + 0.02, z], [0, turn, 0], [some(0.8, 1.6), Math.min(some(0.7, 3.2), b.max[1] - high(x, z)), 1], foliage()); }

  // the edge: a rocky bank hung with ivy, and more trees behind it
  for (let s = 0; s < 4; s++) for (let k = -E; k <= E; k += 2.6) {
    const o = E + 1.5, w = some(1.7, 2.6), [x, z] = [[k, -o], [k, o], [-o, k], [o, k]][s], g = high(Math.max(-E, Math.min(E, x)), Math.max(-E, Math.min(E, z)));
    put('rock', [x, g - 1, z], [0, 0, 0], [s < 2 ? w : 1.5, some(4, 8), s < 2 ? 1.5 : w], tone(0.24, 0.12, some(0.4, 0.62)));
    if (rnd() < 0.8) put('vine', [s < 2 ? x : x - Math.sign(x) * 1.62, g + some(2.5, 6), s < 2 ? z - Math.sign(z) * 1.62 : z], [0, [0, Math.PI, Math.PI / 2, -Math.PI / 2][s], 0], [some(1.4, 2.6), some(2, 5), 1], foliage());
    if (rnd() < 0.75) { const b = some(2.6, 6); tree(x + (s < 2 ? some(-1, 1) : Math.sign(x) * b), z + (s < 2 ? Math.sign(z) * b : some(-1, 1)), some(0.5, 1.2), g, some(16, 23), false); }
  }
  // Leaves on top of every trunk, with a seed of their own, so that the rest of the forest stays as it was. Those right under a walkway get flat ones
  return { tops() {
    dice(6007);
    for (const [x, z, r, top, dead] of stand) topLeaves(dead ? 'dead' : S.walks?.floors.some((f) => top < f.y && top > f.y - 2.5 && x > f.x0 - 3 && x < f.x1 + 3 && z > f.z0 - 3 && z < f.z1 + 3) ? 'under' : open(x, top, z, 6, true) ? 'beside' : 'tree', x, top, z, r * (dead ? 0.28 : 0.68),
      (at, turn, size) => plantAt('crown', at, turn, size, dead ? tone(some(0.14, 0.2), some(0.14, 0.24), some(0.45, 0.65)) : tone(some(0.2, 0.32), 0.3, some(0.38, 0.62))));
  } };
}

// The great trees that hold walkways and platforms (tree-walks.js). beam(from, to, thick, tint) is a strut
export function greatTrees(w, put, tone, beam) {
  dice(907); const foliage = () => tone(some(0.2, 0.32), 0.32, some(0.4, 0.7)), old = () => tone(some(0.07, 0.11), some(0.12, 0.3), some(0.42, 0.68));
  const over = ([x, y, z], m) => w.floors.some((f) => x > f.x0 - m && x < f.x1 + m && z > f.z0 - m && z < f.z1 + m && y > f.y - 1 && y < f.y + 4); // leaves of one tree that would hang over a neighbour's platform, where people stand
  for (const [x, z, r, g, tall] of w.trees) {
    put('trunk', [x, g, z], [0, rnd() * 6.3, 0], [r * 1.12, tall, r * 1.12], tone(some(0.06, 0.1), 0.18, some(0.6, 0.78)));
    const tops = w.floors.filter((f) => x > f.x0 && x < f.x1 && z > f.z0 && z < f.z1).map((f) => f.y), top = Math.max(g + 7, ...tops), roof = Math.max(top + 5.5, g + tall - 5); // no bough or leaf lower than that over a platform
    for (let i = 0; i < 3; i++) { const a = rnd() * 6.3, y = g + some(1.5, 5); put('vine', [x + Math.sin(a) * r * 1.14, y, z + Math.cos(a) * r * 1.14], [0, a, 0], [r * some(0.8, 1.4), Math.min(y - g, some(1.5, 4)), 1], foliage()); }
    for (let i = 0; i < 6; i++) { const a = i * 1.05 + some(0, 0.5), up = some(0.15, 0.5), long = some(2.4, 4.4), y = roof - some(0, 1.6); put('bough', [x, y, z], [0, a, up], [long, 0.26, 0.26]); const at = [x + Math.cos(a) * long * 0.9, y + Math.sin(up) * long + 0.3, z - Math.sin(a) * long * 0.9], turn = [some(-0.2, 0.2), rnd() * 6, 0], size = [some(4.5, 7), 2.2, some(4.5, 7)], tint = foliage(); if (!over(at, Math.max(size[0], size[2]) / 2)) put('crown', at, turn, size, tint); }
    for (const y of tops) for (const [i, j] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) beam([x + i * 0.75, y - 2.9, z + j * 0.75], [x + i * 2.3, y - 0.3, z + j * 2.3], 0.2, old()); // struts
  }
}
export function greatTops(w, put, tone) {
  dice(6011); for (const [x, z, r, g, tall] of w.trees) topLeaves('great', x, g + tall, z, r * 0.7, (at, turn, size) => put('crown', at, turn, size, tone(some(0.2, 0.32), 0.32, some(0.4, 0.7))));
}

// Every bunch of leaves that is drawn on a level, as [at, turn, size]: a `spray` at the end of a bough or a `crown` up in the tree, the same shape.
export function leafBunches(S) {
  const list = [], put = (name, at, turn, size) => { if (name === 'spray' || name === 'crown') list.push([at, turn, size]); }, tone = () => 0;
  if (S.wood) plan(S, S.wood, put, tone).tops();
  if (S.walks) { greatTrees(S.walks, put, tone, () => {}); greatTops(S.walks, put, tone); }
  return list;
}
