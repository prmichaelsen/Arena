// What stands in space round Vantage V3, in place of the gates and spires of the other levels (monuments() in shapes.js): hooded
// towers beyond the corners, horned domes east and west, and a great ship hovering north and south. Curved shells like the
// wing cases of a beetle, violet that goes over into blue, with lines of light. Only for show, far outside any jump.
// Every shape is one or more skins drawn round a bent line (loft). Seams, plates and lights are painted by the shader, so they
// cost no triangles. A structure is one mesh, which is left out when it is not in view.
import * as THREE from 'three';

const BLUE = 0x4a66ff, LILAC = 0xb070ff;
const UP = [1, 0, 0], ALONG = [0, 0, -1], FORTH = [-1, 0, 0]; // the sideways direction of a skin: of one that goes up, of one that lies along the edge of the map, and of one that points at it

// Places in a structure are [sideways, up, outwards] in metres, from a point at the height of the floor.
// `line`: [[place], half its width, its thickness in front (or on top), and behind (or below)], from one end to the other.
// `round` and `long`: how many flat pieces. `edge`: 1 is an oval, more than that a blade with sharp sides.
// `lamps`: up to two lines of light along it, by where they are round it (0 one side, 0.25 in front, 0.5 the other side, 0.75 behind); `wide` is half the width of one.
const skin = (line, side, round, long, more = {}) => ({ line, side, round, long, edge: 1, lamps: [], wide: 0.45, plate: 11, glow: 0, ...more });
const mirrored = (s) => [s, { ...s, line: s.line.map(([[x, y, z], ...r]) => [[-x, y, z], ...r]) }];
const ball = (x, y, z, r, tall = r) => skin([[[x, y - tall, z], 0.05, 0.05, 0.05], [[x, y - tall * 0.7, z], r * 0.72, r * 0.72, r * 0.72], [[x, y, z], r, r, r], [[x, y + tall * 0.7, z], r * 0.72, r * 0.72, r * 0.72], [[x, y + tall, z], 0.05, 0.05, 0.05]], UP, 8, 4, { glow: 1 });

