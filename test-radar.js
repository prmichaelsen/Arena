// @scry.entry
// id: code.arena-radar-test~058b6807
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:tests", "tests", "topic:radar", "radar"]
// summary: >
//   Tests of ArenaCraft's radar (public/radar.js): who shows in Motion, Firing and Off, with real running, crouching and shots, which way is up, how far
//   it sees, teammates, other floors, fading, the room setting, and that the arrows to objectives stay off it on every screen. Also: test-radar.js.
// rationale: The radar tells people where others are, so a rule that is wrong gives somebody away who crept up, or hides somebody who ran.
// applies: changing public/radar.js or the radar dial, adding a gun whose shot is a message of its own, moving what stands at the top left
// seeded_questions:
//   - "How is ArenaCraft's radar tested?"
//   - "test radar motion firing off"
// @scry.entry.end
// `node test-radar.js`

import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';
import { DIALS, normal, says, tuned } from './public/dials.js';
import { FIRING, FLOOR, LASTS, MOTION, OFF, RANGE, faster, place, radar } from './public/radar.js';
import { edges, seek, spread } from './public/way-arrows.js';

const flat = { ...level, id: 'flat', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }, ...Array.from({ length: 20 }, (_, i) => ({ min: [20, 0, -10 - i], max: [30, 0.3 * (i + 1), -9 - i], c: 0 }))], pads: [], items: [], crates: [], vehicles: [], spawns: [[80, 0, 80], [-80, 0, 80], [80, 0, -80], [-80, 0, -80]] };
S.setLevel(flat); const CROUCH = S.SPEED * S.LOW_SPEED;
// just enough of a page for the drawing
const body = { on: new Set(), classList: { toggle: (c, on) => { if (on) body.on.add(c); else body.on.delete(c); } } };
globalThis.document = { body, createElementNS: () => { const el = { style: {}, at: {}, kids: [], setAttribute: (k, v) => { el.at[k] = v; }, append: (...x) => { for (const y of x) { el.kids.push(y); y.up = el; } }, remove: () => { el.up.kids = el.up.kids.filter((x) => x !== el); }, replaceChildren: (...x) => { el.kids = []; el.append(...x); } }; return el; } };

const all = (el) => [el, ...el.kids.flatMap(all)], inDots = (root) => all(root).find((e) => e.at.class === 'dots').kids;

