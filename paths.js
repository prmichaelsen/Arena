// Routes for bots on a level that lists walkable `ways`: without them a bot walks straight at
// what it wants, and on a big level with walls and high walkways it sticks or stays on the ground.
import * as S from './public/shared.js';
import { addCrawls, inCrawl } from './crawl.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
// sloped ground too steep to stand on (terrain.js), with nothing over it there
export const onSteep = (x, floor, z) => !!S.ground?.over(x, z) && S.ground.steep(x, z) && floor < S.ground.height(x, z) + 0.05;
// Can someone walk straight from a to b: no wall, no step up over 0.8 m, no drop over 3 m, and ending at b's height.
// `hop`: metres of nothing on the way that they can jump over.
// `stairs`: what is no higher than a step they can climb is not in the way, as beside the next step of a flight of stairs.
export function walkable(a, b, hop = 0, stairs = false) {
  const n = Math.max(1, Math.ceil(flat(a, b) / 0.6));
  let y = a[1], gap = 0;
  for (let i = 1; i <= n; i++) {
    const x = a[0] + (b[0] - a[0]) * i / n, z = a[2] + (b[2] - a[2]) * i / n;
    const down = S.rayWorld([x, y + 0.9, z], [0, -1, 0]), floor = y + 0.9 - down;
    if (hop && down > 3.9 && i < n && (gap += flat(a, b) / n) <= hop) continue;
    gap = 0;
    if (down > 3.9 || floor - y > 0.81 || (stairs ? S.blocked([x, floor + 0.85, z], 1) : S.blocked([x, floor + 0.05, z])) || onSteep(x, floor, z)) return false;
    y = floor;
  }
  return Math.abs(y - b[1]) < 1;
}

// Does somebody who is BESIDE metres to either side of a, as bots are when they turn to the next point, run into something on the way to b?
const BESIDE = 1.2;
export const floorAt = (x, y, z) => [x, y + 1.5 - S.rayWorld([x, y + 1.5, z], [0, -1, 0]), z];
function catches(a, b) {
  const l = flat(a, b) || 1, dx = (b[0] - a[0]) / l * BESIDE, dz = (b[2] - a[2]) / l * BESIDE;
  return [1, -1].some((s) => { const p = floorAt(a[0] - dz * s, a[1], a[2] + dx * s); return Math.abs(p[1] - a[1]) < 1.2 && !S.blocked([p[0], p[1] + 0.05, p[2]]) && !walkable(p, b); });
}

// where a jump pad puts someone down, or null
function landing(pad) {
  const e = { p: [pad.p[0], pad.p[1] + 0.05, pad.p[2]], v: [0, 0, 0], ground: false }, still = { f: 0, s: 0, jump: false, yaw: 0 };
  for (let i = 0; i < 1000; i++) { S.move(e, still, 1 / 125); if (i > 5 && e.ground) return [...e.p]; }
  return null;
}

// How far a running jump goes that comes down `up` metres higher, as fast and high as people are in this room (dials.js), less a little.
const leaps = (up) => { const k = S.JUMP ** 2 - 2 * S.GRAVITY * up; return k < 0 ? 0 : S.SPEED * (S.JUMP + Math.sqrt(k)) / S.GRAVITY * 0.95; };

