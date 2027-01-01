// @scry.entry
// id: code.arena-film-colours~f8af612c
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:graphics", "graphics", "topic:colour-grade", "colour-grade"]
// summary: >
//   The colour grade of ArenaCraft's picture, in the same last step that turns it into the screen's colours: contrast in the light parts, richer colours, warm lights, blue
//   shadows. Also: color grading, LUT, tone mapping, OutputPass, sRGB with square roots, Film colours.
// rationale: >
//   A pass of its own would read and write the whole picture once more.
// applies: >
//   changing the colours of ArenaCraft's picture, adding a step at the end of the picture, updating three.js
// seeded_questions:
//   - "How is ArenaCraft's picture graded?"
//   - "Does the colour grade make dark places darker?"
//   - "arena color grade output pass"
// depends_on: ["design.arena-render-techniques~fcae8086"]
// @scry.entry.end
// The last step of every picture, as the game draws it: into the colours of the screen. Film colours are a few sums more in that
// same step, so there is no extra pass: more contrast between middle and light, richer colours, lights a little warm and shadows a little
// blue. What is dark is not made darker, so nobody gets lost in it.

const SCREEN = 'gl_FragColor = sRGBTransferOETF( gl_FragColor );';
// The step to the screen's colours is done with square roots in place of a power, which looks the same and pays for the rest.
const GRADE = `vec3 r = sqrt(gl_FragColor.rgb), q = sqrt(r), c = clamp(0.585122 * r + 0.783140 * q - 0.368263 * sqrt(q), 0.0, 1.0);
  float l = dot(c, vec3(0.299, 0.587, 0.114)), up = clamp(l * 3.0 - 1.0, 0.0, 1.0); // up: 0 in the dark, 1 in the light
  c += c * (1.0 - c) * (2.0 * c - 1.0) * (0.42 * up);
  gl_FragColor.rgb = c + 0.1 * (c - l) + mix(vec3(-0.006, 0.004, 0.022), vec3(0.026, 0.009, -0.026), up) * min(1.0, l * 16.0);`;
const READ = 'max( texture2D( tDiffuse, vUv ), 0.0 )'; // below zero: the black blades of the Dash Beam (launcher.js)

// Returns set(on), which changes the last step at once.
export function film(output) {
  const m = output.material, plain = m.fragmentShader.replace('texture2D( tDiffuse, vUv )', READ), graded = plain.replace(SCREEN, GRADE);
  return (on) => { m.fragmentShader = on ? graded : plain; m.needsUpdate = true; };
}
