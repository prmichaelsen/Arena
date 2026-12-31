// How the vehicles look and sound (they are driven by vehicles.js, their rules are in ../cars.js), and where each one is:
// drawn a moment in the past from what the server says, or straight from this page for the one being driven here.
// Every part is made here from plain shapes, merged by surface, so a vehicle costs a handful of draw calls.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as S from './shared.js';
import * as V from './vehicles.js';
import { bikeGun } from './bike-gun.js';

const HULL = 0xa9b4c4, DARK = 0x353c4b, RUBBER = 0x17181d, IDLE = 0xffb23f; // IDLE: its lights with nobody in it; ridden, they take the driver's colour
const TIP = -1.85; // where the barrel of the buggy's railgun ends
const UPRIGHT = new THREE.Vector3(0, 1, 0);

// ---------- shapes. Forward is -z ----------
// a side view, as [z, y] corners, made `wide` across and chamfered along its edges
function slab(points, wide, x = 0, edge = 0.05) {
  const shape = new THREE.Shape(points.map(([z, y]) => new THREE.Vector2(-z, y)));
  return new THREE.ExtrudeGeometry(shape, { depth: wide - edge * 2, bevelEnabled: true, bevelSize: edge, bevelThickness: edge, bevelSegments: 1, steps: 1 }).translate(0, 0, -(wide / 2 - edge)).rotateY(Math.PI / 2).translate(x, 0, 0);
}
const box = (w, h, d, x, y, z, turn = 0) => new THREE.BoxGeometry(w, h, d).rotateX(turn).translate(x, y, z);
function tube(a, b, r = 0.045) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), way = to.clone().sub(from), m = new THREE.Matrix4().compose(from.lerp(to, 0.5), new THREE.Quaternion().setFromUnitVectors(UPRIGHT, way.clone().normalize()), new THREE.Vector3(1, 1, 1));
  return new THREE.CylinderGeometry(r, r, way.length(), 8).applyMatrix4(m);
}
const both = (f) => [-1, 1].flatMap(f);
const join = (list) => { const g = mergeGeometries(list.map((x) => { const y = x.index ? x.toNonIndexed() : x; for (const k of Object.keys(y.attributes)) if (k !== 'position' && k !== 'normal') y.deleteAttribute(k); return y; })); g.computeVertexNormals(); return g; };

