// @scry.entry
// id: code.arena-drawn-solid~71aee997
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:collision", "collision", "topic:level-design", "level-design", "topic:testing", "testing"]
// summary: >
//   Finds what a level of ArenaCraft draws and people can walk through: it builds the level's picture in Node, works out where people get to on foot, and gives every drawn
//   surface that can go through the middle of somebody who walks or jumps there. `node tools/drawn-solid.js <level>` lists them with their places. Also: drawn-solid.js, open
//   places, walk through a wall, missing collision, collider smaller than the mesh, reached(), reachable floors, where can people stand, flood fill, SOFT.
// rationale: >
//   The picture of a level comes from a dozen files and the rules from its boxes, and nothing said so when the two differed.
// applies: >
//   hearing that somebody walked through something, making a level or a model for one, finding out where people can get to on a level, test-solid.js is red
// seeded_questions:
//   - "How do I find things people can walk through in ArenaCraft?"
//   - "How do I find out which floors of a level can be reached?"
//   - "drawn but not solid arena list"
// @scry.entry.end
// Finds what a level draws and people can walk through: places on a drawn surface where somebody can stand so that the surface goes through their middle.
import * as S from '../public/shared.js';
import { slotFloor } from '../public/slots.js';

const EVERY = 0.5, FOOT = 0.5, LEAP = 3.1, HEAD = 0.25; // metres: between two looks at a surface; what is lower than this over the floor is stepped over; how high somebody's feet get in a jump; what only brushes the top of a head does not count
const TIDY = 1e-3, CELL = 1;

