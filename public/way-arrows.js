// @scry.entry
// id: code.arena-way-arrows~cd23694e
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:objective-marks", "objective-marks", "topic:hud", "hud", "way-arrows"]
// summary: >
//   Where the mark of an objective goes that cannot be seen in ArenaCraft, in every match mode: round the edge of the screen, with an arrow that
//   points the way to turn. To the side it is on while it is beside you; then down that side and along the bottom as it gets behind you, where
//   the arrow becomes a U-turn to the shorter side. Keeps marks apart, clear of the health, the score and the buttons of a phone, and within 16:9
//   on a wider screen. Also: way-arrows.js, seek(), spread(), hudOf(), objective pointer, off-screen arrow, direction to objective, turn
//   around, behind you, BEHIND, edge of the screen, king of the hill arrow, flag arrow, bomb arrow.
// rationale: >
//   A mark that only sat at the edge did not say which way to turn, and least of all for something behind you (asked for on 2027-01-02).
// applies: >
//   changing where the marks of objectives go at the edge of the screen, changing their arrow, adding something to the screen that marks must not cover, using what hudOf() gives (test-radar.js does)
// seeded_questions:
//   - "How does the arrow to an objective out of view work in ArenaCraft?"
//   - "What does a mark show when the objective is behind me?"
//   - "arena objective arrow edge of screen"
// @scry.entry.end
// Plain numbers in and out, so that test-way-arrows.js can check it without a browser; objective.js draws it. Places on the screen are in px from
// its middle, right and down being +. Angles are in radians from straight ahead, + to the right.

export const BEHIND = 130 * Math.PI / 180; // from this far round on a mark is on the bottom edge; 180 degrees is the middle of it
const LATER = 10 * Math.PI / 180; // the U-turn comes this much later than that and goes at BEHIND, and its side changes only this far past the middle: no flicker
const RIM = 0.92, NARROW = 0.82, HIGH = 0.78; // a mark further out than this share of the view counts as out of it

// How big things are, and the edges marks keep to. `hud`: see hudOf().
export function edges(w, h, hud) {
  const small = Math.min(w, h) < 560, half = Math.min(w, h * 16 / 9) / 2, disc = small ? 24 : 30;
  return { small, disc, gap: small ? 74 : 104, x: half - (small ? 50 : Math.max(70, half * 0.09)), top: Math.max(small ? 110 : 150, (hud.top ?? 0) + disc + 8) - h / 2, bottom: Math.max(small ? 68 : 130, hud.floor - h / 2 - (small ? 50 : 62)), hud, w, h };
}
// What of the screen is taken: `floor`, the top of the health and the gun, of the text about a gun just picked up, and on an upright phone of its buttons; `keys`: the buttons at the lower
// left or right of a phone or tablet (`side`, -1 or 1), each as [how far it reaches in from that side, top] in px of the page; `top`: where the compass bar and the coordinates under it end (compass.js); `radar`: the radar at the upper right (radar.js), as [left, bottom], when there is one.
export function hudOf(doc, w, h) {
  const box = (e) => { const r = e?.getBoundingClientRect(); return r?.width && r.height ? r : null; }, dash = box(doc.getElementById('dash'));
  const low = [...doc.querySelectorAll('#touch button')].map(box).filter((r) => r && r.top > h * 0.3), side = low.length && low[0].left + low[0].right > w ? 1 : -1; // not those in the row at the top
  const keys = low.map((r) => [side < 0 ? r.right : w - r.left, r.top]);
  const radar = box(doc.getElementById('radar'));
  const bar = box(doc.getElementById('compass')), where = bar && box(doc.getElementById('where'));
  return { top: Math.max(bar?.bottom ?? 0, where?.bottom ?? 0), floor: Math.min(dash?.top ?? h - 20, box(doc.getElementById('pick'))?.top ?? h, ...(w < h ? keys.map((r) => r[1]) : [])), keys, side, radar: radar && [radar.left, radar.bottom] };
}