// `free`: the level lists no ways (a bot with an objective wants to get about there too), so more points are tried.
// `also`: more places to have a point at.
// Points and one-way links: along every way both ways, across every jump pad, and between near neighbours.
export function graph(level) {
  if (!level.ways) return null;
  const nodes = [], links = [];
  const node = (p, merge = 2.5) => {
    let i = nodes.findIndex((q) => flat(p, q) < merge && Math.abs(p[1] - q[1]) < 0.8);
    if (i < 0) { i = nodes.push(p) - 1; links.push(new Set()); }
    return i;
  };
  const link = (i, j) => { if (i !== j) links[i].add(j); };
  for (const way of level.ways) for (let k = 1; k < way.length; k++) {
    // a long leg gets points along it, so that it can be joined or left in the middle
    const a = way[k - 1], b = way[k], n = Math.ceil(flat(a, b) / 14) || 1;
    let last = node(a);
    for (let s = 1; s <= n; s++) {
      let p = a.map((v, c) => v + (b[c] - v) * s / n);
      if (s < n) p = [p[0], p[1] + 2 - S.rayWorld([p[0], p[1] + 2, p[2]], [0, -1, 0]), p[2]]; // onto the floor there
      const next = node(p); link(last, next); link(next, last); last = next;
    }
  }
  const inside = addCrawls(level.crawls, node, link); // low tunnels: the links below need room to stand, so theirs are the only ones in there
  for (const [from, to, jump] of level.hops ?? []) if (!jump || flat(from, to) < leaps(to[1] - from[1])) link(node(from, 1), node(to, 1));
  for (const pad of level.pads) { const to = pad.to ?? landing(pad); if (to) link(node(pad.p, 1), node(to)); }
  for (const p of [...level.spawns, ...level.items.map((i) => i.p)]) node(p.slice(0, 3));
  const { min, max } = S.bounds;
  const wide = level.rim ?? Infinity; // further east or west than a level's `rim` is only rock, but for what its ways list
  if (S.ground) for (let x = min[0] + 6; x < max[0]; x += 12) for (let z = Math.abs(x) < wide ? min[2] + 6 : Infinity; z < max[2]; z += 12) { // on sloped ground, wherever someone can stand
    const p = [[0, 0], [4, 0], [0, 4], [-4, 0], [0, -4]].map(([i, j]) => [x + i, S.ground.height(x + i, z + j) + 0.02, z + j]).find((p) => S.ground.over(p[0], p[2]) && !S.ground.steep(p[0], p[2]) && !S.blocked(p) && p[1] > S.LOST && !S.stormy(p)); // not in a death bog or a blizzard
    if (p) node(p, 5);
  } else for (let x = min[0] + 6; x < max[0]; x += level.free ? 7 : 15) for (let z = min[2] + 6; z < max[2]; z += level.free ? 7 : 15) {
    const p = [[0, 0], [4, 0], [0, 4], [-4, 0], [0, -4]].map(([i, j]) => [x + i, 0, z + j]).find((p) => !S.stormy(p) && !S.beltAt(p) && !S.blocked([p[0], 0.05, p[2]]) && S.rayWorld([p[0], 0.5, p[2]], [0, -1, 0]) < 0.6);
    if (p) node(p, 5);
  }
  for (const p of level.also ?? []) node(p);
  for (const { min, max, v } of S.belts) { // along the middle of every belt
    const k = v[0] ? 0 : 2, long = max[k] - min[k], n = Math.ceil(long / 12);
    for (let i = 0; i < n; i++) { const p = [(min[0] + max[0]) / 2, max[1], (min[2] + max[2]) / 2]; p[k] = min[k] + long * (i + 0.5) / n; node(p, 1); }
  }
  const hop = level.free ? S.SPEED * 2 * S.JUMP / S.GRAVITY * 0.55 : 0; // a bot at a run clears more than that (mindTheGap in bot-edges.js)
  const auto = []; nodes.forEach((a, i) => nodes.forEach((b, j) => { if (i !== j && !links[i].has(j) && !inside.has(i) && !inside.has(j) && flat(a, b) < Math.max(24, hop + 9) && Math.abs(a[1] - b[1]) < (S.ground || level.free ? 14 : 3) && walkable(a, b, hop)) { link(i, j); auto.push([i, j]); } }));
  // `tight`: links over sloped ground on which somebody who sets out a little beside their start runs into something, such as the corner of a boulder
  const tight = new Set(); if (S.ground) for (const [i, j] of auto) if (catches(nodes[i], nodes[j])) tight.add(i * nodes.length + j);
  // `shut` of a level: [from, to], links that only a walker on the very line from one to the other gets along; bots come up to 1.3 m beside it
  for (const ends of level.shut ?? []) { const [i, j] = ends.map((p) => nodes.findIndex((q) => flat(p, q) < 1 && Math.abs(p[1] - q[1]) < 1)); links[i]?.delete(j); }
  return { nodes, links, tight, inside, crawls: level.crawls, slow: new Map(), low: level.low ?? -Infinity, pits: level.low !== undefined };
}

// `hops` of a level: [from, to, jump], one way: down off an end, or with a jump over a gap. Should someone at p, whose next point is `next`, jump now?
export const leap = (level, p, next) => !!level.hops?.some(([from, to, jump]) => jump && flat(from, p) < 2 && Math.abs(from[1] - p[1]) < 1.2 && flat(to, next) < 1.1 && Math.abs(to[1] - next[1]) < 1);

// Is this point of a route the top of a shelf fungus (tree-walks.js)?
export const onShelf = (at) => S.pads.some((q) => q.shelf && flat(q.p, at) < 1.1 && Math.abs(q.p[1] - at[1]) < 1);
// Is this body running towards it? One that has just been thrown somewhere still goes the way it was thrown, and would jump that way.
export const runsAt = (b, to) => !b.flung && b.v[0] * (to[0] - b.p[0]) + b.v[2] * (to[2] - b.p[2]) > 6 * flat(b.p, to);

