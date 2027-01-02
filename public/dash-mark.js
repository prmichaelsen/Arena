// The Dash Beam's mark on the ground: a faint curved line where a dash would end if it were fired now, as wide as its blades reach there and
// bent back at the tips as they are. Only whoever holds the gun sees it, and only while it is ready to fire.
// Nothing here guesses: the dash is tried out on a copy of the body with the movement of shared.js, so walls, floors, slopes, steps and jump
// pads end it where they will end the real one, and so do a strike from the air and the speed power-up.
import * as S from './shared.js';
import { ACROSS, DEEP, ROW, groundLine } from './ground-line.js';

const STILL = { f: 0, s: 0, jump: false, yaw: 0 }, STEP = 1 / 60;
const SEEN = 0.016; // how thick the line is to the eye, in radians, however far off it lies
const PIECES = 5; // a blade is followed from the body out in so many straight pieces, as sim.js does for its hits
const AGAIN = 0.25; // s: nobody moved or turned, but a crate may have gone or a door opened: look again this often

// Where a dash of `e` along `d` ends: the feet `p`, which way it went `d` and the sideways `side` of the blades, and how much of its time it took, `k`.
export function dashEnd(e, w, d, yaw = 0) {
  const b = { ...e, p: [...e.p], v: [0, 0, 0] }; S.dash(b, w, d);
  const q = b.dash, flat = Math.hypot(q.d[0], q.d[2]), side = flat > 0.01 ? [-q.d[2] / flat, 0, q.d[0] / flat] : [Math.cos(yaw), 0, -Math.sin(yaw)];
  for (let t = 0; b.dash && t < 3; t += STEP) S.move(b, STILL, STEP);
  return { p: b.p, d: q.d, side, k: 1 - q.left / q.all };
}

// Lays the line for that end, seen from `eye`, into `at` and `line` (ground-line.js).
export function layMark(end, w, eye, tall, at, line) {
  const { p, d, side } = end, chest = [p[0], p[1] + tall * 0.6, p[2]], reach = S.wingAt(w, end.k);
  const blade = (s, out) => chest.map((x, i) => x + side[i] * s * out - d[i] * S.wingBack(w, out));
  const open = (s) => { // how far out a blade gets before a wall cuts it off
    for (let i = 1, a = chest; i <= PIECES; i++) { const b = blade(s, reach * i / PIECES), way = b.map((x, j) => x - a[j]), long = Math.hypot(...way), far = S.rayWorld(a, way.map((x) => x / long)); if (far < long) return reach * (i - 1 + far / long) / PIECES; a = b; }
    return reach;
  };
  const ends = { [-1]: open(-1), 1: open(1) }, flat = Math.hypot(d[0], d[2]), back = flat > 0.01 ? [-d[0] / flat, -d[2] / flat] : [side[2], -side[0]];
  // Looking down for the floor is what costs time, so it is done at every second point each way, and the points between lie half-way.
  for (let i = 0; i <= ACROSS; i += 2) {
    const u = i / ACROSS * 2 - 1, s = u < 0 ? -1 : 1, [x, y, z] = blade(s, Math.abs(u) * ends[s]);
    const under = (x, z) => S.rayWorld([x, y, z], [0, -1, 0]), slant = (x, z, floor) => Math.atan2(floor - eye[1], Math.hypot(x - eye[0], z - eye[2])); // how far below the horizon the eye sees it
    const floor = y - under(x, z), off = Math.hypot(x - eye[0], floor - eye[1], z - eye[2]);
    let thick = Math.min(8, off * 0.3, Math.max(0.2, SEEN * off * off / Math.max(0.5, eye[1] - floor))); // from the outer edge towards whoever fires, as on level ground
    const tx = x + back[0] * thick, tz = z + back[1] * thick, looks = Math.abs(slant(tx, tz, y - under(tx, tz)) - slant(x, z, floor)); if (looks > SEEN * 1.5) thick = Math.max(0.2, thick * SEEN / looks); // a slope that faces the eye shows more of it
    for (let j = 0; j <= DEEP; j += 2) {
      const n = i * ROW + j, t = thick * j / DEEP, px = x + back[0] * t, pz = z + back[1] * t, down = j ? under(px, pz) : y - floor;
      at.set([px, y - down + 0.04, pz], n * 3);
      // nothing in a wall, nor over an abyss; and fainter when the dash ends high over the ground
      line.set([u, j / DEEP, down < 0.02 || down > 60 || y - down < S.LOST ? 0 : 1 - 0.6 * Math.min(1, Math.max(0, down - 3) / 9)], n * 3);
    }
  }
  const apart = (a, b) => Math.abs(at[a * 3 + 1] - at[b * 3 + 1]) > 0.4 + Math.hypot(at[a * 3] - at[b * 3], at[a * 3 + 2] - at[b * 3 + 2]);
  const cut = []; // over an edge the line stops, and does not hang down it
  for (let i = 0; i <= ACROSS; i += 2) for (let j = 0; j <= DEEP; j += 2) { const n = i * ROW + j; if (i < ACROSS && apart(n, n + 2 * ROW)) cut.push(n, n + 2 * ROW); if (j < DEEP && apart(n, n + 2)) cut.push(n, n + 2); }
  for (const n of cut) line[n * 3 + 2] = 0;
  const between = (n, a, b) => { for (let k = n * 3; k < n * 3 + 3; k++) { at[k] = (at[k + (a - n) * 3] + at[k + (b - n) * 3]) / 2; line[k] = (line[k + (a - n) * 3] + line[k + (b - n) * 3]) / 2; } };
  for (let i = 0; i <= ACROSS; i += 2) for (let j = 1; j < DEEP; j += 2) between(i * ROW + j, i * ROW + j - 1, i * ROW + j + 1);
  for (let i = 1; i < ACROSS; i += 2) for (let j = 0; j <= DEEP; j++) between(i * ROW + j, (i - 1) * ROW + j, (i + 1) * ROW + j);
}

