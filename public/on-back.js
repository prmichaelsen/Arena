// What a fighter wears on the back, the jetpack (powers.js) and the Seismic Pulse's machine (guns.js), moves with the back:
// it bobs as they run, turns with the chest towards the aim, and leans as they look up or down. Crouched they bend over so far that it
// would stand on top of them and show above the cover they hide behind (the lowest wall made for that is 1.12 m), so there it stays upright and low.
import * as THREE from 'three';

const HIGH = 1.22, CHEST = 'Spine'; // m, how high the middle of it is worn; in this skeleton `Spine` is the topmost of the three, which the arms and the neck hang from
const AS_MODELLED = new THREE.Matrix4().makeRotationY(Math.PI).multiply(new THREE.Matrix4().makeTranslation(0, HIGH, 0)); // the model faces +z, the game -z
const DOWN = 0.2, LEAN = 0.12; // crouched: m below where the chest has it, and how far it leans forward, in radians
const world = new THREE.Matrix4(), size = new THREE.Vector3(), across = new THREE.Vector3(), turn = new THREE.Euler(0, 0, 0, 'YXZ'), upright = new THREE.Quaternion();

// For a soldier, `model`, inside `parent`. `group` is to hold what is worn. While the soldier stands as it was modelled the group is HIGH above
// its feet and straight, with +z pointing away behind it. follow(low), after every change of the pose, moves it as the chest has moved from there; low is 0 standing to 1 crouched.
export function onBack(parent, model) {
  const group = new THREE.Group(); group.position.y = HIGH; parent.add(group);
  let skin = null; model.traverse((x) => { if (x.isSkinnedMesh) skin = x; });
  const at = skin.skeleton.bones.findIndex((x) => x.name === CHEST), chest = skin.skeleton.bones[at], rest = skin.skeleton.boneInverses[at].clone().multiply(AS_MODELLED);
  return { group, follow(low) {
    if (!group.children.length) return; // most wear nothing
    world.copy(parent.matrixWorld).invert().multiply(chest.matrixWorld).multiply(rest).decompose(group.position, group.quaternion, size);
    if (low < 0.01) return;
    across.set(1, 0, 0).applyQuaternion(group.quaternion); // from shoulder to shoulder: that much it turns with them
    group.quaternion.slerp(upright.setFromEuler(turn.set(-LEAN, Math.atan2(-across.z, across.x), 0)), low); group.position.y -= DOWN * low;
  } };
}
// Where to put what goes on a fighter's back: the soldier's own group, or the one of the box figure drawn while the soldier loads (game.js).
export const backOf = (fighter) => fighter.userData.body?.back ?? fighter.userData.worn ?? fighter; // a practice dummy has neither, and wears nothing
