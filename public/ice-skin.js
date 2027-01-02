// @scry.entry
// id: code.arena-ice-skin~e4205b6d
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "ice-level", "topic:rendering", "rendering", "topic:shader", "shader", "glacier", "nest"]
// summary: >
//   What the surfaces of ArenaCraft's ice level are made of: blue glacier ice with snow on it in the west, and grey ice with dark veins of resin and glowing
//   amber grown over it in the east, in one material, and the ribbed resin of the nest's trunks in another. nest(x, z) says how far the nest has come at a place.
//   The light on the ice has a ceiling (MOST), or sunlit snow glows until all of it is white.
//   Also: ice-skin.js, skin(), resin(), growth picture, veins, cracks, snow, bare ice, frontier of the nest, question 1677, half glacier half nest, amber, glare, too
//   bright, blown out, white bridge, bloom, glow on snow.
// rationale: >
//   A glance at a wall has to say which half of the level one is in, and drawing the veins on the ice costs no triangles.
// applies: >
//   the ice level too bright or too dark, changing the colours of the ice level, moving the line between glacier and nest, making the nest's veins denser or brighter, a new shape for the ice level
// seeded_questions:
//   - "How are the veins on the ice level's walls drawn?"
//   - "Where does the glacier end and the nest begin?"
//   - "Why was the snow on the ice bridge blown out to white?"
//   - "ice level material shader nest amber"
// @scry.entry.end
// Every surface is drawn from where it lies in the level, so neighbours made of different things (ground, roofs, blocks) go on into each other.
import * as THREE from 'three';
import { mode } from './performance-mode.js';

export const WEST = 8, EAST = 36; // the nest begins to show at x = WEST and has all of the ice from x = EAST on, give or take some metres
export const nest = (x, z = 0) => THREE.MathUtils.smoothstep(x + 5 * Math.sin(z * 0.07 + 1) + 3 * Math.sin(z * 0.19), WEST, EAST);