// Faint, and with a dark rim, so that it can be made out on snow as on a dark floor. Its ends stay clear: they say how wide the blades reach.
const FAINT = `
  void main() {
    float edge = smoothstep(0.04, 0.09, f.y) * (1.0 - smoothstep(0.38, 0.46, f.y)), rim = 1.0 - smoothstep(0.46, 0.56, f.y);
    float a = max(0.7 * edge, max(0.3 * rim, 0.16 * (1.0 - f.y))) * (1.0 - smoothstep(0.96, 1.0, abs(f.x))) * f.z;
    gl_FragColor = vec4(mix(vec3(0.02, 0.03, 0.06), colour, max(edge, step(0.56, f.y))), a * show);
  }`;

export function dashMark(scene) {
  let mesh = null, of = null, show = 0, was = '', age = 0;
  return {
    get mesh() { return mesh; },
    // aim: null for no mark, or { me, w, d, yaw, eye }: my body, the gun, which way it is aimed, and where I look from
    frame(dt, aim) {
      show = Math.min(1, Math.max(0, show + (aim ? dt / 0.15 : -dt / 0.08))); // it comes gently and goes at once when the dash sets off
      if (!aim) { if (mesh) { mesh.visible = show > 0; mesh.material.uniforms.show.value = show; } return; }
      const { me, w, d, yaw, eye } = aim;
      if (!mesh || of !== w) { if (mesh) { scene.remove(mesh); mesh.geometry.dispose(); mesh.material.dispose(); } mesh = groundLine(scene, w.colour, FAINT); of = w; was = ''; }
      mesh.visible = true; mesh.material.uniforms.show.value = show; age += dt;
      const now = [...me.p, ...d, ...eye, yaw].map((x) => x.toFixed(3)).join() + !!me.swift + !!me.low;
      if (now === was && age < AGAIN) return;
      was = now; age = 0; const { position, line } = mesh.geometry.attributes;
      layMark(dashEnd(me, w, d, yaw), w, eye, S.stature(me), position.array, line.array); position.needsUpdate = line.needsUpdate = true;
    },
  };
}
