// @scry.entry
// id: code.arena-test-crab-act~5a9a8810
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "scythe-crab", "animation", "test"]
// summary: >
//   Tests the moves of ArenaCraft's six-legged scythe crab on the model the game loads, without a browser: which gait at which speed and how far a foot slides, that strikes
//   go left and right in turn and the blade crosses as the server bites, that no scythe ever points back over the body, that nothing jumps, and that nothing of it shows
//   through the roofs of the ice level's approaches. Also: test-crab-act.js, foot slide, strike timing, blade crosses the middle, 4 m under a roof, `say` prints numbers.
// rationale: >
//   What the originator asked of these moves can be measured, and a picture shows only one moment.
// applies: >
//   changing crab-act.js, creature-clips.js, the crab's model or moves, its speed or how long its blade is up
// seeded_questions:
//   - "How far does a foot of the scythe crab slide in the game?"
//   - "Does the crab's tail fit under the ice level's roofs?"
//   - "test crab strike timing"
// @scry.entry.end
// `node test-crab-act.js`, 20 s; `node test-crab-act.js say` prints every number that is measured.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import level from './level.js';
import { ways as PLAN } from './ice-plan.js';
import * as S from './public/shared.js';
import { clipBody, readClips } from './public/creature-clips.js';
import { ROOM, SOON, crabAct } from './public/crab-act.js';
import { KINDS } from './public/creature-kinds.js';

const say = process.argv[2] === 'say' ? console.log : () => {}, DT = 1 / 60, K = KINDS.crab;
let seed = 7; Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
// the model, without its pictures: there is nothing here to draw them
const file = fs.readFileSync(new URL(`./assets/${K.model.file}.glb`, import.meta.url)), long = file.readUInt32LE(12), json = JSON.parse(file.toString('utf8', 20, 20 + long)); for (const k of ['images', 'textures', 'materials', 'extensionsUsed', 'extensionsRequired']) delete json[k]; for (const m of json.meshes) delete m.primitives[0].material;
let text = JSON.stringify(json); text += ' '.repeat(3 - (text.length + 3) % 4); const head = Buffer.alloc(20); [0x46546c67, 2, 20 + text.length + file.length - 20 - long, text.length, 0x4e4f534a].forEach((v, i) => head.writeUInt32LE(v, i * 4));
const glb = Buffer.concat([head, Buffer.from(text), file.subarray(20 + long)]), gltf = await new GLTFLoader().parseAsync(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length), ''), shapes = {}; gltf.scene.traverse((x) => { if (x.isSkinnedMesh) shapes[x.name] = x.geometry; });
const body = clipBody(await readClips(gltf)), { names } = body, out = new Float32Array(body.parts * 12), flat = new THREE.Matrix4().elements;
{ // the file
  const tris = (g) => g.index.count / 3; say(`${(file.length / 1e6).toFixed(2)} MB, ${tris(shapes.near)} and ${tris(shapes.far)} triangles, ${names.length} bones, ${Object.keys(body.moves).length} moves`);
  assert(file.length < 3e6 && tris(shapes.near) <= 9000 && tris(shapes.far) <= 1700 && names.length === 44); for (const no of ['gallop', 'crest', 'scale', 'drop', 'drop_v2', 'drop_v4']) assert(!body.moves[no], no);
}

