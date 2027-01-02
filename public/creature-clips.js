// @scry.entry
// id: code.arena-creature-clips~68ff777d
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "animation", "skinning", "glb"]
// summary: >
//   Plays the moves of an ArenaCraft creature whose model has a skin over bones: reads the moves out of the model's file, mixes several of them into one pose, for the
//   whole body or for some bones only, lays one over another, and writes the bones' places for the shader of creature-look.js. Also: creature-clips.js, readClips,
//   clipBody, mix, lay, mask, extras.moves, pack_game.py, creature-crab-2.glb, 16 bit quaternions, animation blending, AnimationMixer not used.
// rationale: >
//   three.js plays moves on one object for each creature. Here all creatures are drawn in one call, so their bones are worked out as plain numbers.
// applies: >
//   bringing in another creature's model with bones, mixing two moves, reading a creature's model file, a foot or a blade that is not where its move has it
// seeded_questions:
//   - "How are a creature's moves stored in its model file in ArenaCraft?"
//   - "How do I mix two moves of a creature?"
//   - "creature skinning clips glb extras moves"
// @scry.entry.end
// The moves of a model with bones: numbers only, no picture, so that they can be tested without a browser. The file has them in extras.moves:
//   { name, time: s, steps, loop, ahead: m/s and turn: degrees a second to its left that the move is made for, move: the root bone's way from its place at rest,
//     turns: which accessor has the bones' turns, as quaternions of 16 bits, step by step and in each step bone by bone }
// A bone's turn is against the bone it hangs on, and at rest none is turned. The model looks along +z, with its feet at y 0 and its left at +x.
const S16 = 32767;

export async function readClips(gltf) {
  const skin = gltf.scene.getObjectByProperty('isSkinnedMesh', true).skeleton.bones, bones = skin.map((b) => ({ name: b.name, up: skin.indexOf(b.parent), p: b.position.toArray() }));
  const moves = {}; for (const m of gltf.parser.json.extras.moves) moves[m.name] = { ...m, move: Float32Array.from(m.move.flat()), turns: (await gltf.parser.getDependency('accessor', m.turns)).array };
  return { bones, moves };
}