function wheel() {
  const r = 0.56, w = 0.44, tread = [new THREE.CylinderGeometry(r - 0.05, r - 0.05, w, 20).rotateZ(Math.PI / 2)];
  for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; for (const s of [-1, 1]) tread.push(new THREE.BoxGeometry(w * 0.52, 0.11, 0.13).rotateY(s * 0.35).translate(s * w * 0.24, r - 0.04, 0).rotateX(a + (s > 0 ? Math.PI / 16 : 0))); }
  const rim = [new THREE.CylinderGeometry(0.33, 0.33, w + 0.03, 12).rotateZ(Math.PI / 2)]; for (let i = 0; i < 5; i++) rim.push(new THREE.BoxGeometry(w + 0.07, 0.24, 0.07).translate(0, 0.17, 0).rotateX(i * Math.PI * 0.4));
  return { [RUBBER]: join(tread), [HULL]: join(rim), glow: join(both((s) => [new THREE.TorusGeometry(0.36, 0.022, 6, 28).rotateY(Math.PI / 2).translate(s * (w / 2 + 0.02), 0, 0)])) };
}
let shapes = null;
const SHAPES = () => (shapes ??= {
  buggy: {
    body: {
      [HULL]: join([
        slab([[-2.05, 0.44], [-1.96, 0.64], [-0.86, 0.98], [-0.62, 0.98], [-0.62, 0.4], [-1.7, 0.32]], 1.16), // nose
        slab([[0.86, 0.4], [0.86, 1.02], [1.2, 1.16], [1.95, 0.94], [2.05, 0.55], [1.8, 0.36]], 1.2),          // engine cover
        ...both((s) => [slab([[-0.75, 0.38], [-0.7, 0.66], [0.8, 0.72], [0.95, 0.38]], 0.2, s * 0.94),         // sills
          slab([[-2.0, 1.1], [-1.72, 1.24], [-1.05, 1.22], [-0.72, 1.0], [-0.8, 0.96], [-1.1, 1.14], [-1.7, 1.16], [-1.94, 1.04]], 0.5, s * 1.04, 0.02), // mudguards
          slab([[0.62, 0.98], [0.95, 1.22], [1.62, 1.24], [1.98, 1.06], [1.92, 1.0], [1.6, 1.16], [0.98, 1.14], [0.7, 0.94]], 0.5, s * 1.04, 0.02)]),
        slab([[1.0, 1.1], [1.08, 2.02], [1.42, 2.02], [1.56, 1.1]], 0.3, 0, 0.04), // the gun's post, behind the cage
      ]),
      [DARK]: join([
        box(1.72, 0.14, 1.7, 0, 0.42, 0.1), slab([[-2.16, 0.36], [-2.16, 0.56], [-2.0, 0.6], [-1.9, 0.36]], 1.5, 0, 0.03), slab([[1.95, 0.4], [2.02, 0.7], [2.16, 0.66], [2.16, 0.4]], 1.5, 0, 0.03),
        ...both((s) => [box(0.62, 0.15, 0.62, s * 0.48, 0.54, 0.22, -0.08), box(0.62, 0.72, 0.13, s * 0.48, 0.92, 0.62, 0.22), box(0.3, 0.2, 0.11, s * 0.48, 1.36, 0.73, 0.22),
          tube([s * 0.84, 0.92, -0.78], [s * 0.7, 1.94, -0.02]), tube([s * 0.7, 1.94, -0.02], [s * 0.7, 1.94, 0.8]), tube([s * 0.7, 1.94, 0.8], [s * 0.62, 1.05, 1.5]), tube([s * 0.7, 1.94, 0.8], [s * 0.86, 0.7, 0.75]),
          tube([s * 0.5, 0.55, -1.35], [s * 1.0, 0.56, -1.35], 0.07), tube([s * 0.5, 0.6, 1.3], [s * 1.0, 0.56, 1.3], 0.07), tube([s * 0.36, 1.02, 1.7], [s * 0.36, 1.0, 2.3], 0.08)]),
        tube([-0.7, 1.94, -0.02], [0.7, 1.94, -0.02]), tube([-0.7, 1.94, 0.8], [0.7, 1.94, 0.8]), tube([0, 1.94, 0.8], [0, 1.94, -0.02], 0.03),
        new THREE.TorusGeometry(0.17, 0.025, 6, 18).rotateX(-0.5).translate(-0.48, 1.12, -0.42), tube([-0.48, 1.1, -0.44], [-0.48, 0.86, -0.72], 0.03),
      ]),
      glow: join([...both((s) => [box(0.3, 0.07, 0.03, s * 0.4, 0.66, -1.98, -0.3), box(0.015, 0.035, 1.35, s * 1.052, 0.56, 0.08), box(0.03, 0.02, 0.8, s * 0.42, 1.12, 1.45, 0.24)]), box(1.0, 0.045, 0.03, 0, 0.62, 2.17)]),
    },
    gun: { at: [0, 2.22, 1.22], parts: { [HULL]: join([slab([[-0.4, -0.12], [-0.4, 0.1], [-0.2, 0.18], [0.35, 0.16], [0.45, -0.12]], 0.34, 0, 0.03), ...both((s) => [box(0.05, 0.13, 1.5, s * 0.1, 0, -1.1)]), ...[-0.6, -1.0, -1.4].map((z) => box(0.3, 0.2, 0.09, 0, 0, z))]), // two rails, held apart by three clamps
      [DARK]: join([box(0.14, 0.05, 1.3, 0, -0.06, -1.0), box(0.12, 0.12, 0.4, 0.22, 0, 0.05)]), glow: join([box(0.06, 0.03, 1.4, 0, 0.01, -1.08), box(0.345, 0.03, 0.4, 0, 0.05, 0)]) } },
    wheels: [[-1.02, 0.56, -1.35], [1.02, 0.56, -1.35], [-1.02, 0.56, 1.3], [1.02, 0.56, 1.3]],
  },
  bike: {
    body: {
      [HULL]: join([
        slab([[-2.0, 0.58], [-1.3, 0.92], [-0.62, 1.06], [-0.42, 0.9], [-0.2, 0.52], [-1.1, 0.42], [-1.9, 0.5]], 0.34),   // the long nose
        slab([[0.62, 0.62], [0.74, 0.98], [1.0, 1.1], [1.75, 0.98], [1.86, 0.8], [1.3, 0.55]], 0.36),                       // tail
        slab([[-0.5, 0.38], [-0.4, 0.6], [0.8, 0.66], [1.1, 0.5], [0.9, 0.34]], 0.5),                                       // belly
        ...both((s) => [new THREE.CylinderGeometry(0.17, 0.21, 1.15, 10).rotateX(Math.PI / 2).translate(s * 0.44, 0.52, 0.95), slab([[-1.62, 0.5], [-1.2, 0.58], [-0.75, 0.52], [-1.15, 0.46]], 0.62, s * 0.42, 0.015)]), // engines, fins
      ]),
      [DARK]: join([box(0.34, 0.14, 1.0, 0, 0.74, 0.22, 0.04), new THREE.CylinderGeometry(0.42, 0.34, 0.12, 20).translate(0, 0.32, -1.18), new THREE.CylinderGeometry(0.42, 0.34, 0.12, 20).translate(0, 0.3, 0.95),
        ...both((s) => [tube([s * 0.05, 0.98, -0.5], [s * 0.36, 1.1, -0.3], 0.028), tube([s * 0.36, 1.1, -0.3], [s * 0.42, 1.08, -0.14], 0.036), new THREE.CylinderGeometry(0.19, 0.17, 0.1, 10).rotateX(Math.PI / 2).translate(s * 0.44, 0.52, 1.5)])]),
      glow: join([new THREE.TorusGeometry(0.4, 0.028, 6, 32).rotateX(Math.PI / 2).translate(0, 0.25, -1.18), new THREE.TorusGeometry(0.4, 0.028, 6, 32).rotateX(Math.PI / 2).translate(0, 0.23, 0.95),
        ...both((s) => [new THREE.CylinderGeometry(0.13, 0.13, 0.02, 14).rotateX(Math.PI / 2).translate(s * 0.44, 0.52, 1.56), box(0.012, 0.03, 0.9, s * 0.178, 0.72, -1.05, -0.2), box(0.012, 0.03, 0.7, s * 0.188, 0.88, 1.3, 0.08)]), box(0.2, 0.05, 0.03, 0, 0.66, -1.86, -0.6)]),
    },
    pods: true, wheels: [], lift: 0.28, // pods: its guns, in bike-gun.js
  },
});
let tyre = null;

