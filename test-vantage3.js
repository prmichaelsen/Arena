// Vantage V3 (level-vantage2.js, `BUILDS.v3`): it is V2 but for the top of the centre tower and the walls of its pits, its rails keep people in and let
// shots through, they stand on the outer sides only, nobody sticks on them, bots go up its two ramps, and nobody has to jump to get out of a court or a pit. `node test-vantage3.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import level from './level.js';
import * as sim from './sim.js';
import { graph, route } from './paths.js';
import { BUILDS, RAIL, ramps, rampHigh, slopes } from './public/vantage2-plan.js';
S.checkLevel(level);
const levels = S.allLevels(level), v2 = levels.find((l) => l.id === 'vantage2'), l = levels.find((x) => x.id === 'vantage3'), { rails, uppers: [top], deck } = BUILDS.v3; S.setLevel(l);
const DT = 1 / 125, idle = { f: 0, s: 0, jump: false, yaw: 0 }, show = (p) => p.map((v) => +v.toFixed(1)).join(', '), bad = [];
const body = (p) => ({ p: [p[0], p[1] + 0.05, p[2]], v: [0, 0, 0], ground: false }), run = (e, input, sec) => { for (let t = 0; t < sec; t += DT) S.move(e, input, DT); return e; };
const towards = (e, q) => Math.atan2(e.p[0] - q[0], e.p[2] - q[2]), ups = ramps.filter((r) => r.b[1] === 17);

// ---------- V2 but for the top of the tower ----------
assert.equal(levels.indexOf(l), levels.indexOf(v2) + 1, 'not next to V2 in the menu');
for (const k of ['items', 'spawns', 'ways', 'fill', 'rules', 'look', 'low']) assert.deepEqual(l[k], v2[k], `${k} are not V2's`);
assert.deepEqual(l.pads.map(({ colour, ...p }) => p), v2.pads, 'a jump pad is not where V2 has it, or throws differently'); assert(l.pads.every((p) => p.colour === l.pads[0].colour && (p.colour >> 16) > (p.colour >> 8 & 255) && (p.colour & 255) > (p.colour >> 16)) && v2.pads.every((p) => p.colour === undefined), 'the pads are not violet, or V2 has lost its green ones');
assert(!v2.boxes.some((b) => b.rail) && v2.build === 'v2' && l.build === 'v3', 'V2 was changed');
{ const near = (b) => b.max[0] > -26 && b.min[0] < 26 && b.max[2] > -18 && b.min[2] < 18 && b.max[1] > 6, key = (b) => JSON.stringify([b.min, b.max]), rest = (x) => x.boxes.filter((b) => !near(b) && !['deck', 'slope'].includes(b.part)).map(key).sort(); assert.deepEqual(rest(l), rest(v2), 'something else is not as on V2'); }
const lands = () => l.pads.map((pad) => { const e = body(pad.p); S.move(e, idle, DT); let t = 0; for (; !e.ground && t < 9; t += DT) S.move(e, idle, DT); return e.p; }), here = lands(); S.setLevel(v2); const there = lands(); S.setLevel(l);
here.forEach((p, i) => { if (Math.hypot(...p.map((v, k) => v - there[i][k])) > 0.5) bad.push(`pad ${l.pads[i].p} lands at ${show(p)}, on V2 at ${show(there[i])}`); });

{ // the menu shows a picture of both, and a plan of the other levels
  const menu = sim.create({ level: 'vantage3', bots: 0 }, level, { cast() {}, send() {} }).level.menu;
  assert(menu.length === levels.length, 'no menu'); for (const m of menu) assert(m.card ? fs.existsSync(`assets/${m.card}`) && ['vantage2', 'vantage3'].includes(m.id) : m.plan.length, `${m.id} has nothing on its card`); assert.equal(menu.filter((m) => m.card).length, 2); S.setLevel(l);
}

