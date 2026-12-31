// The light of the Dash Beam: a curved blade like a lightsaber's out of the socket on each side of the weapon, short at rest and as long as the
// beams reach in a dash, and the flame of the two jets behind the arms while it carries someone. The metal is in dash-gun.js.
// A blade has two looks (dash-look.js): light with a blue glow, or, with `dark` at 1, black with a white glow. The jets are the same in both.
// All of it is one mesh and one draw call for each weapon. The points are placed by the shader; what differs is in the uniforms.
import * as THREE from 'three';

const ROWS = 20, ROUND = 10, CAP = 4, HALO = 3.8; // steps along a blade, round it and over its round end; how much wider than the blade its glow is
const BLADE = 0, GLOW = 1, FLAME = 2, MOUTH = 3; // what a point belongs to
const CORE = 1.8, SPREAD = 1.2; // the black look: how much thicker the blade is than the light one, so that there is black to see, and how much wider its glow
const VOID = 0.7; // how far below black the black blade is drawn: the bloom adds the light of its white edges to the whole screen round them, and this keeps the middle black
const clock = { value: 0 };

let shared = null;
function shape() { // position: the side (+1 or -1), how far along, the angle round it; part: what it is, and how far over the round end
  if (shared) return shared;
  const pos = [], part = [], tri = [];
  const tube = (side, kind, rows) => { const n = pos.length / 3; for (const [t, over] of rows) for (let i = 0; i <= ROUND; i++) { pos.push(side, t, i / ROUND * Math.PI * 2); part.push(kind, over); }
    for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < ROUND; i++) { const a = n + r * (ROUND + 1) + i, b = a + ROUND + 1; tri.push(a, b, a + 1, b, b + 1, a + 1); } };
  const along = Array.from({ length: ROWS + 1 }, (_, i) => [i / ROWS, 0]), end = Array.from({ length: CAP }, (_, i) => [1, (i + 1) / CAP * Math.PI / 2]);
  for (const kind of [BLADE, GLOW]) for (const side of [1, -1]) tube(side, kind, [...along, ...end]);
  for (const side of [1, -1]) { tube(side, MOUTH, [[0, 0], [0.5, 0], [1, 0]]); tube(side, FLAME, Array.from({ length: 13 }, (_, i) => [i / 12, 0])); }
  const g = shared = new THREE.BufferGeometry(); g.setIndex(tri); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(part, 2));
  return g;
}
const light = (uniforms) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms,
  vertexShader: `
    uniform vec3 root, tip[2], bend[2], jet; uniform float thick, wide, flame, aside_, fat, thrust, t, dark; attribute vec2 part; varying vec3 n, eye; varying vec4 my;
    void main() {
      float side = position.x, s = position.y, over = part.y; vec3 p, out_, m = vec3(1.0, 1.0, side); vec2 round_ = vec2(cos(position.z), sin(position.z));
      float kind = part.x < 1.5 ? abs(part.x - dark) : part.x; // what is drawn later covers what came before: a light blade lies under its glow, a black one on top of it, so the two change places
      if (kind < 1.5) { // a blade or its glow: along a curve from the socket by way of 'bend' to the tip
        vec3 a = root * m, b = side > 0.0 ? bend[0] : bend[1], c = side > 0.0 ? tip[0] : tip[1];
        vec3 way = normalize(mix(b - a, c - b, s) + vec3(1e-6)), up = normalize(cross(way, cross(vec3(0.0, 1.0, 0.0), way) + vec3(1e-6, 0.0, 0.0))), aside = cross(up, way);
        float r = thick * (1.0 - 0.6 * s * s) * (1.0 + 0.05 * sin(t * 71.0 + s * 9.0)); if (kind < 0.5) r *= mix(1.0, ${CORE}, dark); else r *= ${HALO.toFixed(1)} * mix(1.0, ${SPREAD}, dark) * smoothstep(-0.1, 0.12, s);
        vec3 off = up * round_.x + aside * round_.y; out_ = off * cos(over) + way * sin(over);
        p = mix(mix(a, b, s), mix(b, c, s), s) + out_ * r;
      } else if (kind < 2.5) { // the flame: widest just behind the nozzle, to a point, and a little outwards, clear of whoever holds it
        float quiver = 0.86 + 0.09 * sin(t * 83.0 + side) + 0.05 * sin(t * 191.0);
        vec3 way = normalize(vec3(1.0, -0.04, aside_ * side)); float r = wide * thrust * (0.95 + fat * smoothstep(0.0, 0.4, s)) * pow(1.0 - s, 0.75);
        out_ = normalize(vec3(0.25, round_)); p = jet * m + way * s * flame * thrust * quiver + vec3(0.0, round_) * r;
      } else { out_ = vec3(1.0, 0.0, 0.0); p = jet * m + vec3(-0.12 * wide, round_ * s * wide * 0.86); }
      vec4 seen = modelViewMatrix * vec4(p, 1.0); n = normalMatrix * out_; eye = -seen.xyz; my = vec4(kind, s, side, over);
      gl_Position = projectionMatrix * seen;
    }`,
  fragmentShader: `
    uniform float thrust, t, dark; varying vec3 n, eye; varying vec4 my;
    void main() {
      float f = abs(dot(normalize(n), normalize(eye))); vec3 white = vec3(0.95, 1.0, 1.12), blue = vec3(0.12, 0.27, 1.0);
      if (dark > 0.5 && my.x < 1.5) { // black, with a thin bright edge; and the white round it, strongest at that edge
        float off = sqrt(max(0.0, 1.0 - f * f)); // 0 in the middle of the tube, 1 at its edge
        gl_FragColor = my.x < 0.5 ? vec4(vec3(mix(1.0, -${VOID}, smoothstep(0.25, 0.5, f))), 1.0) : vec4(vec3(1.0), 0.9 * pow(1.0 - smoothstep(${(CORE / HALO / SPREAD * 0.9).toFixed(3)}, 1.0, off), 1.6));
      } else if (my.x < 0.5) gl_FragColor = vec4(mix(vec3(0.4, 0.58, 1.15), white, smoothstep(0.2, 0.75, f)), 1.0);
      else if (my.x < 1.5) gl_FragColor = vec4(mix(blue, vec3(0.45, 0.65, 1.1), f * f * 0.6), 0.8 * f * f * f);
      else if (my.x < 2.5) {
        float hot = 1.0 - my.y, band = 0.5 + 0.5 * cos(my.y * 34.0 - t * 46.0), core = smoothstep(0.45, 0.95, f) * (hot * 0.85 + band * 0.3 * hot + 0.1);
        gl_FragColor = vec4(mix(blue * 0.9, white * 1.35, clamp(core, 0.0, 1.0)), pow(f, 1.4) * (0.25 + 0.75 * hot) * min(1.0, hot * 5.0) * (0.8 + 0.2 * band) * thrust);
      } else { float r = 1.0 - my.y * my.y; gl_FragColor = vec4(mix(blue, white * 1.3, thrust * r), (0.16 + 0.12 * r + 0.75 * thrust) * smoothstep(0.0, 0.3, r + 0.1)); }
    }` });

