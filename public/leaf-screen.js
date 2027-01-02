// @scry.entry
// id: code.arena-leaf-screen~1b3c3247
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:mirewood", "mirewood", "topic:leaves", "leaves", "topic:visibility", "visibility", "undergrowth"]
// summary: >
//   Says whether ArenaCraft's leaves hide a place from the camera. Ferns, bushes, reeds, grass, creepers and leaves stop neither shots nor the game's rays, so whoever
//   asks what a player can see asks here too. It meets the cards they are drawn on, whatever level they are in: every InstancedMesh whose material has an alphaTest.
//   Also: leaf-screen.js, leafScreen, undergrowth, hidden in a bush, alphaTest, line of sight through foliage, auto fire.
// rationale: >
//   Auto fire that shoots through a bush tells its player who hides behind it.
// applies: >
//   asking whether a player can see somebody in a forest, adding plants to a level, auto fire that stays silent or gives somebody away in the undergrowth
// seeded_questions:
//   - "Does auto fire shoot people hidden in bushes on Mirewood?"
//   - "line of sight through leaves arena"
// @scry.entry.end
// A card counts as if it had no holes, so one leaf's edge on the crosshair is enough to hide somebody. That errs to the side of whoever hides.
import * as THREE from 'three';

export function leafScreen(root) {
  const cards = []; root.traverse((m) => { if (m.isInstancedMesh && m.material.alphaTest > 0) cards.push(m); });
  const ray = new THREE.Raycaster(), hits = [], way = new THREE.Vector3();
  // from, to: THREE.Vector3
  return (from, to) => {
    const far = way.subVectors(to, from).length(); if (!cards.length || far < 0.2) return false;
    ray.set(from, way.divideScalar(far)); ray.far = far - 0.05;
    for (const m of cards) { m.raycast(ray, hits); if (hits.length) { hits.length = 0; return true; } } // each skips itself when the ray passes the square it stands in
    return false;
  };
}
