// @scry.entry
// id: code.arena-creature-look~6d97e5b3
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "instancing", "three.js", "frame-time"]
// summary: >
//   Draws all creatures in ArenaCraft with one call for those near by and one for those far off: the parts' places lie in a small float texture that the vertex
//   shader reads. Also the red flash of a hit and the fall of a dead one. Two kinds of model: one of stiff parts (creature-gait.js) and one with a skin over bones and
//   moves of its own (creature-clips.js, crab-act.js). Also: creature-look.js, skinned instancing, three near ones at most, bone texture, data texture, InstancedBufferGeometry,
//   level of detail, horde, corpse, model file with parts as joints.
// rationale: >
//   24 animated creatures of 54 parts would be 1,300 draw calls as plain meshes.
// applies: >
//   changing how a creature looks, bringing in another creature's model, making a horde cheaper to draw
// seeded_questions:
//   - "How are many creatures drawn at once in ArenaCraft?"
//   - "Which form does a creature's model file have?"
//   - "instanced skinning data texture three.js"
// @scry.entry.end
// Draws every creature in the arena with one call for those near by and one for those far off, however many there are. The card moves their parts:
// each creature has a row in a small picture of numbers (`places`), where its parts are, worked out by creature-gait.js. Only those in view are worked out.
import * as THREE from 'three';
import { KINDS } from './creature-kinds.js';
import * as S from './shared.js';
import { CYCLE, gait, without } from './creature-gait.js';
import { clipBody, readClips } from './creature-clips.js';
import { ROOM, SOON, crabAct } from './crab-act.js';
import { clear } from './cavern-haze.js';
import { fetchModel } from './stands.js';

const NEAR = 0.13; // drawn with all its shape from this share of half the screen's height on: a crab within about 32 m, a larva within 4 m
const QUICK = 4; // steps a second at most: a small one that runs would only flicker
const FALL = 0.45, LIE = 1.3, SINK = 0.9, RISE = 0.55; // s a dead one takes to fall, lies there, and sinks into the ground; one that comes out of a nest takes to rise
const ACTS = { crab: crabAct }; // what decides which move one shows, by the `moves` of its stage's file
const MOST = 3, BRIGHT = 1.5; // of a model with a skin this many at most are drawn with all their shape; its picture comes out darker here than on the page where it was picked
const ball = new THREE.Sphere(), sight = new THREE.Frustum(), both = new THREE.Matrix4(), root = new THREE.Matrix4(), spot = new THREE.Vector3(), size = new THREE.Vector3(), face = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0);

// The parts of a model file and where its feet are, for gait().
export function readModel(gltf) {
  const skin = gltf.scene.getObjectByProperty('isSkinnedMesh', true).skeleton.bones, parts = skin.map((b) => ({ name: b.name, up: skin.indexOf(b.parent), p: b.position.toArray(), q: b.quaternion.toArray() }));
  const shapes = {}; gltf.scene.traverse((x) => { if (x.isSkinnedMesh) shapes[x.name] = x.geometry; });
  const world = []; parts.forEach((a, i) => { world[i] = new THREE.Matrix4().compose(new THREE.Vector3(...a.p), new THREE.Quaternion(...a.q), new THREE.Vector3(1, 1, 1)); if (a.up >= 0) world[i].premultiply(world[a.up]); });
  const low = {}, tips = {}, { position: pos, skinIndex: on } = shapes.near.attributes, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) { const k = on.getX(i), m = parts[k].name.match(/^(leg\d)_blade_([LR])$/); if (!m) continue; const id = `${m[1]}_${m[2]}`, y = v.fromBufferAttribute(pos, i).applyMatrix4(world[k]).y; if (!(y >= low[id])) { low[id] = y; tips[id] = [pos.getX(i), pos.getY(i), pos.getZ(i)]; } }
  return { parts, tips, shapes };
}

