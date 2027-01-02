// @scry.entry
// id: code.arena-cavern-haze~ce371d66
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "ice-level", "cavern", "topic:fog", "fog", "topic:rendering", "rendering", "shader"]
// summary: >
//   The faint icy blue fog in the cavern of ArenaCraft's ice level, and the icy blue its pit fades into. It is a few sums in the step where every lit surface
//   gets its fog: how many metres of the line of sight lie inside an egg that fits in the cavern, and how deep the surface is. So it ends with the cavern and
//   has no edge. Also: cavern-haze.js, haze in a level's `land`, local fog, fog volume, ellipsoid, pit colour, icy blue pit, black pit, mist, fog_fragment.
// rationale: >
//   three.js has one fog for a whole scene, and the canyons, the labyrinth and the bases are to stay clear.
// applies: >
//   making the cavern's fog thicker or thinner, changing the colour of the pit, giving another place on a level a fog of its own
// seeded_questions:
//   - "How does ArenaCraft draw fog in one room only?"
//   - "Where is the colour of the ice level's pit set?"
//   - "local fog volume three.js fog chunk"
// @scry.entry.end
// A level asks for it in its `land`: haze: [{ at, size, colour, much, deep: [from, to] }] (ice-cavern.js), one a level.
//   at, size: the egg's middle and half its length each way. much: how much of a surface is fog a metre of it. deep: between these heights everything fades
//   into the colour, quickly at first; that holds for the whole level, so nothing else may lie as low.
// Only surfaces with light on them have it: shots, flames and glowing marks are as bright as anywhere. People have none of the fog, only what is behind them
// does, so nobody is harder to see in it (soldier.js).
import * as THREE from 'three';
import './fog.js'; // it writes the step this one is added to

const now = new Float32Array(12), C = THREE.ShaderChunk, MARK = '// the haze of one room'; // the egg's middle and `much`; one over its size and where the deep begins; the colour and where the deep ends
const cut = (s) => s.split(MARK)[0]; // the game loads its files again when they change, and three.js stays
C.fog_pars_fragment = `${cut(C.fog_pars_fragment)}${MARK}
#ifdef USE_FOG
  uniform vec4 roomHaze[3];
#endif`;
C.fog_fragment = `${cut(C.fog_fragment)}${MARK}
#ifdef USE_FOG
  if (roomHaze[0].w < 0.0) { // Performance mode: no fog in the room, and the pit still fades, as it is deadly
    float up = 1.0 - clamp(((cameraPosition + vFogAt * mat3(viewMatrix)).y - roomHaze[1].w) / (roomHaze[2].w - roomHaze[1].w), 0.0, 1.0);
    gl_FragColor.rgb = mix(roomHaze[2].rgb, gl_FragColor.rgb, up * up);
  }
  if (roomHaze[0].w > 0.0) {
    vec3 way = vFogAt * mat3(viewMatrix), from = (cameraPosition - roomHaze[0].xyz) * roomHaze[1].xyz, to = way * roomHaze[1].xyz; // the egg is a ball of 1 here
    float a = dot(to, to), b = dot(from, to), q = b * b - a * (dot(from, from) - 1.0), run = 0.0;
    if (q > 0.0) { q = sqrt(q); run = max(0.0, min(a, q - b) - max(0.0, -q - b)) / a * length(way); }
    vec3 at = cameraPosition + way; float deep = clamp((at.y - roomHaze[1].w) / (roomHaze[2].w - roomHaze[1].w), 0.0, 1.0), up = (1.0 - deep) * (1.0 - deep);
    vec3 blue = roomHaze[2].rgb * (1.0 - 0.3 * deep * (0.5 + 0.5 * sin(at.x * 0.19 + 1.7 * sin(at.z * 0.13)) * sin(at.z * 0.23 + 1.3 * sin(at.x * 0.11)))); // banks of it lie in the pit
    gl_FragColor.rgb = mix(blue, gl_FragColor.rgb, up * exp(-roomHaze[0].w * run));
  }
#endif`;
// Everybody reads the same twelve numbers: three.js copies a material's numbers for it, but not a list like this one
for (const uniforms of [THREE.UniformsLib.fog, ...['lambert', 'phong', 'standard', 'physical', 'toon'].map((k) => THREE.ShaderLib[k].uniforms)]) uniforms.roomHaze = { value: now };
const people = new Float32Array(12); // the same with next to no fog: they fade into the pit when they fall, and into nothing else
export const clear = (shader) => { shader.uniforms.roomHaze = { value: people }; };

// puts a level's haze in the picture, or takes it out when the level has none. light: Performance mode, in which only the pit has it
export function haze([h] = [], light = false) {
  now.fill(0); people.fill(0); if (!h) return now; const { r, g, b } = new THREE.Color(h.colour);
  now.set([...h.at, h.much, ...h.size.map((v) => 1 / v), h.deep[0], r, g, b, h.deep[1]]); people.set(now); people[3] = 1e-9; if (light) now[3] = people[3] = -1; return now;
}