// the floor under a place: the highest top of a box that holds somebody up whose middle is there, or the ground
export function floorUnder([x, y, z], half = S.HALF) {
  let top = S.ground?.over(x, z) ? S.ground.height(x, z) : -Infinity; if (top > y) return NaN; // inside the ground
  for (const b of S.around([x, y, z])) if (b.max[1] <= y && b.max[1] > top && x + half > b.min[0] && x - half < b.max[0] && z + half > b.min[2] && z - half < b.max[2]) top = b.max[1];
  const slope = slotFloor(S.slots, [x, y, z]); if (slope !== null && slope <= y && slope > top) top = slope; // a tunnel's own floor
  return top;
}
// Where people get to on foot, by jumps and by lifts from the starts, a little generously: has(x, y, z) for a floor at that place. Nobody has a jetpack here, nor jumps by rocket.
export function reached(level) {
  const seen = new Map(), todo = [], key = (i, j) => i * 100003 + j;
  const columns = new Map(), tops = (i, j, most) => { const k = key(i, j); let all = columns.get(k); if (!all) columns.set(k, all = floors(i * CELL, j * CELL).filter((y) => !S.blocked([i * CELL, y + 0.02, j * CELL], S.LOW))); return all.filter((y) => y <= most); };
  const floors = (x, z) => { const out = [], g = S.ground?.over(x, z) ? S.ground.height(x, z) : -Infinity; if (g > S.LOST && !S.ground.steep(x, z)) out.push(g); for (const b of S.around([x, 0, z])) { const y = b.max[1]; if (!b.slim && y > g && x + S.HALF > b.min[0] && x - S.HALF < b.max[0] && z + S.HALF > b.min[2] && z - S.HALF < b.max[2]) out.push(y); } return [...new Set(out)]; };
  const known = (i, j, y) => seen.get(key(i, j))?.some((v) => Math.abs(v - y) < 0.4);
  const go = (i, j, y) => { if (known(i, j, y)) return; const k = key(i, j), had = seen.get(k); if (had) had.push(y); else seen.set(k, [y]); todo.push([i, j, y]); };
  const put = (p) => { const i = Math.round(p[0] / CELL), j = Math.round(p[2] / CELL); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const f = Math.max(-Infinity, ...tops(i + a, j + b, p[1] + 1)); if (f > p[1] - 3) go(i + a, j + b, f); } };
  for (const s of level.spawns) put(s);
  for (const p of S.pads) { const e = { p: [p.p[0], p.p[1] + 0.1, p.p[2]], v: [...p.v], flung: true }; for (let n = 0; n < 1200 && !e.ground && e.p[1] > S.LOST; n++) S.move(e, { f: 0, s: 0, yaw: 0 }, 1 / 120); put(e.p); }
  const open = (p, q) => { const d = q.map((v, k) => v - p[k]), l = Math.hypot(...d); return S.rayWorld(p, d.map((v) => v / l)) > l; };
  while (todo.length) {
    const [i, j, y] = todo.pop(), x = i * CELL, z = j * CELL;
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const far of [1, 2, 4, 6]) { if (!a && !b) continue; const u = (i + a * far) * CELL, v = (j + b * far) * CELL;
      for (const t of tops(i + a * far, j + b * far, y + (far < 4 ? LEAP : 1))) { if (known(i + a * far, j + b * far, t)) continue; const h = Math.max(y, t); if (open([x, h + 0.9, z], [u, h + 0.9, v]) && (t <= y + 1 || open([x, y + 0.9, z], [x, t + 1, z])) && (t >= y - 1 || open([u, y + 0.9, v], [u, t + 0.2, v]))) go(i + a * far, j + b * far, t); } }
  }
  const dilated = new Map(), NONE = []; // `over`: may somebody who stands or jumps there have a place in their body? Only roughly, and quickly
  return { size: seen.size, floors: () => [...seen].flatMap(([k, list]) => { const i = Math.round(k / 100003), j = k - i * 100003; return list.map((y) => [i * CELL, y, j * CELL]); }), over: (x, y, z) => { const k = key(Math.round(x / CELL), Math.round(z / CELL)); let all = dilated.get(k); if (!all) { all = []; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) all.push(...seen.get(k + a * 100003 + b) ?? NONE); dilated.set(k, all); } return all.some((f) => y > f + FOOT - 0.3 && y < f + S.HEIGHT + LEAP + 0.3); }, has: (x, y, z) => { const i = Math.round(x / CELL), j = Math.round(z / CELL); for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (seen.get(key(i + a, j + b))?.some((v) => Math.abs(v - y) < 1.2)) return true; return false; } };
}
// How somebody can be there with p in the middle of their body: { how: 'walk' or 'jump', floor }, or null
export function through(p, half = S.HALF) {
  const floor = floorUnder([p[0], p[1] - FOOT, p[2]]); if (!Number.isFinite(floor) || floor < S.LOST) return null;
  const over = p[1] - floor; if (over > S.HEIGHT + LEAP - HEAD) return null;
  if (over < S.HEIGHT - HEAD && !S.blocked([p[0], floor + TIDY, p[2]], S.HEIGHT, half)) return { how: 'walk', floor };
  for (let up = Math.max(0.25, over - S.HEIGHT + HEAD); up <= Math.min(LEAP, over - FOOT); up += 0.25) if (!S.blocked([p[0], floor + up, p[2]], S.HEIGHT, half)) return { how: 'jump', floor };
  return null;
}
// every place on a triangle list, about EVERY metres apart
export function* places(pos, every = EVERY) {
  for (let i = 0; i < pos.length; i += 9) {
    const side = (a, b) => Math.hypot(pos[i + a] - pos[i + b], pos[i + a + 1] - pos[i + b + 1], pos[i + a + 2] - pos[i + b + 2]), n = Math.max(1, Math.ceil(Math.max(side(0, 3), side(3, 6), side(6, 0)) / every));
    if (n > 1500) continue;
    const area = Math.hypot(...[[1, 2], [2, 0], [0, 1]].map(([a, b]) => (pos[i + 3 + a] - pos[i + a]) * (pos[i + 6 + b] - pos[i + b]) - (pos[i + 3 + b] - pos[i + b]) * (pos[i + 6 + a] - pos[i + a]))) / 2, each = area / (n * (n + 1) / 2);
    for (let u = 0; u < n; u++) for (let v = 0; v < n - u; v++) { const q = (u + 1 / 3) / n, r = (v + 1 / 3) / n; yield [[0, 1, 2].map((k) => pos[i + k] + (pos[i + 3 + k] - pos[i + k]) * q + (pos[i + 6 + k] - pos[i + k]) * r), each]; }
  }
}
// The open places of a level's drawn surfaces (soups of drawn-level.js), joined into spots: [{ name, lo, hi, area, walk }], the largest first
export function find(soups, { skip = () => false, soft = () => false, near = 1.2, half = S.HALF, get = { has: () => true, over: () => true } } = {}) {
  const spots = [];
  for (const s of soups) {
    if (skip(s.name)) continue; const cells = new Map();
    const inside = s.pos.filter((_, i) => { const t = i - i % 9; return [0, 1, 2].every((k) => Math.max(s.pos[t + k], s.pos[t + 3 + k], s.pos[t + 6 + k]) > S.bounds.min[k] - 2 && Math.min(s.pos[t + k], s.pos[t + 3 + k], s.pos[t + 6 + k]) < S.bounds.max[k] + 9); });
    for (const [p, area] of places(inside)) {
      if (!get.over(...p)) continue; const at = through(p, half); if (!at || !get.has(p[0], at.floor, p[2]) || soft(p)) continue; const { how } = at;
      const k = p.map((v) => Math.floor(v / near)).join(' '); let c = cells.get(k); if (!c) cells.set(k, c = { at: p.map((v) => Math.floor(v / near)), lo: [...p], hi: [...p], area: 0, walk: 0 });
      c.area += area; if (how === 'walk') c.walk += area; for (let i = 0; i < 3; i++) { c.lo[i] = Math.min(c.lo[i], p[i]); c.hi[i] = Math.max(c.hi[i], p[i]); }
    }
    while (cells.size) { // cells that touch are one spot
      const [[k, first]] = cells; cells.delete(k); const todo = [first], spot = { name: s.name, lo: [...first.lo], hi: [...first.hi], area: 0, walk: 0 };
      while (todo.length) { const c = todo.pop(); spot.area += c.area; spot.walk += c.walk; for (let i = 0; i < 3; i++) { spot.lo[i] = Math.min(spot.lo[i], c.lo[i]); spot.hi[i] = Math.max(spot.hi[i], c.hi[i]); }
        for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) { const o = `${c.at[0] + x} ${c.at[1] + y} ${c.at[2] + z}`, m = cells.get(o); if (m) { cells.delete(o); todo.push(m); } } }
      spots.push(spot);
    }
  }
  return spots.sort((a, b) => b.area - a.area);
}