// skin: whether a point goes with up to four bones, by share, and not with one part. more: its pictures, or vertexColors
function material(places, skin, more) {
  const m = new THREE.MeshPhongMaterial({ shininess: 40, specular: 0x34363f, ...more }), rows = [0, 1, 2];
  m.onBeforeCompile = (s) => {
    s.uniforms.places = places; clear(s); const at = (i, r) => `texelFetch(places, ivec2(int(skinIndex.${i}) * 3 + ${r}, int(row)), 0)`;
    s.vertexShader = `uniform highp sampler2D places; attribute vec4 skinIndex; ${skin ? 'attribute vec4 skinWeight; ' : ''}attribute float row; attribute float hit; varying float vHit;\n${s.vertexShader}`
      .replace('#include <color_vertex>', `#include <color_vertex>\n${more.vertexColors ? 'vColor.rgb *= vColor.rgb; ' : ''}vHit = hit;`) // the file keeps the square root of each shade
      .replace('#include <beginnormal_vertex>', `${skin ? `vec4 r0 = vec4(0.0), r1 = r0, r2 = r0; ${[...'xyzw'].map((i) => `if (skinWeight.${i} > 0.0) { ${rows.map((r) => `r${r} += skinWeight.${i} * ${at(i, r)};`).join(' ')} }`).join('\n')}` : `vec4 ${rows.map((r) => `r${r} = ${at('x', r)}`).join(', ')};`}
        vec3 objectNormal = vec3(dot(r0.xyz, normal), dot(r1.xyz, normal), dot(r2.xyz, normal));`)
      .replace('#include <begin_vertex>', 'vec4 corner = vec4(position, 1.0); vec3 transformed = vec3(dot(r0, corner), dot(r1, corner), dot(r2, corner));');
    s.fragmentShader = `varying float vHit;\n${s.fragmentShader}`
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.15 + vec3(0.006, 0.005, 0.01);') // never quite black, on a dark level
      .replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.02, 0.0), vHit);'); // as people flash (soldier.js)
  };
  m.customProgramCacheKey = () => `creature ${skin} ${!!more.vertexColors}`; return m;
}

// The two kinds of model. Each gives { parts, shapes: { near, far }, mats: the same two, most: how many near ones, pose(out, offset, root, c): writes the places of c's parts }
async function modelOf(gltf, places) {
  if (!gltf.parser.json.extras?.moves) {
    const { parts, tips, shapes } = readModel(gltf), body = gait(parts, tips), hide = new Map(), mat = material(places, false, { vertexColors: true });
    const hidden = (kind) => { if (!hide.has(kind)) hide.set(kind, without(parts, KINDS[kind].model.without)); return hide.get(kind); };
    return { parts: body.parts, shapes, mats: { near: mat, far: mat }, most: Infinity, pose: (out, offset, root, c) => body.pose(out, offset, root, { ...c, hidden: hidden(c.kind) }) };
  }
  const body = clipBody(await readClips(gltf)), shapes = {}, mats = {};
  gltf.scene.traverse((x) => { if (!x.isSkinnedMesh) return; const { map, normalMap } = x.material; shapes[x.name] = x.geometry; mats[x.name] = material(places, true, { color: new THREE.Color().setScalar(BRIGHT), ...(x.geometry.attributes.color ? { vertexColors: true } : { map, normalMap }) }); });
  return { parts: body.parts, shapes, mats, most: MOST, pose(out, offset, root, c) { c.act.pose(body, c.age); body.write(out, offset, root.elements); } };
}

