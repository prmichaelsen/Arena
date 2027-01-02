// @scry.entry
// id: code.arena-creature-gait~fa52cc0f
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "animation", "walk-cycle", "inverse-kinematics"]
// summary: >
//   How the creature's parts move in ArenaCraft: a walk whose feet stand still on the ground while they carry the body, worked out once for each model by bending the
//   legs until the foot is where it should be, and the sway of tail, head and scythes. Also: creature-gait.js, gait, pose, walk cycle, inverse kinematics, Newton,
//   stride, feet slide, dead pose, leg1_hip_L part names.
// rationale: >
//   The model has no animation in it, only parts with joints.
// applies: >
//   changing how a creature walks, adding a swing of the scythes or a leap, bringing in a model with other legs
// seeded_questions:
//   - "How does the creature walk without bones or clips?"
//   - "Why do the creature's feet not slide?"
//   - "creature gait inverse kinematics stride"
// @scry.entry.end
// How a creature's parts move: numbers only, no picture, so that it can be tested without a browser (creature-look.js draws them).
// A model is a list of stiff parts that hang on each other: { name, up: the part it hangs on or -1, p, q } at rest, facing +z, with its feet at y 0.
// Names say what a part is: leg1_hip_L > leg1_thigh_L > leg1_blade_L, arm_upper_L, tail_3, head, mandible_mid. X bends a joint, Y twists it, Z swings it.
import * as THREE from 'three';

export const STRIDE = 1.1, GROUNDED = 0.6, LIFT = 0.42, PHASES = 24; // for the crab's size: metres a foot goes back while it stands, the share of a cycle it stands, how high it is lifted, steps of a cycle worked out beforehand
export const CYCLE = STRIDE / GROUNDED; // metres walked in a whole cycle
const RAISED = { arm_upper: -1.1, arm_blade: -0.5, head: -0.25, neck: -0.2, tail: -0.08 }; // how far each part bends back for a strike, in radians; a larva without scythes still rears its head
const DOWN = 0.62; // how far a dead one's body sinks between its legs
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), ONE = new THREE.Vector3(1, 1, 1);

// Where a foot is at a phase of 0 to 1, from where it stands at rest: [up, ahead].
export function footAt(phase) {
  const t = phase - Math.floor(phase); if (t < GROUNDED) return [0, STRIDE * (0.5 - t / GROUNDED)];
  const k = (t - GROUNDED) / (1 - GROUNDED); return [LIFT * Math.sin(Math.PI * k), STRIDE * (k * k * (3 - 2 * k) - 0.5)];
}