// The picture the veins and cracks come from, SIDE by SIDE points for TILE by TILE metres; it goes on into itself at its edges.
// Red: metres to the nearest big vein, green: to the nearest crack, both against REACH; blue and alpha: soft and fine noise.
const SIDE = 512, TILE = 18, REACH = [1, 0.5]; let picture = null, ready = false;
const dice = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 2147483629); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
// lines between the cells of a loose pattern of N by N: metres to the nearest. A part `gone` of them is left out, and the others differ in strength
function lines(N, gone, salt) {
  const size = TILE / N, pts = Array.from({ length: N * N }, (_, k) => [dice(k, 1, salt), dice(k, 2, salt)]), at = (i, j) => { const p = pts[mod(j, N) * N + mod(i, N)]; return [(i + 0.1 + 0.8 * p[0]) * size, (j + 0.1 + 0.8 * p[1]) * size, mod(j, N) * N + mod(i, N)]; };
  const near = new Map(), around = (i, j) => { const k = j * 99 + i; if (!near.has(k)) { const out = []; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) out.push(at(i + a, j + b)); near.set(k, out); } return near.get(k); };
  return (x, y) => {
    const all = around(Math.floor(x / size), Math.floor(y / size)); let own = null, best = Infinity;
    for (const p of all) { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < best) { best = d; own = p; } }
    let far = 9;
    for (const p of all) {
      if (p === own) continue; const dx = p[0] - own[0], dy = p[1] - own[1], l = Math.hypot(dx, dy), d = ((own[0] + p[0]) / 2 - x) * dx / l + ((own[1] + p[1]) / 2 - y) * dy / l; if (d > far) continue;
      const w = dice(Math.min(own[2], p[2]), Math.max(own[2], p[2]), salt + 5); if (w < gone) continue; far = Math.min(far, d / (0.45 + 0.55 * (w - gone) / (1 - gone)));
    }
    return far;
  };
}
function soft(N, salt) { // smooth noise of N by N, 0 to 1
  const v = Array.from({ length: N * N }, (_, k) => dice(k, 7, salt)), s = (t) => t * t * (3 - 2 * t);
  return (x, y) => { const a = x / TILE * N, b = y / TILE * N, i = Math.floor(a), j = Math.floor(b), u = s(a - i), w = s(b - j), q = (p, r) => v[mod(r, N) * N + mod(p, N)]; return (q(i, j) * (1 - u) + q(i + 1, j) * u) * (1 - w) + (q(i, j + 1) * (1 - u) + q(i + 1, j + 1) * u) * w; };
}
// makes the picture a row at a time, once for as long as the page is open: work for ice.js to do between the frames
export function* grow() {
  const t = growth(); if (ready) return; const d = t.image.data, big = lines(5, 0.3, 11), crack = lines(12, 0.42, 23), n = [3, 6, 12, 24, 48, 96].map((k, i) => soft(k, 31 + i)), sum = (x, y, from, to) => { let v = 0, w = 0; for (let i = from; i < to; i++) { const a = 0.55 ** (i - from); v += a * n[i](x, y); w += a; } return v / w; };
  for (let j = 0; j < SIDE; j++) {
    for (let i = 0; i < SIDE; i++) {
      const x = i / SIDE * TILE, y = j / SIDE * TILE, k = (j * SIDE + i) * 4, a = n[1](x, y) - 0.5, b = n[1](y + 5, x + 2) - 0.5, c = n[3](x, y) - 0.5, e = n[3](y + 3, x + 7) - 0.5; // bent a little, or the lines are straight
      d[k] = Math.min(1, big(mod(x + a * 1.9 + c * 0.4, TILE), mod(y + b * 1.9 + e * 0.4, TILE)) / REACH[0]) * 255; d[k + 1] = Math.min(1, crack(mod(x + c * 0.6, TILE), mod(y + e * 0.6, TILE)) / REACH[1]) * 255;
      d[k + 2] = sum(x, y, 0, 4) * 255; d[k + 3] = sum(x, y, 3, 6) * 255;
    }
    if (j % 4 === 3) yield;
  }
  t.needsUpdate = true; ready = true;
}
function growth() {
  if (picture) return picture; const d = new Uint8Array(SIDE * SIDE * 4).fill(128); for (let i = 0; i < d.length; i += 4) d[i] = d[i + 1] = 255;
  const t = new THREE.DataTexture(d, SIDE, SIDE); Object.assign(t, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 1, needsUpdate: true }); return picture = t;
}

// bends the light by how a height in metres changes from one point of the picture to the next; STEP(x) says how x does
const BUMP = `\n  #define STEP(x) vec2(dFdx(x), dFdy(x))
  vec3 bumped(vec3 n, vec3 at, vec2 h) { vec3 a = dFdx(at), b = dFdy(at), r1 = cross(b, n), r2 = cross(n, a); float d = dot(a, r1); vec2 g = clamp(h, -0.5, 0.5); vec3 r = abs(d) * n - sign(d) * (g.x * r1 + g.y * r2); return dot(r, r) > 0.0 ? normalize(r) : n; }`;
const GLINT = (sharp, much) => `
  { vec3 halfway = normalize(directionalLights[0].direction + geometryViewDir); float s = pow(saturate(dot(normal, halfway)), ${sharp}), up = pow(saturate(dot(normal, normalize(geometryViewDir + vec3(0.0, 0.6, 0.0)))), ${sharp} * 0.5);
    reflectedLight.directDiffuse += (directionalLights[0].color * s + vec3(0.25, 0.35, 0.45) * up) * (${much}) * vColor.rgb; }`;