// One set of these is enough for all creatures with the same model: start(), then mix() and lay() as often as needed, then write(), for one after the other.
export function clipBody({ bones, moves }) {
  const n = bones.length, now = new Float32Array(n * 4 + 3), one = new Float32Array(n * 4 + 3), R = new Float32Array(n * 9), X = new Float32Array(n * 3), Q = new Float32Array(n * 4), at = new Float32Array(n * 3), all = bones.map(() => true);
  bones.forEach((b, i) => { for (let a = 0; a < 3; a++) at[i * 3 + a] = b.p[a] + (b.up < 0 ? 0 : at[b.up * 3 + a]); });
  // the move at t seconds, into `one`
  function sample(name, t) {
    const m = moves[name], last = m.steps - 1, f = (m.loop ? t / m.time - Math.floor(t / m.time) : Math.max(0, Math.min(1, t / m.time))) * last, i = Math.min(last - 1, Math.floor(f)), k = f - i, a = i * n * 4, b = a + n * 4;
    for (let j = 0; j < n * 4; j++) one[j] = (m.turns[a + j] + (m.turns[b + j] - m.turns[a + j]) * k) / S16;
    for (let j = 0; j < 3; j++) one[n * 4 + j] = m.move[i * 3 + j] + (m.move[i * 3 + 3 + j] - m.move[i * 3 + j]) * k;
  }
  const body = {
    parts: n, moves, names: bones.map((b) => b.name),
    // which bones have a name that starts with one of these; the root's way goes with the root
    only: (...starts) => bones.map((b) => starts.some((s) => b.name.startsWith(s))),
    start() { now.fill(0); for (let i = 0; i < n; i++) now[i * 4 + 3] = 1; },
    // brings the pose nearer to that move: w 0 not at all, 1 all the way
    mix(name, t, w, mask = all) {
      if (w <= 0.001) return; w = Math.min(1, w); sample(name, t);
      for (let i = 0; i < n; i++) {
        if (!mask[i]) continue; const o = i * 4, s = now[o] * one[o] + now[o + 1] * one[o + 1] + now[o + 2] * one[o + 2] + now[o + 3] * one[o + 3] < 0 ? -w : w; let l = 0;
        for (let a = 0; a < 4; a++) { const v = now[o + a] * (1 - w) + one[o + a] * s; now[o + a] = v; l += v * v; }
        l = 1 / Math.sqrt(l); for (let a = 0; a < 4; a++) now[o + a] *= l;
      }
      if (mask[0]) for (let a = n * 4; a < n * 4 + 3; a++) now[a] += (one[a] - now[a]) * w;
    },
    // lays a move that starts and ends at rest over the pose: each bone turns by as much as there, from where it is
    lay(name, t, w, mask = all) {
      if (w <= 0.001) return; sample(name, t);
      for (let i = 0; i < n; i++) {
        if (!mask[i]) continue; const o = i * 4, s = one[o + 3] < 0 ? -1 : 1; let bx = one[o] * s * w, by = one[o + 1] * s * w, bz = one[o + 2] * s * w, bw = 1 - w + one[o + 3] * s * w; const l = 1 / Math.hypot(bx, by, bz, bw); bx *= l; by *= l; bz *= l; bw *= l;
        const ax = now[o], ay = now[o + 1], az = now[o + 2], aw = now[o + 3]; now[o] = aw * bx + ax * bw + ay * bz - az * by; now[o + 1] = aw * by - ax * bz + ay * bw + az * bx; now[o + 2] = aw * bz + ax * by - ay * bx + az * bw; now[o + 3] = aw * bw - ax * bx - ay * by - az * bz;
      }
      if (mask[0]) for (let a = n * 4; a < n * 4 + 3; a++) now[a] += one[a] * w;
    },
    // The bones' places for the shader, twelve numbers each: the first three rows of the matrix that takes a point of the skin at rest to where it is. root: where the creature stands, 16 numbers, column by column
    write(out, offset, root) {
      for (let i = 0; i < n; i++) {
        const o = i * 4, u = bones[i].up, p = bones[i].p; let x = now[o], y = now[o + 1], z = now[o + 2], w = now[o + 3];
        if (u < 0) for (let a = 0; a < 3; a++) X[i * 3 + a] = p[a] + now[n * 4 + a];
        else {
          const q = u * 4, ax = Q[q], ay = Q[q + 1], az = Q[q + 2], aw = Q[q + 3], r = u * 9, bx = x, by = y, bz = z, bw = w;
          x = aw * bx + ax * bw + ay * bz - az * by; y = aw * by - ax * bz + ay * bw + az * bx; z = aw * bz + ax * by - ay * bx + az * bw; w = aw * bw - ax * bx - ay * by - az * bz;
          for (let a = 0; a < 3; a++) X[i * 3 + a] = X[u * 3 + a] + R[r + a * 3] * p[0] + R[r + a * 3 + 1] * p[1] + R[r + a * 3 + 2] * p[2];
        }
        Q[o] = x; Q[o + 1] = y; Q[o + 2] = z; Q[o + 3] = w; const r = i * 9;
        R[r] = 1 - 2 * (y * y + z * z); R[r + 1] = 2 * (x * y - z * w); R[r + 2] = 2 * (x * z + y * w); R[r + 3] = 2 * (x * y + z * w); R[r + 4] = 1 - 2 * (x * x + z * z); R[r + 5] = 2 * (y * z - x * w); R[r + 6] = 2 * (x * z - y * w); R[r + 7] = 2 * (y * z + x * w); R[r + 8] = 1 - 2 * (x * x + y * y);
        const t0 = X[i * 3] - R[r] * at[i * 3] - R[r + 1] * at[i * 3 + 1] - R[r + 2] * at[i * 3 + 2], t1 = X[i * 3 + 1] - R[r + 3] * at[i * 3] - R[r + 4] * at[i * 3 + 1] - R[r + 5] * at[i * 3 + 2], t2 = X[i * 3 + 2] - R[r + 6] * at[i * 3] - R[r + 7] * at[i * 3 + 1] - R[r + 8] * at[i * 3 + 2];
        for (let a = 0; a < 3; a++) {
          const A = root[a], B = root[a + 4], C = root[a + 8], e = offset + i * 12 + a * 4;
          for (let c = 0; c < 3; c++) out[e + c] = A * R[r + c] + B * R[r + 3 + c] + C * R[r + 6 + c]; out[e + 3] = A * t0 + B * t1 + C * t2 + root[a + 12];
        }
      }
    },
  };
  return body;
}
