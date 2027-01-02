// @scry.entry
// id: code.arena-board-look~c2edfdd0
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arenacraft", "arenacraft", "topic:practice-boards", "practice-boards", "target-practice", "three-js", "tutorial"]
// summary: >
//   Draws ArenaCraft's practice boards: yellow with a black edge and a crash test mark, plain or as the outline of a soldier, with the slot or the rail they stand on, a bar over them that fills,
//   and a lit state. tell() sets bar and light from the page alone, plateOf() gives the board as the player sees it, to ask whether the crosshair is on it. Also: board-look.js, boardLook,
//   progress bar on a target, glowing target, target practice, rail on the floor.
// rationale: >
//   The shape is made from the same numbers that shots are checked with (board.js), so that what is drawn is what is hit.
// applies: >
//   changing how a practice board looks, filling the bar over a board from a tutorial step, lighting a board up, asking whether the crosshair is on a board
// seeded_questions:
//   - "How does a tutorial step fill the bar on a board?"
//   - "How do I light up a practice board?"
//   - "arenacraft board bar lit tell plateOf"
// @scry.entry.end
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { SHAPES, THICK, plate } from './board.js';
import { flasher } from './soldier.js';

const YELLOW = '#ffc21f', BLACK = '#14161c', LIT = 0x7dff5a, GLOW = 0.35, PLAIN = new THREE.Color(1, 1, 1), GREEN = new THREE.Color(0.2, 1.2, 1); // times the yellow of the painting that is green, and its black stays dark

function paint(b) { // both faces: black, and everything a little inside its edge yellow, with the mark of a crash test dummy
  const { parts, head } = SHAPES[b.shape] ?? SHAPES.plain, k = Math.min(128, 512 / Math.max(b.w, b.h)), c = document.createElement('canvas'), g = c.getContext('2d'), edge = Math.min(0.07, b.w * 0.06) * k; c.width = Math.ceil(b.w * k); c.height = Math.ceil(b.h * k);
  g.fillStyle = BLACK; g.fillRect(0, 0, c.width, c.height); g.fillStyle = YELLOW;
  for (const [x0, y0, x1, y1] of parts) g.fillRect((x0 + 0.5) * b.w * k + edge, (1 - y1) * b.h * k + edge, (x1 - x0) * b.w * k - 2 * edge, (y1 - y0) * b.h * k - 2 * edge);
  const disc = (y, r, fill) => { g.fillStyle = fill; g.beginPath(); g.arc(c.width / 2, (1 - y) * b.h * k, r * k, 0, 7); g.fill(); };
  const mark = (y, r) => { disc(y, r * 1.16, BLACK); for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? YELLOW : BLACK; g.beginPath(); g.moveTo(c.width / 2, (1 - y) * b.h * k); g.arc(c.width / 2, (1 - y) * b.h * k, r * k, i * Math.PI / 2, (i + 1) * Math.PI / 2); g.fill(); } };
  if (head) { disc(head[0], head[1] * b.h - edge / k, YELLOW); mark(head[0], head[1] * b.h * 0.45); mark(0.63, Math.min(0.09 * b.h, 0.22 * b.w)); } else mark(0.5, 0.27 * Math.min(b.w, b.h));
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function shape(b) { // its parts, each with the piece of the painting that belongs there
  const { parts, head } = SHAPES[b.shape] ?? SHAPES.plain;
  const all = parts.map(([x0, y0, x1, y1]) => new THREE.BoxGeometry((x1 - x0) * b.w, (y1 - y0) * b.h, THICK).translate((x0 + x1) / 2 * b.w, (y0 + y1) / 2 * b.h, 0));
  if (head) all.push(new THREE.CylinderGeometry(head[1] * b.h, head[1] * b.h, THICK, 28).rotateX(Math.PI / 2).translate(0, head[0] * b.h, 0));
  for (const g of all) { const { position: p, uv } = g.attributes; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / b.w + 0.5, p.getY(i) / b.h); }
  return mergeGeometries(all);
}
function track(b) { // what it stands in: a slot in the floor, or a rail from end to end
  const long = b.to ? Math.hypot(b.to[0] - b.at[0], b.to[2] - b.at[2]) : 0; if (!long) return null;
  const rail = (side) => new THREE.BoxGeometry(long + 0.3, 0.05, 0.06).translate(0, 0.025, side * 0.14), stop = (end) => new THREE.BoxGeometry(0.12, 0.12, 0.5).translate(end * (long / 2 + 0.2), 0.06, 0);
  const m = new THREE.Mesh(mergeGeometries([rail(1), rail(-1), stop(1), stop(-1)]), new THREE.MeshLambertMaterial({ color: 0x8a93a8, emissive: 0x8a93a8, emissiveIntensity: 0.25 }));
  m.position.set((b.at[0] + b.to[0]) / 2, (b.at[1] + b.to[1]) / 2, (b.at[2] + b.to[2]) / 2); m.rotation.set(0, Math.atan2(b.at[2] - b.to[2], b.to[0] - b.at[0]), Math.atan2(b.to[1] - b.at[1], long), 'YXZ'); return m;
}
function bar(b) { // over its top, from left to right for whoever it faces
  const wide = Math.min(1.8, Math.max(0.8, b.w)), g = new THREE.Group(), flat = (w, h, c, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h).rotateY(Math.PI), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.z = z; g.add(m); return m; };
  flat(wide + 0.1, 0.26, 0x0b0d14, 0); const fill = flat(wide, 0.16, YELLOW, -0.02); g.position.y = b.h + 0.3; g.visible = false;
  return { g, set(k, c) { g.visible = k !== undefined; if (!g.visible) return; fill.visible = k > 0; fill.scale.x = Math.max(0.001, k); fill.position.x = wide / 2 * (1 - k); fill.material.color.set(c); } };
}