// A hood: a broad shell that reaches from behind (z) towards the map, its front lower than its back, over a band of light.
const hood = (y, back, front, half, thick, more) => skin([[[0, y - thick * 0.3, back], half * 0.1, 0.3, 0.3], [[0, y, back * 0.86], half * 0.55, thick * 0.55, thick * 0.3], [[0, y + thick * 0.1, back * 0.35], half * 0.93, thick, thick * 0.4], [[0, y, front * 0.3], half, thick, thick * 0.4], [[0, y - thick * 0.35, front * 0.72], half * 0.8, thick * 0.8, thick * 0.35], [[0, y - thick * 0.8, front * 0.95], half * 0.42, thick * 0.42, thick * 0.22], [[0, y - thick * 1.05, front], half * 0.06, 0.2, 0.2]], FORTH, 14, 7, { edge: 1.15, lamps: [0.02, 0.48], wide: 0.55, ...more });
const TOWER = [ // a bent stalk with a heavy head that looks at the map, and the light in its throat
  skin([[[0, -78, 12], 0.2, 0.2, 0.2], [[0, -50, 9], 4, 4, 4], [[0, -24, 5], 11, 10, 10], [[0, -7, 3], 15, 13, 13], [[0, 5, 3], 11.5, 10, 10], [[0, 20, 5], 6, 6, 6], [[0, 40, 8], 4.4, 4.6, 5], [[0, 58, 8], 5, 5, 6.5], [[0, 72, 5], 4, 4, 5]], UP, 10, 10, { lamps: [0.25, 0.25], wide: 0.55 }),
  hood(76, 25, -27, 17, 9.5),
  ball(0, 65.5, -7, 4.2, 3),
  skin([[[0, 80, 4], 1, 2, 2], [[0, 90, 13], 1.4, 2, 5], [[0, 103, 20], 1.1, 1.5, 4], [[0, 121, 23], 0.1, 0.1, 0.1]], UP, 4, 6, { edge: 1.2, lamps: [0.25] }), // its crest
  ...mirrored(skin([[[8, -22, 2], 1.5, 1, 1], [[22, -12, 1], 5.5, 1.8, 3], [[30, 6, 2], 4.6, 1.6, 2.6], [[28, 28, 5], 0.1, 0.1, 0.1]], [0, 0, 1], 5, 6, { edge: 1.2, lamps: [0.25], wide: 0.4 })),
];
const DOME = [ // shells over shells, each smaller than the one below, between two horns
  skin([[[0, -70, 10], 0.2, 0.2, 0.2], [[0, -46, 8], 7, 7, 7], [[0, -22, 5], 23, 20, 20], [[0, -4, 3], 31, 27, 27], [[0, 8, 3], 25, 21, 22], [[0, 24, 5], 15, 13, 14], [[0, 42, 7], 9, 8, 9], [[0, 56, 9], 6, 5, 6]], UP, 14, 8, { lamps: [0.25, 0.25], wide: 0.6 }),
  hood(9, 36, -42, 41, 9), hood(31, 31, -31, 27, 9.5), hood(56, 27, -25, 17, 10),
  ball(0, 46.5, -6, 5, 3),
  ...[[1, 1], [-1, 0.72]].map(([s, k]) => skin([[[20, -24, 8], 6, 3, 3], [[44, -14, 8], 8, 4, 5], [[63, 6, 7], 7.5, 4, 5.5], [[71, 34, 4], 5.6, 3, 4.4], [[65, 62, -3], 3.2, 1.8, 2.6], [[51, 84, -10], 0.1, 0.1, 0.1]].map(([p, ...r]) => [[p[0] * s * (0.35 + 0.65 * k), p[1] * k, p[2]], ...r.map((v) => v * (0.3 + 0.7 * k))]), [0, 0, 1], 6, 11, { edge: 1.1, lamps: [0.25], wide: 0.5 })), // the horns, one of them shorter
];
const SHIP = [ // it flies to one side, its head lowered
  skin([[[-106, 70, 0], 3, 0.5, 0.5], [[-98, 69, 0], 20, 5, 3.5], [[-74, 67, 0], 34, 13, 8], [[-44, 66, 0], 35, 18, 12], [[-16, 65, 0], 22, 14, 10], [[10, 64, 0], 11, 9, 7.5], [[32, 62, 0], 11, 9.5, 8], [[54, 58, 0], 19, 15, 12], [[74, 52, 0], 20, 14, 12], [[90, 44, 0], 14, 9, 9], [[97, 39, 0], 4, 3, 3]], ALONG, 14, 17, { lamps: [0.02, 0.48], wide: 0.75, plate: 13 }),
  skin([[[4, 72, 0], 0.3, 0.3, 0.3], [[-26, 83, 0], 4, 4, 6], [[-56, 92, 0], 3.4, 4, 9], [[-84, 103, 0], 1.8, 2.5, 6], [[-106, 119, 0], 0.1, 0.1, 0.1]], ALONG, 6, 6, { edge: 1.2, lamps: [0.25] }), // its crest
  ...[-26, 20].map((z) => skin([[[-36, 56, z * 0.7], 1, 1, 1], [[-62, 48, z], 5, 3, 4.5], [[-88, 44, z * 1.15], 3.6, 2.2, 3.6], [[-120, 50, z * 1.2], 0.1, 0.1, 0.1]], ALONG, 6, 6, { edge: 1.2, lamps: [0.02, 0.48] })), // and two keels
  ball(-42, 51.5, 0, 10, 4),
];
// Columns of light: [sideways, outwards, from this height, to that one, half its width below, and above, colour, how bright]
const RAYS = { tower: [[0, 23, 118, 420, 0.3, 0.3, LILAC, 0.8]], dome: [], ship: [[-44, 0, -60, 50, 13, 6, LILAC, 0.16]] };