function paint(m) { // rock dust low down and a sheen on top, so that flat faces do not read as plastic
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn, vFace;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvOwn = position; vFace = normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vOwn, vFace;').replace('#include <color_fragment>', `#include <color_fragment>
      vec3 cell = floor(vOwn * 9.0); float speck = fract(sin(dot(cell, vec3(12.9, 78.2, 37.7))) * 43758.5);
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.55, 0.3, 0.17), smoothstep(0.75, 0.2, vOwn.y) * 0.55) * (0.92 + 0.12 * speck);
      vec3 seam = smoothstep(0.011, 0.004, abs(fract(vOwn / vec3(0.41, 0.33, 0.47) + 0.5) - 0.5) * vec3(0.41, 0.33, 0.47)) * step(abs(vFace), vec3(0.6)); // joints between plates
      diffuseColor.rgb *= 1.0 - 0.45 * max(seam.x, max(seam.y, seam.z));`);
  };
  m.customProgramCacheKey = () => 'car';
  return m;
}

function model(kind) {
  const shape = SHAPES()[kind], g = new THREE.Group(), glow = new THREE.MeshBasicMaterial({ color: IDLE }), own = [glow];
  g.rotation.order = 'YXZ';
  const metal = {}; const skin = (k) => (k === 'glow' ? glow : metal[k] ??= (own.push(metal[k] = paint(new THREE.MeshPhongMaterial({ color: +k, specular: 0x66707f, shininess: +k === HULL ? 60 : 20 }))), metal[k]));
  const put = (parts, to) => { for (const [k, geo] of Object.entries(parts)) { const m = new THREE.Mesh(geo, skin(k)); m.userData.shared = true; to.add(m); } };
  const frame = new THREE.Group(); frame.position.y = shape.lift ?? 0; g.add(frame); put(shape.body, frame);
  let gun = null; if (shape.gun) { gun = new THREE.Group(); gun.rotation.order = 'YXZ'; gun.position.set(...shape.gun.at); put(shape.gun.parts, gun); frame.add(gun); }
  const wheels = shape.wheels.map((at) => { const hub = new THREE.Group(), w = new THREE.Group(); hub.position.set(...at); hub.add(w); put(tyre ??= wheel(), w); g.add(hub); return { hub, w }; });
  const pods = shape.pods ? bikeGun(frame) : null;
  return { g, frame, gun, pods, wheels, glow, dispose() { for (const m of own) m.dispose(); pods?.dispose(); } };
}

// sound: () => ({ ac, master, muted }); colourOf(id): a player's colour; hurtAt(p): called now and then for one that smokes
export function garage(scene, { sound, colourOf, smoke, seen }) {
  const cars = new Map(), white = new THREE.Color(0xffffff), c1 = new THREE.Color();
  const kindOf = (id) => S.VEHICLES[id - 1]?.kind;
  function drop(id) { const c = cars.get(id); if (!c) return; scene.remove(c.look.g); c.look.dispose(); c.hum?.stop(); cars.delete(id); }
  function engine() {
    const { ac, master } = sound(); if (!ac) return null;
    const g = ac.createGain(), f = ac.createBiquadFilter(), parts = [['sawtooth', 1], ['square', 0.5], ['sawtooth', 1.51]].map(([type, times]) => { const o = ac.createOscillator(); o.type = type; o.connect(f); o.start(); return [o, times]; });
    g.gain.value = 0; f.type = 'lowpass'; f.Q.value = 4; f.connect(g).connect(master);
    return { set(pitch, open, vol) { const t = ac.currentTime; for (const [o, k] of parts) o.frequency.setTargetAtTime(pitch * k, t, 0.06); f.frequency.setTargetAtTime(open, t, 0.06); g.gain.setTargetAtTime(vol, t, 0.08); },
      stop() { const t = ac.currentTime; g.gain.setTargetAtTime(0, t, 0.05); for (const [o] of parts) o.stop(t + 0.3); setTimeout(() => g.disconnect(), 600); } };
  }
  // the ground under a point, for tilting: how high, looking down from a little above the vehicle
  const floor = (c, x, z) => { const [px, py, pz] = V.spot(c, [x, 1.6, z]); return py - Math.min(4, S.rayWorld([px, py, pz], [0, -1, 0])); };

  return {
    cars,
    // what the server says: rows of [id, x, y, z, yaw, hp, seats, vx, vy, vz, boosting]
    snap(t, rows = []) {
      for (const id of [...cars.keys()]) if (!rows.some((r) => r[0] === id) || cars.get(id).kind !== kindOf(id)) drop(id);
      for (const [id, x, y, z, yaw, hp, seats, vx, vy, vz, boosting] of rows) {
        const kind = kindOf(id); if (!kind) continue;
        let c = cars.get(id);
        if (!c) { cars.set(id, c = { id, kind, snaps: [], look: model(kind), p: [x, y, z], yaw, v: [vx, vy, vz], tilt: [0, 0], turn: 0, puff: 0 }); c.look.g.position.set(x, y, z); c.look.g.rotation.y = yaw; scene.add(c.look.g); }
        Object.assign(c, { hp, seats, boosting });
        c.snaps.push({ t, p: [x, y, z], yaw, v: [vx, vy, vz] }); if (c.snaps.length > 20) c.snaps.shift();
      }
    },
    // `own`: { id, car, yaw, pitch } for the one driven on this page; aim(id): where a player aims, [yaw, pitch]
    frame(t, dt, now, own, aim) {
      for (const c of cars.values()) {
        const { look } = c, K = V.KINDS[c.kind], was = c.yaw;
        if (own?.id === c.id) { c.p = [...own.car.p]; c.yaw = own.car.yaw; c.v = own.car.v; c.boosting = own.car.boosting; } else {
          const s = c.snaps; let i = s.length - 1; while (i > 0 && s[i].t > t) i--;
          const a = s[i], b = s[i + 1] ?? a, k = a === b ? 0 : Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
          c.p = a.p.map((x, j) => x + (b.p[j] - x) * k); c.yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * k; c.v = b.v;
        }
        const g = look.g, near = g.position.distanceTo(seen()) < 120, [fx, fz] = V.ahead(c.yaw), along = c.v[0] * fx + c.v[2] * fz, speed = Math.hypot(c.v[0], c.v[2]), driver = c.seats?.[0];
        const spin = Math.atan2(Math.sin(c.yaw - was), Math.cos(c.yaw - was)) / Math.max(dt, 0.001); c.turn += (Math.max(-3, Math.min(3, spin)) - c.turn) * Math.min(1, 8 * dt);
        // lie along the ground, or in the air along the flight
        const gap = c.p[1] - floor(c, 0, 0); let up = Math.atan2(c.v[1], Math.max(6, Math.abs(along))) * 0.5, roll = 0;
        if (gap < 0.5 && near) { up = Math.atan2(floor(c, 0, -K.long * 0.7) - floor(c, 0, K.long * 0.7), K.long * 1.4); roll = Math.atan2(floor(c, K.wide * 0.8, 0) - floor(c, -K.wide * 0.8, 0), K.wide * 1.6); }
        const ease = Math.min(1, (gap < 0.5 ? 12 : 4) * dt), most = (x) => Math.max(-0.8, Math.min(0.8, x)); c.tilt[0] += (most(up) - c.tilt[0]) * ease; c.tilt[1] += (most(roll) - c.tilt[1]) * ease;
        g.position.set(...c.p); g.rotation.set(c.tilt[0], c.yaw, c.tilt[1]);
        if (K.hover) { look.frame.rotation.z = c.turn * 0.16; look.frame.position.y = 0.28 + Math.sin(now / 330 + c.id) * 0.04; look.frame.rotation.x = -Math.max(-0.12, Math.min(0.12, along * 0.004)); } else look.frame.rotation.z = -c.turn * Math.min(1, speed / 15) * 0.05;
        look.pods?.frame(dt);
        look.wheels.forEach(({ hub, w }, i) => { if (i < 2) hub.rotation.y = Math.max(-0.5, Math.min(0.5, c.turn * 0.35 * Math.sign(along || 1))); w.rotation.x -= along * dt / 0.56; });
        if (look.gun) { const [y, p] = (driver && (own?.id === c.id ? [own.yaw, own.pitch] : aim(driver))) || [c.yaw, 0]; look.gun.rotation.set(p - c.tilt[0] * Math.cos(y - c.yaw), y - c.yaw, 0); }
        look.glow.color.copy(driver ? c1.set(colourOf(driver)).lerp(white, 0.2) : c1.set(IDLE)).multiplyScalar(c.boosting ? 1.8 : driver ? 1.1 : 0.7 + 0.2 * Math.sin(now / 500 + c.id));
        if (c.hp < K.hp * 0.4 && (c.puff += dt) > (c.hp < K.hp * 0.2 ? 0.06 : 0.14)) { c.puff = 0; smoke(V.spot(c, [0, K.high, K.long * 0.5]), c.hp < K.hp * 0.2); }
        // its engine, heard while somebody drives
        const { muted } = sound(), loud = driver && !muted ? Math.min(1, 8 / (4 + g.position.distanceTo(seen()))) : 0;
        if (loud > 0.05) { c.hum ??= engine(); const pull = Math.min(1, speed / K.top); c.hum?.set(K.hover ? 120 + 150 * pull + (c.boosting ? 90 : 0) : 42 + 62 * pull, 260 + 900 * pull + (c.boosting ? 900 : 0), (K.hover ? 0.045 : 0.075) * (0.5 + 0.5 * pull) * loud); } else if (c.hum) { c.hum.stop(); c.hum = null; }
      }
    },
    // the end of the gun on the roof of whatever this player drives, or null
    tip(id) { const c = [...cars.values()].find((c) => c.seats?.[0] === id); if (!c?.look.gun) return null; c.look.g.updateMatrixWorld(); return c.look.gun.localToWorld(new THREE.Vector3(0, 0, TIP)); },
    // a shot from the pods of the bike this player drives: the flash, and where it leaves from; null for anyone else
    fired(id) { const c = [...cars.values()].find((c) => c.seats?.[0] === id); return c?.look.pods?.fire(new THREE.Vector3()) ?? null; },
    riding(id) { for (const c of cars.values()) { const seat = c.seats?.indexOf(id) ?? -1; if (seat >= 0) return { c, seat }; } return null; },
    // where a rider sits in the picture, which leans with the vehicle
    sit(c, seat, to) { const [x, y, z] = V.KINDS[c.kind].seats[seat]; c.look.g.updateMatrixWorld(); return to.set(x, y + (c.look.frame.position.y), z).applyMatrix4(c.look.g.matrixWorld); },
    // the one someone on foot could get into: { c, seat }
    near(p) { let best = null, least = V.REACH - 1; for (const c of cars.values()) { const seat = c.seats?.indexOf(0) ?? -1, d = V.offCar(p, c); if (seat >= 0 && d < least && Math.abs(p[1] - c.p[1]) < 2.5) { least = d; best = { c, seat }; } } return best; },
    others: (id) => [...cars.values()].filter((c) => c.id !== id).map((c) => ({ p: c.p, half: V.KINDS[c.kind].half })),
    clear() { for (const id of [...cars.keys()]) drop(id); },
  };
}
