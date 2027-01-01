// @scry.entry
// id: code.arena-point-fill~e004f2f3
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:territories", "territories", "topic:advance", "advance", "topic:objective-marks", "objective-marks"]
// summary: >
//   While a team takes a capture point in ArenaCraft (Territories, Advance), the point's ring fills round and its beam into the sky fills from the ground up, in that team's colour. follow() says how full it is, fillable() draws it. Also: capture progress, loading bar, loading spiral, sky pillar, taker, take, point-fill.js.
// applies: >
//   changing how the capture of a point looks, using the filling ring for something else
// seeded_questions:
//   - "How does a capture point show how far it is taken?"
//   - "arena capture progress ring pillar loading bar"
// @scry.entry.end
// How far a circle is taken, shown on its ring and beam (ring.js) like a loading bar in the colour of the team that is taking it.
// The server says it in the circle's mark: `take`, per cent, and `taker`, the team. The rest of the ring keeps the colour it has.
import * as THREE from 'three';

const EASE = 0.06, FADE = 0.7; // seconds: how far behind the server it runs, so that it moves without steps; how long the extra light goes on once taken
// One circle's state from frame to frame: { taker, done: 0 to 1, glow: 0 to 1 }.
export const start = () => ({ taker: null, done: 0, glow: 0, team: undefined });
export function follow(s, { team, take = 0, taker }, dt) {
  const busy = take > 0 && taker >= 0;
  if (busy) {
    if (s.taker !== taker) { s.done = s.team === undefined ? take / 100 : 0; s.taker = taker; } // someone else begins at nothing
    s.glow = 1;
    s.done += (take / 100 - s.done) * (1 - Math.exp(-dt / EASE));
  } else if (s.taker !== null && team === s.taker) { // taken: all of it, and the extra light fades
    s.done = 1; s.glow -= dt / FADE; if (s.glow <= 0) Object.assign(s, start());
  } else if (s.taker !== null) { // given up, and drained
    s.done *= Math.exp(-dt / EASE); if (s.done < 0.004) Object.assign(s, start());
  }
  s.team = team; return s;
}

// Makes a MeshBasicMaterial draw everything up to `done` in another colour, with a bright edge where it ends. Its geometry says how far
// along each corner is, in an attribute `along`, 0 to 1. `strong`: the opacity of the filled part; `lift`: how much of a picture's
// fading it does without; `edge`: how wide the bright edge is, as a share of the whole. `from`: nothing is drawn below it.
export function fillable(material, { strong, lift = 0, edge = 0.012 }) {
  const u = { fillDone: { value: 0 }, fillGlow: { value: 0 }, fillHue: { value: new THREE.Color() }, fillFrom: { value: 0 }, fillStrong: { value: strong }, fillLift: { value: lift }, fillEdge: { value: edge } };
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nattribute float along; varying float vAlong;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAlong = along;');
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nuniform float fillDone, fillGlow, fillFrom, fillStrong, fillLift, fillEdge; uniform vec3 fillHue; varying float vAlong;')
      .replace('#include <map_fragment>', `#include <map_fragment>
        if ( vAlong < fillFrom ) discard;
        if ( fillGlow > 0.0 ) {
          float on = step( vAlong, fillDone ), rim = max( 0.0, 1.0 - abs( vAlong - fillDone ) / fillEdge ) * step( fillDone, 0.999 );
          vec3 fade = vec3( 1.0 );
          #ifdef USE_MAP
            fade = sampledDiffuseColor.rgb;
          #endif
          vec3 hue = fillHue * max( fade, vec3( fillLift * fillGlow ) );
          diffuseColor.rgb = mix( mix( diffuseColor.rgb, hue, on ), vec3( 1.0 ), rim * 0.8 );
          diffuseColor.a = mix( diffuseColor.a, max( diffuseColor.a, fillStrong ), max( on, rim ) * fillGlow );
        }`);
  };
  material.customProgramCacheKey = () => 'point-fill';
  return u;
}
// Shows a state of follow() on one of them.
export function show(u, s, hue) { u.fillDone.value = s.done; u.fillGlow.value = s.taker === null ? 0 : s.glow; u.fillHue.value.set(hue ?? 0); }