// What is drawn and is not meant to stop anybody, by the names drawn-level.js gives: plants, thin boughs and the strips of bark that hang in a forest; light and water
const SOFT = /^(bush|grass|fern|crown|reed|spray|vine|thicket|thick leaves|thick crown|lily|shroom|creeper|branch|bough|pads|death bog)#/;
const THIN = 0.25; // metres: a vein of resin on the ice level's walls that is thinner than this (ice-nest-solid.js)
function strand(p) { // is this place on such a vein?
  return (S.LAND?.veins ?? []).some(({ pts, r }) => r < THIN && pts.some((a, i) => { if (!i) return false; const b = pts[i - 1], v = b.map((x, k) => x - a[k]), t = Math.max(0, Math.min(1, v.reduce((n, x, k) => n + x * (p[k] - a[k]), 0) / (v.reduce((n, x) => n + x * x, 0) || 1))); return Math.hypot(...a.map((x, k) => x + v[k] * t - p[k])) < 0.6; }));
}
// The open places of the level that is set, without those. `least`: square metres. A roof of ice ends in boxes half a metre wide, so its smooth side may be that much further out
export function open(l, soups, least) {
  return find(soups, { get: reached(l), skip: (name) => SOFT.test(name), soft: strand, half: l.look === 'ice' ? 0.6 : S.HALF }).filter((s) => s.area >= least && s.hi[1] - s.lo[1] > 0.03); // a flat sheet is water, or a light on the floor
}
export const show = (s) => `${s.area.toFixed(1)} square metres, ${s.walk.toFixed(1)} of them for who walks, at X ${s.lo[0].toFixed(1)} to ${s.hi[0].toFixed(1)}, height ${s.lo[1].toFixed(1)} to ${s.hi[1].toFixed(1)}, Z ${s.lo[2].toFixed(1)} to ${s.hi[2].toFixed(1)}: ${s.name}`;

// ---------- by hand: node tools/drawn-solid.js <level> [the smallest place to list, in square metres] ----------
if (process.argv[1]?.endsWith('tools/drawn-solid.js')) {
  const { world, soups } = await import('./drawn-level.js'), { default: level } = await import('../level.js');
  for (const l of S.allLevels(level)) if (!process.argv[2] || process.argv[2] === l.id) { const list = open(l, soups(await world(l)), +(process.argv[3] ?? 0.4)); console.log(`${l.name}: ${list.length}`); for (const s of list) console.log(`  ${show(s)}`); }
  process.exit();
}
