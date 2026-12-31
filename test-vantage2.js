// Vantage V2 (level-vantage2.js): it has all that Vantage has, at the same places; it can be walked without jumping; its half
// steps, its rim and its deck are where the plan says; and bots play a match on it. `node test-vantage2.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import level from './level.js';
import * as sim from './sim.js';
import { graph, route } from './paths.js';
import { deck, floorAt, ramps, rampHigh, LOUNGES, PIECES, STEP_UP, ribs } from './public/vantage2-plan.js';
S.checkLevel(level);
const levels = S.allLevels(level), old = levels.find((x) => x.id === 'vantage'), l = levels.find((x) => x.id === 'vantage2'); S.setLevel(l);
const DT = 1 / 125, idle = { f: 0, s: 0, jump: false, yaw: 0 }, bad = [];
const body = (p) => ({ p: [p[0], p[1] + 0.05, p[2]], v: [0, 0, 0], ground: false }), run = (e, input, sec) => { for (let i = 0; i < sec / DT; i++) S.move(e, input, DT); return e; };
const show = (p) => p.map((v) => +v.toFixed(1)).join(', ');
const walk = (path, what) => { // from place to place without jumping
  const e = run(body(path[0]), idle, 0.3);
  for (const q of path.slice(1)) {
    let t = 0; for (; t < 14 && Math.hypot(e.p[0] - q[0], e.p[2] - q[2]) > 0.7; t += DT) S.move(e, { ...idle, f: 1, yaw: Math.atan2(e.p[0] - q[0], e.p[2] - q[2]) }, DT);
    if (t >= 14 || Math.abs(e.p[1] - q[1]) > 1.01) return bad.push(`${what}: on the way to ${show(q)} at ${show(e.p)}`);
  }
};

// ---------- the same as Vantage ----------
assert.equal(levels.indexOf(l), levels.indexOf(old) + 1, 'not next to Vantage in the menu');
for (const k of ['items', 'spawns', 'pads', 'fill', 'rules']) assert.deepEqual(l[k], old[k], `${k} are not Vantage's`);
assert(S.look === 'swoop' && /S\.look === 'swoop'\) swoop\(/.test(fs.readFileSync('public/game.js', 'utf8')), 'the page does not draw it');
assert(!old.look && old.boxes.every((b) => !b.bare), 'Vantage was changed');
for (const [what, list] of [['spawn', l.spawns], ['item', l.items.map((i) => i.p)]]) for (const s of list) {
  if (S.blocked([s[0], s[1] + 0.05, s[2]])) { bad.push(`${what} ${s} is inside something`); continue; }
  const e = run(body(s), idle, 1); if (!e.ground || Math.abs(e.p[1] - s[1]) > 0.25) bad.push(`${what} ${s} settles at ${show(e.p)}`);
}
const lands = () => l.pads.map((pad) => { const e = body(pad.p); S.move(e, idle, DT); let t = 0; for (; !e.ground && t < 9; t += DT) S.move(e, idle, DT); return e.p; }), here = lands(); S.setLevel(old); const there = lands(); S.setLevel(l);
here.forEach((p, i) => { if (Math.hypot(...p.map((v, k) => v - there[i][k])) > 0.5) bad.push(`pad ${l.pads[i].p} lands at ${show(p)}, on Vantage at ${show(there[i])}`); });
for (const way of l.ways) for (const path of [way, [...way].reverse()]) walk(path, 'way');
assert(S.rayWorld([104, 19.6, 100], [-1, 0, 0]) > 200, 'a long shot reaches across');
{ // what can be seen from where on Vantage can be seen here: the eyes of people at every spawn and pickup, pair by pair
  const at = [...l.spawns, ...l.items.map((i) => i.p)].map((p) => [p[0], p[1] + S.EYE, p[2]]), sees = () => at.map((a) => at.map((b) => { const v = b.map((x, i) => x - a[i]), n = Math.hypot(...v); return n < 1 || S.rayWorld(a, v.map((x) => x / n)) > n - 0.5; }));
  const now = sees(); S.setLevel(old); const was = sees(); S.setLevel(l); let same = 0, all = 0, lost = 0, seen = 0;
  was.forEach((r, i) => r.forEach((v, j) => { if (i === j) return; all++; if (v === now[i][j]) same++; if (v) { seen++; if (!now[i][j]) lost++; } }));
  console.log(`lines of sight: ${(same / all * 100).toFixed(1)}% as on Vantage; ${lost} of the ${seen} it has are closed`); assert(same / all > 0.93, 'too many sightlines changed');
}

