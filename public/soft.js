// Soft edges on the shadows a level throws (shade.js): the picture of the shadows is blurred once, when it is drawn, so that looking
// it up costs the same one read as a hard edge.
import * as THREE from 'three';

const WIDE = 0.45; // metres from the edge of a shadow until it is full

export function soften(renderer, sun, on) {
  const { shadow } = sun, c = shadow.camera; if (!sun.castShadow) return;
  renderer.shadowMap.type = on ? THREE.VSMShadowMap : THREE.PCFShadowMap;
  const side = shadow.userData_ ??= shadow.mapSize.x, metre = side / Math.max(c.right - c.left, c.top - c.bottom);
  shadow.blurSamples = 12; shadow.radius = on ? Math.max(1.5, WIDE * metre) : 1; shadow.bias = on ? -0.0012 : -0.0004; shadow.normalBias = on ? 0.06 : 0.03;
  renderer.shadowMap.needsUpdate = true;
}