// Everybody drawn from one model file.
async function crowd(scene, gltf) {
  const places = { value: null }, { parts, shapes, mats, most, pose } = await modelOf(gltf, places), seen = []; let rows = 0, data, lists;
  function room(n) { // for that many creatures
    if (n <= rows) return; rows = Math.max(16, rows); while (rows < n) rows *= 2;
    places.value?.dispose(); data = new Float32Array(rows * parts * 12); places.value = new THREE.DataTexture(data, parts * 3, rows, THREE.RGBAFormat, THREE.FloatType);
    if (lists) for (const l of Object.values(lists)) { scene.remove(l.mesh); l.mesh.geometry.dispose(); }
    lists = Object.fromEntries(Object.entries(shapes).map(([look, g]) => {
      const geo = new THREE.InstancedBufferGeometry(); geo.index = g.index; for (const [k, v] of Object.entries(g.attributes)) geo.setAttribute(k, v);
      const row = new THREE.InstancedBufferAttribute(new Float32Array(rows), 1), hit = new THREE.InstancedBufferAttribute(new Float32Array(rows), 1); geo.setAttribute('row', row); geo.setAttribute('hit', hit);
      const mesh = new THREE.Mesh(geo, mats[look]); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh); return [look, { mesh, geo, row, hit }];
    }));
  }
  return {
    draw(list, camera) { // list: [{ kind, p, yaw, sunk, hit, ...pose }]
      room(list.length); const n = { near: 0, far: 0 }; let at = 0; seen.length = 0;
      for (const c of list) {
        const { scale } = KINDS[c.kind].model; ball.center.set(c.p[0], c.p[1] + 1.8 * scale, c.p[2]); ball.radius = (c.act ? 6.5 : 4.2) * scale; if (!sight.intersectsSphere(ball)) continue; // one with a skin lays its tail out behind it
        c.big = 2.5 * scale * camera.projectionMatrix.elements[5] / camera.position.distanceTo(ball.center); seen.push(c);
      }
      if (seen.length > most) seen.sort((a, b) => b.big - a.big);
      for (const c of seen) {
        const { scale } = KINDS[c.kind].model, look = c.big > NEAR && n.near < most ? 'near' : 'far';
        root.compose(spot.set(c.p[0], c.p[1] - (c.sunk ?? 0) * scale, c.p[2]), face.setFromAxisAngle(UP, c.yaw + Math.PI), size.setScalar(scale)); // the model looks along +z, the game along -z
        pose(data, at * parts * 12, root, c);
        lists[look].row.array[n[look]] = at; lists[look].hit.array[n[look]++] = c.hit ?? 0; at++;
      }
      for (const [look, l] of Object.entries(lists)) { l.geo.instanceCount = n[look]; l.mesh.visible = n[look] > 0; if (n[look]) l.row.needsUpdate = l.hit.needsUpdate = true; }
      if (at) places.value.needsUpdate = true;
      return n;
    },
    none() { if (lists) for (const l of Object.values(lists)) l.mesh.visible = false; },
    dispose() { places.value?.dispose(); for (const m of Object.values(mats)) m.dispose(); if (lists) for (const l of Object.values(lists)) { scene.remove(l.mesh); l.geo.dispose(); } },
  };
}