// tips: where each leg ends, in the axes of its last part: { 'leg1_L': [x, y, z] }
export function gait(parts, tips) {
  const n = parts.length, rest = parts.map((a) => ({ p: new THREE.Vector3(...a.p), q: new THREE.Quaternion(...a.q) })), world = parts.map(() => new THREE.Matrix4()), m = new THREE.Matrix4();
  parts.forEach((a, i) => { world[i].compose(rest[i].p, rest[i].q, ONE); if (a.up >= 0) world[i].premultiply(world[a.up]); });
  const legs = Object.entries(tips).map(([id, tip]) => {
    const [k, side] = id.split('_'), chain = parts.map((_, i) => i).filter((i) => parts[i].name.startsWith(`${k}_`) && parts[i].name.endsWith(`_${side}`)); // from the hip down
    const end = new THREE.Vector3(...tip), base = world[parts[chain[0]].up], foot = end.clone().applyMatrix4(world[chain.at(-1)]);
    const back = new THREE.Quaternion().setFromRotationMatrix(base).invert();
    // the joints' turns for three numbers: the hip swung about the upright, the thigh bent and the blade bent
    const turns = ([swing, a, b]) => [q0.setFromAxisAngle(Y, swing).premultiply(back).multiply(q1.copy(back).invert()).multiply(rest[chain[0]].q).clone(), rest[chain[1]].q.clone().multiply(q1.setFromAxisAngle(X, a)), rest[chain[2]].q.clone().multiply(q1.setFromAxisAngle(X, b))];
    const reach = (v) => { const r = turns(v); m.copy(base); const s = new THREE.Matrix4(); chain.forEach((c, i) => m.multiply(s.compose(rest[c].p, r[i], ONE))); return end.clone().applyMatrix4(m); };
    // bends the leg until its foot is at `to`: Newton's method, from where the last one ended
    let last = [0, 0, 0];
    const solve = (to, from = last) => {
      let v = [...from];
      for (let i = 0; i < 14; i++) {
        const at = reach(v), miss = to.clone().sub(at); if (miss.length() < 1e-3) break;
        const J = [0, 1, 2].map((a) => reach(v.map((x, j) => x + (j === a ? 1e-4 : 0))).sub(at).multiplyScalar(1e4)), M = new THREE.Matrix3().set(J[0].x, J[1].x, J[2].x, J[0].y, J[1].y, J[2].y, J[0].z, J[1].z, J[2].z);
        if (Math.abs(M.determinant()) < 1e-6) break;
        const d = miss.applyMatrix3(M.invert()), most = Math.max(1, d.length() / 0.35); v = v.map((x, j) => x + d.getComponent(j) / most);
      }
      last = v; return v;
    };
    const late = (k === 'leg1') === (side === 'L') ? 0 : 0.5; // two legs across from each other step together
    const walk = Array.from({ length: PHASES }, (_, i) => { const [up, ahead] = footAt(i / PHASES + late); return turns(solve(foot.clone().add(new THREE.Vector3(0, up, ahead)))); });
    last = [0, 0, 0]; const fallen = turns(solve(new THREE.Vector3(foot.x * 1.15, DOWN, foot.z + Math.sign(foot.z - base.elements[14]) * 0.1)));
    return { chain, walk, fallen, foot, reach };
  });
  // what the other parts do: a list of [part, kind, number, side]
  const moves = parts.flatMap((a, i) => { const k = +(a.name.match(/\d+/)?.[0] ?? 0), s = a.name.endsWith('_R') ? 1 : -1, kind = ['tail', 'stinger', 'carapace_6', 'head', 'neck', 'mandible', 'arm_upper', 'arm_blade'].find((x) => a.name.startsWith(x)); return kind ? [[i, kind, k, s]] : []; });
  const e = new THREE.Euler(), w = Math.sin;
  function swing(kind, k, s, t, go, turn) { // t: seconds; go: 0 standing to 1 walking; turn: how hard it is turning, -1 to 1
    if (kind === 'tail') return [0.03 * w(t * 1.3 - k * 0.3), 0, (0.03 + 0.02 * go) * w(t * (0.9 + 2 * go) - k * 0.35) + turn * 0.05];
    if (kind === 'stinger') return [0.3 * w(t * 1.3 - 4), 0, 0];
    if (kind === 'carapace_6') return [0.03 * w(t * 1.3), 0, turn * 0.06];
    if (kind === 'neck') return [0.03 * w(t * 1.1), 0, 0];
    if (kind === 'head') return [0.07 * w(t * 0.8), 0.08 * w(t * 0.5) * (1 - go), 0.1 * w(t * 0.6) * (1 - go) - turn * 0.25];
    if (kind === 'mandible') return [0.16 + 0.16 * w(t * 4 + k), 0, 0];
    if (kind === 'arm_upper') return [0.1 * w(t * 1.1 + s) + 0.12 * go * w(t * 5 + s * 1.57), 0, 0];
    return [0.14 * w(t * 1.1 + s + 0.8), 0, 0]; // arm_blade
  }

  const at = parts.map((_, i) => rest[i].q.clone()), local = new THREE.Matrix4(), from = new THREE.Quaternion();
  // Writes the parts' places for one creature into `out` from `offset` on, twelve numbers each: the first three rows of the matrix. root: where it stands. hidden: parts that are not drawn.
  // dead: 0 alive to 1 down on the ground. up: 0 to 1, how far its scythes are raised for a strike.
  function pose(out, offset, root, { phase = 0, go = 0, t = 0, turn = 0, dead = 0, up = 0, hidden } = {}) {
    for (let i = 0; i < n; i++) at[i].copy(rest[i].q);
    const f = (phase - Math.floor(phase)) * PHASES, i0 = Math.floor(f) % PHASES, i1 = (i0 + 1) % PHASES;
    for (const leg of legs) leg.chain.forEach((c, j) => { if (go > 0) at[c].slerp(from.copy(leg.walk[i0][j]).slerp(leg.walk[i1][j], f - Math.floor(f)), go); if (dead > 0) at[c].slerp(leg.fallen[j], dead); });
    for (const [i, kind, k, s] of moves) { const v = swing(kind, k, s, t, go, turn), live = 1 - dead; e.set(v[0] * live + (kind === 'tail' ? -0.1 * dead : kind === 'arm_upper' ? 0.5 * dead : 0), v[1] * live, v[2] * live); if (up > 0) e.x += (RAISED[kind] ?? 0) * up * live; at[i].multiply(from.setFromEuler(e)); }
    for (let i = 0; i < n; i++) {
      const up = parts[i].up; local.compose(rest[i].p, at[i], ONE); if (up < 0) { if (dead) local.elements[13] -= DOWN * dead; world[i].multiplyMatrices(root, local); } else world[i].multiplyMatrices(world[up], local);
      const a = world[i].elements, o = offset + i * 12; if (hidden?.[i]) { out.fill(0, o, o + 12); continue; }
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) out[o + r * 4 + c] = a[c * 4 + r];
    }
  }
  return { pose, legs, parts: n };
}
// Which parts a stage is drawn without: those whose names start with one of these, and all that hangs on them.
export function without(parts, names = []) { const off = []; parts.forEach((a, i) => { off[i] = names.some((x) => a.name.startsWith(x)) || (a.up >= 0 && off[a.up]); }); return off; }
