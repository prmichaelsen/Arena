// @scry.entry
// id: code.arena-firefight-vein-look~a61ac57b
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arenacraft", "arenacraft", "topic:firefight", "firefight", "vein", "nest", "three.js", "shader", "resin"]
// summary: >
//   Draws the vein and the nests of ArenaCraft's firefight: dark resin that grows along the level's `vein` line up to a bright, beating front, and at each of its
//   `nests` a ring with leaves over a hole, which open before creatures come out. Both are made once, one draw call each; how far the vein has come and how wide a
//   nest is open are numbers in their shaders. Nobody bumps into either. Also: firefight-vein.js, strands, rootlets, front bulb, glow, petals, maw, hole, petal hinge, opens before
//   the wave, larvae come out alive, rise out of the ground, Sandbox show vein.
// rationale: >
//   Where the vein's front is decides the match, so it is drawn where the server has it, to less than a metre.
// applies: >
//   changing how the vein or a nest looks, drawing something that grows along a line, showing what the next wave comes out of, adding a level with nests
// seeded_questions:
//   - "How does ArenaCraft draw a vein that grows?"
//   - "When does a nest open in the firefight?"
//   - "Is the vein's front on the page where the server has it?"
//   - "three.js tube that grows shader uniform"
// @scry.entry.end
import * as THREE from 'three';
import { along, lengthOf } from './firefight.js';