// Where the place `c` is, for somebody who looks along -z: [right, up, towards them]. `tan`: the tangent of half the height of their view.
// `was`: what this gave the last time, for the same mark. { out: false, x, y } when it is in view, else { out, x, y, arrow, back, side, turn }:
//   arrow: which way the arrow points, 0 up, + to the right; back: it is behind them, and the arrow is a U-turn to `side`; turn: how far to turn
export function seek(c, tan, e, was) {
  const wide = tan * e.w / e.h, far = Math.hypot(c[0], c[2]), turn = Math.atan2(c[0], -c[2]), ahead = c[2] < -0.05, rim = e.w < 700 ? NARROW : RIM;
  const x = ahead ? c[0] / -c[2] / wide : Infinity, y = ahead ? -c[1] / -c[2] / tan : Infinity;
  if (Math.abs(x) <= rim && Math.abs(y) <= HIGH) return { out: false, x: x * e.w / 2, y: y * e.h / 2 };
  const half = Math.atan(rim * wide), t = Math.abs(turn), keep = (v, a, b) => Math.max(a, Math.min(b, v));
  if (t <= half) return { out: true, x: keep(x * e.w / 2, -e.x, e.x), y: y < 0 ? e.top : e.bottom, arrow: y < 0 ? 0 : Math.PI, back: false, side: Math.sign(turn) || 1, turn }; // right ahead, above or below
  let side = turn < 0 ? -1 : 1; if (was?.back && side !== was.side && Math.PI - t < LATER) side = was.side;
  const level = keep(-c[1] / Math.max(0.1, far) / Math.cos(half) / tan * e.h / 2, e.top, e.bottom); // as high on the edge as it is above or below me
  const k = keep((t - Math.PI / 2) / (BEHIND - Math.PI / 2), 0, 1), at = Math.sign(turn) || 1;
  return { out: true, x: at * e.x * Math.min(1, (Math.PI - t) / (Math.PI - BEHIND)), y: level + (e.bottom - level) * k * k * (3 - 2 * k), arrow: side * Math.PI / 2, back: t > (was?.back ? BEHIND : BEHIND + LATER), side, turn };
}

