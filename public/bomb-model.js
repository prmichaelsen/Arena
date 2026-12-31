// The bomb of the Bomb mode: a case that stands on 0, 0.74 m wide, 0.6 m tall and 0.54 m deep. `userData.lamp` is the material of its lights;
// whoever shows the bomb sets the colour, which is how it blinks.
import * as THREE from 'three';

export const SIZE = [0.74, 0.6, 0.54]; // metres: across, up, deep

export function bombModel() {
  const g = new THREE.Group(), lamp = new THREE.MeshBasicMaterial({ color: 0xffa030 });
  g.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.5).translate(0, 0.21, 0), new THREE.MeshPhongMaterial({ color: 0x2b303c, emissive: 0x15181f, shininess: 40 })), new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 0.54).translate(0, 0.3, 0), lamp), new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8).translate(0, 0.5, 0), lamp));
  g.userData = { lamp, mats: [] }; return g;
}
