import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';

// The animated fighter. Legs come from recorded clips (idle, run, crouch, jump), turned towards
// wherever the fighter is going; the upper body is turned back to face the aim, and the
// arms are bent so both hands stay on the gun.
const ARMS = /^(Left|Right)(Shoulder|Arm|ForeArm|Hand)|^neck|^Head/;
const UP = new THREE.Vector3(0, 1, 0), Q = () => new THREE.Quaternion(), V = (...a) => new THREE.Vector3(...a);
const q1 = Q(), q2 = Q(), a = V(), b = V(), c = V(), d = V(), e = V(), f = V();

function clips(gltf) {
  if (gltf.ready) return gltf.ready;
  const out = {};
  for (const clip of gltf.animations) {
    clip.tracks = clip.tracks.filter((t) => !ARMS.test(t.name));
    for (const t of clip.tracks) if (t.name === 'Hips.position') for (let i = 0; i < t.values.length; i += 3) { t.values[i] = t.values[0]; t.values[i + 2] = t.values[2]; } // run on the spot
    out[clip.name] = clip;
  }
  // the jump is held at its highest point
  const hips = out.jump.tracks.find((t) => t.name === 'Hips.position');
  let top = 0; for (let i = 0; i < hips.times.length; i++) if (hips.values[i * 3 + 1] > hips.values[top * 3 + 1]) top = i;
  out.airAt = hips.times[top]; out.hipsAt = out.idle.tracks.find((t) => t.name === 'Hips.position').values[1];
  for (let i = 1; i < hips.values.length; i += 3) hips.values[i] = out.hipsAt;
  return gltf.ready = out;
}
// Turn a bone by a rotation given in world space.
function turnBone(bone, world) {
  bone.parent.getWorldQuaternion(q2);
  bone.quaternion.premultiply(q2).premultiply(world).premultiply(q2.invert());
  bone.updateWorldMatrix(false, true);
}
// Bend a two-bone limb so its end reaches `to`, with the middle joint towards `pole`.
function reach(upper, lower, end, to, pole) {
  upper.getWorldPosition(a); lower.getWorldPosition(b); end.getWorldPosition(c);
  const l1 = a.distanceTo(b), l2 = b.distanceTo(c);
  d.copy(to).sub(a); const l = Math.min(Math.max(d.length(), Math.abs(l1 - l2) + 0.01), (l1 + l2) * 0.999); d.normalize();
  const along = (l1 * l1 - l2 * l2 + l * l) / (2 * l), out = Math.sqrt(Math.max(0, l1 * l1 - along * along));
  e.copy(pole).addScaledVector(d, -pole.dot(d)).normalize();
  f.copy(a).addScaledVector(d, along).addScaledVector(e, out); // where the middle joint goes
  const goal = V().copy(a).addScaledVector(d, l);
  turnBone(upper, q1.setFromUnitVectors(b.sub(a).normalize(), V().copy(f).sub(a).normalize()));
  lower.getWorldPosition(b); end.getWorldPosition(c);
  turnBone(lower, q1.setFromUnitVectors(c.sub(b).normalize(), goal.sub(b).normalize()));
}

