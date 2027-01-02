// How sloped ground looks (terrain.js): banded rock where it is steep, sand where it is flat, with the light of
// a low sun worked out once for every point. Also the boulders (boxes marked `rock`), a stream, and the evening sky.
// The picture is made of the very triangles people walk on. A level's `land` sets the colours:
//   floor, wall, bands: layers of rock from the bottom up, sun: the way to it, light and shade: colours of what it
//   reaches and what it does not, drawn: [[point of the grid, height], ...] where the picture is higher than the ground people walk on,
//   as over a tunnel, gone: squares that are left out of the picture, where a tunnel comes out (sirocco-tunnel.js), dusk: the sky from the horizon up, water: { y, half, colour, path }. All but the first two may be left out.
import * as THREE from 'three';
import { mode } from './performance-mode.js';
import { over } from './over.js';

const NOISE = `
  float hash3(vec3 p) { p = fract(p * 0.3183099 + vec3(0.1, 0.2, 0.3)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
  float noise3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(mix(hash3(i), hash3(i + vec3(1,0,0)), f.x), mix(hash3(i + vec3(0,1,0)), hash3(i + vec3(1,1,0)), f.x), f.y),
      mix(mix(hash3(i + vec3(0,0,1)), hash3(i + vec3(1,0,1)), f.x), mix(hash3(i + vec3(0,1,1)), hash3(i + vec3(1,1,1)), f.x), f.y), f.z); }`;

// the same rock and sand for Performance mode: the layers and the big patches, with one noise in place of five. The finer ones are drawn as what they come to on average
const PLAIN = (n) => `#include <color_fragment>
        float big = noise3(vAt * vec3(0.09, 0.05, 0.09)), flatness = smoothstep(0.66, 0.86, normalize(vUp).y), layer = vAt.y * 0.52 + big * 3.0 + 0.175, which = floor(layer), part = fract(layer);
        vec3 rock = bandC[0], next = bandC[0]; int n = int(mod(which, ${n}.0)), o = int(mod(which + 1.0, ${n}.0));
        for (int i = 0; i < ${n}; i++) { if (i == n) rock = bandC[i]; if (i == o) next = bandC[i]; }
        rock = mix(mix(rock, next, smoothstep(0.82, 1.0, part)), wallC, 0.35) * (1.03 - 0.25 * smoothstep(0.08, 0.0, abs(part - 0.5)));
        diffuseColor.rgb *= mix(rock, sandC * (0.85 + 0.24 * big), flatness);`;