// Somebody who moves by `input` for two seconds: their places as the server tells them, 30 times a second. `late`: each is up to so many ms old.
function walk(input, { from = [0, 0.01, 0], late = 0, secs = 2, e = {} } = {}) {
  const b = { p: [...from], v: [0, 0, 0], ground: true, ...e }, all = [], out = [];
  for (let i = 0; i <= secs * 120; i++) { all.push([...b.p]); S.move(b, { f: 0, s: 0, jump: false, crouch: false, yaw: 0, ...input(i / 120) }, 1 / 120); }
  for (let i = 0; i <= secs * 120; i += 4) out.push({ t: i / 120 * 1000, p: all[Math.max(0, i - Math.round(late * (Math.sin(i * 7.3) + 1) / 2 * 0.12))] });
  return out;
}
const ever = (snaps, crouch = CROUCH) => snaps.some((_, i) => i > 0 && faster(snaps.slice(Math.max(0, i - 19), i + 1), crouch)), now = (snaps) => faster(snaps.slice(-20), CROUCH);
{ // who counts as moving
  assert.equal(ever(walk(() => ({}))), false, 'standing'); assert.equal(ever([{ t: 0, p: [0, 0, 0] }]), false, 'seen once');
  assert.equal(now(walk(() => ({ f: 1 }))), true, 'running'); assert.equal(now(walk(() => ({ s: 1, yaw: 1 }))), true, 'running sideways');
  for (const late of [0, 33, 60]) assert.equal(ever(walk(() => ({ f: 1, crouch: true }), { late })), false, `crouching, with places up to ${late} ms late`);
  assert.equal(ever(walk(() => ({ f: 1, crouch: true }), { from: [25, 0.01, -5] })), false, 'crouching up the stairs'); assert.equal(now(walk(() => ({ f: 1 }), { from: [25, 0.01, -5], secs: 1 })), true, 'running up them');
  const off = walk(() => ({ f: 1 }), { from: [25, 14, -5], secs: 0.9 }); assert.equal(ever(off.map((s) => ({ ...s, p: [0, s.p[1], 0] }))), true, 'falling');
  // somebody who crouches but goes fast: sliding on from a run, or with the speed power-up
  assert.equal(now(walk(() => ({ f: 1, crouch: true }), { e: { swift: true } })), true, 'crouching with the speed power-up is faster than crouching');
  const stops = walk((t) => ({ f: 1, crouch: t > 1 })); assert(faster(stops.slice(10, 30), CROUCH) && !now(stops), 'from a run into a crouch');
  S.setLevel({ ...flat, rules: { ...flat.rules, speed: flat.rules.speed / 2 } }); assert.equal(now(walk(() => ({ f: 1 }))), false); assert.equal(faster(walk(() => ({ f: 1 })).slice(-20), S.SPEED * S.LOW_SPEED), true, 'in a slow room running still shows'); S.setLevel(flat);
}
{ // up is ahead, whichever way I look, and the rim is RANGE away
  for (const yaw of [0, 1, -2.5, 3]) for (const [a, x, y] of [[0, 0, -1], [90, 1, 0], [180, 0, 1], [-90, -1, 0]]) { const d = S.dir(yaw - a * Math.PI / 180, 0), at = place([5, 0, 5], yaw, [5 + d[0] * RANGE / 2, 9, 5 + d[2] * RANGE / 2]); assert(Math.abs(at[0] - x / 2) < 1e-9 && Math.abs(at[1] - y / 2) < 1e-9, `${a} degrees to the right, yaw ${yaw}: ${at}`); }
  assert(place([0, 0, 0], 0, [RANGE - 0.1, 0, 0])); assert.equal(place([0, 0, 0], 0, [RANGE + 0.1, 0, 0]), null);
}
const runs = (at) => { const snaps = walk(() => ({ f: 1 }), { secs: 0.6 }); const by = at.map((v, i) => v - snaps.at(-1).p[i]); return snaps.map((s) => ({ t: s.t, p: s.p.map((v, i) => v + by[i]) })); }, stands = (at) => walk(() => ({}), { secs: 0.6 }).map((s) => ({ t: s.t, p: [...at] }));
{ // what is drawn in each mode
  let mode = MOTION, on = true, yaw = 0; const people = new Map([[1, { snaps: runs([0, 0, 0]) }], [2, { snaps: runs([0, 0, -20]) }], [3, { snaps: stands([10, 0, 0]) }], [4, { snaps: runs([-10, 0, 0]), side: 1 }], [5, { snaps: runs([0, FLOOR + 1, 10]) }], [6, { snaps: runs([0, 0, RANGE + 5]) }], [7, { snaps: runs([5, 0, 5]), dead: true }], [8, { snaps: runs([5, 0, 5]), paused: 1 }], [9, { snaps: runs([5, 0, 5]), beast: 'larva' }], [10, { snaps: [] }]]);
  const root = document.createElementNS(), r = radar(root, { people, mate: (w) => w.side === 1, crouch: () => CROUCH, view: () => (on ? { mode, id: 1, me: [0, 0, 0], yaw } : null) }), g = () => inDots(root);
  const dots = () => g().filter((d) => +d.style.opacity > 0).map((d) => [d.at.class, ...d.at.transform.match(/-?[\d.]+/g).map((x) => +x + 0), +d.style.opacity]);
  assert(root.hidden && !body.on.has('radar'));
  r.frame(1000); assert(!root.hidden && body.on.has('radar')); assert.deepEqual(dots(), [['foe', 0, -22.5, 1], ['mate', -11.3, 0, 1], ['foe', 0, 11.3, 0.5]], 'Motion: who runs, and neither me, who stands, who is far off, dead or paused, nor creatures');
  r.heard({ t: 'rail', by: 3 }); r.frame(1000); assert.equal(dots().length, 3, 'a shot says nothing in Motion');
  yaw = Math.PI / 2; r.frame(1000); assert.deepEqual(dots()[0], ['foe', 22.5, 0, 1], 'I turned left, so what was ahead is on the right'); yaw = 0;
  people.get(2).snaps = stands([0, 0, -20]); r.frame(1000 + LASTS[MOTION] * 0.8); assert(dots()[0][3] < 0.6, 'who stops fades'); r.frame(1001 + LASTS[MOTION]); assert.equal(dots().length, 2);
  people.get(5).dead = true; people.delete(4); r.frame(1010 + LASTS[MOTION]); assert.equal(g().length, 1, 'gone at once when they die or leave'); // 6 is too far off to draw
  mode = FIRING; r.frame(3000); assert.equal(g().length, 0, 'Firing: nobody, however they run');
  for (const t of ['rocket', 'rail', 'pulse', 'dash', 'cone']) { r.heard({ t, by: 3 }); r.frame(3000); assert.deepEqual(dots(), [['foe', 11.3, 0, 1]], t); r.frame(3001 + LASTS[FIRING]); assert.equal(g().length, 0, 'for a moment'); }
  r.heard({ t: 'rail', by: 1 }); r.heard({ t: 'rail', by: 77 }); r.heard({ t: 'kill', by: 3 }); r.frame(5000); assert.equal(g().length, 0, 'not my own, and only shots');
  r.heard({ t: 'rail', by: 3 }); people.get(3).snaps = stands([0, 0, 10]); r.frame(6000); r.frame(6300); assert.deepEqual(dots(), [['foe', 11.3, 0, 1]], 'it stays where the shot was fired');
  on = false; r.frame(6400); assert(root.hidden && g().length === 0, 'dead or watching: no radar'); on = true;
  mode = OFF; r.frame(6500); r.heard({ t: 'rail', by: 3 }); r.frame(6500); assert(root.hidden && g().length === 0 && !body.on.has('radar'), 'Off: nothing is drawn');
}
{ // it looks like Halo 3's: a tilted disc with a lighter wedge ahead, no ring in it, and dots of one size with soft edges and no outline, me too
  const people = new Map([[2, { snaps: runs([0, 0, -20]) }], [3, { snaps: runs([-10, 0, 0]), side: 1 }]]), root = document.createElementNS(), r = radar(root, { people, mate: (w) => w.side === 1, crouch: () => CROUCH, view: () => ({ mode: MOTION, id: 1, me: [0, 0, 0], yaw: 0 }) }); r.frame(1000);
  const drawn = all(root).filter((e) => e.at.class), named = (c) => drawn.filter((e) => e.at.class === c), [foe, mate, me, face] = ['foe', 'mate', 'me', 'face'].map((c) => named(c)[0]); assert.deepEqual(drawn.map((e) => e.at.class).sort(), ['ahead', 'dots', 'face', 'foe', 'mate', 'me', 'range']);
  assert(foe.at.r === mate.at.r && mate.at.r === me.at.r, 'red as large as white'); assert.match(face.up.at.transform, /^matrix/); assert.equal(named('range')[0].textContent, `${RANGE} m`);
  for (const d of [foe, mate, me]) { const shade = all(root).find((e) => `url(#${e.at.id})` === d.at.fill).kids; assert(shade[0].at['stop-opacity'] === 1 && shade.at(-1).at['stop-opacity'] === 0, 'a soft edge'); assert.equal(d.at.stroke, undefined); }
  const css = fs.readFileSync(new URL('public/index.html', import.meta.url), 'utf8'); for (const c of ['foe', 'mate', 'me', 'half', 'g']) assert(!new RegExp(`#radar \\.?${c} \\{`).test(css), `the page outlines or draws .${c}`); assert.match(css, /#radar \{ right: var\(--aside\); top: var\(--high-up\)/, 'at the top right'); assert.match(DIALS.radar.about, /top right/);
}
{ // every gun's real shot is a message that shows, and the setting is the host's, for everyone, and changes nothing for the bots
  let t = 1e12; Date.now = () => t; const log = [], st = { bots: 0 }, game = create(st, flat, { send() {}, cast: (m) => log.push(JSON.parse(JSON.stringify(m))) }), join = (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return st.players[id]; }, a = join('Ann'), b = join('Ben');
  const run = (secs) => { for (let i = 0; i < secs * 60; i++) { t += 1000 / 60; game.tick(1 / 60, t); } }; run(0.2);
  const people = new Map([[a.id, { snaps: stands([0, 0, 0]) }]]), root = document.createElementNS(), r = radar(root, { people, mate: () => false, crouch: () => CROUCH, view: () => ({ mode: FIRING, id: b.id, me: [0, 0, 5], yaw: 0 }) }), guns = Object.keys(level.weapons).filter((k) => !level.weapons[k].vehicle);
  for (const gun of guns) {
    Object.assign(a, { p: [0, 0.01, 0], v: [0, 0, 0], hp: 1000, dead: false, ready: 0, cool: {}, bars: {}, dash: null, charging: null, ammo: { [gun]: 5 } }); r.frame(t - 1e12); run(1.2); r.frame(t - 1e12); assert.equal(inDots(root).length, 0); log.length = 0;
    if (level.weapons[gun].charge) { game.message(a.id, { t: 'charge', w: gun }); run(0.5); } game.message(a.id, { t: 'fire', w: gun, d: [0, 0.6, -0.8] }); run(0.1); for (const m of log) r.heard(m); r.frame(t - 1e12); assert.equal(inDots(root).length, 1, `${gun}: ${log.map((m) => m.t)}`);
  }
  const d = DIALS.radar; assert.deepEqual([d.min, d.max, d.normal, d.words, d.pick, !!d.more], [0, 2, OFF, ['Off', 'Motion', 'Firing'], true, false]); assert.equal(says('radar', MOTION), 'Motion'); assert.equal(says('radar', FIRING), 'Firing');
  game.message(b.id, { t: 'dials', set: { radar: MOTION } }); assert.equal(st.dials.radar, OFF, 'not for a guest to change'); for (const v of [1, 2, 0]) { game.message(a.id, { t: 'dials', set: { radar: v } }); assert.equal(game.level.dials.radar, v); } game.message(a.id, { t: 'dials', set: { radar: 3 } }); assert.equal(st.dials.radar, OFF);
  const plain = (l) => JSON.stringify({ ...l, rules: { ...l.rules, size: 1 } }); assert.equal(plain(tuned(level, { ...normal(), radar: 1 })), plain(level));
  console.log(`radar: the shots of ${guns.length} guns show`);
}
{ // the arrows to objectives go round it. [name, w, h, the radar's left and bottom, the buttons at the lower left or right, each as how far it reaches in and its top]; browser-check/radar.py measures the radar there
  const SCREENS = [['desktop', 1440, 900, [1272, 160]], ['ultrawide', 3440, 1440, [2756, 236]], ['on its side', 1080, 1920, [883, 277]], ['laptop', 1280, 720, [1141, 131]], ['phone', 844, 390, [754, 90], [[104, 286], [184, 306], [88, 204], [176, 218]]], ['small phone', 568, 320, [492, 76], [[104, 216], [184, 236], [88, 134], [176, 148]]], ['phone upright', 390, 844, [300, 146], [[104, 740], [88, 662], [88, 576], [148, 586]]], ['tablet', 1180, 820, [1048, 132], [[104, 716], [184, 736], [88, 634], [176, 648]]]];
  for (const side of [-1, 1]) for (const [name, w, h, box, keys = []] of SCREENS) { const e = edges(w, h, { floor: Math.min(h - (keys.length ? 62 : 104), ...(w < h ? keys.map((b) => b[1]) : [])), keys, side, radar: box }), tan = Math.tan(40 * Math.PI / 180); let n = 0;
    for (let i = 0; i < 720; i++) { const a = i * Math.PI / 360, list = [0, 0.3, 2].map((by, key) => ({ ...seek([Math.sin(a + by) * 40, (i % 7) * 4 - 8, -Math.cos(a + by) * 40], tan, e), key })); spread(list, e);
      for (const m of list.filter((q) => q.out)) { n++; const x = m.x + w / 2, y = m.y + h / 2; assert(x + e.disc <= box[0] || y - e.disc >= box[1], `${name}: an arrow at ${x.toFixed(0)}, ${y.toFixed(0)} is on the radar`); for (const [reach, top] of keys) assert((side < 0 ? x : w - x) - e.disc >= reach || y + e.disc <= top, `${name}: ${x.toFixed(0)}, ${y.toFixed(0)} is on a button`); assert(x >= e.disc && x <= w - e.disc); } }
    assert(n > 500, name); }
}
{ const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), html = read('public/index.html'), game = read('public/game.js'); assert.match(html, /<div class="hud" id="radar" hidden><\/div>/); assert.match(html, /--corner: max\(0px, 50vw - 50vh \* 16 \/ 9\)/, 'the corner of a 16:9 screen'); assert.match(game, /scan\.frame\(now\)/); assert.match(game, /on\[m\.t\]\?\.\(m\); scan\.heard\(m\)/); }
console.log('radar ok: Motion, Firing and Off');
process.exit(0);