// `is`, from dash-gun.js, in the model's own measure (it points along -x; everything is mirrored to the other side):
// root: the mouth of a socket; out: which way it points; rest: how long its blade is at rest; thick: [at rest, in a dash]; jet, wide: the middle of a nozzle and how wide it is; flame: how long its flame gets, how far outwards it goes for each metre back, and how much it swells
export function launcher() {
  const u = { root: { value: new THREE.Vector3() }, tip: { value: [new THREE.Vector3(), new THREE.Vector3()] }, bend: { value: [new THREE.Vector3(), new THREE.Vector3()] }, jet: { value: new THREE.Vector3() }, thick: { value: 0 }, wide: { value: 0 }, flame: { value: 0 }, aside_: { value: 0 }, fat: { value: 0 }, thrust: { value: 0 }, dark: { value: 0 }, t: clock };
  const m = new THREE.Mesh(shape(), light(u)), a = new THREE.Vector3(), rest = [new THREE.Vector3(), new THREE.Vector3()]; m.frustumCulled = false; m.userData.shared = true;
  let is = null;
  const curve = () => { for (const i of [0, 1]) { const s = i ? -1 : 1, { value: root } = u.root; a.set(root.x, root.y, s * root.z); u.bend.value[i].set(is.out[0], is.out[1], s * is.out[2]).multiplyScalar(a.distanceTo(u.tip.value[i]) * 0.5).add(a); } };
  m.fit = (it) => { is = it; u.root.value.set(...is.root); u.jet.value.set(...is.jet); u.wide.value = is.wide; [u.flame.value, u.aside_.value, u.fat.value] = is.flame; m.rest(1); };
  // As it is held. full: 0 to 1, how far the weapon has reloaded, which the blades show by growing back.
  m.rest = (full) => {
    clock.value = performance.now() / 1000 % 600; u.thrust.value = 0; u.thick.value = is.thick[0];
    const long = is.rest * (0.3 + 0.7 * full); for (const i of [0, 1]) { const s = i ? -1 : 1, [x, y, z] = is.root, [ox, oy, oz] = is.out; u.tip.value[i].set(x + (ox * 0.8 + 0.42) * long, y + oy * long, s * (z + oz * 0.8 * long)); }
    curve();
  };
  // In a dash, called after rest(). tips: where the two ends are, in the model's measure, in either order; open: 0 at rest to 1 all the way there; thrust: 0 to 1, the jets.
  m.dash = (tips, open, thrust) => {
    const [l, r] = tips[0].z >= tips[1].z ? tips : [tips[1], tips[0]]; u.tip.value[0].lerp(l, open); u.tip.value[1].lerp(r, open);
    u.thick.value = is.thick[0] + (is.thick[1] - is.thick[0]) * open; u.thrust.value = thrust; curve();
  };
  // A point on a blade, in the model's measure: k from 0 at the socket to 1 at the tip.
  m.along = (i, k, to) => { const s = i ? -1 : 1, { x, y, z } = u.root.value, b = u.bend.value[i], c = u.tip.value[i], j = 1 - k; return to.set(j * j * x + 2 * j * k * b.x + k * k * c.x, j * j * y + 2 * j * k * b.y + k * k * c.y, j * j * s * z + 2 * j * k * b.z + k * k * c.z); };
  m.uniforms = u; return m;
}
