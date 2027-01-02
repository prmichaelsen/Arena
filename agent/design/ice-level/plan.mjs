// @scry.entry
// id: code.arena-ice-level-plan~63b3ab08
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:level-design", "level-design", "ice-level", "plan"]
// summary: >
//   Measures and draws the plan of ArenaCraft's ice level, whose places are in
//   ice-plan.js at the root of the repo. Run, it prints running
//   times from both bases, tries the leaps to the crow's nest ledges and both
//   crouch tunnels with the game's own movement, tunnel 1 with a sloped floor
//   and with steps, and draws the plan. Also: slope, steps, stuck going up, plan.svg, plan.png, balance, travel time, leap test, ASCII layout, chunks.
// rationale: >
//   The blockouts and the level are built from these numbers, and moving one
//   place changes how fair the level is.
// applies: >
//   moving anything on the ice level's plan, building its blockouts, building
//   the level
// seeded_questions:
//   - "Where does everything lie on the ice level?"
//   - "How fair is the ice level to both bases?"
//   - "ice level plan coordinates"
// @scry.entry.end
// What the plan of the ice level (ice-plan.js) is like to play.   node plan.mjs
// It prints the running times from both bases, tries the leaps and the crouch tunnels with the game's own move(), prints the
// plan as text and writes plan.svg. The places themselves are in ice-plan.js, which the game reads too.
import * as S from '../../../public/shared.js';
import level from '../../../level.js';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

import { CANYON, CAVERN, E, HALF_X, HALF_Z, W, nests, thin, ways } from '../../../ice-plan.js';
import { LEDGE, WATER } from '../../../ice-perch.js';
export { CANYON, CAVERN, E, HALF_X, HALF_Z, W, nests, thin, ways };
export const places = { 'big bridge, middle': [6, 0, 0], 'lower bridge, middle': [6, 0, -10], 'labyrinth, middle': [-2, 49, -10], 'north canyon, middle': [0, -41, 0], 'south canyon, middle': [-2, 70, 0], 'bridge 1 (high)': [-14, -85, 12], 'bridge 4 (high)': [44, 85, 12],
  'bridge 2, north end': [-18, 36.6, 12], 'bridge 1, north end': [-14, -78, 12] }; // where crouch tunnels 3 and 4 come up