// where points of the skin are
const pos = shapes.near.attributes.position, idx = shapes.near.attributes.skinIndex, share = shapes.near.attributes.skinWeight, most = Array.from({ length: pos.count }, (_, i) => [0, 1, 2, 3].reduce((a, k) => (share.getComponent(i, k) > share.getComponent(i, a) ? k : a), 0)).map((k, i) => idx.getComponent(i, k));
const pick = (bone, far) => { const b = names.indexOf(bone); let best = -1, much = -Infinity; most.forEach((m, i) => { if (m !== b) return; const v = far(pos.getX(i), pos.getY(i), pos.getZ(i)); if (v > much) { much = v; best = i; } }); assert(best >= 0, bone); return best; };
const held = Array.from({ length: pos.count }, (_, i) => [0, 1, 2, 3].map((k) => [share.getComponent(i, k), idx.getComponent(i, k) * 12]).filter(([w]) => w)), skin = pos.array;
function where(i) { const p = [0, 0, 0], x = skin[i * 3], y = skin[i * 3 + 1], z = skin[i * 3 + 2]; for (const [w, o] of held[i]) { for (let r = 0; r < 3; r++) p[r] += w * (out[o + r * 4] * x + out[o + r * 4 + 1] * y + out[o + r * 4 + 2] * z + out[o + r * 4 + 3]); } return p; }
const LEGS = ['fl', 'fr', 'ml', 'mr', 'bl', 'br'], feet = LEGS.map((l) => pick(`leg_${l}_3`, (x, y) => -y)), tip = ['l', 'r'].map((k) => pick(`arm_${k}_3`, (x, y, z) => z - y)), every = Array.from({ length: pos.count }, (_, i) => i).filter((i) => i % 13 === 0 || [...feet, ...tip].includes(i));
const wrist = ['l', 'r'].map((k) => names.indexOf(`arm_${k}_3`)), joint = wrist.map((b) => { let p = [0, 0, 0], i = b; const at = gltf.scene.getObjectByProperty('isSkinnedMesh', true).skeleton.bones; let o = at[i]; while (o?.isBone) { p = p.map((v, a) => v + o.position.toArray()[a]); o = o.parent; } return p; });
const bladeAhead = (k) => { const b = wrist[k] * 12, t = [pos.getX(tip[k]), pos.getY(tip[k]), pos.getZ(tip[k])], d = t.map((v, a) => v - joint[k][a]), l = Math.hypot(...d); return (out[b + 8] * d[0] + out[b + 9] * d[1] + out[b + 10] * d[2]) / l; }; // how much of the blade's way from the wrist to the point is ahead
// Lets one crab live: does(t) says what it does at t seconds; each(t, act) looks at it, posed
let back = 1; const jump = [0, 0]; // how little of a blade's way is ahead, and how far a point went in one step: of the scythes, and of all else
function live(act, secs, does, each, dead) {
  let was = null, t = 0; for (let n = Math.round(secs / DT); n-- > 0; t += DT) { if (!dead) act.step({ raise: K.bite.raise / 1000, ...does(t) }, DT); act.pose(body, dead?.(t)); body.write(out, 0, flat); const at = every.map(where); back = Math.min(back, bladeAhead(0), bladeAhead(1));
    if (was) at.forEach((p, i) => { const d = Math.hypot(p[0] - was[i][0], p[1] - was[i][1], p[2] - was[i][2]); const arm = names[most[every[i]]].startsWith('arm') ? 1 : 0; if (d > jump[arm]) jump[arm] = d; }); was = at; each?.(t, act, at); }
}

