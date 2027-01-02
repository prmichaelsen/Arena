import * as THREE from 'three';
import { clone } from 'three/addons/utils/SkeletonUtils.js';
import { holder, oneHanded } from './guns.js';
import { beltAt } from './shared.js';
import { onBack } from './on-back.js';
import { clear } from './cavern-haze.js';
import { grips } from './climb-pose.js';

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

// A hit turns the whole figure red for a moment. The material's own colours are never changed: the
// finished pixel is mixed towards red, so the player's colour comes back exactly, and it shows the
// same on a dark level, through fog and on a red player. Returns a setter: 0 none, 1 solid red.
export function flasher(materials) {
  const flash = { value: 0 };
  for (const m of materials) m.onBeforeCompile = (shader) => {
    shader.uniforms.flash = flash; clear(shader);
    shader.fragmentShader = `uniform float flash;\n${shader.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\ngl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.0, 0.02, 0.0), flash);')}`;
  };
  return (k) => { flash.value = k; };
}

// glow: how much of the colour shines by itself; more for two teams, who must be told apart in front of anything
export function soldier(gltf, parent, colour, guns, glow = 0.45) {
  const all = clips(gltf), hips = new THREE.Group(), model = clone(gltf.scene), bone = {};
  model.rotation.y = Math.PI; // the model faces +z, the game -z
  hips.add(model); parent.add(hips);
  const tint = colour.clone().lerp(new THREE.Color(0xffffff), 0.25), skins = [];
  model.traverse((x) => {
    if (x.isBone) bone[x.name] = x;
    if (!x.isMesh) return;
    x.userData.shared = true; x.frustumCulled = false;
    x.material = new THREE.MeshLambertMaterial({ map: x.material.map, color: tint, emissive: colour, emissiveMap: x.material.map, emissiveIntensity: glow });
    skins.push(x.material);
  });
  const flash = flasher(skins);
  const rest = Object.values(bone).filter((x) => ARMS.test(x.name)).map((x) => [x, x.quaternion.clone()]);

  const posed = Object.values(bone).map((x) => [x, x.quaternion.clone(), x.position.clone()]);

  const aim = new THREE.Group(); parent.add(aim);
  const held = holder(guns); held.position.set(0, -0.06, -0.1); aim.add(held);

  const worn = onBack(parent, model); // what is on the back goes in here

  const mixer = new THREE.AnimationMixer(model), act = {}, weight = { idle: 1, run: 0, crouch: 0, jump: 0 };
  for (const k in weight) { act[k] = mixer.clipAction(all[k]); act[k].play(); act[k].setEffectiveWeight(weight[k]); }
  act.jump.paused = true; act.jump.time = all.airAt;
  act.run.time = Math.random() * all.run.duration;
  let gun = null, last = null, vx = 0, vz = 0, facing = 0, air = 0, grip = null;
  const right = V(), pole = V(), hand = V();

  return {
    held, back: worn.group,
    show(id, c, away) { gun = id; held.visible = !away; held.show(id, c); }, // away: hands on the wheel
    flash,
    // at: position; yaw, pitch: aim; low: 0 standing to 1 crouched; off: nothing underfoot; square: chest kept to the
    // front, for your own in third person: the idle clip turns side on, and from right behind that hides the gun
    // ladder: the one they are climbing (ladder.js); down: how many metres lower than usual they crouch, behind a low wall (tuck() in head.js)
    update(dt, at, yaw, pitch, low, off, square, ladder, down = 0) {
      const step = Math.max(dt, 0.001), soft = 1 - Math.exp(-14 * dt);
      if (last && Math.hypot(at[0] - last[0], at[2] - last[2]) < 4) { vx += ((at[0] - last[0]) / step - vx) * soft; vz += ((at[2] - last[2]) / step - vz) * soft; } else vx = vz = 0;
      last = [...at];
      const belt = off ? null : beltAt(at)?.v; // the legs walk over the belt, not over the map: someone it carries stands still
      const wx = vx - (belt?.[0] ?? 0), wz = vz - (belt?.[1] ?? 0);
      const s = Math.sin(yaw), k = Math.cos(yaw), ahead = -s * wx - k * wz, side = k * wx - s * wz, speed = Math.hypot(wx, wz);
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
        bone.Hips.position.y -= 24 * low + down * low / bone.Hips.parent.getWorldScale(a).y; bone.Hips.updateWorldMatrix(false, true);
        pole.set(-Math.sin(yaw + facing), 0.15, -Math.cos(yaw + facing));
        ['Left', 'Right'].forEach((n, i) => reach(bone[n + 'UpLeg'], bone[n + 'Leg'], bone[n + 'Foot'], feet[i], pole));
        turnBone(bone.Spine02, q1.setFromAxisAngle(right, -0.45 * low));
      }
      // chest and head back towards the aim, half way for the lower spine
      turnBone(bone.Spine02, q1.setFromAxisAngle(UP, -facing * 0.5));
      turnBone(bone.Spine01, q1.setFromAxisAngle(UP, -facing * 0.5));
      if (square) {
        bone.LeftArm.getWorldPosition(a); bone.RightArm.getWorldPosition(b); b.sub(a);
        const side = Math.atan2(right.z * b.x - right.x * b.z, right.x * b.x + right.z * b.z), over = side - Math.max(-0.3, Math.min(0.3, side));
        for (const n of ['Spine02', 'Spine01']) turnBone(bone[n], q1.setFromAxisAngle(UP, -over * 0.5));
      }
      turnBone(bone.Spine, q1.setFromAxisAngle(right, pitch * 0.45));
      for (const [x, r] of rest) x.quaternion.copy(r);
      bone.Spine.updateWorldMatrix(false, true);
      turnBone(bone.neck, q1.setFromAxisAngle(right, pitch * 0.4 + 0.45 * low));
      worn.follow(low);

      // the gun sits by the right shoulder, and the hands go to it
      bone.RightArm.getWorldPosition(hand); parent.worldToLocal(hand);
      aim.position.set(hand.x * 0.75, hand.y - 0.06, hand.z - 0.16); aim.rotation.x = pitch; aim.updateWorldMatrix(false, true);
      pole.copy(right).multiplyScalar(0.6).add(V(0, -1, 0));
      reach(bone.RightArm, bone.RightForeArm, bone.RightHand, aim.localToWorld(hand.set(0.02, -0.12, -0.08)), pole);
      pole.copy(right).multiplyScalar(-0.5).add(V(0, -1, 0));
      reach(bone.LeftArm, bone.LeftForeArm, bone.LeftHand, aim.localToWorld(oneHanded(gun) ? hand.set(-0.32, -0.12, -0.12) : hand.set(-0.02, -0.07, -0.42)), pole); // the free hand holds the strap
      grip = ladder ? grips(grip, at, ladder, yaw, parent.scale.x || 1, dt) : null;
      if (grip) { // feet on the rungs, and the free hand too
        pole.set(grip.face[0], 0.4, grip.face[1]); ['Left', 'Right'].forEach((n, i) => reach(bone[n + 'UpLeg'], bone[n + 'Leg'], bone[n + 'Foot'], hand.set(...grip.feet[i]), pole));
        if (grip.hand) { pole.copy(right).multiplyScalar(-0.8).add(V(0, -1, 0)); reach(bone.LeftArm, bone.LeftForeArm, bone.LeftHand, hand.set(...grip.hand), pole); }
      }
    },
  };
}
