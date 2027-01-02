// How the vehicles look and sound (they are driven by vehicles.js, their rules are in ../cars.js), and where each one is:
// drawn a moment in the past from what the server says, or straight from this page for the one being driven here.
// The bike's body is made here from plain shapes, merged by surface, so that it costs a handful of draw calls; the buggy is in buggy-body.js.
import * as THREE from 'three';
import { headlights } from './headlights.js';
import { phone, use } from './graphics.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as S from './shared.js';
import * as V from './vehicles.js';
import { bikeGun } from './bike-gun.js';
import { bikeBody } from './bike-body.js';
import { bikeJets } from './bike-jets.js';
import { buggyGun } from './buggy-gun.js';
import { buggyBody } from './buggy-body.js';
import { raise } from './tumble.js';

const HULL = 0xa9b4c4, DARK = 0x353c4b, IDLE = 0xffb23f; // IDLE: its lights with nobody in it; ridden, they take the driver's colour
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

let shapes = null;
const SHAPES = () => (shapes ??= {
  buggy: { gun: [0, 2.36, 1.22] }, // where its gun turns; the gun itself is in buggy-gun.js, and the body with its wheels in buggy-body.js
  bike: {
    body: { // shown until its model has loaded (bike-body.js)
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
    pods: true, lift: 0.28, // pods: its guns, in bike-gun.js
  },
});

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
  const frame = new THREE.Group(), plain = new THREE.Group(); frame.position.y = shape.lift ?? 0; g.add(frame); frame.add(plain); if (shape.body) put(shape.body, plain);
  let gun = null; if (shape.gun) { gun = new THREE.Group(); gun.rotation.order = 'YXZ'; gun.position.set(...shape.gun); frame.add(gun); }
  const pods = shape.pods ? bikeGun(frame) : null, block = gun && buggyGun(gun), body = kind === 'buggy' ? buggyBody(g, frame, glow) : bikeBody(frame, glow, plain);
  const beams = headlights(frame, shape.beam?.[0] ?? (kind === 'buggy' ? 1.95 : 1.4), kind === 'buggy' ? 0.62 : 0.5);
  return { g, frame, gun, block, pods, beams, jets: kind === 'bike' ? bikeJets(g, frame) : null, wheels: body.wheels ?? [], glow, dispose() { for (const m of own) m.dispose(); for (const x of [pods, block, body]) x?.dispose(); } };
}