{ // the gait goes by the speed, and a foot that stands does not slide
  for (const [speed, gait, name, slack] of [[1.9, 0, 'walk', 0.03], [6, 1, 'scuttle', 0.05], [12, 2, 'sprint', 0.06], [3.6, 1, 'slow scuttle', 0.05], [9.6, 2, 'slow sprint', 0.06]]) {
    const act = crabAct(), runs = LEGS.map(() => []), slid = []; let far = 0; live(act, 1.5, () => ({ ahead: speed * DT })); assert.equal(act.state.gait, gait, name);
    live(act, 3, () => { far += speed * DT; return { ahead: speed * DT }; }, () => feet.forEach((i, l) => {
      const [x, y, z] = where(i), r = runs[l]; if (y < 0.035) r.push([x, z + far]); else if (r.length) { const on = r.slice(1, -1); if (on.length > 1) slid.push(Math.max(...on.map((a) => Math.hypot(a[0] - on[0][0], a[1] - on[0][1])))); r.length = 0; } // the first and the last moment it is still coming down or already leaving
    }));
    slid.sort((a, b) => a - b); const worst = slid.at(-1); say(`${name} at ${speed} m/s: ${slid.length} steps, a foot slides ${(slid[slid.length >> 1] * 100).toFixed(1)} cm, ${(worst * 100).toFixed(1)} at most`); assert(slid.length > 10 && worst < slack, `${name}: a foot slides ${worst} m`);
  }
}
{ // strikes: left, right, left, right, and the blade crosses the middle as the server bites, also with its blade up for longer, also on the way
  for (const raise of [0.5, 0.75]) for (const speed of [0, 6]) for (const low of [false, true]) {
    const act = crabAct(), got = []; live(act, 1, () => ({ ahead: speed * DT, low }));
    for (let n = 0; n < 4; n++) { let was = null, hit = null; live(act, 2.2 + raise, (t) => ({ ahead: speed * DT, low, raise, up: t < raise - 1e-6 }), (t) => { const now = tip.map(where); if (was && t > raise - 0.3 && t < raise + 0.3) now.forEach((p, k) => { const from = k ? -1 : 1; if (p[0] * from <= 0 && was[k][0] * from > 0 && p[2] > 3) hit ??= [k, t - raise]; }); was = now; }); assert(hit, `no blade crosses: ${raise} ${speed} ${low}`); got.push(hit); }
    say(`blade up ${raise} s at ${speed} m/s${low ? ' under a roof' : ''}: ${got.map(([k, t]) => `${k ? 'right' : 'left'} ${(t * 1000).toFixed(0)} ms`).join(', ')}`); assert.deepEqual(got.map(([k]) => k), [0, 1, 0, 1], 'in turn'); for (const [, t] of got) assert(Math.abs(t) < 0.1, `the blade crosses ${t} s off the bite`);
  }
}
{ // under a low roof nothing of it is higher than the server takes it for
  let top = 0, what; for (const speed of [0, 1.9, 6, 12]) { const act = crabAct(); live(act, 1, () => ({ ahead: speed * DT, low: true })); live(act, 12, (t) => ({ ahead: speed * DT, low: true, up: speed < 10 && t % 2.6 < 0.75, raise: 0.75, hit: t % 1.7 < 0.2 ? 0.9 : 0, spun: speed > 10 ? 1.4 * Math.sin(t) * DT : 0 }), (t, a, at) => { for (const p of at) if (p[1] > top) { top = p[1]; what = `${speed} m/s, ${t.toFixed(2)} s`; } }); }
  say(`under a roof it is ${top.toFixed(2)} m high at most (${what})`); assert(top <= K.stoop, `it is ${top} m high under a roof`);
}
{ // everything at once: gaits that change, bends, leaps, hits, strikes at any time, and its death out of any of them
  const act = crabAct(); let speed = 0; live(act, 90, (t) => { const want = [0, 1.9, 6, 12, 12, 6, 0, 12][Math.floor(t / 1.7) % 8]; speed += Math.max(-60 * DT, Math.min(60 * DT, want - speed)); const leap = t % 9 > 8 && t % 9 < 8.6; return { ahead: speed * DT, spun: Math.sin(t * 1.3) * 3 * DT, up: t % 2.3 < 0.5, leap: leap ? 0.6 : 0, hit: t % 1.1 < 0.2 ? 0.92 * (1 - (t % 1.1) / 0.2) : 0, low: t % 13 > 10 }; });
  for (let n = 0; n < 12; n++) { const a = crabAct(); live(a, 0.7, (t) => ({ ahead: [0, 6, 12][n % 3] * DT, up: n > 5 && t > 0.3, leap: n > 8 && t > 0.3 ? 0.6 : 0 })); live(a, 2, () => ({}), (t, _, at) => { if (t > 1.2) { const y = at.map((p) => p[1]); assert(Math.min(...y) > -0.15 && Math.max(...y) < 2.6, `dead it lies from ${Math.min(...y)} to ${Math.max(...y)} m`); } }, (t) => t); }
  say(`in a sixtieth of a second a point goes ${jump[0].toFixed(2)} m at most, and one of a scythe ${jump[1].toFixed(2)}; the blades point ahead by ${(Math.asin(back) * 180 / Math.PI).toFixed(0)} degrees at least`); assert(jump[0] < 1.1 && jump[1] < 1.8, `something jumps ${jump} m`); // the swing by itself takes a scythe 1.6 assert(back > 0, 'a scythe points back over the body');
}
{ // it goes the whole of both roofed approaches of the ice level, at each speed, and stands and strikes there: no point of it is in a roof or above one
  S.setLevel(S.allLevels(level).find((l) => l.id === 'ice')); const ways = Object.fromEntries(PLAN.filter(([name]) => name.endsWith('approach')).map(([name, , pts]) => [name, pts.slice(1)])), half = K.body.half;
  const roof = (x, y, z) => S.blocked([x, y + 1, z], ROOM - 1, half + 0.4), up = (p) => S.rayWorld(p, [0, 1, 0]);
  for (const [name, plan] of Object.entries(ways)) for (const turn of [false, true]) for (const speed of [1.9, 6, 12]) {
    const pts = turn ? [...plan].reverse() : plan, legs = pts.slice(1).map((p, i) => [pts[i], p, Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])]), act = crabAct(); for (let t = 0; t < 1; t += DT) act.step({ low: true }, DT); let gone = 0, under = 0, tight = Infinity, was = null, yaw = null, rest = 0; const total = legs.reduce((a, l) => a + l[2], 0), root = new THREE.Matrix4();
    for (let t = 0; gone < total; t += DT) {
      const wait = speed === 6 && t % 3 > 2; rest = wait ? rest + DT : 0; if (!wait) gone += speed * DT; let a = Math.min(gone, total - 1e-6), i = 0; while (a > legs[i][2]) a -= legs[i++][2]; const [f, g, l] = legs[i], k = a / l, x = f[0] + (g[0] - f[0]) * k, z = f[1] + (g[1] - f[1]) * k;
      const from = (was?.[1] ?? f[2]) + 2, y = from - S.rayWorld([x, from, z], [0, -1, 0]), p = [x, y, z], want = Math.atan2(f[0] - g[0], f[1] - g[1]), spun = yaw === null ? 0 : Math.max(-9 * DT, Math.min(9 * DT, Math.atan2(Math.sin(want - yaw), Math.cos(want - yaw)))); yaw = yaw === null ? want : yaw + spun;
      const v = was ? [(x - was[0]) / DT, (z - was[2]) / DT] : [0, 0], low = roof(...p) || roof(x + v[0] * SOON, y, z + v[1] * SOON); act.step({ ahead: wait ? 0 : speed * DT, spun, low, up: wait && rest < 0.75, raise: 0.75 }, DT); act.pose(body); root.makeRotationY(yaw + Math.PI).setPosition(x, y, z); body.write(out, 0, root.elements); was = p;
      if (Math.round(t / DT) % 7) continue; for (const e of every) { const q = where(e), at = [q[0], y + 1.5, q[2]]; if (q[1] < y + 2.2 || S.blocked(at, 0.1, 0.05) || S.rayWorld([x, y + 1.5, z], [(q[0] - x), 0, (q[2] - z)].map((v) => v / (Math.hypot(q[0] - x, q[2] - z) || 1))) < Math.hypot(q[0] - x, q[2] - z)) continue; const head = up(at); if (head > 8) continue; under++; tight = Math.min(tight, head + y + 1.5 - q[1]); } // from the same height in the same hall; what sticks into a side wall is not the roof's
    }
    say(`${name}${turn ? ', the other way' : ''} at ${speed} m/s: ${tight.toFixed(2)} m to the roof`); assert(under > 50, `${name}: no roof there`); assert(tight > 0, `${name} at ${speed} m/s: it goes ${-tight} m into the roof`);
  }
}
console.log('crab ok');