export function soldier(gltf, parent, colour) {
  const all = clips(gltf), hips = new THREE.Group(), model = clone(gltf.scene), bone = {};
  model.rotation.y = Math.PI; // the model faces +z, the game -z
  hips.add(model); parent.add(hips);
  const tint = colour.clone().lerp(new THREE.Color(0xffffff), 0.25);
  model.traverse((x) => {
    if (x.isBone) bone[x.name] = x;
    if (!x.isMesh) return;
    x.userData.shared = true; x.frustumCulled = false;
    x.material = new THREE.MeshLambertMaterial({ map: x.material.map, color: tint, emissive: colour, emissiveMap: x.material.map, emissiveIntensity: 0.45 });
  });
  const rest = Object.values(bone).filter((x) => ARMS.test(x.name)).map((x) => [x, x.quaternion.clone()]);

  const posed = Object.values(bone).map((x) => [x, x.quaternion.clone(), x.position.clone()]);

  const aim = new THREE.Group(); parent.add(aim);
  const dark = new THREE.MeshLambertMaterial({ color: 0x59627e }), lit = new THREE.MeshBasicMaterial({ color: colour });
  const part = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); aim.add(m); return m; };
  part(new THREE.BoxGeometry(0.09, 0.15, 0.5), dark, 0, 0, -0.28);
  part(new THREE.CylinderGeometry(0.035, 0.045, 0.5, 10), dark, 0, 0.02, -0.72).rotation.x = Math.PI / 2;
  part(new THREE.BoxGeometry(0.05, 0.14, 0.07), dark, 0, -0.13, -0.16);
  part(new THREE.BoxGeometry(0.07, 0.11, 0.24), dark, 0, -0.02, 0.06);
  part(new THREE.BoxGeometry(0.03, 0.04, 0.52), lit, 0, 0.09, -0.34);

  const mixer = new THREE.AnimationMixer(model), act = {}, weight = { idle: 1, run: 0, crouch: 0, jump: 0 };
  for (const k in weight) { act[k] = mixer.clipAction(all[k]); act[k].play(); act[k].setEffectiveWeight(weight[k]); }
  act.jump.paused = true; act.jump.time = all.airAt;
  act.run.time = Math.random() * all.run.duration;
  let last = null, vx = 0, vz = 0, facing = 0, air = 0;
  const right = V(), pole = V(), hand = V();

  return {
    // at: position; yaw, pitch: aim; low: 0 standing to 1 crouched; off: nothing underfoot
    update(dt, at, yaw, pitch, low, off) {
      const step = Math.max(dt, 0.001), soft = 1 - Math.exp(-14 * dt);
      if (last && Math.hypot(at[0] - last[0], at[2] - last[2]) < 4) { vx += ((at[0] - last[0]) / step - vx) * soft; vz += ((at[2] - last[2]) / step - vz) * soft; } else vx = vz = 0;
      last = [...at];
      const s = Math.sin(yaw), k = Math.cos(yaw), ahead = -s * vx - k * vz, side = k * vx - s * vz, speed = Math.hypot(vx, vz);
      const moving = Math.min(1, speed / 3), back = ahead < -0.35 * speed - 0.01;
      // legs point where they are going, or directly away from it when running backwards
      const want = speed < 0.6 ? 0 : back ? Math.atan2(side, -ahead) : -Math.atan2(side, ahead);
      facing += (want - facing) * (1 - Math.exp(-12 * dt));
      air += ((off ? 1 : 0) - air) * (1 - Math.exp(-12 * dt));
      weight.jump = air; weight.crouch = (1 - air) * low; weight.run = (1 - air) * (1 - low) * moving; weight.idle = (1 - air) * (1 - low) * (1 - moving);
      for (const n in weight) act[n].setEffectiveWeight(weight[n]);
      const way = back ? -1 : 1;
      act.run.timeScale = way * Math.min(1.9, Math.max(0.6, speed / 9)); act.crouch.timeScale = way * Math.min(2.6, speed / 3);
      // the mixer leaves a bone alone while its clip stands still, so undo our own bends first
      for (const [x, turn, spot] of posed) { x.quaternion.copy(turn); x.position.copy(spot); }
      mixer.update(dt);
      for (const [x, turn, spot] of posed) { turn.copy(x.quaternion); spot.copy(x.position); }
      hips.rotation.y = facing;
      parent.updateWorldMatrix(true, true);

      right.set(k, 0, -s);
      if (low > 0.01) { // sink to fit the crouched hit box, keeping both feet where the clip put them
        const feet = ['Left', 'Right'].map((n) => bone[n + 'Foot'].getWorldPosition(V()));
        bone.Hips.position.y -= 24 * low; bone.Hips.updateWorldMatrix(false, true);
        pole.set(-Math.sin(yaw + facing), 0.15, -Math.cos(yaw + facing));
        ['Left', 'Right'].forEach((n, i) => reach(bone[n + 'UpLeg'], bone[n + 'Leg'], bone[n + 'Foot'], feet[i], pole));
        turnBone(bone.Spine02, q1.setFromAxisAngle(right, -0.45 * low));
      }
      // chest and head back towards the aim, half way for the lower spine
      turnBone(bone.Spine02, q1.setFromAxisAngle(UP, -facing * 0.5));
      turnBone(bone.Spine01, q1.setFromAxisAngle(UP, -facing * 0.5));
      turnBone(bone.Spine, q1.setFromAxisAngle(right, pitch * 0.45));
      for (const [x, r] of rest) x.quaternion.copy(r);
      bone.Spine.updateWorldMatrix(false, true);
      turnBone(bone.neck, q1.setFromAxisAngle(right, pitch * 0.4 + 0.45 * low));

      // the gun sits by the right shoulder, and the hands go to it
      bone.RightArm.getWorldPosition(hand); parent.worldToLocal(hand);
      aim.position.set(hand.x * 0.75, hand.y - 0.06, hand.z - 0.16); aim.rotation.x = pitch; aim.updateWorldMatrix(false, true);
      pole.copy(right).multiplyScalar(0.6).add(V(0, -1, 0));
      reach(bone.RightArm, bone.RightForeArm, bone.RightHand, aim.localToWorld(hand.set(0.02, -0.12, -0.08)), pole);
      pole.copy(right).multiplyScalar(-0.5).add(V(0, -1, 0));
      reach(bone.LeftArm, bone.LeftForeArm, bone.LeftHand, aim.localToWorld(hand.set(-0.02, -0.07, -0.42)), pole);
    },
  };
}
