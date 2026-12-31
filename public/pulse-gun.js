import * as THREE from 'three';

// What you hold when you have the Seismic Pulse, for MODELS in guns.js: a grip with a round button on top and a hose that runs back to
// the machine you wear (`pack`). A Meshy model in the machine's style, at the place and size of the plain one it replaced; the model
// is in metres, with +x to the back. agent/design/mocks/seismic-pulse/trigger has the scripts that made it.
// Its button, bars and blade shine by the model's light map. The bars at its sides and the rings on the button are drawn again here, as
// they go dark when you fire and fill up again.
const bar = (side) => new THREE.BoxGeometry(0.067, 0.0062, 0.003).translate(0, 0.0325, side * 0.043);
const ring = (r) => new THREE.TorusGeometry(r, 0.0015, 5, 32).rotateX(Math.PI / 2).translate(0, 0.0718, 0);
export const TRIGGER = { as: 'pulse-trigger-2', src: '/assets/pulse-trigger-2.glb', shine: 1.5, pack: 'pulse-pack', long: 1, grip: [0, -0.05], strips: [], glow: () => [bar(1), bar(-1), ring(0.0073), ring(0.0176)] };