// ---------- the new shapes ----------
for (const s of LOUNGES) for (const k of [1, -1]) { // every lounge and rise is one half step at a time
  const [cx, cz, hw] = s.at, line = []; for (let x = cx - hw - 1; x <= cx + hw + 1; x += 0.5) line.push(floorAt(x * k, cz * k));
  assert(line.some((h) => h !== 0), `nothing at ${cx}, ${cz}`); line.slice(1).forEach((h, i) => { if (Math.abs(h - line[i]) > STEP_UP + 1e-9) bad.push(`more than a half step at ${cx}, ${cz}`); });
}
assert(LOUNGES.filter((s) => s.h < 0).length >= 6 && LOUNGES.filter((s) => s.h > 0).length >= 4, 'too few sunken lounges or rises');
{ let far = 0, n = 0; // the deck people stand on is the one that is drawn
  for (let x = -108.5; x < 109; x += 1.7) for (let z = -108.5; z < 109; z += 1.7) if (deck.sd(x, z) < -0.8 && !ramps.some((r) => Math.abs(z - r.a[2]) < 4 && Math.abs(x - (r.a[0] + r.b[0]) / 2) < Math.abs(r.b[0] - r.a[0]) / 2 + 0.5)) { const y = deck.y(x, z), top = y + 0.7 - S.rayWorld([x, y + 0.7, z], [0, -1, 0]); if (top > y + 0.4) continue; n++; far = Math.max(far, Math.abs(top - y)); if (Math.abs(top - y) > 0.4) bad.push(`deck at ${x.toFixed(1)}, ${z.toFixed(1)}: drawn at ${y.toFixed(2)}, stood on at ${top.toFixed(2)}`); }
  console.log(`deck: ${n} places, off by at most ${far.toFixed(2)} m`); }
for (const r of ramps) for (const path of [[r.a, r.b], [r.b, r.a]]) walk(path.map((p) => [...p]), 'ramp');
for (let x = -130; x <= 130; x += 1.9) for (let z = -130; z <= 130; z += 1.9) if (floorAt(x, z) !== null && S.rayWorld([x, 4, z], [0, -1, 0]) > 10.1) bad.push(`a gap in the floor at ${x}, ${z}`);
{ const e = walk([[0, 0, 125], [0, -STEP_UP, 134], [0, -2 * STEP_UP, 136.2]], 'rim'); assert.equal(e, undefined); assert.equal(floorAt(130, 130), null, 'the corners are not round'); }
for (const p of PIECES) assert(fs.existsSync(`assets/v2-${p.piece}-b.glb`), `no model for ${p.piece}`);

