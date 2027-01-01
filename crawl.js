// @scry.entry
// id: code.arena-bots-crawl~a227f959
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:bots", "bots", "crouch", "crouch-tunnel", "topic:pathfinding", "pathfinding"]
// summary: >
//   Bots that crouch through low tunnels. A level lists its `crawls`, each a line of points from a place with room to stand in front of one
//   mouth, along the tunnel's middle, to a place in front of the other. Here: the points and links they give a bot's map (paths.js), whether
//   somebody is in one, and where a bot steers while it lines up, crawls and comes out (sim.js). Also: crouch tunnel, secret tunnel, low roof,
//   crawls, lineUp, inCrawl, half speed, bots get stuck at a tunnel's mouth, bots crouch.
// rationale: >
//   The check for a way that can be walked asks for room to stand, so without this no bot ever goes into a tunnel 1.3 m high, and one that
//   lands in there does not get out.
// applies: >
//   adding a crouch tunnel to a level, changing how bots find or use one, finding out why a bot leans on the wall beside a tunnel
// seeded_questions:
//   - "How do bots go through a crouch tunnel?"
//   - "What does a level list so that bots crouch somewhere?"
//   - "crawls level format crouch tunnel bots"
// @scry.entry.end
// A level's `crawls`: [[before, mouth, ..., mouth, before], ...], places on the floor, [x, y, z]. `before` is 1 to 2 m outside a mouth, on the line of the
// tunnel's first metres, with room to stand; a `mouth` is just inside. The tunnel leaves a body 20 cm on either side, so the line has to be its middle.
import * as S from './public/shared.js';

const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
const EVERY = 3; // metres between two points of a bot's map in there

// The place on a crawl's line nearest to p: which leg, how far along the whole line, and how far beside it.
export function on(line, p) {
  let best = null, run = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], l = flat(a, b), t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[2] - a[2]) * (b[2] - a[2])) / (l * l)));
    const at = a.map((v, k) => v + (b[k] - v) * t), off = flat(at, p), up = Math.abs(at[1] - p[1]);
    if (up < 1.2 && (!best || off < best.off)) best = { leg: i, along: run + l * t, off };
    run += l;
  }
  return best && { ...best, long: run };
}
// the place `along` metres from the line's beginning
export function at(line, along) {
  for (let i = 1; i < line.length; i++) { const l = flat(line[i - 1], line[i]); if (along <= l || i === line.length - 1) return line[i - 1].map((v, k) => v + (line[i][k] - v) * Math.max(0, Math.min(1, along / l))); along -= l; }
}
// The crawl somebody is in, where there is no room to stand, or undefined.
export const inCrawl = (crawls, p) => crawls?.find((line) => (on(line, p)?.off ?? 9) < 0.8 && S.blocked([p[0], p[1] + 0.02, p[2]]));

// Adds the crawls to a map of points and links; `node` and `link` are the map's own. Returns which line each point inside one is on.
export function addCrawls(crawls, node, link) {
  const inside = new Map();
  for (const line of crawls ?? []) {
    let last = node(line[0], 0.3);
    for (let i = 1; i < line.length; i++) {
      const n = Math.ceil(flat(line[i - 1], line[i]) / EVERY);
      for (let s = 1; s <= n; s++) {
        const end = i === line.length - 1 && s === n, next = node(line[i - 1].map((v, k) => v + (line[i][k] - v) * s / n), end ? 0.3 : 0.05);
        if (!end) inside.set(next, line);
        link(last, next); link(next, last); last = next;
      }
    }
  }
  return inside;
}

// Where a bot steers that is in a crawl or about to go into one: { to, low }, or null when neither holds. It changes the bot's own notes, `a`.
//   crawls   the level's
//   going    whether it is following its path just now (somebody it fights may have drawn it away)
// In there it goes on to the far end, whatever it sees. It lines up in front of the mouth first.
const AHEAD = 0.8, NEAR = 3;
export function crawl(crawls, b, a, going) {
  if (!crawls) return null;
  const line = inCrawl(crawls, b.p);
  if (line) {
    const q = on(line, b.p);
    if (a.crawl?.line !== line) { // it has just come in: on the way its path leads, or back out by the nearer end
      const far = a.path?.findLast((p) => onLine(line, p)), way = far && Math.sign(on(line, far).along - q.along);
      a.crawl = { line, way: way || (q.along > q.long / 2 ? 1 : -1) };
    }
    return { to: at(line, q.along + a.crawl.way * AHEAD), low: true };
  }
  if (a.crawl) { // it has just come out: what is left of its path begins after the tunnel
    const was = a.crawl.line; a.crawl = null;
    while (a.path?.length && onLine(was, a.path[0])) a.path.shift();
    if (a.path && !a.path.length) { a.path = null; a.goalEnd = 0; }
    return null;
  }
  if (!going || !a.path || a.path.length < 2 || !b.ground) return null;
  for (const l of crawls) for (const [end, next] of [[l[0], l[1]], [l.at(-1), l.at(-2)]]) {
    if (Math.abs(b.p[1] - end[1]) > 1.2 || flat(b.p, end) > NEAR) continue;
    // on its way in: the next points of its path are in front of this mouth and then inside, or already inside
    if (!a.path.slice(0, 3).some((p) => inLine(l, p) && flat(p, end) < 2 * EVERY)) continue;
    const ux = (next[0] - end[0]) / flat(end, next), uz = (next[2] - end[2]) / flat(end, next);
    const along = (b.p[0] - end[0]) * ux + (b.p[2] - end[2]) * uz, side = Math.abs((b.p[0] - end[0]) * uz - (b.p[2] - end[2]) * ux), long = flat(end, next);
    if (along > long + 1) continue;
    // off the line it makes for the place in front; from there, and close to the line, straight in
    if (side > 0.15 && along > -0.3 && side > (long - along) * 0.25) return { to: end, low: flat(b.p, end) < 2 };
    while (a.path.length && !inLine(l, a.path[0])) a.path.shift();
    return { to: [end[0] + ux * (along + AHEAD), end[1], end[2] + uz * (along + AHEAD)], low: true };
  }
  return null;
}
const onLine = (l, p) => on(l, p)?.off < 0.05;
const inLine = (l, p) => { const q = on(l, p); return !!q && q.off < 0.05 && q.along > flat(l[0], l[1]) - 0.1 && q.along < q.long - flat(l.at(-2), l.at(-1)) + 0.1; };
