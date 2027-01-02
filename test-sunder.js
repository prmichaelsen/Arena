// Walks every route of Sunder both ways, throws every pad, and checks spawns and pickups.
import assert from 'node:assert/strict';
import * as S from './public/shared.js';
import level from './level.js';
import { graph, route } from './paths.js';
import { HEAD, headOf } from './public/head.js';
S.checkLevel(level);
const l = S.allLevels(level).find((x) => x.id === 'sunder'); S.setLevel(l);
const DT = 1 / 125, idle = { f: 0, s: 0, jump: false, yaw: 0 }, bad = [];
const body = (p) => ({ p: [p[0], p[1] + 0.05, p[2]], v: [0, 0, 0], ground: false });
for (const way of l.ways) for (const route of [way, [...way].reverse()]) {
  const e = body(route[0]); for (let i = 0; i < 60; i++) S.move(e, idle, DT);
  if (Math.abs(e.p[1] - route[0][1]) > 1) { bad.push(`start ${route[0]} is at ${e.p.map((v) => v.toFixed(1))}`); continue; }
  for (const to of route.slice(1)) {
    e.v = [0, 0, 0]; let t = 0, d;
    while ((d = Math.hypot(to[0] - e.p[0], to[2] - e.p[2])) > 0.7 && t < 20) { S.move(e, { ...idle, f: d > 3 ? 1 : 0.5, crouch: false, yaw: Math.atan2(e.p[0] - to[0], e.p[2] - to[2]) }, DT); t += DT; if (e.p[1] < -3) break; }
    e.v = [0, e.v[1], 0]; for (let i = 0; i < 100; i++) S.move(e, idle, DT);
    if (d > 0.7 || Math.abs(e.p[1] - to[1]) > 1.1) { bad.push(`route ${route[0]} -> stuck at ${e.p.map((v) => v.toFixed(1))} heading for ${to}`); break; }
  }
}
for (const pad of l.pads) {
  const e = body(pad.p); S.move(e, idle, DT); for (let t = 0; !e.ground && t < 6; t += DT) S.move(e, idle, DT);
  if (Math.hypot(e.p[0] - pad.to[0], e.p[2] - pad.to[2]) > 3 || Math.abs(e.p[1] - pad.to[1]) > 0.3) bad.push(`pad ${pad.p} ended at ${e.p.map((v) => v.toFixed(1))}, wanted ${pad.to}`);
}
// the grav lift: from the middle of the map, and still on top of the pink tower once they have slid to a stop
{
  const lift = l.pads.find((p) => p.to[1] === 26 && p.p[1] === 0), e = body(lift.p ?? [0, 0, 0]);
  S.move(e, idle, DT); let t = 0; for (; !e.ground && t < 6; t += DT) S.move(e, idle, DT);
  for (let i = 0; i < 250; i++) S.move(e, idle, DT);
  if (Math.abs(e.p[1] - 26) > 0.2) bad.push(`grav lift rider ends at ${e.p.map((v) => v.toFixed(1))}`);
  console.log(`grav lift: ${t.toFixed(2)} s, stops at ${e.p.map((v) => v.toFixed(1))}`);
  // and it still lands on the tower when they push a direction all the way there
  for (const [f, s] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const r = body(lift.p); S.move(r, idle, DT);
    for (let k = 0; (!r.ground && k < 6 / DT) || k < 1; k++) S.move(r, { ...idle, f, s, yaw: -Math.PI / 2 }, DT);
    if (r.p[1] < 22 || r.p[0] < 103) bad.push(`grav lift rider holding ${f},${s} lands at ${r.p.map((v) => v.toFixed(1))}`);
  }
}
// the low wall along the front of the pink tower's top, for whoever snipes there
{
  const lift = l.pads.find((p) => p.to[1] === 26 && p.p[1] === 0), east = -Math.PI / 2, west = Math.PI / 2, wall = l.boxes.find((b) => b.min[0] === 100 && b.min[1] === 26 && b.max[0] < 101);
  // whoever is thrown up there still lands behind it, whatever they push, for how long, and wherever on the pad they stood; hard to a side, some always missed the tower
  for (const [ox, oz] of [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]]) for (let k = 0; k < 24; k++) for (const [a, b] of [[0, 9], [0, 1], [1, 2], [1, 9], [1.7, 9]]) {
    if (b - a === 9 && Math.abs(Math.sin(k * Math.PI / 12)) > 0.8) continue;
    const e = body([lift.p[0] + ox, 0, lift.p[2] + oz]); S.move(e, { ...idle, yaw: east }, DT);
    for (let t = 0; !e.ground && t < 6; t += DT) S.move(e, t >= a && t < b ? { ...idle, f: Math.cos(k * Math.PI / 12), s: Math.sin(k * Math.PI / 12), yaw: east } : { ...idle, yaw: east }, DT);
    const land = [...e.p]; for (let i = 0; i < 250; i++) S.move(e, idle, DT);
    if (Math.abs(e.p[1] - 26) > 0.1 || land[0] < wall.max[0]) bad.push(`grav lift rider pushing ${k * 15} degrees from ${a} to ${b} s lands at ${land.map((v) => v.toFixed(1))} and ends at ${e.p.map((v) => v.toFixed(1))}`);
  }
  // nobody walks off the front, forwards, backwards or sideways, standing, crouched or with speed
  for (let z = -23; z <= -4; z += 0.5) for (const side of [-0.7, 0, 0.7]) for (const [f, s, yaw] of [[1, 0, west], [-1, 0, east], [0, 1, 0], [0, -1, Math.PI]]) for (const extra of [{}, { crouch: true }, { swift: true }]) {
    const e = Object.assign(body([104, 26, z]), extra.swift ? { swift: true } : {}); for (let i = 0; i < 20; i++) S.move(e, idle, DT);
    for (let i = 0; i < 250; i++) S.move(e, { ...idle, f, s, yaw: yaw + side * (z < -13 ? 1 : 0.3), crouch: !!extra.crouch }, DT);
    if (e.p[0] < wall.max[0] || (e.p[1] < 25.9 && e.p[0] < 106)) bad.push(`walks off the front of the pink tower at z ${z}, to ${e.p.map((v) => v.toFixed(1))}`);
  }
  // crouched behind it nobody can be hit from the ground, a walkway or a nest; standing they can, and can shoot back
  const near = wall.max[0] + S.HALF + 0.01, sees = (a, b) => { const d = b.map((v, i) => v - a[i]), n = Math.hypot(...d); return S.rayWorld(a, d.map((v) => v / n)) >= n - 0.01; };
  const spots = [...l.ways.flatMap((w) => w.slice(1).flatMap((b, i) => [0, 0.25, 0.5, 0.75, 1].map((t) => w[i].map((v, c) => v + (b[c] - v) * t)))), ...l.spawns, ...l.items.map((i) => i.p), ...Object.values({ a: [-108, 22, -84], b: [24, 26, -75], c: [36, 26, -76] })].filter((p) => p[0] < 100);
  let over = 0;
  for (const p of spots) for (let z = -23; z <= -4; z++) for (const x of [near, near + 1]) { // right at it, and a step back
    const eye = [p[0], p[1] + S.EYE, p[2]], head = headOf([x, 26, z], Math.atan2(x - p[0], z - p[2]), true), r = HEAD - 0.01;
    if (x === near && sees(eye, [x, 26 + S.EYE, z])) over++;
    for (const t of [[x - 0.5, 27.1, z - 0.5], [x - 0.5, 27.1, z + 0.5], [x + 0.5, 27.1, z - 0.5], [x + 0.5, 27.1, z + 0.5], [x, 26.6, z], ...[[r, 0, 0], [-r, 0, 0], [0, r, 0], [0, 0, r], [0, 0, -r]].map((q) => q.map((v, i) => v + head[i]))]) if (sees(eye, t)) { bad.push(`${p} can hit someone crouched behind the pink tower's wall at z ${z}`); break; }
  }
  if (over < spots.length * 2) bad.push(`someone standing at the pink tower's wall sees almost nothing: ${over}`);
  console.log(`pink tower wall: ${over} lines of fire over it from ${spots.length} places, standing; none, crouched`);
}
// the orange lift: the same throw, to the top of the orange corner by its sniper; no push on the way takes a rider off the map
{
  const lift = l.pads.find((p) => p.to[1] === 22 && p.path), sniper = l.items.find((i) => i.gun === 'sniper' && i.p[0] < -100).p;
  const yaw = Math.atan2(lift.p[0] - lift.to[0], lift.p[2] - lift.to[2]);
  const ride = (f, s) => { const e = body(lift.p); S.move(e, idle, DT); let t = 0; for (; !e.ground && t < 8 && e.p[1] > -3; t += DT) S.move(e, { ...idle, f, s, yaw }, DT); return [e, t]; };
  const [e, t] = ride(0, 0);
  if (Math.hypot(e.p[0] - sniper[0], e.p[2] - sniper[2]) > 4) bad.push(`orange lift lands at ${e.p.map((v) => v.toFixed(1))}, far from its sniper`);
  for (let i = 0; i < 250; i++) S.move(e, idle, DT);
  if (Math.abs(e.p[1] - 22) > 0.2) bad.push(`orange lift rider ends at ${e.p.map((v) => v.toFixed(1))}`);
  console.log(`orange lift: ${t.toFixed(2)} s, stops at ${e.p.map((v) => v.toFixed(1))}`);
  for (let k = 0; k < 16; k++) {
    const [r] = ride(Math.cos(k * Math.PI / 8), Math.sin(k * Math.PI / 8)); for (let i = 0; i < 250; i++) S.move(r, idle, DT);
    // (one who holds hard left all the way meets the crow's nest, and drops to the ground under it)
    if (r.p[1] < -0.2 || (k % 4 === 0 && k !== 12 && r.p[1] < 13)) bad.push(`orange lift rider pushing ${k * 22.5} degrees ends at ${r.p.map((v) => v.toFixed(1))}`);
  }
}
for (const [what, list] of [['spawn', l.spawns], ['item', l.items.map((i) => i.p)]]) for (const s of list) {
  const e = body(s); if (S.blocked(e.p)) { bad.push(`${what} ${s} is inside a box`); continue; }
  for (let i = 0; i < 125; i++) S.move(e, idle, DT);
  if (Math.abs(e.p[1] - s[1]) > 0.2) bad.push(`${what} ${s} settles at ${e.p[1].toFixed(1)}`);
}
// every nest can be shot at from the places the design names, and they are far off
const nest = { gatehouse: [-108, 22, -84], gateEdge: [-113, 22, -80], crown: [24, 26, -75], shrine: [86, 17, 52], cab: [-39, 18, 62], tower: [117, 26, -11] };
// (on the pink tower only a head shows over the wall along its front; the Shelf sees the Gatehouse's south edge; the crow's nest and its funnel hide the rest)
const from = { gatehouse: ['crown'], gateEdge: ['shelf'], crown: ['gatehouse', 'shrine', 'cab'], shrine: ['crown', 'tower'], cab: ['gatehouse', 'shrine'], tower: ['crown', 'shrine'] };
const stand = { ...nest, shelf: [-36, 9, -66] };
// someone standing within a few metres of a place sees someone within a few metres of another
const about = ([x, y, z], h) => { const out = []; for (let i = -5; i <= 5; i++) for (let k = -5; k <= 5; k++) out.push([x + i, y + h, z + k]); return out.filter((p) => !S.blocked([p[0], y + 0.05, p[2]]) && S.rayWorld([p[0], y + 0.5, p[2]], [0, -1, 0]) < 0.7); };
for (const [to, list] of Object.entries(from)) for (const f of list) {
  const targets = about(nest[to], to === 'tower' ? 1.5 : 1), eyes = about(stand[f], S.EYE);
  let far = 0;
  for (const a of eyes) for (const b of targets) {
    const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], n = Math.hypot(...d);
    if (S.rayWorld(a, d.map((v) => v / n)) >= n) far = Math.max(far, n);
  }
  if (!far) bad.push(`${f} cannot see ${to}`); else console.log(`${f} -> ${to}: ${far.toFixed(0)} m`);
}
// the floating stones stop shots from every side, and people who fall or fly into them
for (const [name, [x, y, z]] of Object.entries({ 'ridge rock': [-62, 24, -24], 'big ridge rock': [-50, 30, -14], 'east ridge rock': [21, 31, 30], 'golden stone': [86, 38, 52], 'crane load': [-32, 24, 33.5], needle: [24, 45, -74] })) {
  for (const [i, k] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (S.rayWorld([x - i * 8, y, z - k * 8], [i, 0, k]) > 8) bad.push(`a shot goes through the ${name}`);
  const e = body([x, y - 0.9, z + 9]); let near = 9;
  for (let i = 0; i < 300; i++) { e.v[1] = 0; e.p[1] = y - 0.9; S.move(e, { ...idle, f: 1 }, DT); near = Math.min(near, e.p[2] - z); }
  if (near < 0.4) bad.push(`someone flies through the ${name}`);
  const f = body([x, y + 14, z]); for (let i = 0; i < 400 && !f.ground; i++) S.move(f, idle, DT);
  if (f.p[1] < y) bad.push(`someone falls through the ${name} to ${f.p[1].toFixed(1)}`);
}
// about 250 by 200 m, edge to edge, and every walkway 10 m wide
{
  const g = l.boxes.filter((b) => b.max[1] === 0), span = (i) => Math.max(...g.map((b) => b.max[i])) - Math.min(...g.map((b) => b.min[i]));
  if (span(0) !== 250 || span(2) !== 200) bad.push(`ground is ${span(0)} by ${span(2)} m`);
}
// the upper level: walkways at 23, and from its middle a way to every nest
for (const p of [[-56, 23, -84], [74, 23, -10], [-56, 23, 20], [40, 23, 66]]) {
  if (S.rayWorld([p[0], p[1] + 0.5, p[2]], [0, -1, 0]) > 0.6) bad.push(`no upper walkway at ${p}`);
  const g2 = graph(l); for (const [name, at] of Object.entries(nest)) if (!route(g2, p, at) || !route(g2, at, p)) bad.push(`no route between upper ${p} and ${name}`);
}
// bots' routes: from every spawn there is a way to each nest, and back down
let t0 = performance.now(); const g = graph(l); const made = performance.now() - t0;
for (const s of l.spawns) for (const [name, at] of Object.entries(nest)) {
  if (!route(g, s, at)) bad.push(`no route ${s} -> ${name}`);
  if (!route(g, at, s)) bad.push(`no route ${name} -> ${s}`);
}
console.log(`${g.nodes.length} route points, ${g.links.reduce((n, x) => n + x.size, 0)} links, made in ${made.toFixed(0)} ms`);
console.log(`${l.boxes.length} boxes, ${l.ways.length} routes, ${l.pads.length} pads`);
console.log(bad.join('\n') || 'sunder ok'); process.exitCode = bad.length ? 1 : 0;