// ---------- room at both ends of the ramps ----------
for (const r of ups) {
  const s = Math.sign(r.b[0] - r.a[0]), ahead = (f, x, z) => { let n = 0; while (n < 30 && f.sd(x + n * s, z) < 0) n += 0.1; return n; };
  const up = ahead(top, r.b[0] + 0.1 * s, r.b[2]); let foot = 0; while (deck.sd(r.a[0] - foot * s, r.a[2]) < 0) foot += 0.1;
  console.log(`room: ${up.toFixed(1)} m past the top of the ramp, ${foot.toFixed(1)} m of deck before its foot`); assert(up > 9.5 && foot > 5.5, 'too little room at a ramp');
}

// ---------- out of every court and pit at a run, without a jump ----------
{
  const courts = l.boxes.filter((b) => b.part === 'court'), high = slopes(courts).filter((w) => w.run), solid = l.boxes.filter((b) => ['cover', 'bridge', 'piece'].includes(b.part)); assert(high.length > 200); let ran = 0, shut = 0, slowest = 0;
  for (const w of high) for (const slant of [-0.7, 0, 0.7]) { // up every wall from its foot
    const m = [(w.a[0] + w.b[0]) / 2, (w.a[1] + w.b[1]) / 2], from = [m[0] + w.n[0] * (w.run + 0.5), w.lo, m[1] + w.n[1] * (w.run + 0.5)]; if (S.blocked([from[0], from[1] + 0.05, from[2]])) continue; // another wall or cover stands there
    const e = run(body(from), idle, 0.1), yaw = Math.atan2(w.n[0], w.n[1]) + slant; let t = 0; for (; t < 1 && e.p[1] < w.hi - 0.1; t += DT) S.move(e, { ...idle, f: 1, yaw }, DT);
    ran++; if (t < 1) slowest = Math.max(slowest, t); else if (solid.some((b) => Math.abs(e.p[0] - (b.min[0] + b.max[0]) / 2) < (b.max[0] - b.min[0]) / 2 + 0.45 && Math.abs(e.p[2] - (b.min[2] + b.max[2]) / 2) < (b.max[2] - b.min[2]) / 2 + 0.45)) shut++; else bad.push(`up the wall at ${show([m[0], w.hi, m[1]])} from ${w.lo} (${slant}): ended at ${show(e.p)}`);
  }
  console.log(`walls: ran up ${high.length} of them ${ran} times, ${shut} times into cover or a bridge, else at most ${slowest.toFixed(2)} s`); assert(ran > 400 && shut < 25);
  assert.equal(slopes(courts).filter((w) => !w.run && w.hi - w.lo > 1).length, 4, 'the walls next to the edge of the map are the only ones to stay');
  // from every second metre of their floors, eight ways each
  const ways = (lev) => { S.setLevel(lev); let n = 0, out = 0; const none = []; for (const c of courts) for (let x = c.min[0] + 1; x < c.max[0]; x += 2) for (let z = c.min[2] + 1; z < c.max[2]; z += 2) { if (S.blocked([x, c.max[1] + 0.05, z])) continue; let free = 0;
    for (let i = 0; i < 8; i++) { const e = run(body([x, c.max[1], z]), idle, 0.05); for (let t = 0; t < 2.6 && e.p[1] < -1; t += DT) S.move(e, { ...idle, f: 1, yaw: i * Math.PI / 4 }, DT); n++; if (e.p[1] >= -1) { out++; free++; } }
    if (!free) none.push(show([x, c.max[1], z])); } S.setLevel(l); return { share: Math.round(out / n * 100), none, n }; };
  const now = ways(l), was = ways(v2); console.log(`courts and pits: ${now.share}% of ${now.n} runs in a straight line lead out, ${was.share}% on V2; places with no way out: ${now.none.length}, on V2 ${was.none.length}`);
  assert(!now.none.length, `no way out from ${now.none.join(' | ')}`); assert(now.share > 85, 'too many walls stop people');
}

