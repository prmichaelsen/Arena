// @scry.entry
// id: code.arena-drawn-level~54a165a6
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:z-fighting", "z-fighting", "topic:rendering", "rendering", "topic:testing", "testing"]
// summary: >
//   Builds the whole picture of an ArenaCraft level in Node, without a browser or a canvas, the way buildWorld() in game.js does, with its models, and
//   gives its triangles in the world's metres. Also: drawn-level.js, world(), soups(), buried(), GLTFLoader in Node, headless level geometry, stand-in
//   document.
// rationale: >
//   A test of what is drawn needs the drawn triangles; the boxes people bump into are not what one sees.
// applies: >
//   testing what a level looks like without a browser, adding a new piece to buildWorld(), loading a .glb in Node
// seeded_questions:
//   - "How do I get a level's drawn triangles in Node?"
//   - "GLTFLoader without a browser arena"
//   - "drawn-level.js"
// @scry.entry.end
// What a level draws, built without a browser the way buildWorld() in public/game.js does: every triangle of it, for same-depth.js.
// A new piece of a level's look that buildWorld() adds goes in here too.
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import * as S from '../public/shared.js';
import { LAYER, over } from '../public/over.js';

const nothing = new Proxy(function () {}, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : k === 'width' || k === 'height' ? 1 : nothing), set: () => true, apply: () => nothing, construct: () => nothing });
const canvas = () => ({ width: 1, height: 1, style: {}, getContext: () => nothing, addEventListener() {}, removeEventListener() {} });
globalThis.document ??= { createElement: canvas, createElementNS: canvas, getElementById: () => null, body: nothing, head: nothing, documentElement: nothing };
globalThis.Path2D ??= class { constructor() { return nothing; } };
globalThis.ProgressEvent ??= class extends Event {}; globalThis.self ??= globalThis; globalThis.createImageBitmap ??= async () => ({ width: 1, height: 1, close() {} }); // the pictures on the models are not needed
let coming = 0; const loads = THREE.DefaultLoadingManager; loads.itemStart = () => { coming++; }; loads.itemEnd = () => { coming--; };
loads.setURLModifier((url) => { const at = url.match(/^\/assets\/(.+\.glb)$/); return at ? `data:model/gltf-binary;base64,${readFileSync(new URL(`../assets/${at[1]}`, import.meta.url)).toString('base64')}` : url; }); // models are read from the folder
const later = globalThis.setTimeout, rest = (ms) => new Promise((done) => later(done, ms)); let waits = 0; // what a level still works out after it is built, as the light on the ice: two pieces of ice in one plane are told apart by it
const settle = async () => { for (let quiet = 0; quiet < 4;) { await rest(5); quiet = coming || waits ? 0 : quiet + 1; } };
const files = { './shapes.js': 'build', './land.js': 'landscape', './bunker.js': 'bunkers', './ice.js': 'ice', './swoop.js': 'swoop', './alien.js': 'alien', './thin-ice.js': 'panes', './lip-look.js': 'kerbs', './slope-look.js': 'slopes', './ice-melt.js': 'melt', './forest.js': 'grow', './walks.js': 'walkLook', './belts.js': 'belts', './stands.js': 'stands', './chooser.js': 'switchLook', './musicfloor.js': 'circleLook', './bog-look.js': 'bogLook', './crane.js': 'cranes' };
const F = {}; for (const [file, name] of Object.entries(files)) F[name] = (await import(`../public/${file.slice(2)}`))[name];
const { shelter } = await import('../public/ice.js'), { lift } = await import('../public/alien.js');

// Gives the group buildWorld() fills, with the level's models in it. What could not be built is named in `missed`.
export async function world(level, missed = []) {
  S.setLevel(level); const w = new THREE.Group(), scene = new THREE.Scene().add(w), clockU = { value: 0 }, picture = (n) => { const t = new THREE.Texture(); t.userData.picture = n; return t; }, label = () => new THREE.Group();
  const piece = (name, f) => { try { return f(); } catch (e) { missed.push(`${name}: ${e.stack.split('\n').slice(0, 3).join(' ')}`); return null; } };
  const named = (name, f) => { const had = w.children.length; f(); for (const c of w.children.slice(had)) c.name ||= name; };
  let ground = null; globalThis.setTimeout = (f, ms, ...a) => { waits++; return later(() => { waits--; f(...a); }, ms); };
  if (S.ground && S.LAND) {
    const under = S.look === 'ice' ? shelter(S) : undefined; named('ground', () => { ground = F.landscape(S.ground, S.GRID, S.LAND, S.boxes, clockU, under); w.add(ground.group); });
    named('bunkers', () => piece('bunkers', () => F.bunkers(w, S, ground, picture))); if (S.look === 'ice') named('ice', () => piece('ice', () => F.ice(w, S, ground, under.later)));
  }
  for (const { colour, kind, geo } of F.build(S.boxes, S.scenery, S.ground ? S.ground.max[0] + 10 : S.look === 'swoop' ? S.bounds.max[0] : 0, !S.murk && !S.look).parts) { const m = new THREE.Mesh(geo, over(new THREE.MeshBasicMaterial({ color: colour }), LAYER[kind])); m.name = `${kind} ${colour.toString(16)}`; m.userData.pictured = LAYER[kind] !== 3; // lights are of one colour all over
    w.add(m); }
  if (S.look === 'swoop') { named('swoop', () => piece('swoop', () => F.swoop(w, S.boxes, picture('deck'), () => {}))); named('towers', () => piece('towers', () => F.alien(w, S.bounds.max[0], clockU))); }
  if (S.deathBog) named('death bog', () => piece('death bog', () => F.bogLook(w, S, clockU, false)));
  named('panes', () => piece('panes', () => F.panes(w, S))); named('lips', () => piece('lips', () => F.kerbs(w, S))); named('slopes', () => piece('slopes', () => F.slopes(w, S))); named('meltwater', () => piece('meltwater', () => F.melt(w, S.melt, clockU)));
  if (S.wood) named('forest', () => piece('forest', () => F.grow(S, S.wood, w, clockU))); named('walks', () => piece('walks', () => F.walkLook(S, w)));
  named('belts', () => piece('belts', () => F.belts(w, S.belts, clockU))); named('stands', () => piece('stands', () => F.stands(w, S.shows, label))); named('switches', () => piece('switches', () => F.switchLook(w, S.switches, label))); named('circles', () => piece('circles', () => F.circleLook(w, S.circles, label)));
  named('pads', () => { for (const p of S.pads) { if (S.look === 'swoop') { piece('lift', () => lift(w, p, clockU)); continue; } if (p.shelf) continue; const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.12, 24), new THREE.MeshBasicMaterial()); base.position.set(...p.p); w.add(base); } });
  named('cranes', () => piece('cranes', () => F.cranes(w, S.cranes)));
  await settle(); globalThis.setTimeout = later; w.updateMatrixWorld(true); return w;
}

