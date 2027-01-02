// @scry.entry
// id: code.arena-level-beacon~0315569c
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:sunder", "sunder", "topic:objective-marks", "objective-marks"]
// summary: >
//   A level's own beam of light into the sky, such as the one over Sunder's floating platform. When a capture point lies under it, it is that point's pillar: it takes the point's colour and fills with the colour of the team that takes it. Also: level-beam.js, once beacon.js, kind beacon, Raft beam, point B on Sunder, sky pillar.
// applies: >
//   adding a beam of light to a level, changing the beam over Sunder's Raft
// seeded_questions:
//   - "Why does the beam over Sunder's floating platform change colour?"
//   - "arena level beam scenery kind beacon"
// @scry.entry.end
// A level's own beam into the sky: faces of its scenery of the kind 'beacon', one beam of a colour. The beam of a capture point under it
// could not be seen for it, so the level's takes its place and shows what the point's would (ring.js).
// Not named beacon.js: ad and tracker blockers refuse a file of that name, and the whole game with it (test-arrive.js).
import * as THREE from 'three';
import { fillable, show } from './point-fill.js';

const lit = (c) => c.lerp(new THREE.Color(0xffffff), 0.25); // as the other lights of the scenery
export function beacon(geo, colour) {
  geo.computeBoundingBox(); const { min, max } = geo.boundingBox, mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: lit(new THREE.Color(colour)) })), fill = fillable(mesh.material, { strong: 1, edge: 0.01 }), y = geo.attributes.position;
  const along = new THREE.Float32BufferAttribute(y.count, 1); geo.setAttribute('along', along);
  mesh.userData.beacon = {
    top: max.y, there: () => !!mesh.parent?.parent, // false once the level has been built anew
    over: (p) => Math.hypot((min.x + max.x) / 2 - p[0], (min.z + max.z) / 2 - p[2]) < 2 && min.y > p[1],
    from(low) { for (let i = 0; i < y.count; i++) along.setX(i, (y.getY(i) - low) / (max.y - low)); along.needsUpdate = true; }, // it fills from this height up
    // hue: of the circle under it; state, by: how far it is taken (follow in point-fill.js) and the colour of who takes it; k: how bright it is
    paint(hue, state, by, k = 1) { lit(mesh.material.color.set(hue)).multiplyScalar(k); show(fill, state, by); lit(fill.fillHue.value); },
    free() { lit(mesh.material.color.set(colour)); fill.fillGlow.value = 0; },
  };
  return mesh;
}
export function beaconOver(scene, p) { let b = null; scene?.traverse((x) => { if (x.userData.beacon?.over(p)) b = x.userData.beacon; }); return b; }
