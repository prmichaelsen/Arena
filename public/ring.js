// @scry.entry
// id: code.arena-ring-of-light~cebe6522
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:objective-marks", "objective-marks", "topic:match-modes", "match-modes"]
// summary: >
//   The circle of light on the ground of ArenaCraft's match modes: a line, a low wall and a beam into the sky, laid out so that it follows the floor. The beam can be walked through and is seen from inside too, fainter. It shines in its colour and covers the ground behind it as much, so that a circle held by Cyan is cyan on sand too. Used for capture points, bomb sites, the hill and a flag's home. Also: ring.js, ring(), outline(), sky pillar, light beam, capture circle, beam disappears from inside, INSIDE, held zone looks yellow or white, covering, DENSE, GLOW, CustomBlending.
// applies: >
//   changing how a capture point, the hill or a flag's ring looks, seeing a mark of light take on the colour of the ground
// seeded_questions:
//   - "Where is the ring round a capture point drawn?"
//   - "arena sky pillar beam capture point code"
//   - "Why did a zone held by Cyan look yellow?"
//   - "Is the beam over a capture point seen from inside it?"
// @scry.entry.end
import * as THREE from 'three';
import * as S from './shared.js';
import { TEAMS } from './modes.js';
import { EDGE, fillable, follow, show, start } from './point-fill.js';
import { beaconOver } from './level-beam.js';

const TALL = 60, INSIDE = 0.7; // metres: the beam, unless the level has one of its own there; how strong it is for whoever stands in the circle
export const FREE = 0xf4f7ff; // the colour of what nobody holds
// The edge of a circle on the ground: points round it, each at the height of the floor there.
export function outline(p, r, n = Math.max(72, Math.round(r * 12))) {
  const land = (x, z) => (S.ground?.over(x, z) ? S.ground.height(x, z) : null), onLand = land(p[0], p[2]) !== null && p[1] - land(p[0], p[2]) < 1.2;
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = i / n * 2 * Math.PI, x = p[0] + Math.sin(a) * r, z = p[2] + Math.cos(a) * r, h = land(x, z), up = Math.max(p[1] + 2.5, h === null ? -Infinity : h + 1.5), y = up - S.rayWorld([x, up, z], [0, -1, 0]);
    if (onLand && h !== null && y - h > 1.2 && Math.abs(h - p[1]) < 5) return [x, h, z]; // through a rock or a tree, not up over it
    return [x, Math.abs(y - p[1]) < (S.ground ? 3.9 : 2.4) ? y : p[1], z]; // over an edge or up a wall: level with the middle
  });
}
// a strip between two edges: pairs of points, the first of each at the bright end of the picture
function band(pairs) {
  const g = new THREE.BufferGeometry(), index = [];
  for (let i = 0; i + 1 < pairs.length; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pairs.flat(2), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pairs.flatMap(() => [0, 0, 0, 1]), 2)); g.setIndex(index);
  g.setAttribute('along', new THREE.Float32BufferAttribute(pairs.flatMap((_, i) => [1 - i / (pairs.length - 1), 1 - i / (pairs.length - 1)]), 1)); // how far round, clockwise from above
  return g;
}

// The circle is light, but light alone takes on the colour of the ground: cyan on sand came out yellow. So it also covers what is behind it,
// as much as it shines: dimmed it is fainter, not black. DENSE: how much more than that. GLOW: how much brighter the line is than its colour, so that it glows in it (the bloom in game.js). Nor does the haze of an open level colour it from
// afar; in thick fog it fades away, as shots do (fog.js).
export const DENSE = 1.4, GLOW = 1.3;
const own = { blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }; // what shines is added, and its alpha says how much is covered
const cover = (glow) => `#ifdef USE_FOG
    if ( fogFar < ${S.THICK}.0 ) gl_FragColor.a *= 1.0 - smoothstep( fogNear, fogFar, length( vFogAt ) );
  #endif
  { const float glow = ${glow.toFixed(2)}; vec3 shine = gl_FragColor.rgb * gl_FragColor.a; gl_FragColor = vec4( shine * glow, min( 1.0, max( shine.r, max( shine.g, shine.b ) ) * ${DENSE.toFixed(2)} ) ); }`;
function covering(material, glow = 1) {
  const before = material.onBeforeCompile, key = material.customProgramCacheKey();
  material.onBeforeCompile = (shader, r) => { before.call(material, shader, r); shader.fragmentShader = shader.fragmentShader.replace('#include <fog_fragment>', cover(glow)); };
  material.customProgramCacheKey = () => `${key} covers ${glow}`;
}

// A line on the ground, a low wall of light on it, and a beam that can be seen from afar. The line and the wall follow the ground,
// so they are laid out anew for every place.
export function ring() {
  const g = new THREE.Group(), mat = (o, extra) => new THREE.MeshBasicMaterial({ color: FREE, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, ...own, ...extra });
  const fade = document.createElement('canvas'); fade.width = 1; fade.height = 64; const c = fade.getContext('2d'), k = c.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, '#000'); k.addColorStop(1, '#fff'); c.fillStyle = k; c.fillRect(0, 0, 1, 64);
  const map = new THREE.CanvasTexture(fade), wall = new THREE.Mesh(new THREE.BufferGeometry(), mat(0.6, { map })), line = new THREE.Mesh(new THREE.BufferGeometry(), mat(1)), beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), mat(0.22, { map }));
  // while a team takes the circle (point-fill.js)
  const parts = [fillable(wall.material, { strong: 0.75, lift: 0.12 }), fillable(line.material, { strong: 1 }), fillable(beam.material, { strong: 0.36, lift: 0.5, edge: EDGE, round: [0, 0] })], state = start();
  covering(wall.material); covering(beam.material); covering(line.material, GLOW);
  let laid = '', then = 0, over = null; // over: the level's own beam above this circle (level-beam.js)
  g.add(wall, beam, line);
  g.userData = { mats: [wall.material, beam.material, line.material], wall, beam, lay(p, r) {
    if (laid === `${p} ${r}` && (!over || over.there())) return; laid = `${p} ${r}`;
    const at = outline(p, r); wall.geometry.dispose(); line.geometry.dispose();
    wall.geometry = band(at.map(([x, y, z]) => [[x, y, z], [x, y + 2, z]])); line.geometry = band(at.map(([x, y, z]) => [r - 0.12, r + 0.12].map((q) => [p[0] + (x - p[0]) * q / r, y + 0.05, p[2] + (z - p[2]) * q / r])));
    over?.free(); over = beaconOver(g.parent, p);
    const tall = over ? over.top - p[1] : TALL, w = Math.min(0.7, r * 0.1); beam.scale.set(w, tall, w); beam.position.set(p[0], p[1] + tall / 2, p[2]);
  },
  free() { over?.free(); over = null; },
  now: () => state, // how full it is drawn
  // how strong the beam is. near: I am in the circle. It stays, also for whoever stands in the beam, but fainter, so that it does not hide the fight
  shine(near, opacity = 0.22, strong = 0.36) { const k = near ? INSIDE : 1; beam.material.opacity = opacity * k; parts[2].fillStrong.value = strong * k; },
  // m: the circle's mark
  take(m, now, near, hue) {
    follow(state, m, Math.min(0.1, (now - then) / 1000)); then = now; const by = TEAMS[state.taker]?.colour; for (const u of parts) show(u, state, by); if (m.team !== undefined) over?.paint(hue, state, by, hue === FREE ? 0.5 : 1); // white glares
    g.userData.shine(near); parts[0].fillStrong.value = near ? 0.3 : 0.75;
  } };
  return g;
}