// Is this place inside the ground, or does it look at earth a hand's breadth away? Nobody sees what is there.
export const buried = (p, n) => [0, 0.3].some((k) => { const [x, y, z] = p.map((v, i) => v + n[i] * k); return S.ground?.over(x, z) && S.ground.height(x, z) > y + 0.01; });

// A group's meshes as triangles. Skins that move their points in the shader are taken as they rest.
export function soups(group, { most = 900000, far = false } = {}) {
  const out = []; group.updateMatrixWorld(true);
  group.traverseVisible((o) => {
    if (o.parent?.isLOD && o !== o.parent.levels[far ? o.parent.levels.length - 1 : 0].object) return; // one of the two is drawn at a time
    if (!o.isMesh || !o.geometry?.attributes?.position) return; const g = o.geometry, { position: P, uv, color } = g.attributes, ix = g.index, n = ix ? ix.count : P.count, from = Math.max(0, g.drawRange.start), tris = Math.floor((Math.min(n, from + g.drawRange.count) - from) / 3), m = [o.material].flat()[0]; if (!tris || m.visible === false) return;
    const many = Math.min(o.isInstancedMesh ? o.count : 1, Math.floor(most / tris)), pos = new Float32Array(many * tris * 9), v = new THREE.Vector3(), M = new THREE.Matrix4(), I = new THREE.Matrix4(); let k = 0;
    for (let q = 0; q < many; q++) { M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(q, I); M.multiply(I); } for (let i = from; i < from + tris * 3; i++) { v.fromBufferAttribute(P, ix ? ix.getX(i) : i).applyMatrix4(M); pos[k++] = v.x; pos[k++] = v.y; pos[k++] = v.z; } }
    let name = ''; for (let x = o; x && x !== group; x = x.parent) name = `${x.name || x.type}#${x.parent.children.indexOf(x)}${name && '/'}${name}`;
    const read = (a, size) => { const u = new Float32Array(tris * 3 * size); for (let i = 0; i < tris * 3; i++) for (let c = 0; c < size; c++) u[i * size + c] = a.getComponent(ix ? ix.getX(from + i) : from + i, c); return u; };
    out.push(soup(name, pos, { both: m.side === THREE.DoubleSide, back: m.side === THREE.BackSide, flat: m.depthWrite === false || m.depthTest === false, lift: m.polygonOffset ? m.polygonOffsetFactor + m.polygonOffsetUnits / 100 : 0, uv: uv && (m.map || m.emissiveMap || m.isShaderMaterial || o.userData.pictured) && read(uv, 2), col: color && m.vertexColors && read(color, 3), skin: m.uuid, tris }));
  });
  return out;
}

export function soup(name, pos, { both, back, flat, lift, uv, col, skin, tris }) {
  const mix = (t, p) => { // how much each corner of triangle t counts at p
    const q = pos.subarray(t * 9, t * 9 + 9), a = [q[3] - q[0], q[4] - q[1], q[5] - q[2]], b = [q[6] - q[0], q[7] - q[1], q[8] - q[2]], c = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], dot = (x, y) => x[0] * y[0] + x[1] * y[1] + x[2] * y[2];
    const aa = dot(a, a), ab = dot(a, b), bb = dot(b, b), ca = dot(c, a), cb = dot(c, b), d = aa * bb - ab * ab, v = (bb * ca - ab * cb) / d, w = (aa * cb - ab * ca) / d; return [1 - v - w, v, w];
  };
  const at = (a, size, t, k) => Array.from({ length: size }, (_, c) => [0, 1, 2].reduce((s, e) => s + k[e] * a[((t % tris) * 3 + e) * size + c], 0));
  return { name, pos, both, flat, lift, look: (t, p) => { const k = mix(t, p); return [skin, ...(uv ? at(uv, 2, t, k) : []), ...(col ? at(col, 3, t, k) : [])]; } };
}