// ---------- the rails ----------
const stops = l.boxes.filter((b) => b.rail); assert(stops.length > 50 && RAIL.high < S.EYE - 0.4 && RAIL.stops > S.STEP);
let tried = 0; for (const line of rails) for (let i = 1; i < line.length; i++) { // run into every stretch from the side people are on, also at a slant, at full speed
  const [a, b] = [line[i - 1], line[i]], m = a.map((v, k) => (v + b[k]) / 2), long = Math.hypot(b[0] - a[0], b[2] - a[2]), n = [-(b[2] - a[2]) / long, (b[0] - a[0]) / long], flat = line[0][1] === line.at(-1)[1];
  const ramp = ups.find((r) => Math.sign(r.b[2]) === Math.sign(m[2])), inside = flat ? (top.sd(m[0] + n[0], m[2] + n[1]) < top.sd(m[0] - n[0], m[2] - n[1]) ? 1 : -1) : Math.sign((ramp.b[2] - m[2]) * n[1]);
  for (const slant of [-0.9, 0, 0.9]) {
    const from = [m[0] + n[0] * inside * 1.6, m[1] + 0.4, m[2] + n[1] * inside * 1.6]; if (S.blocked(from)) continue;
    const e = run(body(from), idle, 0.4), dir = Math.atan2(n[0] * inside, n[1] * inside) + slant; tried++;
    let over = false; for (let t = 0; t < 0.5 && !over; t += DT) { // past the line of this stretch, beside it, and not above it in a jump
      S.move(e, { ...idle, f: 1, yaw: dir }, DT); const d = [e.p[0] - m[0], e.p[2] - m[2]], out = -(d[0] * n[0] + d[1] * n[1]) * inside, along = Math.abs(d[0] * n[1] - d[1] * n[0]);
      over = out > 0.05 && along < long / 2 + 0.3; }
    if (over) bad.push(`through or over the rail at ${show(m)} (${slant}), at ${show(e.p)}`);
  }
}
console.log(`rails: ran into them ${tried} times`); assert(tried > 100);
// none on the inner sides: from a ramp towards the tower, from the top down onto that ramp, and over the short edge that faces the middle
{
  let free = 0; const off = (from, d, past, what) => { const e = run(body(from), idle, 0.2); run(e, { ...idle, f: 1, yaw: Math.atan2(-d[0], -d[1]) }, 0.5); if (past(e.p)) free++; else bad.push(`something stops people ${what} at ${show(from)}: ended at ${show(e.p)}`); };
  for (const r of ups) { const s = Math.sign(r.b[2]), w = Math.sign(r.a[0]), inner = Math.abs(r.b[2]) - r.wide / 2;
    for (const t of [0.15, 0.3, 0.45, 0.9]) off([r.a[0] * (1 - t), rampHigh(r, t) + 0.3, r.b[2]], [0, -s], (p) => Math.abs(p[2]) < inner - 0.2, 'on the inner side of a ramp');
    for (const x of [2, 3, 4.5]) off([x * w, 17.1, 3.5 * s], [0, s], (p) => Math.abs(p[2]) > inner + 0.2 && p[1] < 16.8, 'between the top and the ramp beside it');
    for (const x of [7.5, 8.5]) off([-x * w, 17.1, 5.5 * s], [0, -s], (p) => Math.abs(p[2]) < 2.5 && p[1] < 16.8, 'over the edge that faces the middle');
    assert(!stops.some((b) => { const [x, z] = [(b.min[0] + b.max[0]) / 2 * w, (b.min[2] + b.max[2]) / 2 * s]; return x > 0 && x < 16 && z > 4.8 && z < Math.abs(r.b[2]) + r.wide / 2 - 1; }), 'a rail on the inner side of a ramp'); }
  console.log(`no rails on the inner sides: ${free} ways over them are free`);
}
for (const b of stops) { const m = b.min.map((v, i) => (v + b.max[i]) / 2); for (const d of [[1, 0, 0], [0, 0, 1], [-1, 0, 0], [0, 0, -1]]) { const o = m.map((v, i) => v - d[i] * 0.3); if (S.rayWorld(o, d) < 0.35 && !l.boxes.some((x) => !x.rail && S.rayBox(o, d, x.min, x.max) < 0.35)) bad.push(`a shot stops at the rail at ${show(m)}`); } }
for (const r of ups) for (const side of [-1, 0, 1]) for (const back of [false, true]) { // up and down each ramp: in the middle, leaning on the rail on the outer side all the way, and straight along the open inner side
  const at = (t, h = 0) => [r.a[0] + (r.b[0] - r.a[0]) * t, rampHigh(r, t) + h, r.b[2] + side * (r.wide / 2 - RAIL.in - 0.46)], e = run(body(at(back ? 1 : 0.03, 0.4)), idle, 0.3), end = at(back ? 0.03 : 1); let t = 0;
  const lean = (side === Math.sign(r.b[2]) ? side : 0) * 0.35 * Math.sign(r.b[0] - r.a[0]) * (back ? -1 : 1); for (; t < 6 && Math.sign(end[0] - e.p[0]) === Math.sign(r.b[0] - r.a[0]) * (back ? -1 : 1); t += DT) S.move(e, { ...idle, f: 1, yaw: towards(e, [end[0], 0, e.p[2]]) - lean }, DT);
  if (t > 1.4 || Math.abs(e.p[1] - end[1]) > 1) bad.push(`${back ? 'down' : 'up'} the ramp along ${side}: ${t.toFixed(2)} s, ended at ${show(e.p)}`);
}
{ const e = run(body([8.5, 17, 9]), idle, 0.3); run(e, { ...idle, f: 1, jump: true, yaw: -Math.PI / 2 }, 0.9); assert(e.p[0] > 10.2, 'nobody can jump over a rail'); }
{ const g = graph(l), way = route(g, [-19, 8, 9], [3, 17, 9]); assert(way?.length, 'bots know no way up'); }
assert(!bad.length, bad.join('\n'));