// Where they stand, seen from the middle of a map that ends `reach` metres out.
export const places = (reach) => Array.from({ length: 8 }, (_, i) => {
  const kind = i % 2 ? 'tower' : i % 4 ? 'ship' : 'dome';
  return { kind, turn: i * Math.PI / 4, far: kind === 'tower' ? reach * 1.68 : reach + (kind === 'ship' ? 105 : 62) };
});
const at = ({ turn, far }, [u, y, v]) => { const c = Math.cos(turn), s = Math.sin(turn); return [c * (far + v) + s * u, y, s * (far + v) - c * u]; };

const minus = (a, b) => a.map((v, i) => v - b[i]), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const n = Math.hypot(...a) || 1; return a.map((v) => v / n); };
// One skin: a smooth line through its places, and round every point of it an oval.
function loft({ line, side, round, long, edge, lamps, wide, plate, glow }, out) {
  const flat = line.map(([p, ...r]) => [...p, ...r]), n = flat.length - 1;
  const on = (t) => { t = Math.max(0, Math.min(1, t)) * n; const i = Math.min(n - 1, Math.floor(t)), f = t - i, p = (k) => flat[Math.max(0, Math.min(n, i + k))]; return flat[0].map((_, c) => { const [a, b, d, e] = [p(-1)[c], p(0)[c], p(1)[c], p(2)[c]], v = b + f * (d - a) / 2 + f * f * (a - 2.5 * b + 2 * d - e / 2) + f * f * f * (1.5 * (b - d) + (e - a) / 2); return c > 2 ? Math.max(0.02, v) : v; }); };
  const point = (t, u) => {
    const q = on(t), way = unit(minus(on(t + 0.004), on(t - 0.004)).slice(0, 3)), front = unit(cross(way, side)), across = cross(front, way), c = Math.cos(u * 2 * Math.PI), s = Math.sin(u * 2 * Math.PI), b = (s > 0 ? q[4] : -q[5]) * Math.abs(s) ** edge;
    return [0, 1, 2].map((k) => q[k] + across[k] * q[3] * c + front[k] * b);
  };
  const first = out.pos.length / 3; let gone = 0;
  for (let j = 0; j <= long; j++) {
    const t = j / long, q = on(t), girth = Math.PI * (q[3] + (q[4] + q[5]) / 2); if (j) gone += Math.hypot(...minus(q, on(t - 1 / long)).slice(0, 3));
    for (let i = 0; i <= round; i++) {
      const u = i / round, s = Math.max(0.01, Math.min(0.99, t)), a = minus(point(s, u + 0.02), point(s, u - 0.02)), b = minus(point(s + 0.01, u), point(s - 0.01, u));
      let m = unit(cross(a, b)); const o = minus(point(s, u), on(s).slice(0, 3)); if (m[0] * o[0] + m[1] * o[1] + m[2] * o[2] < 0) m = m.map((v) => -v);
      out.pos.push(...point(t, u)); out.normal.push(...m); out.shell.push(u, gone / plate, girth); out.lamp.push(lamps[0] ?? -9, lamps[1] ?? lamps[0] ?? -9, glow ? -1 : wide);
    }
  }
  // the order of the corners, so that a face is seen from outside
  const P = (i) => out.pos.slice(i * 3, i * 3 + 3), w = round + 1, mid = first + (long >> 1) * w, N = out.normal.slice((mid + 1) * 3, (mid + 1) * 3 + 3), f = cross(minus(P(mid + 1), P(mid)), minus(P(mid + w), P(mid))), turned = f[0] * N[0] + f[1] * N[1] + f[2] * N[2] < 0;
  for (let j = 0; j < long; j++) for (let i = 0; i < round; i++) {
    const a = first + j * w + i, q = [a, a + 1, a + w + 1, a, a + w + 1, a + w]; if (turned) q.reverse();
    for (let k = 0; k < 6; k += 3) { const [x, y, z] = q.slice(k, k + 3), area = Math.hypot(...cross(minus(P(y), P(x)), minus(P(z), P(x)))); if (area > 0.05) out.index.push(x, y, z); } // none where it ends in a point
  }
}
// A structure as plain lists, in its own places: { pos, normal, shell, lamp, index }
export function shape(kind) { const out = { pos: [], normal: [], shell: [], lamp: [], index: [] }; for (const s of { tower: TOWER, dome: DOME, ship: SHIP }[kind]) loft(s, out); return out; }