// Sunlit snow is brighter than what the glow (bloom in game.js) starts at, 0.4, and a whole floor of it lit itself up until nothing on it could be seen.
// So the light that falls on ice and snow goes up to FROM as it is and from there ever slower towards MOST; the brightest keeps its drifts, and is a little colder. What shines by itself, the amber, is left alone
export const FROM = 0.27, MOST = 0.5;
const DIM = `
  { vec3 fallen = outgoingLight - totalEmissiveRadiance; float l = dot(fallen, vec3(0.2126, 0.7152, 0.0722)), over = l > ${FROM} ? 1.0 - exp((${FROM} - l) / ${(MOST - FROM).toFixed(4)}) : 0.0;
    if (over > 0.0) fallen *= (${FROM} + ${(MOST - FROM).toFixed(4)} * over) / l * mix(vec3(1.0), vec3(0.92, 1.0, 1.10) * (0.72 + 0.28 * smoothstep(0.3, 0.65, drift)), over);
    outgoingLight = fallen + totalEmissiveRadiance; }`;
const PLACE = (s) => s.replace('#include <common>', '#include <common>\nvarying vec3 vAt, vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = (modelMatrix * vec4(position, 1.0)).xyz; vUp = normal;');

// The same for Performance mode: the picture is looked up once in place of up to nine times, from the side a place mostly faces, nothing is bent or glints, and the amber stands still
function plainSkin() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.userData.icy = true;
  m.onBeforeCompile = (s) => {
    s.uniforms.growth = { value: growth() }; s.vertexShader = PLACE(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt, vUp; uniform sampler2D growth;`)
      .replace('#include <color_fragment>', `
        vec3 up = normalize(vUp); vec2 pa = vec2((vAt.x - vAt.z) * 0.7071, vAt.y * 0.62), pb = vec2((vAt.x + vAt.z) * 0.7071 + 7.0, vAt.y * 0.62), pt = vAt.xz;
        vec2 ax = dFdx(pa), ay = dFdy(pa), bx = dFdx(pb), by = dFdy(pb), tx = dFdx(pt), ty = dFdy(pt), p = pa, px = ax, py = ay; // how p changes is taken from the side chosen, or there would be a line where two sides meet
        if (abs(up.y) > 0.66) { p = pt; px = tx; py = ty; } else if (abs(up.x - up.z) > abs(up.x + up.z)) { p = pb; px = bx; py = by; }
        vec4 g = textureGrad(growth, p / ${TILE}.0, px / ${TILE}.0, py / ${TILE}.0);
        float grown = smoothstep(${WEST}.0, ${EAST}.0, vAt.x + 5.0 * sin(vAt.z * 0.07 + 1.0) + 3.0 * sin(vAt.z * 0.19)), flatness = smoothstep(0.62, 0.84, up.y), flute = mix(0.38, 0.85, smoothstep(0.28, 0.72, g.b)), drift = g.b * 0.6 + g.a * 0.4; // not as far into the dark as the folds go, as these patches are large, and somebody in front of one has to be seen
        vec3 ice = mix(mix(vec3(0.030, 0.110, 0.215), vec3(0.055, 0.330, 0.420), smoothstep(0.05, 0.5, flute)), vec3(0.330, 0.620, 0.720), smoothstep(0.5, 1.0, flute));
        ice = mix(ice, mix(vec3(0.055, 0.095, 0.150), vec3(0.310, 0.420, 0.510), flute), grown * 0.85); ice = mix(ice, vec3(0.62, 0.80, 0.86), smoothstep(0.10, 0.02, g.g) * 0.3 * (1.0 - grown * 0.7));
        float lip = smoothstep(0.06, 0.03, abs(vAt.y)) * step(-0.1, up.y) * step(30.0, abs(vAt.z)), lies = max(lip, max(smoothstep(0.70, 0.84, up.y + (g.b - 0.5) * 0.3), smoothstep(15.0, 15.8, vAt.y - 1.6 * flute) * smoothstep(-0.1, 0.1, up.y)));
        vec3 snow = mix(vec3(0.30, 0.39, 0.50), vec3(0.52, 0.57, 0.61), smoothstep(0.3, 0.65, drift)) * mix(1.0, 0.66, grown) * mix(vec3(0.66, 0.90, 1.0), vec3(1.0), smoothstep(0.80, 0.97, max(up.y, lip)));
        float less = max(smoothstep(0.62, 0.40, g.b), smoothstep(13.0, 16.0, vAt.y)) * flatness, thick = grown * (1.0 - less) * mix(0.34, 0.19, flatness) * (0.45 + 1.1 * g.b), vein = smoothstep(thick, thick * 0.65, g.r) * smoothstep(0.02, 0.07, thick);
        diffuseColor.rgb *= mix(mix(ice, snow, lies), vec3(0.046, 0.040, 0.047), vein) * vColor.rgb;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n        normal = normalize(mix(normal, (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, lip));')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n        totalEmissiveRadiance += vec3(1.0, 0.36, 0.045) * (0.45 * smoothstep(0.34, 0.06, g.r / max(thick, 0.01)) * vein * smoothstep(0.35, 0.65, g.a) * smoothstep(0.1, 0.7, sin(vAt.x * 0.13 + 1.0) * sin((vAt.z + vAt.y) * 0.11) + 0.15));')
      .replace('#include <opaque_fragment>', `${DIM}
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'ice skin plain'; return m;
}

// snow, ice and the veins that lie on it
export function skin(clockU) {
  if (mode.on) return plainSkin();
  const m = new THREE.MeshLambertMaterial({ vertexColors: true }); m.userData.icy = true;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { growth: { value: growth() }, clockU }); s.vertexShader = PLACE(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt, vUp; uniform sampler2D growth; uniform float clockU; ${BUMP}`)
      .replace('#include <color_fragment>', `
        vec3 up = normalize(vUp), side = vec3((up.x + up.z) * 0.7071, up.y, (up.x - up.z) * 0.7071), w = pow(abs(side), vec3(8.0)); w /= w.x + w.y + w.z;
        vec2 pa = vec2((vAt.x - vAt.z) * 0.7071, vAt.y * 0.62), pb = vec2((vAt.x + vAt.z) * 0.7071 + 7.0, vAt.y * 0.62), pt = vAt.xz; // seen from two sides and from above; the canyons run aslant. On a wall all is drawn out upward
        float big = textureLod(growth, vAt.xz / 131.0 + vAt.y * 0.003, 2.0).b;
        float grown = smoothstep(${WEST}.0, ${EAST}.0, vAt.x + 5.0 * sin(vAt.z * 0.07 + 1.0) + 3.0 * sin(vAt.z * 0.19)), flatness = smoothstep(0.62, 0.84, up.y), wall = 1.0 - flatness;
        vec2 bend = vec2(big - 0.5) * 2.0;
        vec2 ax = dFdx(pa), ay = dFdy(pa), bx = dFdx(pb), by = dFdy(pb), tx = dFdx(pt), ty = dFdy(pt); vec4 g = vec4(0.0); float fine = 0.0, flute = 0.0, share = w.x / (w.x + w.z + 1e-4); // most places are seen from one side only, and the picture is not looked up for the others
        #define SIDE(k, p, dx, dy) if (k > 0.01) { g += k * textureGrad(growth, p / ${TILE}.0 + bend, dx / ${TILE}.0, dy / ${TILE}.0); fine += k * textureGrad(growth, p / 5.3, dx / 5.3, dy / 5.3).a; }
        SIDE(w.x, pa, ax, ay) SIDE(w.z, pb, bx, by) SIDE(w.y, pt, tx, ty)
        #define FOLDS(k, x, dx, dy) if (k > 0.01) flute += k * textureGrad(growth, vec2(x / 23.0, vAt.y / 130.0), vec2(dx / 23.0, 0.0), vec2(dy / 23.0, 0.0)).b; // long folds down a wall
        if (w.y < 0.99) { FOLDS(share, pa.x, ax.x, ay.x) FOLDS(1.0 - share, pb.x, bx.x, by.x) } else flute = 0.5; flute = smoothstep(0.28, 0.72, flute + (g.b - 0.5) * 0.25);
        // ice: deep blue in the folds, green-blue where it is thin, pale on the ridges. In the nest it has gone grey
        vec3 ice = mix(mix(vec3(0.030, 0.110, 0.215), vec3(0.055, 0.330, 0.420), smoothstep(0.05, 0.5, flute)), vec3(0.330, 0.620, 0.720), smoothstep(0.5, 1.0, flute));
        vec3 grey = mix(vec3(0.055, 0.095, 0.150), vec3(0.310, 0.420, 0.510), flute); ice = mix(ice, grey, grown * 0.85) * (0.82 + 0.36 * fine);
        float crack = smoothstep(0.10, 0.02, g.g) * smoothstep(0.35, 0.6, g.b); ice = mix(ice, vec3(0.62, 0.80, 0.86), crack * 0.55 * (1.0 - grown * 0.7));
        // snow where it is flat, blown into ridges, and on every step of a wall; here and there the ice under it is bare
        float drift = g.b * 0.6 + fine * 0.4, lies = max(smoothstep(0.70, 0.84, up.y + (g.b - 0.5) * 0.3 + (fine - 0.5) * 0.1), smoothstep(15.0, 15.8, vAt.y - 1.6 * flute - (g.b - 0.5) * 3.0) * smoothstep(-0.1, 0.1, up.y)); float lip = smoothstep(0.06, 0.03, abs(vAt.y)) * step(-0.1, up.y) * step(30.0, abs(vAt.z)); lies = max(lies, lip); // the side of a tunnel's roof stands out of the canyon's floor by a finger, and is drawn as floor; not so near the cavern, whose walls go on below
        float swept = smoothstep(0.53, 0.62, big * 0.55 + g.b * 0.45 + 0.04 * (fine - 0.5)) * flatness;
        vec3 snow = mix(vec3(0.30, 0.39, 0.50), vec3(0.52, 0.57, 0.61), smoothstep(0.3, 0.65, drift)) * mix(1.0, 0.66, grown) * mix(vec3(0.66, 0.90, 1.0), vec3(1.0), smoothstep(0.80, 0.97, max(up.y, lip))); // blue where it is steep, or it looks pink beside the ice
        vec3 bare = mix(vec3(0.030, 0.150, 0.215), vec3(0.100, 0.270, 0.330), g.b * 0.8 + 0.4 * fine - 0.1); bare = mix(bare, vec3(0.40, 0.52, 0.57), smoothstep(0.12, 0.02, g.g) * 0.6); bare = mix(bare, vec3(0.10, 0.15, 0.20), grown * 0.75);
        vec3 tone = mix(ice, mix(snow, bare, swept * 0.85), lies);
        // the nest: veins as thick as the nest has grown, round on top, with amber glowing in the middle of some
        float less = max(smoothstep(0.62, 0.40, big * 0.5 + g.b * 0.5), smoothstep(13.0, 16.0, vAt.y)) * flatness; // fewer over the floor, and none on top of the ice, where nobody is
        float thick = grown * (1.0 - less) * mix(0.34, 0.19, flatness) * (0.45 + 1.1 * g.b) * smoothstep(0.02, 0.35, grown), away = g.r, px = fwidth(away) * 0.6, vein = smoothstep(thick + px, thick * 0.72 - px, away) * smoothstep(0.02, 0.07, thick), round_ = vein * sqrt(max(0.0, 1.0 - pow(away / max(thick, 0.01), 2.0))) * smoothstep(0.5, 0.15, px / max(thick, 0.01)); // px: a vein thinner than a point of the picture is fainter, or it would be a row of dots
        float web = (1.0 - less) * smoothstep(0.13, 0.05, g.g) * smoothstep(0.75, 0.25, away) * smoothstep(0.5, 1.0, grown) * (1.0 - vein) * smoothstep(0.3, 0.1, fwidth(g.g));
        float warm = grown < 0.35 ? 0.0 : smoothstep(0.42, 0.56, textureLod(growth, (pt + vAt.y) / 41.0 + 0.3, 3.0).b) * smoothstep(0.35, 0.9, grown), pulse = 0.82 + 0.18 * sin(clockU * 1.3 + vAt.x * 0.35 + vAt.y * 0.5 - vAt.z * 0.2);
        float amber = smoothstep(0.34, 0.06, away / max(thick, 0.01)) * vein * warm * (0.25 + 0.75 * smoothstep(0.35, 0.65, fine)) * pulse;
        tone *= 1.0 - 0.42 * grown * (1.0 - less) * smoothstep(0.9, 0.15, away);                                                   // the ice round a vein is stained
        tone = mix(tone, vec3(0.035, 0.030, 0.036) * (0.7 + 0.9 * fine), max(vein, web * 0.8));
        diffuseColor.rgb *= tone; diffuseColor.rgb *= vColor.rgb;
        vec2 relief = (1.0 - lies) * (STEP(flute) * 0.5 + STEP(fine) * 0.05) + lies * STEP(drift) * 0.07 + STEP(round_) * 0.16 + STEP(web) * 0.02;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal = normalize(mix(bumped(normal, -vViewPosition, relief * (1.0 - smoothstep(30.0, 110.0, length(vViewPosition)))), (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz, lip)); // bent first: bumped() has no answer, and draws black, for a normal that lies in the surface`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        totalEmissiveRadiance += vec3(1.0, 0.36, 0.045) * (amber * 0.95 + 0.05 * warm * (1.0 - vein) * smoothstep(0.7, 0.1, away) * grown) + vec3(0.002, 0.020, 0.028) * flute * flute * (1.0 - grown) * (1.0 - lies);  // and a little light within the glacier's ice`)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${GLINT('40.0', 'mix(0.10, 0.04, lies * (1.0 - swept)) + 0.22 * vein')}`)
      .replace('#include <opaque_fragment>', `${DIM}
      #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'ice skin'; return m;
}

// The nest's trunks (ice-nest.js). `grain` on each corner: metres along it, how far round (0 to 1, 0.5 is where it faces the room), and how much amber shows between its rings
export function resin(clockU) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true });
  if (mode.on) { m.color.set(0x3c3b40); return m; } // Performance mode: plain dark trunks
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { growth: { value: growth() }, clockU }); s.vertexShader = PLACE(s.vertexShader).replace('varying vec3 vAt, vUp;', 'varying vec3 vAt, vUp, vGrain; attribute vec3 grain;').replace('vUp = normal;', 'vUp = normal; vGrain = grain;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vAt, vUp, vGrain; uniform sampler2D growth; uniform float clockU; ${BUMP}`)
      .replace('#include <color_fragment>', `
        vec4 g = texture2D(growth, vec2(vGrain.y * 0.13, vGrain.x / 7.0) + vAt.xz * 0.01); float fade = 1.0 - smoothstep(12.0, 45.0, length(vViewPosition)), ring = mix(0.6, 0.5 + 0.5 * cos(vGrain.x * 16.965), fade);
        // here and there the amber inside shows, in a row of windows between its rings
        float across = abs(vGrain.y - 0.5), sore = smoothstep(0.66 - 0.24 * vGrain.z, 0.74 - 0.24 * vGrain.z, texture2D(growth, vec2(vGrain.x / 21.0 + vAt.x * 0.013, vAt.z * 0.017)).b), at = (fract(vGrain.x * 0.9) - 0.5) / 0.42, size = fract(sin(floor(vGrain.x * 0.9) * 78.2) * 437.5), slit = sore * step(0.25, size) * smoothstep(1.0, 0.35, (at * at + across * across / (0.0034 * sore + 0.0003)) / (0.35 + 0.65 * size)), pulse = 0.8 + 0.2 * sin(clockU * 1.3 - vGrain.x * 0.9);
        diffuseColor.rgb *= mix(vec3(0.020, 0.019, 0.024), vec3(0.085, 0.082, 0.092), ring * (0.6 + 0.8 * g.a)) * vColor.rgb;
        vec2 relief = STEP(ring) * 0.035 + STEP(g.a) * 0.01;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal = bumped(normal, -vViewPosition, relief * fade);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.36, 0.045) * slit * 1.1 * pulse;')
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>${GLINT('28.0', '0.32')}`);
  };
  m.customProgramCacheKey = () => 'ice resin'; return m;
}