// ---------- bots ----------
let now_ = 1e12, seed = 7; const real = Date.now, luck = Math.random; Date.now = () => now_; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
const play = (id, secs) => { seed = +(process.env.SEED ?? 7);
  const lev = levels.find((x) => x.id === id), st = { level: id, bots: 9 }, game = sim.create(st, level, { send() {}, cast() {} }), was = new Map(), still = new Map(); let ups = 0, high = 0, n = 0, worst = 0, off = 0;
  for (let t = 0; t < secs * 60; t++) { now_ += 1000 / 60; game.tick(1 / 60, now_); if (t % 12) continue; for (const p of Object.values(st.players)) { if (p.dead) { was.delete(p.id); still.delete(p.id); continue; } n++; const y = p.p[1], on = y > 16.5 && Math.abs(p.p[0]) < 11 && Math.abs(p.p[2]) < 15, q = was.get(p.id); if (on) high++; if (on && q && !q.on) ups++; if (!on && q?.on) off++; was.set(p.id, { on });
    const s = still.get(p.id); if (!s || Math.hypot(p.p[0] - s.p[0], p.p[2] - s.p[2]) > 2) still.set(p.id, { p: [...p.p], t }); else if (on || (Math.abs(Math.abs(p.p[2]) - 8.5) < 3.5 && Math.abs(p.p[0]) < 16 && y > 8.3)) worst = Math.max(worst, (t - s.t) / 60); } }
  return { ups, share: +(high / n * 100).toFixed(1), worst: +worst.toFixed(1), off };
};
const secs = +(process.env.SECS ?? 120), now = play('vantage3', secs), before = process.env.BOTH ? play('vantage2', secs) : null;
Date.now = real; Math.random = luck; console.log(`bots, ${secs} s: V3`, now, before ? 'V2' : '', before ?? ''); assert(now.ups > 0, 'no bot went up'); assert(now.worst < 12, 'a bot stood on a ramp or the top for too long');
if (fs.existsSync('public/game.js')) assert(/S\.build\)/.test(fs.readFileSync('public/game.js', 'utf8')), 'the page does not draw its build');
console.log('Vantage V3 OK');
