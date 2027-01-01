// @scry.entry
// id: code.arena-soft-shadow-edges~dd377923
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:graphics", "graphics", "topic:shadows", "shadows"]
// summary: >
//   Soft edges on the shadows of ArenaCraft's levels: the shadow picture is blurred once, when the level is drawn, and then looked up with one read. Also: VSM, variance
//   shadow map, PCF, penumbra, Soft shadow edges, shade.js.
// rationale: >
//   Softening while drawing takes several reads for every pixel.
// applies: >
//   changing how soft a shadow is, looking for light leaking through a wall
// seeded_questions:
//   - "How are ArenaCraft's shadows softened?"
//   - "arena VSM shadow radius"
// depends_on: ["design.arena-render-techniques~fcae8086", "code.arena-level-shadows~858a4ef6"]
// @scry.entry.end
// Soft edges on the shadows a level throws (shade.js): the picture of the shadows is blurred once, when it is drawn, so that looking
// it up costs the same one read as a hard edge.
import * as THREE from 'three';

// three.js's way of looking such a picture up, with what a light as far off as the sun does not need left out. Outside the picture everything is lit.
const CHUNK = 'shadowmap_pars_fragment', FROM = '#elif defined( SHADOWMAP_TYPE_VSM )', all = THREE.ShaderChunk[CHUNK], a = all.indexOf(FROM), b = all.indexOf('\n\t#else', a);
if (a > 0 && b > a) THREE.ShaderChunk[CHUNK] = `${all.slice(0, a)}${FROM}
  float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
    vec2 seen = texture2D( shadowMap, shadowCoord.xy ).rg; float gap = min( shadowCoord.z + shadowBias, 1.0 ) - seen.x, spread = seen.y * seen.y + 0.0000001; // how far off what the sun sees there is, and how much that differs round about
    return gap <= 0.0 ? 1.0 : mix( 1.0, clamp( spread / ( spread + gap * gap ) * 1.5385 - 0.4615, 0.0, 1.0 ), shadowIntensity );
  }
  ${all.slice(b)}`;
const WIDE = 0.45; // metres from the edge of a shadow until it is full

export function soften(renderer, sun, on) {
  const { shadow } = sun, c = shadow.camera; if (!sun.castShadow) return;
  renderer.shadowMap.type = on ? THREE.VSMShadowMap : THREE.PCFShadowMap;
  const metre = shadow.mapSize.x / Math.max(c.right - c.left, c.top - c.bottom); // in pixels of the shadow picture
  shadow.blurSamples = 12; shadow.radius = on ? Math.max(1.5, WIDE * metre) : 1; shadow.bias = on ? -0.0012 : -0.0004; shadow.normalBias = on ? 0.06 : 0.03;
  renderer.shadowMap.needsUpdate = true;
}
