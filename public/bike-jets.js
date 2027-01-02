// @scry.entry
// id: code.arena-bike-jets~58ff2f75
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "hover-bike", "topic:graphics", "graphics", "jet", "plasma"]
// summary: >
//   The two jets of plasma out of the back of ArenaCraft's hover bike, in the look of the jetpack's (plume.js): short and faint while it stands or glides, longer
//   the faster it is driven, and about 3 m long and much brighter while it boosts. Also: bike-jets.js, bikeJets(), turbine, engine, exhaust, thruster, flame, boost
//   seen from outside, NOZZLES, IDLE, DRIVE, light on the ground behind a bike.
// rationale: >
//   Others can see whether a bike boosts, and all bikes together have one shape and one material.
// applies: >
//   changing how the hover bike's engines look, showing boost on a vehicle, adding a jet to another vehicle
// seeded_questions:
//   - "How do the hover bike's jets show that it boosts?"
//   - "Which way do the bike's jets point, and how long are they?"
//   - "hover bike turbine jet effect"
// depends_on: ["design.arena-canyon-vehicles~9562b371"]
// @scry.entry.end
// The jets out of the hover bike's two nozzles. They point straight back, as its engines do, so that they show which way it is pushed.
import * as THREE from 'three';
import { NOZZLES } from './bike-body.js';
import { pool, streams } from './plume.js';

export const IDLE = 0.14, DRIVE = 0.5; // how strong, where 1 is its boost: with somebody on it who gives no thrust, and at its top speed without boost
const BIG = 1.7; // times the size of the jetpack's: its nozzles are that much wider
const GLOW = 1.1; // times the jetpack's, for the glow at each mouth: any larger and the two run together and hide the streams
const RISE = 0.13, FALL = 0.16; // s, as for the jetpack
const GLIDE = 6; // m/s lost in a second: whoever loses more gives no thrust
const STEPS_FEW = 5; // on a phone the shader looks at fewer places along each line of sight

// How strong its jets should be. speed in m/s, gain: how much faster it gets in a second, top: its top speed without boost
export function thrust({ driver, boosting, speed, gain, top }) {
  if (!driver) return 0; if (boosting) return 1;
  return gain < -GLIDE && speed <= top * 1.02 ? IDLE : IDLE + (DRIVE - IDLE) * Math.min(1, speed / top);
}

// Puts them on a bike: the jets on `frame`, which bobs and leans, and their light on `g`, which lies along the ground.
export function bikeJets(g, frame) {
  const [[, y, z]] = NOZZLES, jet = streams(Math.abs(NOZZLES[0][0]) / BIG, GLOW), light = pool(); let k = 0, was = null, gain = 0;
  jet.mesh.position.set(0, y, z); jet.mesh.rotation.x = -Math.PI / 2; jet.mesh.scale.setScalar(BIG); frame.add(jet.mesh);
  light.mesh.position.set(0, 0.05, z + 1.3); light.mesh.scale.set(2.6, 1, 3.4); g.add(light.mesh);
  return {
    jet: jet.mesh, light: light.mesh, get k() { return k; },
    // gap: how far it is above the ground; t in seconds; few: as little as will do
    frame({ driver, boosting, speed, top, gap }, dt, t, few = false) {
      if (dt > 0) { gain += ((speed - (was ?? speed)) / dt - gain) * (1 - Math.exp(-dt / 0.15)); was = speed; } // what the server says comes in steps
      const to = thrust({ driver, boosting, speed, gain, top }); k += (to - k) * (1 - Math.exp(-dt / (to > k ? RISE : FALL))); if (!to && k < 0.02) k = 0;
      jet.show(k, t, few ? STEPS_FEW : undefined); light.show(few ? 0 : 0.6 * k * Math.max(0, 1 - gap / 3) ** 2 * (0.9 + 0.1 * Math.sin(t * 40)));
    },
  };
}
