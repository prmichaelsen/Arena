// @scry.entry
// id: code.arena-blizzard-look~a7b34aa7
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "topic:blizzard", "blizzard", "topic:rendering", "rendering", "topic:fog", "fog", "shader"]
// summary: >
//   How ArenaCraft's blizzard looks and sounds: the flat ice outside the map, curtains of blowing snow one behind the other where it gets thicker, and for
//   whoever walks into it a fog that closes in, flakes that fly past, snow over the whole picture (drift.js) and the sound of wind. Also: whiteout, snow particles, snowflakes, wind sound, curtains,
//   endless ice plane, setFog, instanced flakes, blizzard.js, Sandbox corner, frame time of the blizzard, quiet().
// rationale: >
//   From inside the map it has to be seen as a wall of snow for next to nothing, and only who is in it pays for the rest.
// applies: >
//   changing how the blizzard looks or sounds, making it cheaper, drawing weather on another level
// seeded_questions:
//   - "How is ArenaCraft's blizzard drawn?"
//   - "Where does the wind sound outside the ice level come from?"
//   - "blizzard whiteout snow particles three.js"
// @scry.entry.end
// The rules are in storm.js. A level's `storm` also says: colour, what everything fades into; high: how high the curtains are, in metres; blind: how far one sees where
// it is thickest; room: [x0, z0, x1, z1], outside of which the curtains are not drawn.
import * as THREE from 'three';
import { into, rim, thick } from './storm.js';
import { setFog, veil } from './fog.js';
import { drift } from './drift.js';

const OUT = 420, BOX = 22, NEAR = 7, WIND = [15, -3.2, 9]; // how far the ice outside is drawn; flakes fill a box of BOX metres round the eye, and every other one a box of NEAR metres, or hardly any would fly between the eye and one's own soldier; metres a second
const NOISE = `float dice(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float soft(vec2 x, float n) { vec2 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f); float a = mod(i.x, n), b = mod(i.x + 1.0, n); return mix(mix(dice(vec2(a, i.y)), dice(vec2(b, i.y)), f.x), mix(dice(vec2(a, i.y + 1.0)), dice(vec2(b, i.y + 1.0)), f.x), f.y); }`; // the same again after n squares to the side
const f32 = (a, n) => new THREE.Float32BufferAttribute(a, n);

