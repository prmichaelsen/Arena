// How a gust of sand (gust.js) looks and sounds: the fog closes in to a few metres, the sky goes, sand streams past and the
// wind roars. The game asks for it once a frame with how thick the sand is.
import * as THREE from 'three';
import { gust, reach } from './gust.js';
import { ends } from './fog.js';

export const WIND = [15, -1.2, 10.5]; // metres a second; the dunes lie across it (sirocco-ground.js)
const STREAKS = 900, PUFFS = 26, ROOM = [34, 13, 34]; // how many, in a box of this size that goes along with the camera
// where something blowing about is now, wrapped round so that it always lies in the box about the camera
const BLOWN = `uniform vec3 eye, wind, room; uniform float t; vec3 blown(vec3 seed, float fast) { return mod(seed * room + wind * t * fast - eye, room) - room * 0.5; }`;
const NOISE = 'float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); } float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }';

// Sets how thick the sand is, on top of a level's own fog: `base` { near, far, colour }.
// `open`: the view from above, which looks through a thin haze, or it would show nothing at all.
export function storm(scene, clockU) {
  const uniforms = { eye: { value: new THREE.Vector3() }, wind: { value: new THREE.Vector3(...WIND) }, room: { value: new THREE.Vector3(...ROOM) }, t: clockU, k: { value: 0 }, c: { value: new THREE.Color() }, wall: { value: 15 } };
  const group = new THREE.Group(), rnd = (n, s) => { const x = Math.sin(n * 91.17 + s * 47.3) * 43758.5453; return x - Math.floor(x); };
  const add = (geo, vertexShader, fragmentShader, order, more) => { const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, transparent: true, depthWrite: false, fog: false, ...more })); m.frustumCulled = false; m.renderOrder = order; m.material.userData.veiled = true; group.add(m); return m; };

  // the sky behind a curtain of sand, thick along the ground and torn higher up
  add(new THREE.SphereGeometry(240, 24, 16), 'uniform vec3 eye; varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * viewMatrix * vec4(position + eye, 1.0); }',
    `uniform float k, t; uniform vec3 c; varying vec3 d; ${NOISE}
      void main() { vec3 v = normalize(d); vec2 q = vec2(atan(v.z, v.x) * 3.0, v.y * 5.0); float torn = n(q + vec2(-t * 0.5, t * 0.12)) * 0.6 + n(q * 2.7 + vec2(-t * 1.1, 0.0)) * 0.4, high = smoothstep(0.05, 0.75, v.y);
        gl_FragColor = vec4(c * (1.0 + (torn - 0.5) * 0.22 * high), clamp(k * (1.5 - high * (0.35 + 0.4 * torn)), 0.0, 1.0)); }`, -0.3, { side: THREE.BackSide });

  { // grains near the eye, drawn out along the wind; a few of them all the time
    const p = new Float32Array(STREAKS * 18), s = new Float32Array(STREAKS * 18), g = new THREE.BufferGeometry();
    for (let i = 0; i < STREAKS; i++) [[0, 0], [1, 0], [0, 1], [1, 0], [1, 1], [0, 1]].forEach(([a, b], j) => { p.set([rnd(i, 1), rnd(i, 2), rnd(i, 3)], (i * 6 + j) * 3); s.set([a, b, i / STREAKS], (i * 6 + j) * 3); });
    g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('way', new THREE.BufferAttribute(s, 3));
    add(g, `${BLOWN} uniform float k; attribute vec3 way; varying float a; varying vec2 q;
      void main() { vec3 at = blown(position, 1.4 + way.z * 0.8), along = normalize(wind); vec4 e = viewMatrix * vec4(at + eye + along * (way.x - 0.5) * (0.35 + 0.9 * k), 1.0); vec2 side = normalize((viewMatrix * vec4(along, 0.0)).yx * vec2(-1.0, 1.0) + 1e-4);
        e.xy += side * (way.y - 0.5) * (0.012 + 0.014 * k); a = step(way.z, 0.07 + k) * smoothstep(0.6, 2.0, -e.z) * smoothstep(16.0, 6.0, length(at)) * (0.35 + 0.35 * k); q = way.xy; gl_Position = projectionMatrix * e; }`,
    'uniform vec3 c; varying float a; varying vec2 q; void main() { gl_FragColor = vec4(c * 1.18, a * sin(q.x * 3.14159) * sin(q.y * 3.14159)); }', 6, { side: THREE.DoubleSide });
  }
  { // billows between the eye and where the sand closes
    const g = new THREE.BufferGeometry(), p = [], s = [];
    for (let i = 0; i < PUFFS; i++) for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, -1], [1, 1], [-1, 1]]) { p.push(rnd(i, 5), rnd(i, 6), rnd(i, 7)); s.push(a, b, i / PUFFS); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('way', new THREE.Float32BufferAttribute(s, 3));
    add(g, `${BLOWN} uniform float k; attribute vec3 way; varying float a; varying vec2 q;
      void main() { vec3 at = blown(position, 0.7 + way.z * 0.4); at.y = at.y * 0.55 - 1.0; vec4 e = viewMatrix * vec4(at + eye, 1.0); e.xy += way.xy * vec2(5.2, 3.0) * (0.8 + way.z * 0.5); q = way.xy; a = k * 0.42 * smoothstep(2.5, 6.0, -e.z) * smoothstep(17.0, 11.0, length(at)); gl_Position = projectionMatrix * e; }`,
    `uniform vec3 c; uniform float t; varying float a; varying vec2 q; ${NOISE}
      void main() { float r = length(q), soft = smoothstep(1.0, 0.1, r) * (0.5 + 0.7 * n(q * 2.2 + vec2(-t * 0.7, 0.0))); gl_FragColor = vec4(c * (0.86 + 0.22 * n(q * 1.6 - t * 0.3)), a * soft); }`, 5, { side: THREE.DoubleSide });
  }
  scene.add(group); const sand = new THREE.Color(), was = new THREE.Color();
  return {
    set(k, g, base, open, camera) {
      group.visible = !!g && (!open || k > 0); if (!g) return;
      if (open) k *= 0.35; // enough to be seen from above, and to see through
      sand.set(base.sand); uniforms.k.value = k; uniforms.c.value.copy(sand); uniforms.eye.value.copy(camera.position);
      const far = open ? base.far + (260 - base.far) * k : reach(g, k, base.far), near = base.near + ((open ? 60 : 1) - base.near) * Math.min(1, k * 3);
      scene.fog.near = Math.min(near, far * 0.6); scene.fog.far = far; scene.fog.color.copy(was.set(base.colour)).lerp(sand, Math.min(1, k * 2)); ends.value.set(...(far < 200 ? [scene.fog.near, far] : [1e6, 2e6]));
    },
    remove() { scene.remove(group); group.children.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); },
  };
}