// ---------- running times: the shortest way at 18 m/s, 9 crouched ----------
const RUN = level.rules.speed, key = (p) => p.join(), links = new Map();
const link = (a, b, t) => { if (!links.has(key(a))) links.set(key(a), []); links.get(key(a)).push([key(b), t]); };
const pace = (kind) => (kind === 'crouch' ? RUN * S.LOW_SPEED : RUN), reach = (a, b, kind) => Math.hypot(a[0] - b[0], a[1] - b[1]) / pace(kind);
for (const [, , pts, kind] of ways) for (let i = 1; i < pts.length; i++) { const [a, b] = [pts[i - 1], pts[i]], t = reach(a, b, kind); link(a, b, t); if (kind !== 'drop') link(b, a, t); }
// a place that is no corner of a way, as where crouch tunnels 3 and 4 begin and end: it is joined to the nearest way at its height, there where it is nearest
const joined = (p) => {
  let best = null;
  for (const [, , pts, kind] of ways) if (kind !== 'crouch' && kind !== 'drop') for (let i = 1; i < pts.length; i++) {
    const [a, b] = [pts[i - 1], pts[i]], dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz))), q = a.map((v, k) => v + (b[k] - v) * t), off = Math.hypot(p[0] - q[0], p[1] - q[1]);
    if (Math.abs(q[2] - p[2]) < 1 && (!best || off < best.off)) best = { off, a, b, q, kind };
  }
  for (const [u, v, k] of [[p, best.q], [best.q, best.a, best.kind], [best.q, best.b, best.kind]]) { link(u, v, reach(u, v, k)); link(v, u, reach(u, v, k)); } return best.q;
};
const onWay = (p) => ways.some((w) => w[3] !== 'crouch' && w[2].some((q) => key(q) === key(p)));
const spots = [...ways.filter((w) => w[3] === 'crouch').flatMap((w) => [w[2][0], w[2].at(-1)]), ...Object.values(places)].filter((p) => !onWay(p)).map((p) => [p, joined(p)]);
for (const [p, q] of spots) for (const [o, r] of spots) if (p !== o && Math.hypot(q[0] - r[0], q[1] - r[1]) < 12 && Math.abs(q[2] - r[2]) < 1) link(p, o, reach(p, q) + reach(q, r) + reach(r, o)); // two that are joined to the same stretch
export function times(from, skip) {
  const best = { [key(from)]: 0 }, open = [key(from)];
  while (open.length) { const k = open.sort((a, b) => best[a] - best[b]).shift(); for (const [to, t] of links.get(k) ?? []) { if (skip?.(k, to)) continue; if (best[k] + t < (best[to] ?? Infinity) - 1e-9) { best[to] = best[k] + t; open.push(to); } } }
  return best;
}
// how far a place is from a line of points, seen from above
const far = (x, z, pts) => { let d = Infinity; for (let i = 1; i < pts.length; i++) { const [a, c] = [pts[i - 1], pts[i]], vx = c[0] - a[0], vz = c[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * vx + (z - a[1]) * vz) / (vx * vx + vz * vz || 1))); d = Math.min(d, Math.hypot(x - a[0] - t * vx, z - a[1] - t * vz)); } return d; };
const main = process.argv[1] === fileURLToPath(import.meta.url);
if (main) {
  const a = times(W), b = times(E), s = (x) => x.toFixed(1).padStart(5), climbs = ['crouch tunnel 3', 'crouch tunnel 4'].map((n) => { const pts = ways.find((w) => w[0] === n)[2]; return new Set(pts.slice(1, -1).map(key)); }), none = (k, to) => climbs.some((c) => c.has(k) && c.has(to)), a0 = times(W, none), b0 = times(E, none);
  console.log('seconds from'.padEnd(24), ' west  east        without tunnels 3 and 4');
  for (const [n, p] of Object.entries(places)) console.log(n.padEnd(24), s(a[key(p)]), s(b[key(p)]), s(a[key(p)] - b[key(p)]), '  ', s(a0[key(p)]), s(b0[key(p)]));
  for (const [n, from, to] of [['bend of the south canyon to bridge 2', [-2, 70, 0], places['bridge 2, north end']], ['bend of the north canyon to bridge 1', [0, -41, 0], places['bridge 1, north end']]]) console.log(n.padEnd(40), s(times(from)[key(to)]), '   without', s(times(from, none)[key(to)]));
  const along = (...names) => { let d = 0; for (const n of names) { const pts = ways.find((w) => w[0] === n)[2]; for (let i = 1; i < pts.length; i++) d += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); } return d / RUN; };
  console.log('base to base: middle', s(along('west approach', 'big bridge', 'east approach')), 'north', s(along('north canyon')), 'south', s(along('south canyon')));

  // ---------- how much floor there is ----------
  const floor = { 'canyons, clefts and bases': ['open'], 'roofed approaches': ['roofed'], 'on top of the ice': ['high', 'tunnel'], 'labyrinth and stairs': ['under'], 'cavern bridges': ['bridge'] }; let sum = 0;
  for (const [n, kinds] of Object.entries(floor)) { let m2 = 0; for (let x = -HALF_X; x < HALF_X; x++) for (let z = -HALF_Z; z < HALF_Z; z++) if (ways.some((w) => kinds.includes(w[3]) && far(x + 0.5, z + 0.5, w[2]) < w[1] / 2)) m2++; sum += m2; console.log(n.padEnd(30), m2, 'm2'); }
  console.log('all floor'.padEnd(30), sum, 'm2');

  // ---------- leaps, with the game's own movement ----------
  const B = (x0, x1, z0, z1, top, h = 1) => ({ min: [x0, top - h, z0], max: [x1, top, z1], c: 0 });
  const nest = (n) => B(n.p[0] - n.size[0] / 2, n.p[0] + n.size[0] / 2, n.p[1] - n.size[1] / 2, n.p[1] + n.size[1] / 2, n.p[2]);
  const [bigW, lowW] = ['big bridge', 'lower bridge'].map((n) => ways.find((w) => w[0] === n)[1] / 2), front = (n) => Math.abs(n.p[1]) - n.size[1] / 2;
  const boxes = [B(-26, 38, -bigW, bigW, 0), B(6 - lowW, 6 + lowW, -27, 27, -10), ...nests.map(nest), B(...LEDGE.x, ...LEDGE.z, -0.38), B(-60, 60, -60, -27, 16, 60), B(-60, 60, 27, 60, 16, 60), B(20, 28, -40, -22.3, 16, 60), B(-16, -8, 22.3, 40, 16, 60)];
  S.setLevel({ ...level, levels: undefined, boxes, pads: [], items: [], spawns: [[0, 0, 0]], bogs: [{ x: -17.8, z: -19.5, r: 3.9, y: WATER }] });
  // runs from a place towards another and jumps at the edge (or `early` metres before it); the height it ends at
  const leap = (from, to, edge, axis, high) => {
    const e = { p: [from[0], from[2] + 0.02, from[1]], v: [0, 0, 0], ground: true }; let up = false;
    for (let i = 0; i < 400; i++) {
      const yaw = Math.atan2(e.p[0] - to[0], e.p[2] - to[1]), over = Math.sign(edge - (axis ? from[1] : from[0])) * (e.p[axis ? 2 : 0] - edge);
      const jump = !up && over > -0.6; up ||= jump;
      // in the air they hold forward while they would fall short, and pull back once they would go too far
      const gap = Math.hypot(e.p[0] - to[0], e.p[2] - to[1]), g = level.rules.gravity, left = (e.v[1] + Math.sqrt(Math.max(0, e.v[1] ** 2 + 2 * g * (e.p[1] - high)))) / g;
      const f = gap < 0.3 ? 0 : !e.ground && Math.hypot(e.v[0], e.v[2]) * left > gap ? -1 : 1;
      S.move(e, { f, s: 0, jump, yaw }, 1 / 125);
      if (up && e.ground) break;
    }
    return e.p[1];
  };
  const [n1, n2] = nests, say = (n, want, ...way) => console.log(n.padEnd(44), Math.abs(leap(...way, want) - want) < 0.1 ? 'lands' : 'cannot');
  say('big bridge to north nest', 2, [24, 4, 0], n1.p, -bigW, 1);
  say('north nest back to big bridge', 0, [24, -21.5, 2], [24, 0], -front(n1), 1);
  say('north nest down to lower bridge', -10, [25, -20.4, 2], [6, -20.4], n1.p[0] - n1.size[0] / 2, 0);
  say('big bridge to south nest', -4, [-12, -4, 0], n2.p, bigW, 1);
  say('south nest back up to big bridge', 0, [-12, 21.5, -4], [-12, 0], front(n2), 1);
  say('south nest down to lower bridge', -10, [-13, 20.4, -4], [6, 20.4], n2.p[0] + n2.size[0] / 2, 0);
  say('big bridge, a step off, to lower bridge', -10, [6, 0, 0], [6, 9], bigW, 1);
  // the firing ledge. Its water makes a jump from it low and slow; test-ice-perch.js tries two thousand ways off it on the level itself
  const HERE = [(LEDGE.x[0] + LEDGE.x[1]) / 2, LEDGE.z[1] - 2], big2 = ways.find((w) => w[0] === 'big bridge')[1] / 2, low2 = ways.find((w) => w[0] === 'lower bridge')[1] / 2;
  say('big bridge to firing ledge', -0.38, [-14, 0, 0], HERE, -big2, 1);
  say('firing ledge back to big bridge', 0, [HERE[0], LEDGE.z[0] + 0.5, -0.38], [HERE[0], 1 - big2], LEDGE.z[1], 1);
  say('firing ledge down to lower bridge', -10, [LEDGE.x[0] + 0.5, HERE[1], -0.38], [7 - low2, HERE[1]], LEDGE.x[1], 0);

  // ---------- a crouch tunnel, 1.2 m wide and 1.3 m high ----------
  S.setLevel({ ...level, levels: undefined, boxes: [B(-5, 5, -40, 20, 0), B(-5, -0.6, -20, 0, 6, 6), B(0.6, 5, -20, 0, 6, 6), B(-0.6, 0.6, -20, 0, 6, 4.7)], pads: [], items: [], spawns: [[0, 0, 0]] });
  for (const crouch of [true, false]) {
    const e = { p: [0, 0.02, 4], v: [0, 0, 0], ground: true }; let t = 0;
    while (t < 6 && e.p[2] > -20.5) { S.move(e, { f: 1, s: 0, jump: false, crouch, yaw: 0 }, 1 / 125); t += 1 / 125; }
    console.log(`crouch tunnel of 20 m, ${crouch ? 'crouched' : 'standing'}`.padEnd(44), e.p[2] <= -20.5 ? `through in ${t.toFixed(1)} s` : 'cannot get in');
  }

  // ---------- the crouch tunnels on their own slopes: with a sloped floor, and with steps ----------
  for (const which of ['crouch tunnel 1', 'crouch tunnel 3', 'crouch tunnel 4']) {
  const own = ways.find((w) => w[0] === which)[2], t1 = own[1][2] > own[2][2] ? own : [...own].reverse(), LONG = Math.hypot(t1[2][0] - t1[1][0], t1[2][1] - t1[1][1]), DROP = t1[1][2] - t1[2][2], HEAD = 1.3;
  const V = (x0, x1, y0, y1, z0, z1) => ({ min: [x0, y0, z0], max: [x1, y1, z1], c: 0 }), at = (z) => DROP * Math.max(-LONG, Math.min(0, z)) / LONG;
  const sides = [V(-6, -0.6, -DROP, 8, -LONG, 0), V(0.6, 6, -DROP, 8, -LONG, 0)], cut = (n, f) => Array.from({ length: n }, (_, i) => f(-LONG * (i + 1) / n, -LONG * i / n));
  const rows1 = Math.ceil((LONG + 40) / 2) + 1, z0 = -LONG - 20;
  const shapes = {
    'sloped floor': { boxes: [...sides, ...cut(76, (a, b) => V(-0.6, 0.6, at(b) + HEAD, 8, a, b))], ground: { x: -15, z: z0, step: 2, w: 16, d: rows1, h: Array.from({ length: rows1 * 16 }, (_, k) => at(z0 + 2 * Math.floor(k / 16))) } },
    'steps': { boxes: [...sides, V(-6, 6, -20, 0, 0, 20), V(-6, 6, -20, -DROP, -LONG - 20, -LONG), ...cut(80, (a, b) => V(-0.6, 0.6, -20, at(a), a, b)), ...cut(80, (a, b) => V(-0.6, 0.6, at(b) + HEAD, 8, a, b))] },
  };
  for (const [n, shape] of Object.entries(shapes)) for (const down of [true, false]) {
    S.setLevel({ ...level, levels: undefined, pads: [], items: [], spawns: [[0, 0, 10]], ...shape });
    const e = { p: down ? [0, 0.05, 4] : [0, 0.05 - DROP, -LONG - 4], v: [0, 0, 0], ground: true }, past = () => (down ? e.p[2] < -LONG - 1 : e.p[2] > 1); let t = 0;
    while (t < 12 && !past()) { S.move(e, { f: 1, s: 0, jump: false, crouch: true, yaw: down ? 0 : Math.PI }, 1 / 125); t += 1 / 125; }
    console.log(`${which}, ${n}, ${down ? 'down' : 'up'}`.padEnd(44), past() ? `through in ${t.toFixed(1)} s` : 'stuck');
  }
  }

  // ---------- plan.svg ----------
  const K = 6, X = (x) => (x + HALF_X + 6) * K, Z = (z) => (z + HALF_Z + 6) * K, o = [];
  const COL = { open: '#8fd6ef', roofed: '#5fa9c9', high: '#ffffff', tunnel: '#d9c8ff', under: '#3f5f9a', crouch: '#ff8a1f', bridge: '#ffd35a', drop: '#ff5a3c', cave: '#9ff5c0' };
  const line = ([, w, pts, kind], extra = '') => `<polyline fill="none" stroke="${COL[kind]}" stroke-width="${Math.max(w, 1.6) * K}" stroke-linejoin="round" stroke-linecap="${kind === 'bridge' ? 'butt' : 'round'}" points="${pts.map((p) => `${X(p[0])},${Z(p[1])}`).join(' ')}" ${extra}/>`;
  const text = (x, z, t, size = 15, c = '#06222f', more = '') => o.push(`<text x="${X(x)}" y="${Z(z)}" font-size="${size}" fill="${c}" text-anchor="middle" font-weight="600" ${more}>${t}</text>`);
  const pick = (...k) => ways.filter((w) => k.includes(w[3]));
  o.push(`<rect width="100%" height="100%" fill="#0b1c2a"/><rect x="${X(-HALF_X)}" y="${Z(-HALF_Z)}" width="${2 * HALF_X * K}" height="${2 * HALF_Z * K}" rx="60" fill="#2f6f8d"/>`);
  for (const w of pick('open', 'roofed')) o.push(line(w));
  for (const w of pick('under', 'drop')) o.push(line(w, 'opacity=".95"'));
  o.push(`<ellipse cx="${X(CAVERN.x)}" cy="${Z(CAVERN.z)}" rx="${CAVERN.rx * K}" ry="${CAVERN.rz * K}" fill="#07121c" stroke="#bfe9f7" stroke-width="4"/>`);
  const [big, low] = pick('bridge'); o.push(line(low, 'opacity=".65"'), line(big));
  for (const n of nests) o.push(`<rect x="${X(n.p[0] - n.size[0] / 2)}" y="${Z(n.p[1] - n.size[1] / 2)}" width="${n.size[0] * K}" height="${n.size[1] * K}" fill="#ff70e4"/>`);
  for (const w of pick('cave')) o.push(line(w)); o.push(`<rect x="${X(LEDGE.x[0])}" y="${Z(LEDGE.z[0])}" width="${(LEDGE.x[1] - LEDGE.x[0]) * K}" height="${(LEDGE.z[1] - LEDGE.z[0]) * K}" fill="${COL.cave}"/>`);
  for (const w of pick('high', 'tunnel')) o.push(line([w[0], w[1] * 0.55, w[2], w[3]], 'opacity=".9"'));
  for (const w of pick('crouch')) o.push(line(w, 'stroke-dasharray="12 7"'));
  for (const [p, c] of [[W, '#ff70e4'], [E, '#10c4ec']]) o.push(`<circle cx="${X(p[0])}" cy="${Z(p[1])}" r="${10 * K}" fill="${c}" opacity=".85"/>`);
  for (const [n, x, z] of thin) { o.push(`<rect x="${X(x) - 13}" y="${Z(z) - 13}" width="26" height="26" rx="5" fill="#eafcff" stroke="#06222f" stroke-width="2"/>`); text(x, z + 0.9, n, 17); }
  text(W[0], W[1] + 1, 'WEST', 20); text(E[0], E[1] + 1, 'EAST', 20);
  text(-48, -52, 'north canyon', 17, '#06222f', `transform="rotate(-44 ${X(-48)} ${Z(-52)})"`); text(77, -35, 'north canyon', 17, '#06222f', `transform="rotate(25 ${X(77)} ${Z(-35)})"`);
  text(-50, 57, 'south canyon', 17, '#06222f', `transform="rotate(-42 ${X(-50)} ${Z(57)})"`); text(70, 54, 'south canyon', 17, '#06222f', `transform="rotate(-47 ${X(70)} ${Z(54)})"`);
  text(-10, 1, 'big bridge', 17); text(6, 17, 'lower', 15, '#fff'); text(6, 19.5, 'bridge', 15, '#fff'); text(-19, -13.6, 'firing ledge', 14, '#9ff5c0'); text(24, -15, 'north nest', 14, '#ffb6f2'); text(-11, 16.5, 'south nest', 14, '#ffb6f2');
  for (const [t, x, z] of [['1', -14, -55], ['2', -18, 74], ['3', 48, -62], ['4', 44, 70]]) { o.push(`<circle cx="${X(x)}" cy="${Z(z)}" r="13" fill="#06222f"/>`); text(x, z + 0.9, t, 17, '#fff'); }
  const key_ = [['open', 'canyon or cleft, open to the sky'], ['roofed', 'roofed approach'], ['high', 'on top of the ice, 12 m up; 1 and 4 are open bridges'], ['tunnel', 'bridges 2 and 3, closed tunnels of ice'], ['under', 'labyrinth and stairs, 10 m down'], ['crouch', 'crouch tunnel, 1.3 m high'], ['bridge', 'bridges in the cavern'], ['drop', 'hole down to the labyrinth'], ['cave', 'cave and firing ledge']];
  const H = (2 * HALF_Z + 12) * K, WW = (2 * HALF_X + 12) * K;
  key_.forEach(([k, t], i) => { const x = 50 + (i % 3) * 460, y = H + 24 + Math.floor(i / 3) * 34; o.push(`<rect x="${x}" y="${y - 14}" width="34" height="16" fill="${COL[k]}"/><text x="${x + 44}" y="${y}" font-size="16" fill="#eafcff">${t}</text>`); });
  o.push(`<text x="970" y="${H + 116}" font-size="16" fill="#eafcff">b to f: thin ice. Bar: 50 m</text><rect x="1200" y="${H + 84}" width="${50 * K / 2 * 0.5}" height="0" />`);
  o.push(`<rect x="${X(60)}" y="${Z(86.5)}" width="${50 * K}" height="5" fill="#fff"/>`);
  writeFileSync(new URL('plan.svg', import.meta.url), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WW} ${H + 126}" width="${WW}" height="${H + 126}" font-family="system-ui,sans-serif">${o.join('\n')}</svg>\n`);

  // ---------- the plan as text: one letter is 3.3 by 6.9 m ----------
  const cols = 70, rows = 26;
  const out = [];
  for (let r = 0; r < rows; r++) { let l = ''; for (let c = 0; c < cols; c++) {
    const x = -HALF_X + (c + 0.5) * 2 * HALF_X / cols, z = -HALF_Z + (r + 0.5) * 2 * HALF_Z / rows, on = (kind, pad = 0) => ways.some((w) => w[3] === kind && far(x, z, w[2]) < Math.max(w[1] / 2, 1.7) + pad);
    const inC = ((x - CAVERN.x) / CAVERN.rx) ** 2 + ((z - CAVERN.z) / CAVERN.rz) ** 2 < 1;
    l += Math.hypot(x - W[0], z - W[1]) < 9 ? 'W' : Math.hypot(x - E[0], z - E[1]) < 9 ? 'E' : inC && nests.some((n) => Math.hypot(x - n.p[0], z - n.p[1]) < 3.3) ? 'n' : inC ? (Math.abs(z) < 5 ? '=' : Math.abs(x - 6) < 4 ? '|' : ' ') : on('tunnel') ? 'T' : on('high') ? '+' : on('crouch') ? 'c' : on('cave') ? 'o' : on('open') ? '.' : on('roofed') ? '-' : '#';
  } out.push(l); }
  console.log('\n' + out.join('\n'));
}