// see(): once a frame for each board there is. tell(id, { full, lit }): bar and light from this page, over what the server says of them; tell(id) takes that back. frame(): after all see().
export function boardLook(scene) {
  const about = new Map(), told = new Map();
  const clear = (o) => o.traverse((x) => { x.geometry?.dispose(); x.material?.map?.dispose(); x.material?.dispose(); });
  const gone = (id) => { const c = about.get(id); scene.remove(c.all); clear(c.all); about.delete(id); };
  function make(b) {
    const all = new THREE.Group(), stand = new THREE.Group(), map = paint(b), face = new THREE.MeshLambertMaterial({ map, emissive: 0xffffff, emissiveMap: map, emissiveIntensity: GLOW }), flash = flasher([face]), meter = bar(b), rail = track(b);
    stand.rotation.order = 'YXZ'; stand.add(new THREE.Mesh(shape(b), face), meter.g); all.add(stand); if (rail) all.add(rail); scene.add(all); return { all, stand, face, flash, meter };
  }
  const kept = (b) => JSON.stringify([b.w, b.h, b.shape, b.to && b.at, b.to]);
  return {
    see(id, b, p, yaw, lean, hp, hit) {
      const key = kept(b); let c = about.get(id); if (c && c.key !== key) { gone(id); c = null; } if (!c) about.set(id, c = { ...make(b), key });
      const own = told.get(id), lit = own?.lit ?? b.lit, full = own?.full ?? b.full ?? (b.hp && hp < b.hp ? Math.max(0, hp / b.hp) : undefined);
      Object.assign(c, { seen: true, b, pose: { p, yaw, lean } }); c.stand.position.set(...p); c.stand.rotation.set(lean, yaw, 0); c.flash(hit);
      c.face.color.copy(lit ? GREEN : PLAIN); c.face.emissive.copy(c.face.color); c.face.emissiveIntensity = lit ? 0.6 : GLOW; c.meter.set(lean < 0.5 ? full : undefined, lit ? LIT : YELLOW);
    },
    frame() { for (const [id, c] of about) if (c.seen) c.seen = false; else gone(id); },
    tell(id, what) { if (what) told.set(id, what); else told.delete(id); },
    plateOf(id) { const c = about.get(id); return c ? plate(c.b, c.pose) : undefined; }, // as it is drawn now
    dispose() { for (const id of [...about.keys()]) gone(id); },
  };
}