// ---------- nothing hangs in the air: every leg, pier and block of cover stands on something, on Vantage too (one pier of V2 ended 3 m above a sunken court) ----------
for (const lev of [old, l]) {
  const legs = lev === l ? lev.boxes.filter((b) => b.part === 'cover' || (b.part === 'piece' && PIECES.some((p) => Math.abs(p.at[1] - b.min[1]) < 1e-6 && Math.hypot(p.at[0] - (b.min[0] + b.max[0]) / 2, p.at[2] - (b.min[2] + b.max[2]) / 2) < 30))) : lev.boxes.filter((b) => !b.rim && b.max[1] - b.min[1] >= 1.04 && b.max[0] - b.min[0] < 10 && b.max[2] - b.min[2] < 10);
  assert(legs.length > 100);
  for (const b of legs) {
    let on = 0; const at = (k, i) => b.min[k] + (b.max[k] - b.min[k]) * (i + 0.5) / 7, y = b.min[1];
    for (let i = 0; i < 49; i++) { const x = at(0, i % 7), z = at(2, Math.floor(i / 7)); if (lev.boxes.some((o) => o !== b && x >= o.min[0] && x <= o.max[0] && z >= o.min[2] && z <= o.max[2] && o.min[1] < y + 0.3 && o.max[1] > y - 0.06)) on++; }
    if (on < 25) bad.push(`${lev.name}: ${on} of 49 parts of the foot of what stands at ${show([at(0, 3), y, at(2, 3)])} have anything under them`);
  }
}

// ---------- what it costs to draw: he found that it lagged, and that the undersides of the bridges had more triangles than their tops ----------
{
  const size = (piece) => { const b = fs.readFileSync(`assets/v2-${piece}-b.glb`), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)); return Object.fromEntries(j.nodes.map((x) => { const p = j.meshes[x.mesh].primitives[0]; return [x.name, j.accessors[p.indices ?? p.attributes.POSITION].count / 3]; })); };
  const sum = (k) => PIECES.reduce((n, p) => n + size(p.piece)[k], 0), [near, far] = [sum('near'), sum('far')]; console.log(`under the decks: ${near} triangles, ${far} from afar`); assert(near < 125000 && far < 25000, 'too much is spent under the bridges, where nobody looks');
  for (const p of ['low', 'tall', 'fin']) assert(size(p).near <= 900 && size(p).far <= 120, `${p} is there many times and must stay simple`);
  const drawn = fs.readFileSync('public/swoop.js', 'utf8'); assert(/put\(ground, walkway\(art, T, true\)\)/.test(drawn) && /squares\(out\.walk, walkway\(art, T\)/.test(drawn), 'the floor and the bridges are not one surface');
  for (const r of ribs()) if (Math.abs(deck.y(r.x, r.z) - r.y) > 1e-9 || deck.sd(...(r.along === 'x' ? [r.x, r.z + r.half] : [r.x + r.half, r.z])) > -1.6) bad.push(`a joint across the walkway at ${r.x}, ${r.z} runs into its kerb`);
}

// ---------- bots ----------
const g = graph(l); for (const s of l.spawns) for (const i of l.items) if (!route(g, s, i.p)) bad.push(`no way from ${s} to ${i.p}`);
assert.deepEqual(bad, []);
{
  const real = Date.now, luck = Math.random; let now = 1e12, seed = 7; Date.now = () => now; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const kills = [], st = { level: 'vantage2', bots: 9 }, game = sim.create(st, level, { send() {}, cast: (m) => { if (m.t === 'kill') kills.push(m); } }), places = new Set(), still = new Map(); let low = 0;
  for (let i = 0; i < 60 * 120; i++) { now += 1000 / 60; game.tick(1 / 60, now); if (i % 60 === 0) for (const p of Object.values(st.players)) { places.add(`${p.id} ${p.p.map((v) => Math.round(v / 12))}`); if (p.p[1] < -7) low++; const s = still.get(p.id); if (s && Math.hypot(...p.p.map((v, k) => v - s.p[k])) < 1) s.n++; else still.set(p.id, { p: [...p.p], n: 0 }); } }
  Date.now = real; Math.random = luck; const bots = Object.values(st.players);
  console.log(`bots: ${bots.length} on it for two minutes, ${kills.length} kills, ${places.size} places visited, ${low} seconds spent falling`);
  assert(bots.length >= 9, 'no bots came'); assert(places.size / bots.length > 12, 'the bots hardly move');
}
console.log('Vantage V2 OK');