// rock and sand by height and steepness; `inst` for the boulders, which are drawn many at a time
function stone(land) {
  const c = (x) => new THREE.Color(x), bands = land.bands ?? [land.wall], plain = mode.on;
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { sandC: { value: c(land.floor) }, wallC: { value: c(land.wall) }, bandC: { value: bands.map(c) } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vUp;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 at4 = vec4(position, 1.0); vec3 up3 = normal;
        #ifdef USE_INSTANCING
          at4 = instanceMatrix * at4; up3 = mat3(instanceMatrix) * up3;
        #endif
        vAt = (modelMatrix * at4).xyz; vUp = up3;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt, vUp; uniform vec3 sandC, wallC, bandC[${bands.length}];${NOISE}`)
      .replace('#include <color_fragment>', plain ? PLAIN(bands.length) : `#include <color_fragment>
        float big = noise3(vAt * vec3(0.09, 0.05, 0.09)), mid = noise3(vAt * 0.55), fine = noise3(vAt * 3.1);
        float flatness = smoothstep(0.66, 0.86, normalize(vUp).y + (mid - 0.5) * 0.12);
        // layers of rock: thick ones with thin dark lines between them, bending a little as they go
        float layer = vAt.y * 0.52 + big * 3.0 + mid * 0.35, which = floor(layer), part = fract(layer);
        vec3 rock = bandC[0], next = bandC[0]; int n = int(mod(which, ${bands.length}.0)), o = int(mod(which + 1.0, ${bands.length}.0));
        for (int i = 0; i < ${bands.length}; i++) { if (i == n) rock = bandC[i]; if (i == o) next = bandC[i]; }
        rock = mix(mix(rock, next, smoothstep(0.82, 1.0, part)), wallC, 0.35);
        rock *= 0.8 + 0.3 * noise3(vAt * vec3(1.3, 0.12, 1.3)) + 0.16 * fine;                  // streaks down the face
        rock *= 1.0 - 0.35 * smoothstep(0.08, 0.0, abs(part - 0.5)) * step(0.4, mid);           // cracks
        // sand: long soft ripples and patches of gravel
        float rip = sin(vAt.x * 2.1 + vAt.z * 1.2 + mid * 6.0) * 0.5 + 0.5;
        vec3 sand = sandC * (0.8 + 0.1 * rip + 0.24 * big) * (0.9 + 0.2 * fine);
        sand = mix(sand, wallC * (0.7 + 0.5 * fine), smoothstep(0.58, 0.78, mid) * 0.45);
        diffuseColor.rgb *= mix(rock, sand, flatness);`);
  };
  m.customProgramCacheKey = () => `stone${bands.length}${plain ? ' plain' : ''}`;
  return m;
}

// `under(x, y, z, k)`: the light where something is over the ground, or null (ice.js); k is the point's number. `hue` and `relight()` are for who works that
// light out later: three numbers a point, and what puts them in the picture.
// `under.skin(clockU)`: what the ground is made of instead of rock and sand; `under.hidden(i, j)`: a square nobody can see; `under.lump(y)`: a height nobody is at, drawn with fewer triangles; `under.round`: how round steep ground is, 0 to 1.
// { group, sky, sun, rock }: the ground, boulders and stream; the dome, to be put with what follows the camera; the way to the sun; what rock is made of
export function landscape(ground, grid, land, boxes, clockU, under) {
  const group = new THREE.Group(), { x: X, z: Z, step, w, d } = grid, h = land.drawn ? [...grid.h] : grid.h, gone = new Set(land.gone), sun = new THREE.Vector3(...(land.sun ?? [0.3, 0.85, 0.2])).normalize();
  for (const [k, y] of land.drawn ?? []) h[k] = y;
  const lit = new THREE.Color(land.light ?? 0xffffff), dark = new THREE.Color(land.shade ?? 0x8088a0);
  // light at every point: whether the sun reaches it, and how much open sky it sees
  const hue = new Float32Array(w * d * 3), c = new THREE.Color(), way = sun.toArray();
  const reach = (x, y, z, dx, dz) => { let up = 0; for (const far of [3, 7, 14, 26]) if (ground.over(x + dx * far, z + dz * far)) up = Math.max(up, (ground.height(x + dx * far, z + dz * far) - y) / far); return up; };
  const shine = (x, y, z) => {
    let sky = 0; for (let a = 0; a < 8; a++) { const t = Math.atan(reach(x, y, z, Math.cos(a * Math.PI / 4), Math.sin(a * Math.PI / 4))); sky += 1 - Math.sin(t); }
    let day = 0; for (const [i, j] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) if (ground.ray([x + i, Math.max(y + 0.4, ground.height(x + i, z + j) + 0.4), z + j], way, 300) === Infinity) day += 0.2;
    return c.copy(dark).lerp(lit, day).multiplyScalar(0.3 + 0.7 * sky / 8 + 0.25 * day);
  };
  for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) (under?.(X + i * step, h[j * w + i], Z + j * step, j * w + i) ?? shine(X + i * step, h[j * w + i], Z + j * step)).toArray(hue, (j * w + i) * 3);
  // each triangle keeps its own corners, so that walls are faceted and dunes are not
  // and a wide ground is cut into squares, so that what lies behind the eye is not drawn
  const TILE = w * d > 16000 ? 40 : Infinity; let pos, nor, col, own; const tiles = [], corner = (i, j) => [X + i * step, h[j * w + i], Z + j * step];
  const at = (i, j) => h[Math.max(0, Math.min(d - 1, j)) * w + Math.max(0, Math.min(w - 1, i))];
  const round = (i, j) => new THREE.Vector3(at(i - 1, j) - at(i + 1, j), 2 * step, at(i, j - 1) - at(i, j + 1)).normalize();
  const tri = (...q) => {
    const [a, b, e] = q.map(([i, j]) => new THREE.Vector3(...corner(i, j))), face = b.clone().sub(a).cross(e.clone().sub(a)).normalize(), k = Math.max(under?.round ?? 0, THREE.MathUtils.smoothstep(face.y, 0.6, 0.85));
    for (const [i, j] of q) { pos.push(...corner(i, j)); nor.push(...face.clone().lerp(round(i, j), k * 0.9).normalize()); const n = (j * w + i) * 3; col.push(hue[n], hue[n + 1], hue[n + 2]); own?.push(n); }
  };
  // wide parts that are all high up or deep down, as the top of the ice, are drawn as fans with no points within: [i, j, side] of the square a place belongs to
  const lump = (i, j) => { for (const s of [8, 4]) { const u = i - i % s, v = j - j % s; if (u + s > w - 1 || v + s > d - 1) continue; const k = `${u} ${v} ${s}`; if (!lumps.has(k)) { const all = []; for (let b = v; b <= v + s; b++) for (let a = u; a <= u + s; a++) all.push(h[b * w + a]); lumps.set(k, all.every(under.lump) && Math.max(...all) - Math.min(...all) < 9); } if (lumps.get(k)) return [u, v, s]; } return null; }, lumps = new Map();
  const fan = (u, v, s) => { const mid = [u + s / 2, v + s / 2], round = []; for (let k = 0; k < s; k++) round.push([u + s - k, v]); for (let k = 0; k < s; k++) round.push([u, v + k]); for (let k = 0; k < s; k++) round.push([u + k, v + s]); for (let k = 0; k < s; k++) round.push([u + s, v + s - k]); round.forEach((p, k) => tri(mid, p, round[(k + 1) % round.length])); };
  const f = (a) => new THREE.Float32BufferAttribute(a, 3), rock = over(under?.skin?.(clockU) ?? stone(land), -1); // behind whatever lies on it
  for (let v = 0; v < d - 1; v += TILE) for (let u = 0; u < w - 1; u += TILE) {
    pos = []; nor = []; col = []; own = under ? [] : null;
    for (let j = v; j < Math.min(d - 1, v + TILE); j++) for (let i = u; i < Math.min(w - 1, u + TILE); i++) { if (gone.has(j * w + i) || under?.hidden?.(i, j)) continue; const q = under?.lump && lump(i, j); if (q) { if (i === q[0] && j === q[1]) fan(...q); continue; } tri([i, j], [i, j + 1], [i + 1, j]); tri([i + 1, j], [i, j + 1], [i + 1, j + 1]); }
    if (!pos.length) continue; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', f(pos)); geo.setAttribute('normal', f(nor)); geo.setAttribute('color', f(col)); group.add(new THREE.Mesh(geo, rock)); if (own) tiles.push([geo.attributes.color, own]);
  }
  const relight = () => { for (const [a, from] of tiles) { from.forEach((n, v) => { for (let k = 0; k < 3; k++) a.array[v * 3 + k] = hue[n + k]; }); a.needsUpdate = true; } };

  // boulders, in three shapes, each filling the box that stops people
  const rocks = boxes.filter((b) => b.rock);
  for (let k = 0; k < 3; k++) for (const east of [false, true]) { // the two halves of the map by themselves, so that the one behind the eye is not drawn
    const mine = rocks.filter((b, i) => i % 3 === k && b.min[0] + b.max[0] > 0 === east); if (!mine.length) continue;
    const g = new THREE.IcosahedronGeometry(1, 2), p = g.attributes.position, v = new THREE.Vector3(), white = new Float32Array(p.count * 3).fill(1);
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i); const bump = Math.sin(v.x * 5 + k * 9) * Math.sin(v.y * 4 + k * 5) * Math.sin(v.z * 6 + k * 3);
      const box = Math.pow(Math.abs(v.x) ** 5 + Math.abs(v.y) ** 5 + Math.abs(v.z) ** 5, -1 / 5); // between a ball and a box
      v.multiplyScalar(box * 0.52 * (1 + bump * 0.13)); p.setXYZ(i, v.x, v.y, v.z);
    }
    g.setAttribute('color', new THREE.BufferAttribute(white, 3)); g.computeVertexNormals(); // unshared corners, so it stays faceted
    const m = new THREE.InstancedMesh(g, rock, mine.length), mat = new THREE.Matrix4();
    mine.forEach((b, i) => {
      const mid = [0, 1, 2].map((a) => (b.min[a] + b.max[a]) / 2), size = [0, 1, 2].map((a) => b.max[a] - b.min[a]);
      m.setMatrixAt(i, mat.makeScale(...size).setPosition(...mid)); m.setColorAt(i, shine(mid[0], b.max[1], mid[2]));
    });
    m.renderOrder = -0.2; m.computeBoundingSphere(); group.add(m); // before the ground, which then need not be painted where a stone hides it
  }

  if (land.water) { // a ribbon lying in the stream's bed; the banks hide its edges
    const { y, half, colour, path } = land.water, p = [], uv = []; let run = 0;
    path.forEach(([x, z], i) => {
      const [ax, az] = path[Math.max(0, i - 1)], [bx, bz] = path[Math.min(path.length - 1, i + 1)], l = Math.hypot(bx - ax, bz - az) || 1, nx = -(bz - az) / l * half, nz = (bx - ax) / l * half;
      if (i) run += Math.hypot(x - path[i - 1][0], z - path[i - 1][1]);
      p.push(x + nx, y, z + nz, x - nx, y, z - nz); uv.push(0, run, 1, run);
    });
    const g = new THREE.BufferGeometry(), index = []; for (let i = 0; i < path.length - 1; i++) index.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2);
    g.setAttribute('position', f(p)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(index);
    group.add(new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { clockU, c: { value: new THREE.Color(colour) } },
      vertexShader: 'varying vec2 q; varying vec3 at; void main() { q = uv; at = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec2 q; varying vec3 at; uniform float clockU; uniform vec3 c;${NOISE}
        void main() { float n = noise3(vec3(at.xz * 0.9, clockU * 0.5) + vec3(0.0, 0.0, q.y * 0.05)), s = noise3(vec3(q.x * 9.0, q.y * 0.7 - clockU * 1.6, 1.0));
          gl_FragColor = vec4(c * (0.16 + 0.35 * n * n + 0.9 * smoothstep(0.72, 0.9, s)), 0.86); }` })));
  }

  let sky = null;
  if (land.dusk) { // the sky at the horizon, some way up, and overhead, where the stars show through
    const [a, b, e] = land.dusk.map((x) => new THREE.Color(x));
    sky = new THREE.Mesh(new THREE.SphereGeometry(560, 32, 24), new THREE.ShaderMaterial({ side: THREE.BackSide, transparent: true, depthWrite: false, fog: false, uniforms: { a: { value: a }, b: { value: b }, e: { value: e }, sun: { value: sun } },
      vertexShader: 'varying vec3 d; void main() { d = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: `varying vec3 d; uniform vec3 a, b, e, sun; void main() { vec3 v = normalize(d); float up = max(0.0, v.y), k = max(0.0, dot(v, sun));
        vec3 c = mix(mix(a, b, smoothstep(0.0, 0.34, up)), e, smoothstep(0.25, 0.8, up));
        c += a * (0.35 * pow(k, 6.0) + 0.5 * pow(k, 40.0)) + vec3(1.0, 0.85, 0.6) * smoothstep(0.9985, 0.9992, k);
        gl_FragColor = vec4(c, mix(1.0, 0.45, smoothstep(0.3, 0.9, up)) ); }` }));
    sky.renderOrder = -0.5;
  }
  return { group, sky, sun, rock, hue, relight, shine, clockU };
}