// rises(p): whether one that appears at p comes up out of the ground there, as in the opening of a nest.
// see(): once a frame for each creature that is about. die(): one was killed: it falls where it was last seen. frame(): draws them, once the camera stands.
export function creatureLook(scene, { rises = () => false } = {}) {
  const crowds = new Map(), about = new Map(), fallen = []; let t = 0, over = false;
  function crowdOf(kind) {
    const { file } = KINDS[kind].model; if (!crowds.has(file)) { crowds.set(file, null); fetchModel(file).then((g) => crowd(scene, g)).then((c) => { if (over) c.dispose(); else crowds.set(file, c); }).catch( (e) => console.warn(`no model ${file}`, e)); }
    return crowds.get(file);
  }
  // whether there is a roof over it that its tail would go through, there or where it will be in a moment: wherever the server lets it stoop (act() in creature-mind.js), and under some higher ones
  const roof = (k, x, y, z) => S.blocked([x, y + 1, z], ROOM - 1, k.body.half + 0.4), under = (k, p, was, dt) => !!k.stoop && (roof(k, ...p) || roof(k, p[0] + (p[0] - was[0]) / dt * SOON, p[1], p[2] + (p[2] - was[2]) / dt * SOON));
  return {
    see(id, kind, p, yaw, hit, dt, up = 0, leap = 0) { // up: 1 while its blade is raised to bite; leap: s its leap takes, while it is in the air
      if (!Object.hasOwn(KINDS, kind)) return; let c = about.get(id);
      const scale = KINDS[kind].model.scale, was = c?.p, far = was ? Math.hypot(p[0] - was[0], p[2] - was[2]) : 0, spun = c ? Math.atan2(Math.sin(yaw - c.yaw), Math.cos(yaw - c.yaw)) : 0;
      if (!c || c.kind !== kind || far > 4) about.set(id, c = { kind, phase: Math.random(), go: 0, turn: 0, up: 0, t0: Math.random() * 60, rise: (!c || far > 4) && rises(p) ? 0 : 1, act: ACTS[KINDS[kind].model.moves]?.() }); // new, or put somewhere else. One that grows stays where it is
      else if (dt > 0) {
        const soft = 1 - Math.exp(-9 * dt), pace = (far + Math.abs(spun) * 1.2 * scale) / dt; // turning on the spot takes steps too
        c.phase = (c.phase + Math.min(QUICK * dt, pace * dt / (CYCLE * scale))) % 1; c.go += (Math.min(1, pace / (1.2 * scale)) - c.go) * soft; c.turn += (Math.max(-1, Math.min(1, spun / dt / 2.5)) - c.turn) * soft; c.up += (up - c.up) * (1 - Math.exp(-(up ? 16 : 30) * dt)); // it comes down quicker than it went up
        if (c.act) c.act.step({ ahead: -Math.sin(yaw) * (p[0] - was[0]) - Math.cos(yaw) * (p[2] - was[2]), spun, up: !!up, raise: (KINDS[kind].bite?.raise ?? 0) / 1000, leap, low: under(KINDS[kind], p, was, dt), hit }, dt);
      }
      c.rise = Math.min(1, c.rise + dt / RISE); c.sunk = (1 - c.rise) ** 2 * 3.6; c.p = [...p]; c.yaw = yaw; c.hit = hit; c.seen = true;
    },
    die(id) { const c = about.get(id); if (!c) return; about.delete(id); fallen.push({ ...c, hit: 0, age: 0, high: S.rayWorld([c.p[0], c.p[1] + 0.3, c.p[2]], [0, -1, 0]) - 0.3, fell: 0 }); if (fallen.length > 24) fallen.shift(); },
    frame(dt, camera) {
      t += dt; const by = new Map(), add = (c) => { const k = KINDS[c.kind].model.file; (by.get(k) ?? by.set(k, []).get(k)).push(c); };
      for (const [id, c] of about) { if (!c.seen) { about.delete(id); continue; } c.seen = false; c.t = t + c.t0; add(c); }
      for (let i = fallen.length - 1; i >= 0; i--) { const c = fallen[i], FALLS = c.act?.falls ?? FALL; c.age += dt; if (c.high > 0.05 && c.high < 40) { c.fell += S.GRAVITY * dt; const by = Math.min(c.high, c.fell * dt); c.high -= by; c.p[1] -= by; } if (c.age > FALLS + LIE + SINK) { fallen.splice(i, 1); continue; } const k = Math.min(1, c.age / FALLS); c.dead = k * k; c.go *= 1 - k; c.sunk = Math.max(0, c.age - FALLS - LIE) / SINK * 3.4; c.t = t + c.t0; add(c); }
      camera.updateMatrixWorld(); sight.setFromProjectionMatrix(both.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      for (const [file, c] of crowds) if (c && !by.has(file)) c.none();
      for (const list of by.values()) crowdOf(list[0].kind)?.draw(list, camera);
    },
    dispose() { over = true; for (const c of crowds.values()) c?.dispose(); },
  };
}