// The way round the edge as straight pieces [x, y, x, y], from the middle of the top by the left side and the bottom to the middle of the top again. Where the
// buttons are, at the lower left or right, it goes round them, when there are any above the bottom edge, or stops there and goes on beyond them where that leads
// over the crosshair. At the upper right it goes round the radar.
function path(e) {
  const r = e.hud.radar, cut = r ? [r[0] - e.w / 2 - e.disc - 8, r[1] - e.h / 2 + e.disc + 8] : [Infinity, -Infinity], round = cut[0] < e.x && cut[1] > e.top, high = round ? cut[1] : e.top;
  const end = round ? [[e.x, high, cut[0], high], [cut[0], high, cut[0], e.top], [cut[0], e.top, 0, e.top]] : [[e.x, e.top, 0, e.top]];
  // one lower corner: `from`, how far from the middle the bottom edge begins; `down`, how far down the side goes; `over`, the piece above the buttons and the one down beside them
  const corner = (s, start) => {
    const b = e.hud.side === s ? e.hud.keys : [], inner = e.w / 2 - Math.max(...b.map((k) => k[0])) - e.disc - 12, top = Math.max(start, Math.min(...b.map((k) => k[1])) - e.h / 2 - e.disc - 20);
    if (!(top < e.bottom && inner < e.x)) return { from: e.x, down: e.bottom, over: [] };
    return { from: inner, down: top, over: inner > 60 ? [[s * e.x, top, s * inner, top], [s * inner, top, s * inner, e.bottom]] : [] };
  };
  const a = corner(-1, e.top), z = corner(1, high), back = z.over.map(([ax, ay, bx, by]) => [bx, by, ax, ay]).reverse();
  return [[0, e.top, -e.x, e.top], [-e.x, e.top, -e.x, a.down], ...a.over, [-a.from, e.bottom, z.from, e.bottom], ...back, [e.x, z.down, e.x, high], ...end].map((q) => ({ q, n: Math.hypot(q[2] - q[0], q[3] - q[1]) }));
}
const on = ({ q: [ax, ay, bx, by], n }, u) => { const k = n ? Math.max(0, Math.min(1, u / n)) : 0; return [ax + (bx - ax) * k, ay + (by - ay) * k]; };
// how far along `l` the point nearest to x, y is, and the point that far along
function along(l, x, y) {
  let best = 0, near = Infinity, gone = 0;
  for (const s of l) { const [ax, ay, bx, by] = s.q, u = s.n ? Math.max(0, Math.min(s.n, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / s.n)) : 0, [px, py] = on(s, u), d = Math.hypot(px - x, py - y); if (d < near - 1e-6) { near = d; best = gone + u; } gone += s.n; }
  return best;
}
const spot = (l, u) => { for (const s of l) { if (u <= s.n || s === l.at(-1)) return on(s, u); u -= s.n; } };
// Puts the marks `list` of seek() that are out of view apart, each as near to its place as can be. `was`: what this gave the last time, the marks'
// keys in their order, so that two at the same place do not change over and over. Sets x and y.
export function spread(list, e, was = []) {
  const l = path(e), long = l.reduce((n, s) => n + s.n, 0), rank = new Map(was.map((k, i) => [k, i])), all = list.filter((p) => p.out).map((p) => ({ p, u: along(l, p.x, p.y) }));
  all.sort((a, b) => (Math.abs(a.u - b.u) < 14 && rank.has(a.p.key) && rank.has(b.p.key) ? rank.get(a.p.key) - rank.get(b.p.key) : a.u - b.u));
  const gap = Math.min(e.gap, long / (all.length + 1)), last = long - gap / 2;
  for (let n = 0; n < 50; n++) {
    let moved = false;
    for (let i = 1; i < all.length; i++) for (let k = Math.max(0, i - 2); k < i; k++) { // the next but one too: round a corner it can be nearer than along the way
      const a = spot(l, all[k].u), b = spot(l, all[i].u), d = all[i].u < all[k].u ? gap : (i - k > 1 ? 2.5 * e.disc : gap) - Math.hypot(a[0] - b[0], a[1] - b[1]); if (d > 0.5) { all[i].u += d / 2; all[k].u -= d / 2; moved = true; }
    }
    if (all.length > 1) { all[0].u = Math.max(all[0].u, gap / 2); all.at(-1).u = Math.min(all.at(-1).u, last); } // not over each other where the line begins and ends
    if (!moved) break;
  }
  for (const { p, u } of all) [p.x, p.y] = spot(l, u);
  return all.map((a) => a.p.key);
}

// What is drawn round the icon, in a box of 100 by 100 with the icon in its middle: a dark disc, and on it a point that says where to, or over it
// a U-turn. The point is drawn upwards and turned, the U-turn to the right and mirrored.
const DISC = 'M50 28a22 22 0 1 1 0 44a22 22 0 1 1 0-44Z', POINT = 'M50 5L69 30A27 27 0 0 0 31 30Z', UTURN = 'M36 24V13a11 11 0 0 1 22 0v5M48 12l10 12 10-12';
export function badge(doc) {
  const make = (tag, at, ...kids) => { const el = doc.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) el.setAttribute(k, at[k]); el.append(...kids); return el; };
  return make('svg', { class: 'way', viewBox: '0 0 100 100', 'aria-hidden': 'true' }, make('path', { class: 'disc', d: DISC }), make('path', { class: 'point', d: POINT }), make('g', { class: 'uturn' }, make('path', { d: UTURN }), make('path', { d: UTURN })));
}
// Turns the arrow of `way`, a badge(), for what seek() said
export function aim(way, p) {
  way.classList.toggle('back', p.back); const how = p.back ? `scale(${p.side},1)` : `rotate(${Math.round(p.arrow * 180 / Math.PI)}deg)`, part = way.children[p.back ? 2 : 1]; if (part.style.transform !== how) part.style.transform = how;
}
