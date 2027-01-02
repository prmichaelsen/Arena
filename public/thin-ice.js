// @scry.entry
// id: code.arena-thin-ice~7e861375
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "thin-ice", "pane", "ice-level", "topic:rendering", "rendering", "topic:collision", "collision"]
// summary: >
//   Draws thin ice in ArenaCraft: a pale blue pane with frost on it that people see through and nothing goes through. The rules are in
//   shared.js (`panes`, `paned`) and sim.js (`iced`): a box marked `pane` stops people, shots and bots' eyes as every box does, and blasts and the
//   gravity gun's pull as no other box does.
//   A wall of thin ice that lies aslant is a level's `land.sheets`, drawn in one piece over boxes marked `sheet`. Also: translucent wall, glass, window, see through a wall, frosted, pane: true, bare, floor pane, slanted pane, curved pane, sheet().
// rationale: >
//   The originator asked for thin ice that you see somebody through and cannot hit them.
// applies: >
//   putting a pane on a level, changing how thin ice looks, a blast that hurts somebody through a pane
// seeded_questions:
//   - "How do I put a wall on a level that can be seen through?"
//   - "Why does a rocket not hurt anybody behind thin ice?"
//   - "arena thin ice pane code"
//   - "How do I make thin ice that is not along an axis?"
// @scry.entry.end
// On a level: { ...box, pane: true, bare: true }. The Sandbox has one, with a dummy behind it. test-thin-ice.js fires every gun at somebody through one.
import * as THREE from 'three';

const NOISE = `
  float h3(vec3 p) { p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float n3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

// `rim`: metres to the nearest edge of the face, so that the frost creeps in from there
function frost() {
  return new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
    vertexShader: `attribute vec2 from, upTo; varying vec2 vFrom, vTo; varying vec3 vAt; varying vec3 vSee, vOut;
      #include <fog_pars_vertex>
      void main() { vFrom = from; vTo = upTo; vAt = (modelMatrix * vec4(position, 1.0)).xyz; vOut = normal; vSee = cameraPosition - vAt;
        vec4 mvPosition = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `varying vec2 vFrom, vTo; varying vec3 vAt, vSee, vOut;${NOISE}
      #include <fog_pars_fragment>
      void main() {
        float rim = min(min(vFrom.x, vFrom.y), min(vTo.x, vTo.y)), big = n3(vAt * 1.1), mid = n3(vAt * 3.7), fine = n3(vAt * 17.0);
        float creep = smoothstep(0.2 + 0.5 * big, 0.0, rim), patchy = smoothstep(0.5, 0.85, big * 0.65 + mid * 0.45);
        float crack = smoothstep(0.012, 0.0, abs(n3(vAt * 0.9 + 7.0) + 0.12 * mid - 0.55)) * 0.45 * smoothstep(0.35, 0.6, big);
        float edge = pow(1.0 - abs(dot(normalize(vSee), vOut)), 3.0);
        float f = clamp(creep * (0.55 + 0.45 * fine) + patchy * (0.25 + 0.3 * fine) + crack + edge * 0.35, 0.0, 1.0);
        gl_FragColor = vec4(mix(vec3(0.07, 0.19, 0.27), vec3(0.40, 0.50, 0.55), f), 0.38 + 0.42 * f); // no brighter, or it glows
        #include <fog_fragment>
      }` });
}

// A sheet that lies aslant, `land.sheets`: [{ pts: [[x, z], ...], half, y0, y1 }], upright along a line and 2 * half thick. It is drawn in one piece, with frost along its outer
// edges alone. What stops people and shots are boxes of the level's, marked `pane` and `sheet` (ice-perch.js)
function sheet({ pts, half, y0, y1 }) {
  const long = [0]; for (let i = 1; i < pts.length; i++) long.push(long[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const ways = pts.slice(1).map((q, i) => [(q[0] - pts[i][0]) / (long[i + 1] - long[i]), (q[1] - pts[i][1]) / (long[i + 1] - long[i])]), all = long.at(-1), high = y1 - y0, pos = [], nor = [], from = [], upTo = [];
  const edge = (i, s) => { const a = ways[Math.max(0, i - 1)], b = ways[Math.min(i, ways.length - 1)], n = [a[1] + b[1], -a[0] - b[0]], l = Math.hypot(...n), k = s * half / (n[0] * a[1] - n[1] * a[0]); return { x: pts[i][0] + n[0] * k, z: pts[i][1] + n[1] * k, n: [s * n[0] / l, 0, s * n[1] / l] }; };
  const face = (a, b, na, nb, u, v, w) => { for (const [q, n, y, d] of [[a, na, y0, u], [b, nb, y0, v], [b, nb, y1, v], [a, na, y0, u], [b, nb, y1, v], [a, na, y1, u]]) { pos.push(q.x, y, q.z); nor.push(...n); from.push(d, y - y0); upTo.push(w - d, y1 - y); } };
  for (let i = 1; i < pts.length; i++) { const [a, b, c, d] = [edge(i - 1, 1), edge(i, 1), edge(i, -1), edge(i - 1, -1)]; face(b, a, b.n, a.n, long[i], long[i - 1], all); face(d, c, d.n, c.n, long[i - 1], long[i], all); }
  for (const [i, s, w] of [[0, -1, ways[0]], [pts.length - 1, 1, ways.at(-1)]]) { const n = [w[0] * s, 0, w[1] * s]; face(edge(i, -s), edge(i, s), n, n, 0, 2 * half, 2 * half); } // its two ends
  const g = new THREE.BufferGeometry(); for (const [k, list, n] of [['position', pos, 3], ['normal', nor, 3], ['from', from, 2], ['upTo', upTo, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(list, n)); return g;
}

// The panes of a level, each face with the metres to its edges on every corner
export function panes(world, S) {
  if (!S.panes.length) return;
  const m = frost();
  for (const q of S.LAND?.sheets ?? []) { const mesh = new THREE.Mesh(sheet(q), m); mesh.name = 'thin ice'; world.add(mesh); }
  for (const b of S.panes) {
    if (b.sheet) continue;
    const size = b.min.map((v, i) => b.max[i] - v), g = new THREE.BoxGeometry(...size), uv = g.attributes.uv, n = g.attributes.normal, near = [], rest = [];
    for (let i = 0; i < uv.count; i++) {
      const across = Math.abs(n.getX(i)) > 0.5 ? [size[2], size[1]] : Math.abs(n.getY(i)) > 0.5 ? [size[0], size[2]] : [size[0], size[1]];
      near.push(uv.getX(i) * across[0], uv.getY(i) * across[1]); rest.push((1 - uv.getX(i)) * across[0], (1 - uv.getY(i)) * across[1]);
    }
    g.setAttribute('from', new THREE.Float32BufferAttribute(near, 2)); g.setAttribute('upTo', new THREE.Float32BufferAttribute(rest, 2));
    const mesh = new THREE.Mesh(g, m); mesh.position.set(...b.min.map((v, i) => v + size[i] / 2)); mesh.name = 'thin ice'; world.add(mesh);
  }
}