const COLOURS = { hull: 0x6a35c0, deep: 0x1c0d48, sheen: 0x3f6cff, blue: BLUE, lilac: LILAC };
const VERTEX = `attribute vec3 shell, lamp; varying vec3 vShell, vLamp, vN, vEye; varying float vY;
  #include <fog_pars_vertex>
  void main() { vec4 w = modelMatrix * vec4(position, 1.0); vShell = shell; vLamp = lamp; vN = mat3(modelMatrix) * normal; vEye = cameraPosition - w.xyz; vY = w.y; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;
const FRAGMENT = `uniform vec3 hull, deep, sheen, blue, lilac; uniform float clockU; varying vec3 vShell, vLamp, vN, vEye; varying float vY;
  #include <fog_pars_fragment>
  float line(float d, float w) { float s = fwidth(d) + 0.0001; return 1.0 - smoothstep(w, w + s * 1.5, d); }
  void main() {
    vec3 n = normalize(vN), e = normalize(vEye); float turn = 1.0 - abs(dot(n, e));
    // broad plates, each darker towards the next, cut by bent seams
    float round_ = vShell.x * 6.2832, row = vShell.y + 0.3 * cos(round_ * 2.0) + 0.1 * sin(round_ * 3.0), in_ = fract(row), far = fwidth(row), fine = 1.0 - smoothstep(0.25, 0.6, far);
    vec2 d = abs(vShell.xx - vLamp.xy); d = min(d, 1.0 - d); float off = min(d.x, d.y) * vShell.z, strip = step(0.0, vLamp.z); // metres from the nearest line of light
    float seam = max(line(min(in_, 1.0 - in_), 0.018) * fine, 0.8 * strip * line(abs(off - vLamp.z * 4.2), 0.16)), odd = mod(floor(row), 2.0);
    vec3 c = mix(deep, hull, 0.5 + 0.5 * mix(0.5, in_, fine)) * (0.9 + 0.2 * odd * fine);
    c = mix(c, deep * 0.5, strip * line(off, vLamp.z * 2.1));     // the groove a line of light lies in
    float sun = max(dot(n, vec3(0.411, 0.881, 0.235)), 0.0), low = 0.5 - 0.5 * n.y;
    c *= 0.2 + 1.15 * sun + 0.18 * low;                           // light from above, and a little from below
    c += sheen * (0.55 * pow(turn, 2.4) + 0.1 * low);             // blue where a shell turns away
    vec3 h = normalize(e + vec3(0.411, 0.881, 0.235)); c += vec3(0.62, 0.5, 1.0) * 0.5 * pow(max(dot(n, h), 0.0), 36.0);
    c *= 1.0 - 0.65 * seam;
    // the lines of light, with a pulse that runs along them, and small windows beside them
    float lit = line(off, vLamp.z) * strip, run = fract(vShell.y * 0.13 - clockU * 0.11), pane = strip * line(abs(off - vLamp.z * 6.5), 0.3) * step(0.62, fract(vShell.y * 4.0)) * step(0.35, fract(floor(vShell.y * 4.0) * 0.618)) * fine;
    lit = max(lit, pane);
    vec3 glow = mix(blue, lilac, 0.5 + 0.5 * sin(vY * 0.06)) * (0.95 + 0.9 * smoothstep(0.75, 1.0, run));
    c = mix(c, glow, lit);
    if (vLamp.z < 0.0) c = mix(lilac * 1.5, vec3(0.9, 0.85, 1.5), pow(1.0 - turn, 2.0)) * (0.9 + 0.12 * sin(clockU * 1.3)); // a core
    gl_FragColor = vec4(c, 1.0);
    #include <fog_fragment>
  }`;

// Puts them into the world. `clockU` is the shared clock in seconds.
export function alien(world, reach, clockU) {
  const colours = Object.fromEntries(Object.entries(COLOURS).map(([k, v]) => [k, { value: new THREE.Color(v) }]));
  const hull = new THREE.ShaderMaterial({ uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), ...colours, clockU }, vertexShader: VERTEX, fragmentShader: FRAGMENT, fog: true });
  const made = {}, geometry = (kind) => made[kind] ??= (() => { const s = shape(kind), g = new THREE.BufferGeometry(); for (const [k, l] of [['position', s.pos], ['normal', s.normal], ['shell', s.shell], ['lamp', s.lamp]]) g.setAttribute(k, new THREE.Float32BufferAttribute(l, 3)); g.setIndex(s.index); return g; })();
  const ray = { pos: [], colour: [] };
  for (const p of places(reach)) {
    const m = new THREE.Mesh(geometry(p.kind), hull); m.position.set(...at(p, [0, 0, 0])); m.rotation.y = Math.PI / 2 - p.turn; world.add(m);
    for (const [u, v, low, high, a, b, hex, k] of RAYS[p.kind]) { // a column with six sides, which fades out at its far end
      const c = new THREE.Color(hex).multiplyScalar(k), down = high < 100, ends = [[low, a, down ? 0 : 1], [high, b, down ? 1 : 0]];
      for (let i = 0; i < 8; i++) { const q = [0, 1].flatMap((j) => ends.map(([y, r, f]) => { const g = (i + j) * Math.PI / 4; return { p: at(p, [u + Math.cos(g) * r, y, v + Math.sin(g) * r]), f }; })); for (const j of [0, 2, 3, 0, 3, 1]) { ray.pos.push(...q[j].p); ray.colour.push(c.r * q[j].f, c.g * q[j].f, c.b * q[j].f); } }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(ray.pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(ray.colour, 3));
  world.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false })));
}

// A jump pad of Vantage V3: a dark plate with a violet rim, under a short column of violet light that thins out upwards, so that it is
// found on a violet floor. Nobody is hidden by it. Returns the ring that rises over it (game.js moves it, and draws the two carets).
const COLUMN = 4.4, RISING = { vertexShader: 'varying vec2 vAt; void main() { vAt = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
  fragmentShader: 'varying vec2 vAt; uniform float clockU; uniform vec3 c; void main() { float k = fract(vAt.y * 1.6 - clockU * 0.7), band = smoothstep(0.55, 0.95, k) * (1.0 - smoothstep(0.95, 1.0, k)); gl_FragColor = vec4(c * pow(1.0 - vAt.y, 1.7) * (0.34 + 0.4 * band), 1.0); }' };
export function lift(world, { p }, clockU) {
  const violet = new THREE.Color(0x8a2cff), put = (g, m, up) => { const x = new THREE.Mesh(g, m); x.position.set(p[0], p[1] + up, p[2]); world.add(x); return x; };
  put(new THREE.CylinderGeometry(1.4, 1.5, 0.12, 20), new THREE.MeshBasicMaterial({ color: 0x12052c }), 0);
  put(new THREE.RingGeometry(1.16, 1.4, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: violet.clone().multiplyScalar(1.35) }), 0.07);
  put(new THREE.CylinderGeometry(1.8, 1.3, COLUMN, 20, 1, true), new THREE.ShaderMaterial({ uniforms: { clockU, c: { value: violet } }, ...RISING, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }), COLUMN / 2 + 0.06);
  return put(new THREE.TorusGeometry(1.1, 0.07, 6, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: violet.clone().lerp(new THREE.Color(0xffffff), 0.35) }), 0);
}