// The points nearest to p, nearest first, that can be walked to from it (or, with `back`, that lead to it).
function join(g, p, back, not) {
  const line = inCrawl(g.crawls, p); // somebody in a low tunnel is at a point of that tunnel, and nobody else is
  const all = g.nodes.map((q, i) => [flat(p, q) + 3 * Math.abs(p[1] - q[1]), i]).filter(([, i]) => g.inside.get(i) === line && !not?.has(g.nodes[i])).sort((a, b) => a[0] - b[0]), close = all.slice(0, g.pits ? 60 : 12);
  if (line) return all[0][1];
  const first = (list, stairs) => list.find(([, i]) => (back ? walkable(g.nodes[i], p, 0, stairs) : walkable(p, g.nodes[i], 0, stairs)));
  // On sloped ground with buildings the nearest points may all be behind a wall: then from the middle of a flight of stairs, then further off. Without this a bot runs at the wall
  const found = first(close) ?? (S.ground ? first(close, true) ?? first(all.slice(12, 90)) : undefined);
  return (found || close[0])[1];
}

// How many times longer a link takes than on plain dry ground: the part of it that lies in a bog is waded, a belt going
// the same way makes it quicker, and against a belt that is about as fast as they run nobody gets anywhere.
export function wade(g, i, j) {
  if (!S.bogs.length && !S.belts.length) return 1;
  const k = i * g.nodes.length + j;
  if (!g.slow.has(k)) {
    const a = g.nodes[i], b = g.nodes[j], long = flat(a, b), n = Math.max(1, Math.ceil(long / 1.5)); let sum = 0;
    for (let s = 0; s <= n; s++) {
      const x = a[0] + (b[0] - a[0]) * s / n, z = a[2] + (b[2] - a[2]) * s / n, y = Math.max(a[1], b[1]) + 1, p = [x, y - S.rayWorld([x, y, z], [0, -1, 0]), z], belt = S.belts.length ? S.beltAt(p) : null;
      const pace = belt ? S.SPEED + (belt.v[0] * (b[0] - a[0]) + belt.v[1] * (b[2] - a[2])) / (long || 1) : S.SPEED;
      sum += S.bogs.length && S.wet(p) ? 1 / S.BOG_SPEED : Math.min(AGAINST, S.SPEED / Math.max(pace, 0.01));
    }
    g.slow.set(k, sum / (n + 1));
  }
  return g.slow.get(k);
}
const AGAINST = 30;
// On a level with a `low`, a way over floors below that height counts as this many times longer: they go down there for something, not to pass through.
const DOWN = 2;

// A `tight` link counts as this many times longer: bots go round the other side of a boulder, unless that is far.
const TIGHT = 2;

// The shortest way from one place to another as a list of points ending at `to`; null if there is none. `not`: points to keep away from.
export function route(g, from, to, not) {
  const start = join(g, from, false, not), goal = join(g, to, true);
  const cost = new Array(g.nodes.length).fill(Infinity), came = [], open = new Set([start]);
  const best = S.SPEED / (S.SPEED + Math.max(0, ...S.belts.map((b) => Math.hypot(...b.v)))), left = (i) => flat(g.nodes[i], g.nodes[goal]) * best; // never more than what is left really costs
  cost[start] = 0;
  while (open.size) {
    let at = -1; for (const i of open) if (at < 0 || cost[i] + left(i) < cost[at] + left(at)) at = i;
    if (at === goal) {
      const path = [to]; for (let i = goal; i !== undefined; i = came[i]) path.unshift(g.nodes[i]);
      return path;
    }
    open.delete(at);
    for (const j of g.links[at]) {
      if (not?.has(g.nodes[j]) && j !== goal) continue;
      const c = cost[at] + Math.hypot(...g.nodes[j].map((v, k) => v - g.nodes[at][k])) * wade(g, at, j) * (g.tight.has(at * g.nodes.length + j) ? TIGHT : 1) * (Math.min(g.nodes[at][1], g.nodes[j][1]) < g.low ? DOWN : 1) / (g.inside.has(at) || g.inside.has(j) ? S.LOW_SPEED : 1);
      if (c < cost[j]) { cost[j] = c; came[j] = at; open.add(j); }
    }
  }
  return null;
}