// the ice outside: rings round the map, made of what the map's own ground is made of, which fades into the blizzard
function plane(S, land, colour) {
  const s = S.storm, y = S.ground.height(s.max[0] + 99, 0), pos = [], index = [], at = [-0.6, 0, 8, 25, s.from, (s.from + s.deep) / 2, s.deep, 120, OUT].sort((a, b) => a - b), n = rim(s, 1).length;
  for (const d of at) for (const [x, z] of rim(s, Math.max(0, d))) pos.push(x, d < 0 ? y - 0.6 : y, z); // the first ring hangs down, or there would be gaps as thin as a hair along the map's edge
  for (let r = 0; r + 1 < at.length; r++) for (let i = 0; i < n; i++) { const a = r * n + i, b = r * n + (i + 1) % n; index.push(a, b, a + n, b, b + n, a + n); }
  const g = new THREE.BufferGeometry(), up = pos.map((_, i) => +(i % 3 === 1)), light = land.shine(s.max[0] + 200, y, 0).toArray(); g.setAttribute('position', f32(pos, 3)); g.setAttribute('normal', f32(up, 3)); g.setAttribute('color', f32(pos.map((_, i) => light[i % 3]), 3)); g.setIndex(index);
  const m = land.rock.clone(), own = land.rock.onBeforeCompile, key = land.rock.customProgramCacheKey(); m.userData = { icy: land.rock.userData.icy };
  m.onBeforeCompile = (q, r) => {
    own.call(m, q, r); Object.assign(q.uniforms, { edge: { value: new THREE.Vector4(...s.min, ...s.max) }, ends: { value: new THREE.Vector2(s.from, s.deep) }, white: { value: colour } });
    q.fragmentShader = q.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec4 edge; uniform vec2 ends; uniform vec3 white;').replace('#include <fog_fragment>', `#include <fog_fragment>
      gl_FragColor.rgb = mix(gl_FragColor.rgb, white, smoothstep(ends.x - 8.0, ends.y, length(max(max(edge.xy - vAt.xz, vAt.xz - edge.zw), 0.0))));`);
  };
  m.customProgramCacheKey = () => `${key} outside`; const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; return mesh;
}

// curtains of snow, one behind the other. Each fades where it is close to the eye, or one would see oneself walk through it
function curtains(S, clockU, colour, layers) {
  const s = S.storm, foot = s.inward ? 0 : S.ground.height(s.max[0] + 99, 0) - 1, pos = [], where = [], index = [], room = s.room ?? [-1e6, -1e6, 1e6, 1e6];
  for (let c = 0; c < layers; c++) {
    const k = c / (layers - 1), line = rim(s, s.from + (s.deep - s.from) * k); let run = 0; line.push(line[0]); const all = line.reduce((n, p, i) => n + (i ? Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]) : 0), 0);
    line.forEach((p, i) => {
      if (i) { run += Math.hypot(p[0] - line[i - 1][0], p[1] - line[i - 1][1]); const a = pos.length / 3; index.push(a - 2, a, a - 1, a - 1, a, a + 1); }
      for (const up of [0, 1]) { pos.push(p[0], foot + up * s.high, p[1]); where.push(run / all, up, k, all); }
    });
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', f32(pos, 3)); g.setAttribute('where', f32(where, 4)); g.setIndex(index);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { clockU, c: { value: colour }, room: { value: new THREE.Vector4(...room) }, high: { value: s.high }, close: { value: s.inward ? 2.5 : (s.deep - s.from) * 0.56 }, much: { value: 2 / layers }, left: { value: 1 } },
    vertexShader: 'attribute vec4 where; varying vec4 w; varying vec3 at; void main() { w = where; at = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `varying vec4 w; varying vec3 at; uniform float clockU, high, close, much, left; uniform vec3 c; uniform vec4 room; ${NOISE}
      void main() {
        if (any(lessThan(at.xz, room.xy)) || any(greaterThan(at.xz, room.zw))) discard;
        float size = ${Math.min(1, s.high / 30, s.inward ? 1 : (s.deep - s.from) / 20).toFixed(3)}, t = mod(clockU, 600.0), y = (w.y * high + t * 2.0) / size + w.z * 57.0, along = w.x - t * (13.0 + 6.0 * w.z) / w.w, wide = max(4.0, floor(w.w / size / 34.0)), less = wide * 4.0; // a whole number of squares round the map, so that there is no seam
        float big = soft(vec2(along * wide, y / 13.0), wide), fine = soft(vec2(along * less, y / 3.1), less), snow = big * 0.55 + fine * 0.45;
        float top = 1.0 - smoothstep(0.25 + 0.5 * big, 0.55 + 0.45 * big, w.y); // it is torn at the top. Outside a map it is densest just over the ground, or the far end of the ice would show as a line, and it fades out where it meets the ground
        gl_FragColor = vec4(c * (0.86 + 0.28 * snow), clamp((top * (0.20 + 0.50 * w.z + 1.1 * (snow - 0.4)) * (1.35 - 0.7 * w.y) ${s.inward ? '' : '+ 1.1 * (1.0 - smoothstep(0.1, 0.3, w.y))'}) * much, 0.0, 0.92)${s.inward ? '' : ' * smoothstep(0.025, 0.1, w.y)'} * left * smoothstep(close * 0.15, close, distance(at, cameraPosition)));
      }` }));
  m.frustumCulled = false; m.renderOrder = 0.5; return m;
}

// flakes flying past the eye, as short streaks along the wind
function flakes(count) {
  const g = new THREE.InstancedBufferGeometry(), seed = new Float32Array(count * 4); for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute('position', f32([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('seed', new THREE.InstancedBufferAttribute(seed, 4)); g.instanceCount = 0;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { blown: { value: new THREE.Vector3() }, much: { value: 0 }, far: { value: BOX } },
    vertexShader: `attribute vec4 seed; uniform vec3 blown; uniform float far; varying vec2 q; varying float a, dim;
      void main() {
        float box = fract(seed.y * 7.0) < 0.5 ? ${BOX}.0 : ${NEAR}.0; vec3 off = mod(seed.xyz * box + blown * (0.8 + 0.4 * seed.w) - cameraPosition, box) - box * 0.5, way = normalize(vec3(${WIND.join(', ')}) + (seed.zxy - 0.5) * 7.0), side = normalize(cross(way, off));
        float d = length(off), wide = 0.005 + 0.009 * seed.w * seed.w + d * 0.0009; q = position.xy; dim = step(0.55, fract(seed.w * 7.0)); a = smoothstep(0.4, 1.1, d) * (1.0 - smoothstep(box * 0.32, box * 0.5, d)) * (0.35 + 0.65 * seed.w);
        gl_Position = projectionMatrix * viewMatrix * vec4(cameraPosition + off + way * position.x * (0.07 + 0.16 * seed.w) + side * position.y * wide, 1.0);
      }`,
    fragmentShader: 'varying vec2 q; varying float a, dim; uniform float much; void main() { gl_FragColor = vec4(mix(vec3(0.80, 0.86, 0.90), vec3(0.20, 0.27, 0.34), dim), a * much * (1.0 - q.x * q.x) * (1.0 - q.y * q.y)); }' }));
  m.frustumCulled = false; m.renderOrder = 0.7; m.visible = false; return m;
}

// Puts a level's blizzard into `world`. land: what landscape() returned, for the ice outside, or null where the map has no ground of its own.
// What comes back: frame(...) every frame, and quiet(), which stops the wind, before the level goes.
// few: fewer curtains and flakes and a plainer drift, for a phone and whatever else is slow.
export function blizzard(world, S, land, clockU, few) {
  const s = S.storm, colour = new THREE.Color(s.colour), MANY = few ? 1500 : 5000, snow = flakes(MANY), over = drift(colour, clockU, few), sky = new THREE.Mesh(new THREE.SphereGeometry(500, 24, 12), new THREE.MeshBasicMaterial({ color: colour, side: THREE.BackSide, transparent: true, opacity: 0, depthWrite: false, fog: false }));
  sky.renderOrder = -0.3; sky.frustumCulled = false; sky.visible = false; // over the stars and the evening sky, behind everything in the level
  const walls = curtains(S, clockU, colour, few ? 3 : 5), parts = [walls, snow, sky, over]; if (S.ground?.endless && land) parts.push(plane(S, land, colour)); for (const m of parts) { m.name = 'blizzard'; world.add(m); } // named for whoever measures what it costs
  let usual = null, wind = null, last = performance.now(); const blown = new THREE.Vector3();
  function blow(k, now, { ac, master, noise, muted }) { // k: how loud, 0 to 1
    if (!wind && k > 0.01 && ac && noise) { const from = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); from.buffer = noise; from.loop = true; from.playbackRate.value = 0.7; f.type = 'bandpass'; f.Q.value = 1.1; g.gain.value = 0; from.connect(f).connect(g).connect(master); from.start(); wind = { from, f, g }; }
    if (!wind) return; const t = now / 1000, gust = 0.5 + 0.3 * Math.sin(t * 0.9) + 0.2 * Math.sin(t * 2.3 + 1);
    wind.g.gain.setTargetAtTime(muted ? 0 : k * (0.22 + 0.2 * gust), ac.currentTime, 0.15); wind.f.frequency.setTargetAtTime(260 + 420 * gust * (0.5 + 0.5 * k), ac.currentTime, 0.2);
  }
  return {
    // above: a view that is nobody's own, from over the map, which the blizzard does not blind. sound: { ac, master, noise, muted }
    frame(scene, space, camera, above, sound) {
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now;
      const { x, z } = camera.position, k = above ? 0 : thick(s, x, z), m = above ? 0 : into(s, x, z); blow(Math.max(k, above || s.inward ? k : THREE.MathUtils.smoothstep(m, s.from * 0.3, s.deep) * 0.6), now, sound);
      blown.x += WIND[0] * dt; blown.y += WIND[1] * dt; blown.z += WIND[2] * dt; snow.visible = sky.visible = over.visible = k > 0; over.material.uniforms.much.value = Math.min(1, k * 3) * (0.5 + 0.5 * k);
      const see = (far) => { if (Math.abs(camera.far - far) > 0.1) { camera.far = far; camera.updateProjectionMatrix(); } }, left = walls.material.uniforms.left.value = 1 - THREE.MathUtils.smoothstep(k, 0.3, 0.6); walls.visible = left > 0;
      if (!k) { if (usual) { scene.fog.color.copy(usual.colour); setFog(scene, usual, false, false); see(usual.end); usual = null; } return; }
      usual ??= { end: camera.far, near: scene.fog.near, far: scene.fog.far, colour: scene.fog.color.clone() };
      // it closes in quickly at first and then more slowly, as the same few metres matter more the less one sees
      const far = usual.far * (s.blind / usual.far) ** (k ** 0.6), near = Math.min(usual.near, far * 0.25) * (1 - k); scene.fog.color.lerpColors(usual.colour, colour, Math.min(1, k * 5));
      setFog(scene, { near, far }, true, false); veil(scene, space);
      const shut = k > 0.2, end = shut ? far + 8 : usual.end; see(end); // once all behind the fog has its colour, the level and the sky need not be drawn
      sky.position.copy(camera.position); sky.scale.setScalar(shut ? (far + 4) / 500 : 1); sky.material.opacity = Math.min(1, k * 5);
      snow.geometry.instanceCount = Math.ceil(MANY * Math.min(1, 0.25 + k)); snow.material.uniforms.much.value = Math.min(0.9, 0.3 + k); snow.material.uniforms.blown.value.copy(blown);
    },
    quiet() { wind?.from.stop(); wind?.g.disconnect(); wind = null; },
  };
}