// The wind: noise through a filter that opens as the sand thickens, swelling and falling. Silent, and nearly free, in clear air.
export function wind(ac, out) {
  const long = ac.sampleRate * 4, buffer = ac.createBuffer(1, long, ac.sampleRate), d = buffer.getChannelData(0); let low = 0;
  for (let i = 0; i < long; i++) { low = low * 0.97 + (Math.random() * 2 - 1) * 0.03; d[i] = low * 6 * Math.min(1, i / 4000, (long - i) / 4000); }
  const make = (rate, type, q) => { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = buffer; s.loop = true; s.playbackRate.value = rate; f.type = type; f.Q.value = q; g.gain.value = 0; s.connect(f).connect(g).connect(out); s.start(); return { s, f, g }; };
  const roar = make(1, 'lowpass', 0.6), howl = make(1.7, 'bandpass', 5);
  return {
    set(k, now) { // now: seconds
      const at = ac.currentTime, swell = 0.75 + 0.25 * Math.sin(now * 0.9) * Math.sin(now * 0.37 + 1);
      roar.f.frequency.setTargetAtTime(160 + 900 * k * swell, at, 0.2); roar.g.gain.setTargetAtTime(0.035 + 0.5 * k * swell, at, 0.25);
      howl.f.frequency.setTargetAtTime(420 + 260 * Math.sin(now * 0.6) + 200 * k, at, 0.3); howl.g.gain.setTargetAtTime(0.4 * k * k * swell, at, 0.3);
    },
    hush() { const at = ac.currentTime; roar.g.gain.setTargetAtTime(0, at, 0.15); howl.g.gain.setTargetAtTime(0, at, 0.15); },
    stop() { for (const x of [roar, howl]) { try { x.s.stop(); } catch { /* never started */ } x.g.disconnect(); } },
  };
}

// What the game holds: the gusts of the level in play, and one to order in the Sandbox (a box there, chooser.js), for whoever ordered it alone.
export const TRIAL = { every: 26, rise: 6, hold: 12, fall: 7, far: 15, sight: 13 }; // starts a second after it is asked for
export function sandstorm(scene, clockU) {
  let look = null, air = null, base = null, from = -Infinity;
  const quiet = () => { air?.hush(); };
  return {
    // another level: call when the world is built
    level(S) { look?.remove(); look = S.fog?.gust || S.switches.some((s) => s.menu === 'sand') ? storm(scene, clockU) : null; base = null; from = -Infinity; quiet(); },
    fogged() { base = null; }, // the level's own fog was set anew (setFog)
    order(on, now) { from = on ? now : -Infinity; }, // the Sandbox's; `now`: ms on this page's clock
    // Once a frame, before drawing. serverNow: ms. Returns how thick the sand is, 0 to 1.
    frame(S, serverNow, camera, open, { ac, master, muted }) {
      if (!look) return 0;
      const own = S.fog?.gust, g = own ?? TRIAL, t = performance.now() - from, k = own ? gust(own, serverNow) : t < TRIAL.every * 1000 ? gust(TRIAL, t) : 0;
      base ??= { near: scene.fog.near, far: scene.fog.far, colour: scene.fog.color.getHex(), sand: own ? S.fog.colour : 0xb4966c };
      look.set(k, own || k > 0 ? g : null, base, open, camera);
      if (!own && !k) { scene.fog.near = base.near; scene.fog.far = base.far; scene.fog.color.set(base.colour); ends.value.set(1e6, 2e6); }
      if (ac && master && !muted && !open && (own || k > 0)) { air ??= wind(ac, master); air.set(k, serverNow / 1000); } else quiet();
      return k;
    },
    stop() { air?.stop(); air = null; },
  };
}