const AMBER = [1.0, 0.36, 0.045], OPENS = 3500, CLOSES = 1.1; // ms before a wave begins that its nests open; seconds a nest takes to open or close
const some = (k) => { const s = Math.sin(k * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

// ---------- what both are made of ----------
// Collects triangles. tube(): pts [x, y, z, far], r(t): its thickness, round side up. `far`: metres of the vein at which a point comes up.
function collect() {
  const pos = [], nor = [], thick = [], far = [], glow = [], index = [];
  return {
    pos, nor, thick, far, glow, index,
    tube(pts, r, { sides = 6, hot = 0.3 } = {}) {
      const first = pos.length / 3, t = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
      pts.forEach((p, i) => {
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)]; t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); v.crossVectors(t, up); if (v.lengthSq() < 1e-4) v.set(1, 0, 0); v.normalize(); u.crossVectors(v, t); const w = r(i / (pts.length - 1));
        for (let j = 0; j <= sides; j++) { const k = j / sides * 2 * Math.PI, n = [0, 1, 2].map((c) => u.getComponent(c) * Math.cos(k) + v.getComponent(c) * Math.sin(k)); pos.push(p[0] + n[0] * w, p[1] + n[1] * w, p[2] + n[2] * w); nor.push(...n); thick.push(w); far.push(p[3]); glow.push(hot); }
      });
      for (let i = 0; i + 1 < pts.length; i++) for (let j = 0; j < sides; j++) { const a = first + i * (sides + 1) + j, b = a + sides + 1; index.push(a, b, a + 1, a + 1, b, b + 1); }
    },
    geometry() {
      const g = new THREE.BufferGeometry(); for (const [k, list, n] of [['position', pos, 3], ['normal', nor, 3], ['thick', thick, 1], ['far', far, 1], ['glow', glow, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(list, n));
      g.setIndex(index); return g;
    },
  };
}

// ---------- the vein ----------
// Where its middle runs: a place every half metre, on the floor as the server finds it (front() in ../mode-firefight.js). Each: [x, y, z, metres, and which way is to its right]
export function course(vein, ray, step = 0.5) {
  const long = lengthOf(vein), n = Math.ceil(long / step), floor = (x, y, z) => { const d = ray([x, y + 1.5, z], [0, -1, 0]); return d < 6 ? y + 1.5 - d : y; };
  return Array.from({ length: n + 1 }, (_, i) => { const m = Math.min(long, i * step), p = along(vein, m), a = along(vein, Math.max(0, m - 2)), b = along(vein, Math.min(long, m + 2)), dx = b[0] - a[0], dz = b[2] - a[2], l = Math.hypot(dx, dz) || 1; return { at: [p[0], floor(...p), p[2]], m, side: [-dz / l, dx / l] }; });
}
export function veinGeometry(line, ray, plain = false) {
  const c = collect(), on = (k, off, lift = 0) => { const { at, m, side } = line[k], x = at[0] + side[0] * off, z = at[2] + side[1] * off, d = Math.abs(off) < 0.05 ? 1.5 : ray([x, at[1] + 1.5, z], [0, -1, 0]); return d < 3.5 && d > 0.2 ? [x, at[1] + 1.5 - d + lift, z, m] : null; };
  const runs = (pts, r, o) => { let run = []; for (const p of [...pts, null]) { if (p && (!run.length || Math.abs(p[1] - run.at(-1)[1]) < 1)) { run.push(p); continue; } if (run.length > 2) c.tube(run, r, o); run = p ? [p] : []; } }; // a strand ends where the floor does
  runs(line.map((_, k) => on(k, 0, 0.1)), (t) => 0.42 + 0.06 * Math.sin(t * line.length * 0.7), { sides: 8, hot: 1 });
  const strands = plain ? 2 : 6;
  for (let s = 0; s < strands; s++) { // they wind round each other, and now and then over the thick one
    const a = 0.75 + 1.5 * some(s + 1), w = 0.11 + 0.09 * some(s + 7), q = s * 2.1; const pts = []; for (let k = 0; k < line.length; k += 2) { const m = line[k].m; pts.push(on(k, a * Math.sin(m * w * 2 + q) + 0.5 * Math.sin(m * 0.53 + q * 2), 0.03 + 0.12 * Math.max(0, Math.cos(m * 0.4 + q)))); }
    runs(pts, () => 0.13 + 0.1 * some(s + 3), { sides: 5, hot: s % 2 ? 0.15 : 0.5 });
  }
  for (let m = 2, k = 0; m < line.at(-1).m - 1; m += plain ? 6 : 1.7, k++) { // rootlets that feel their way out to the sides, each a little after the vein has passed
    const way = k % 2 ? 1 : -1, long = 1.6 + 2.4 * some(k), back = 0.5 + some(k + 40), pts = [], i0 = Math.round(m * 2); for (let d = 0.2; d <= long; d += 0.4) { const i = Math.max(0, Math.min(line.length - 1, Math.round(i0 - d * back * 1.2 + Math.sin(d * 2 + k) * 0.8))), p = on(i, way * d, 0.02); if (!p) break; p[3] = m + d * 0.9; pts.push(p); }
    if (pts.length > 2) c.tube(pts, (t) => 0.13 * (1 - 0.85 * t), { sides: 4, hot: 0.1 });
  }
  return c.geometry();
}

// ---------- a nest: a ring of resin with leaves that close over a hole ----------
export const mawOf = (n) => Math.max(1.2, Math.min(3.8, n.wide * 0.3));
function nestGeometry(nests, floorAt) {
  const c = collect(), leaf = [], hinge = [], which = []; const mark = (n, w, l = 0, h = [0, 0]) => { while (which.length < n) { which.push(w); leaf.push(l); hinge.push(...h); } };
  nests.forEach((n, w) => {
    const R = mawOf(n), [x, , z] = n.p, y = floorAt(n.p), at = (a, r, h) => [x + Math.cos(a) * r, y + h, z + Math.sin(a) * r, 0], TURN = 2 * Math.PI;
    c.tube(Array.from({ length: 37 }, (_, i) => { const a = i / 36 * TURN; return at(a, R + 0.12 * Math.sin(a * 5 + w), 0.1); }), () => 0.3, { sides: 7, hot: 0.6 });
    for (let k = 0; k < 11; k++) { const a = (k + 0.4 * some(k + w)) / 11 * TURN, long = 1 + 1.8 * some(k * 3 + w); c.tube([0, 0.25, 0.5, 0.75, 1].map((t) => at(a + 0.25 * Math.sin(t * 3 + k), R + t * long, 0.12 * (1 - t))), (t) => 0.2 * (1 - 0.85 * t), { sides: 4, hot: 0.1 }); } // it holds on to the floor
    mark(c.pos.length / 3, w);
    { const first = c.pos.length / 3; for (let i = 0; i <= 24; i++) { const a = i / 24 * TURN; for (const r of [0, R]) { c.pos.push(...at(a, r, 0.03).slice(0, 3)); c.nor.push(0, 1, 0); c.thick.push(0); c.far.push(0); c.glow.push(r ? 0 : 1); } } for (let i = 0; i < 24; i++) { const a = first + i * 2; c.index.push(a, a + 3, a + 1); } mark(c.pos.length / 3, w, -1); } // the hole
    for (let k = 0; k < 9; k++) { // a leaf: `leaf` is how far along it a point is, `hinge` the way from the middle to where it is fastened
      const a = k / 9 * TURN, first = c.pos.length / 3, u = [Math.cos(a), Math.sin(a)], wide = R * 0.4, rows = 7;
      for (let i = 0; i <= rows; i++) { const t = i / rows, half = wide * (1 - t ** 1.6) * (0.85 + 0.15 * Math.cos(t * 9)); for (const s of [-1, 0, 1]) { const d = R * (1 - t * 0.97), h = 0.14 + R * 0.34 * Math.sin(t * Math.PI / 2) + (s ? 0 : 0.1 * (1 - t)); c.pos.push(x + u[0] * d - u[1] * half * s, y + h, z + u[1] * d + u[0] * half * s); const nn = new THREE.Vector3(u[0] * 0.35 - u[1] * s * 0.5, 1, u[1] * 0.35 + u[0] * s * 0.5).normalize(); c.nor.push(nn.x, nn.y, nn.z); c.thick.push(0); c.far.push(t); c.glow.push(s ? 0 : 0.5); } }
      for (let i = 0; i < rows; i++) for (const j of [0, 1]) { const p = first + i * 3 + j; c.index.push(p, p + 1, p + 3, p + 1, p + 4, p + 3); }
      mark(c.pos.length / 3, w, 1, [x + u[0] * R, z + u[1] * R]);
    }
  });
  const g = c.geometry(), y = nests.flatMap((n, w) => which.map((k) => k === w)).length && which.map((w) => floorAt(nests[w].p) + 0.14);
  for (const [k, list, n] of [['which', which, 1], ['leaf', leaf, 1], ['hinge', hinge, 2], ['base', y, 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(list, n)); return g;
}

// Dark resin with amber in it. `cut`: what the vertex shader does to a point before it is placed
function resin(uniforms, name, head, cut, shine) {
  const m = new THREE.MeshPhongMaterial({ color: 0x211d25, specular: 0xb0a8a4, shininess: 70, side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute float thick, far, glow; varying float vFar, vGlow; varying vec3 vPlace; ${head}`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvFar = far; vGlow = glow; ${cut}\nvPlace = transformed;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vFar, vGlow; varying vec3 vPlace; uniform float clock; ${shine.head}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\nfloat ring = 0.5 + 0.5 * sin(vPlace.x * 5.1 + 1.7 * sin(vPlace.z * 3.3)) * sin(vPlace.z * 4.3 + 1.3 * sin(vPlace.x * 2.9)); float slit = smoothstep(0.80, 0.97, 0.5 + 0.5 * sin(vPlace.x * 7.3 + 2.0 * sin(vPlace.z * 4.1)) * cos(vPlace.z * 6.7 + 1.6 * sin(vPlace.x * 3.7))); diffuseColor.rgb *= 0.5 + 0.8 * ring; ${shine.body}`);
  };
  m.customProgramCacheKey = () => name; return m;
}
function glowPicture() { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); for (const [at, a] of [[0, 1], [0.25, 0.55], [0.6, 0.14], [1, 0]]) g.addColorStop(at, `rgba(255,150,40,${a})`); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); }

// the head of the vein, a lump
function knot(r) {
  const g = new THREE.IcosahedronGeometry(r, 3), p = g.attributes.position, n = p.count; for (let i = 0; i < n; i++) { const [x, y, z] = [p.getX(i) / r, p.getY(i) / r, p.getZ(i) / r], k = 1 + 0.16 * Math.sin(x * 4.1 + 1) * Math.sin(z * 4.7) + 0.1 * Math.sin(y * 6.3 + x * 3); p.setXYZ(i, p.getX(i) * k, p.getY(i) * k, p.getZ(i) * k); }
  g.computeVertexNormals(); for (const [k, v] of [['thick', 0], ['far', 0], ['glow', 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(n).fill(v), 1)); return g;
}

// Draws the nests and the vein of one level. ray: S.rayWorld. plain: Performance mode.
//   frame(v, dt, now)  v: what the match says ({ front, wave, rest, coming }, view() in ../mode-firefight.js), or null while there is none; then the level's own `show` runs by the clock
//   front              where the front is drawn, in metres; at: that place
//   nestAt(p)          whether p is in the opening of a nest: who appears there comes up out of it
export function veinLook(scene, { nests, vein }, ray, { plain = false, show = false, opened = () => {} } = {}) {
  const line = course(vein, ray), long = line.at(-1).m, clock = { value: 0 }, front = { value: 0 }, open = { value: new Float32Array(12) }, group = Object.assign(new THREE.Group(), { name: 'firefight' }), floorAt = (p) => { const d = ray([p[0], p[1] + 1.5, p[2]], [0, -1, 0]); return d < 6 ? p[1] + 1.5 - d : p[1]; };
  const body = new THREE.Mesh(veinGeometry(line, ray, plain), resin({ clock, front }, 'firefight vein', 'uniform float front;', 'float up = sqrt(clamp((front - far) / 2.2, 0.0, 1.0)); transformed -= normal * thick * (1.0 - up) * 1.02; transformed.y -= (1.0 - up) * 0.15;', { head: 'uniform float front;',
    body: `if (vFar > front) discard; float back = front - vFar, beat = 0.5 + 0.5 * sin(clock * 3.0 + vFar * 0.55), fresh = exp(-back * 0.5); totalEmissiveRadiance += vec3(${AMBER.join(', ')}) * (slit * (0.25 + 0.75 * beat * beat) * (0.35 + 0.65 * vGlow) + fresh * (0.25 + 0.4 * ring + 0.15 * sin(clock * 6.0)));` }));
  const maw = new THREE.Mesh(nestGeometry(nests, floorAt), resin({ clock, open }, `firefight nests ${nests.length}`, 'attribute float which, leaf, base; attribute vec2 hinge; uniform float open[12]; varying float vOpen, vLeaf;', `vOpen = open[int(which)]; vLeaf = leaf;
    if (leaf > 0.5) { float turn = vOpen * 2.45 + 0.05 * sin(far * 4.0 + which), c = cos(turn), s = sin(turn); vec2 in_ = transformed.xz - hinge; float l = length(in_), h = transformed.y - base; vec2 d = l > 0.001 ? in_ / l : vec2(0.0); transformed.xz = hinge + d * (l * c - h * s); transformed.y = base + l * s * 0.8 + h * c; }`, { head: 'varying float vOpen, vLeaf;',
    body: `if (vLeaf < -0.5) { float deep = vGlow; diffuseColor.rgb *= 0.15; totalEmissiveRadiance += vec3(${AMBER.join(', ')}) * vOpen * (0.25 + 0.9 * deep * deep + 0.35 * ring) * (0.8 + 0.2 * sin(clock * 5.0)); } else totalEmissiveRadiance += vec3(${AMBER.join(', ')}) * (slit * (0.15 + 0.5 * vOpen) + vGlow * vOpen * 0.10 * ring);` }));
  const bulb = new THREE.Mesh(knot(0.62), resin({ clock }, 'firefight bulb', '', '', { head: '', body: `totalEmissiveRadiance += vec3(${AMBER.join(', ')}) * (0.16 + 1.0 * slit + 0.5 * ring * ring * (0.7 + 0.3 * sin(clock * 6.0)));` })), halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowPicture(), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false }));
  halo.scale.setScalar(5.5); body.frustumCulled = maw.frustumCulled = false; group.add(body, maw, bulb, halo); scene.add(group); let seen = false;
  const spot = (m) => { const i = Math.max(0, Math.min(line.length - 1, m * 2)), a = line[Math.floor(i)], b = line[Math.min(line.length - 1, Math.floor(i) + 1)], k = i - Math.floor(i); return a.at.map((v, j) => v + (b.at[j] - v) * k); };
  const wants = (n, v) => { const from = n.from ?? 1; return v.rest ? v.rest < OPENS && from <= v.wave + 1 && v.wave < (v.of ?? 99) : v.coming > 0 && from <= v.wave; };
  return {
    group, long, get front() { return front.value; }, get at() { return spot(front.value); }, open: open.value, spot,
    nestAt: (p) => nests.some((n) => Math.hypot(n.p[0] - p[0], n.p[2] - p[2]) < n.wide / 2 + 1 && Math.abs(n.p[1] - p[1]) < 4),
    frame(v, dt, now) {
      if (!v && show) { const k = now / 1000 % 24; v = { front: 1 + (long - 1) * Math.max(0, Math.min(1, k < 16 ? k / 14 : 1 - (k - 16) / 6)), wave: 1, rest: 0, coming: +(k > 3 && k < 9), of: 9 }; } // grows, waits and shrinks, for who comes to look
      group.visible = !!v; if (!v) { seen = false; return; }
      clock.value = now / 1000 % 1000; const to = Math.min(long, v.front); front.value = !seen || Math.abs(to - front.value) > 12 ? to : front.value + (to - front.value) * (1 - Math.exp(-20 * dt)); // soft, and never far from where the server has it
      nests.forEach((n, i) => { const was = open.value[i], on = wants(n, v); open.value[i] = !seen ? +on : Math.max(0, Math.min(1, was + (on ? 1 : -1) * dt / CLOSES)); if (seen && on && was === 0) opened(n); });
      const beat = Math.sin(now / 1000 * 6), p = spot(front.value); bulb.position.set(p[0], p[1] + 0.25, p[2]); bulb.scale.set(1 + 0.07 * beat, 0.8 + 0.1 * beat, 1 + 0.07 * beat); halo.position.set(p[0], p[1] + 0.7, p[2]); halo.material.opacity = 0.42 + 0.12 * beat; seen = true;
    },
    dispose() { scene.remove(group); for (const m of [body, maw, bulb]) { m.geometry.dispose(); m.material.dispose(); } halo.material.map.dispose(); halo.material.dispose(); },
  };
}
