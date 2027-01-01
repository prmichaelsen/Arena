// The last step of every picture, as the game draws it: into the colours of the screen. Film colours are a few sums more in that
// same step, so there is no extra pass: more contrast between middle and light, richer colours, lights a little warm and shadows a little
// blue. What is dark is not made darker, so nobody gets lost in it. The blur at speed lives here as well.
import * as THREE from 'three';

const SCREEN = 'gl_FragColor = sRGBTransferOETF( gl_FragColor );';
// The step to the screen's colours is done with square roots in place of a power, which looks the same and pays for the rest.
const GRADE = `vec3 r = sqrt(gl_FragColor.rgb), q = sqrt(r), c = clamp(0.585122 * r + 0.783140 * q - 0.368263 * sqrt(q), 0.0, 1.0);
  float l = dot(c, vec3(0.299, 0.587, 0.114)), up = clamp(l * 3.0 - 0.25, 0.0, 1.0); // up: 0 in the dark, 1 from a middle grey on
  c += c * (1.0 - c) * (2.0 * c - 1.0) * (0.42 * up);
  gl_FragColor.rgb = c + 0.1 * (c - l) + mix(vec3(-0.006, 0.004, 0.022), vec3(0.026, 0.009, -0.026), up) * min(1.0, l * 16.0);`;
const READ = 'max( texture2D( tDiffuse, vUv ), 0.0 )'; // below zero: the black blades of the Dash Beam (launcher.js)
// Towards the edges only: the middle, where you aim, stays sharp.
const BLUR = `vec2 off = vUv - 0.5; float much = rush * smoothstep(0.12, 0.5, dot(off, off) * 2.0);
  if (much > 0.002) { vec3 sum = gl_FragColor.rgb; for (int i = 1; i < 5; i++) sum += max(texture2D(tDiffuse, vUv - off * much * (float(i) + grain) * 0.25).rgb, 0.0); gl_FragColor.rgb = sum * 0.2; }`;

// Returns { set({ film, blur }), rush }: rush.value is how far the blur reaches, as a share of the way to the middle.
export function film(output) {
  const m = output.material, plain = m.fragmentShader.replace('texture2D( tDiffuse, vUv )', READ), rush = m.uniforms.rush = { value: 0 };
  return { rush, set({ film: on, blur }) {
    let s = plain;
    if (blur) s = s.replace('varying vec2 vUv;', 'varying vec2 vUv; uniform float rush;').replace(`gl_FragColor = ${READ};`, `gl_FragColor = ${READ}; float grain = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))) - 0.5; ${BLUR}`);
    if (on) s = s.replace(SCREEN, GRADE);
    if (m.fragmentShader !== s) { m.fragmentShader = s; m.needsUpdate = true; }
  } };
}