// sound: () => ({ ac, master, muted }); colourOf(id): a player's colour; hurtAt(p): called now and then for one that smokes
export function garage(scene, { sound, colourOf, smoke, seen }) {
  const cars = new Map(), white = new THREE.Color(0xffffff), c1 = new THREE.Color();
  const small = phone();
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
    // what the server says: rows of [id, x, y, z, yaw, hp, seats, vx, vy, vz, boosting, and while a blast has it off level: pitch, roll]
    snap(t, rows = []) {
      for (const id of [...cars.keys()]) if (!rows.some((r) => r[0] === id) || cars.get(id).kind !== kindOf(id)) drop(id);
      for (const [id, x, y, z, yaw, hp, seats, vx, vy, vz, boosting, pitch = 0, roll = 0] of rows) {
        const kind = kindOf(id); if (!kind) continue;
        let c = cars.get(id);
        if (!c) { cars.set(id, c = { id, kind, snaps: [], look: model(kind), p: [x, y, z], yaw, v: [vx, vy, vz], tilt: [0, 0], turn: 0, puff: 0 }); c.look.g.position.set(x, y, z); c.look.g.rotation.y = yaw; scene.add(c.look.g); }
        Object.assign(c, { hp, seats, boosting });
        c.snaps.push({ t, p: [x, y, z], yaw, v: [vx, vy, vz], lean: [pitch, roll] }); if (c.snaps.length > 20) c.snaps.shift();
      }
    },
    // `own`: { id, car, yaw, pitch } for the one driven on this page; aim(id): where a player aims, [yaw, pitch]
    frame(t, dt, now, own, aim) {
      const few = small || !use.dust; // as little as will do of what is only for show
      for (const c of cars.values()) {
        const { look } = c, K = V.KINDS[c.kind], was = c.yaw;
        if (own?.id === c.id) { c.p = [...own.car.p]; c.yaw = own.car.yaw; c.v = own.car.v; c.boosting = own.car.boosting; c.lean = own.car.reel?.lean ?? [0, 0]; } else {
          const s = c.snaps; let i = s.length - 1; while (i > 0 && s[i].t > t) i--;
          const a = s[i], b = s[i + 1] ?? a, k = a === b ? 0 : Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t)));
          c.p = a.p.map((x, j) => x + (b.p[j] - x) * k); c.yaw = a.yaw + Math.atan2(Math.sin(b.yaw - a.yaw), Math.cos(b.yaw - a.yaw)) * k; c.v = b.v; c.lean = a.lean.map((x, j) => x + (b.lean[j] - x) * k);
        }
        const g = look.g, near = g.position.distanceTo(seen()) < 120, [fx, fz] = V.ahead(c.yaw), along = c.v[0] * fx + c.v[2] * fz, speed = Math.hypot(c.v[0], c.v[2]), driver = c.seats?.[0];
        const spin = Math.atan2(Math.sin(c.yaw - was), Math.cos(c.yaw - was)) / Math.max(dt, 0.001); c.turn += (Math.max(-3, Math.min(3, spin)) - c.turn) * Math.min(1, 8 * dt);
        // lie along the ground, or in the air along the flight
        const gap = c.p[1] - floor(c, 0, 0); let up = Math.atan2(c.v[1], Math.max(6, Math.abs(along))) * 0.5, roll = 0;
        if (gap < 0.5 && near) { up = Math.atan2(floor(c, 0, -K.long * 0.7) - floor(c, 0, K.long * 0.7), K.long * 1.4); roll = Math.atan2(floor(c, K.wide * 0.8, 0) - floor(c, -K.wide * 0.8, 0), K.wide * 1.6); }
        const ease = Math.min(1, (gap < 0.5 ? 12 : 4) * dt), most = (x) => Math.max(-0.8, Math.min(0.8, x)); c.tilt[0] += (most(up) - c.tilt[0]) * ease; c.tilt[1] += (most(roll) - c.tilt[1]) * ease;
        g.position.set(...c.p); g.position.y += raise(c.lean, K, gap); g.rotation.set(c.tilt[0] + c.lean[0], c.yaw, c.tilt[1] + c.lean[1]); // tipped by a blast: tumble.js
        if (K.hover) { look.frame.rotation.z = c.turn * 0.16; look.frame.position.y = 0.28 + Math.sin(now / 330 + c.id) * 0.04; look.frame.rotation.x = -Math.max(-0.12, Math.min(0.12, along * 0.004)); } else look.frame.rotation.z = -c.turn * Math.min(1, speed / 15) * 0.05;
        look.beams.visible = use.beams && (!!driver || !look.beams.userData.drawn); // once by itself, so that getting in does not wait for the shader
        look.pods?.frame(dt); look.block?.frame(dt); look.jets?.frame({ driver, boosting: c.boosting, speed, top: K.top, gap }, dt, now / 1000, few);
        look.wheels.forEach(({ hub, w }, i) => { if (i < 2) hub.rotation.y = Math.max(-0.5, Math.min(0.5, c.turn * 0.35 * Math.sign(along || 1))); w.rotation.x -= along * dt / 0.56; });
        if (look.gun) { const [y, p] = (driver && (own?.id === c.id ? [own.yaw, own.pitch] : aim(driver))) || [c.yaw, 0]; look.gun.rotation.set(p - (c.tilt[0] + c.lean[0]) * Math.cos(y - c.yaw), y - c.yaw, 0); }
        look.glow.color.copy(driver ? c1.set(colourOf(driver)).lerp(white, 0.2) : c1.set(IDLE)).multiplyScalar(c.boosting ? 1.8 : driver ? 1.1 : 0.7 + 0.2 * Math.sin(now / 500 + c.id));
        if (c.hp < K.hp * 0.4 && (c.puff += dt) > (c.hp < K.hp * 0.2 ? 0.06 : 0.14)) { c.puff = 0; smoke(V.spot(c, [0, K.high, K.long * 0.5]), c.hp < K.hp * 0.2); }
        // its engine, heard while somebody drives
        const { muted } = sound(), loud = driver && !muted ? Math.min(1, 8 / (4 + g.position.distanceTo(seen()))) : 0;
        if (loud > 0.05) { c.hum ??= engine(); const pull = Math.min(1, speed / K.top); c.hum?.set(K.hover ? 120 + 150 * pull + (c.boosting ? 90 : 0) : 42 + 62 * pull, 260 + 900 * pull + (c.boosting ? 900 : 0), (K.hover ? 0.045 : 0.075) * (0.5 + 0.5 * pull) * loud); } else if (c.hum) { c.hum.stop(); c.hum = null; }
      }
    },
    // the end of barrel n of the gun on the roof of whatever this player drives, or null; the first one of a volley sets off the flash
    tip(id, n = 0) { const c = [...cars.values()].find((c) => c.seats?.[0] === id); if (!c?.look.block) return null; if (!n) c.look.block.fire(); return c.look.block.tip(n); },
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
