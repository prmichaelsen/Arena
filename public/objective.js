// What the page shows of a match mode (rules in ../modes.js): circles on the ground, the relic, a mark over each of them that can be
// seen through walls and points the way from the edge of the screen, and the line of text under the score.
// The server says in every snapshot what there is, as `gm`: { left: ms of the match, pts: [[id, points]], marks: [...] and so on }.
//   a mark: { k: 'zone', p, r, by, left } or { k: 'relic', p } or { k: 'relic', by } or { k: 'titan', by }
//   (by: whose it is: a player's id, 0 for nobody, -1 for fought over), or in a team mode
//   { k: 'zone', name, p, r, team, take, off } or { k: 'bomb', p, take }: team: 0, 1, -1 for neither, -2 for fought over; take: per cent done;
//   off: not its turn; or { k: 'flag', team, base, p or by, home, left }: flag.js
import * as THREE from 'three';
import * as S from './shared.js';
import { BIG, MODES, TEAMS } from './modes.js';
import { bombModel } from './bomb-model.js';
import { flagModel, flagStatus } from './flag.js';

// Lucide's icons (ISC licence)
const ICONS = {
  zone: ['M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z', 'M5 21h14'], // crown
  relic: ['M10.5 3 8 9l4 13 4-13-2.5-6', 'M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z', 'M2 9h20'], // gem
  bomb: ['M20 13a9 9 0 1 1-18 0 9 9 0 0 1 18 0', 'M14.35 4.65 16.3 2.7a2.41 2.41 0 0 1 3.4 0l1.6 1.6a2.4 2.4 0 0 1 0 3.4l-1.95 1.95', 'm22 2-1.5 1.5'],
  home: ['M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8', 'M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
  flag: ['M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528'],
  titan: ['M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'], // shield
};
const FREE = 0xf4f7ff, FIGHT = 0xff4040, GOLD = 0xffc861;
export const clockText = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// The line under the score. `who(id)`: a name; `mine`: my id; `side`: mine in Outbreak.
export function status(mode, gm, who, mine, side) {
  const m = gm.marks?.[0];
  if (mode === 'hill' && m) return `${m.by === mine ? 'You hold the circle' : m.by > 0 ? `${who(m.by)} holds the circle` : m.by < 0 ? 'The circle is fought over' : 'Nobody is in the circle'}  ·  it moves in ${clockText(m.left)}`;
  if (mode === 'relic' && m) return m.by === mine ? 'You have the relic: stay alive' : m.by ? `${who(m.by)} has the relic` : 'The relic is there for the taking';
  if (mode === 'titan') return !m ? 'The next Titan is about to be chosen' : m.by === mine ? 'You are the Titan: every frag is a point' : `${who(m.by)} is the Titan`;
  // the team modes; `side`: my team
  if (mode === 'flag') return m ? `${flagStatus(gm, who, mine, side)}  ·  ${clockText(gm.left)}` : '';
  if (mode === 'territories') { const n = (t) => gm.marks.filter((z) => z.team === t).length, taken = gm.marks.find((z) => z.take); return `${side === undefined ? `Magenta holds ${n(0)}, cyan ${n(1)}` : `You hold ${n(side)} of ${gm.marks.length}`}${taken ? `  ·  ${taken.name} is being taken: ${taken.take}%` : ''}  ·  ${clockText(gm.left)}`; }
  const ours = gm.attack === side, team = TEAMS[gm.attack]?.name;
  if (mode === 'bomb') {
    if (!gm.round) return 'The teams swap sides';
    if (gm.planted) return `${side === undefined ? 'The bomb is planted' : ours ? 'Keep them off the bomb' : 'Defuse the bomb: stand by it'}${gm.work ? `  ·  defusing ${gm.work}%` : ''}  ·  ${clockText(gm.round)}`;
    return `${side === undefined ? `${team} attacks` : ours ? 'Attack: plant the bomb on A or B' : 'Defend A and B'}${gm.work ? `  ·  planting ${gm.work}%` : ''}  ·  ${clockText(gm.round)}`;
  }
  if (mode === 'advance') {
    if (!gm.round) return 'The teams swap sides';
    const done = gm.marks.find((z) => z.take)?.take; return `${side === undefined ? `${team} attacks ${gm.name}` : `${ours ? 'Attack: take' : 'Defend'} ${gm.name}`}${done ? `  ·  ${done}% taken` : ''}  ·  ${clockText(gm.round)}`;
  }
  if (mode === 'outbreak') return `${gm.round ? `${side === 'sick' ? 'You are infected: get close and claw' : 'Survive'}  ·  ` : ''}${gm.sick} infected  ·  ${gm.well} ${gm.well === 1 ? 'survivor' : 'survivors'}${gm.round ? `  ·  ${clockText(gm.round)}` : '  ·  next round'}`;
  return '';
}
// The line at the top: my points and the best of the others.
export function pointsLine(mode, gm, mine, who) {
  const mark = new Map(gm.pts), top = gm.pts.filter(([id]) => id !== mine).sort((a, b) => b[1] - a[1])[0];
  return `You ${mark.get(mine) ?? 0}${top ? `  ·  ${who(top[0])} ${top[1]}` : ''}  ·  first to ${MODES[mode].to}  ·  ${clockText(gm.left)}`;
}

// The edge of a circle on the ground: points round it, each at the height of the floor there.
export function outline(p, r, n = Math.max(72, Math.round(r * 12))) {
  const land = (x, z) => (S.ground?.over(x, z) ? S.ground.height(x, z) : null), onLand = land(p[0], p[2]) !== null && p[1] - land(p[0], p[2]) < 1.2;
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = i / n * 2 * Math.PI, x = p[0] + Math.sin(a) * r, z = p[2] + Math.cos(a) * r, h = land(x, z), up = Math.max(p[1] + 2.5, h === null ? -Infinity : h + 1.5), y = up - S.rayWorld([x, up, z], [0, -1, 0]);
    if (onLand && h !== null && y - h > 1.2 && Math.abs(h - p[1]) < 5) return [x, h, z]; // through a rock or a tree, not up over it
    return [x, Math.abs(y - p[1]) < (S.ground ? 3.9 : 2.4) ? y : p[1], z]; // over an edge or up a wall: level with the middle
  });
}
// a strip between two edges: pairs of points, the first of each at the bright end of the picture
function band(pairs) {
  const g = new THREE.BufferGeometry(), index = [];
  for (let i = 0; i + 1 < pairs.length; i++) index.push(2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2);
  g.setAttribute('position', new THREE.Float32BufferAttribute(pairs.flat(2), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(pairs.flatMap(() => [0, 0, 0, 1]), 2)); g.setIndex(index);
  return g;
}

// What colour a mark has. A circle that someone holds has the colour of their character, also when that is you; red is a fight, white nobody.
export const tintOf = (m, colourOf) => (m.team !== undefined ? TEAMS[m.team]?.colour ?? (m.team === -2 ? FIGHT : FREE) : m.k === 'bomb' ? 0xff8a3d : m.k === 'relic' ? GOLD : m.k === 'titan' ? 0xff8a3d : m.by < 0 ? FIGHT : m.by > 0 ? colourOf(m.by) : FREE);

// `layer`: the element the marks go in. at(id): where someone is now, as [x, y, z] of their feet, or null.
export function objectives(scene, layer, { at, colourOf, mine, camera, facing = () => 0, third = () => false }) {
  let marks = [], blink = 0; // blink: ms of one blink of the bomb
  const shown = new Map(); // key -> { group, tag, m }
  const keyOf = (m, i) => `${m.k}${i}${m.name ?? ''}`;
  // A line on the ground, a low wall of light on it, and a beam that can be seen from afar. The line and the wall follow the ground,
  // so they are laid out anew for every place.
  function ring() {
    const g = new THREE.Group(), mat = (o, extra) => new THREE.MeshBasicMaterial({ color: FREE, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, ...extra });
    const fade = document.createElement('canvas'); fade.width = 1; fade.height = 64; const c = fade.getContext('2d'), k = c.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, '#000'); k.addColorStop(1, '#fff'); c.fillStyle = k; c.fillRect(0, 0, 1, 64);
    const map = new THREE.CanvasTexture(fade), wall = new THREE.Mesh(new THREE.BufferGeometry(), mat(0.4, { map })), line = new THREE.Mesh(new THREE.BufferGeometry(), mat(0.8)), beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), mat(0.13, { map }));
    let laid = '';
    g.add(wall, beam, line);
    g.userData = { mats: [wall.material, beam.material, line.material], wall, beam, lay(p, r) {
      if (laid === `${p} ${r}`) return; laid = `${p} ${r}`;
      const at = outline(p, r); wall.geometry.dispose(); line.geometry.dispose();
      wall.geometry = band(at.map(([x, y, z]) => [[x, y, z], [x, y + 2, z]])); line.geometry = band(at.map(([x, y, z]) => [r - 0.09, r + 0.09].map((q) => [p[0] + (x - p[0]) * q / r, y + 0.05, p[2] + (z - p[2]) * q / r])));
      { const w = Math.min(0.7, r * 0.1); beam.scale.set(w, 60, w); } beam.position.set(p[0], p[1] + 30, p[2]);
    } };
    return g;
  }
  function gem() {
    const g = new THREE.Group(), stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.3).scale(1, 1.5, 1), new THREE.MeshPhongMaterial({ color: GOLD, emissive: 0xc77b1a, specular: 0xffffff, shininess: 90, flatShading: true }));
    const hoops = [0.5, 0.62].map((r, i) => { const h = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 6, 48), new THREE.MeshBasicMaterial({ color: i ? 0xfff1cf : 0xffd98a })); return h; });
    g.add(stone, ...hoops); g.userData = { mats: [], stone, hoops }; return g;
  }
  function tag(k) {
    const d = document.createElement('div'), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), b = document.createElement('b');
    d.className = `goal ${k}`; s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    if (ICONS[k]) for (const p of ICONS[k]) { const e = document.createElementNS(s.namespaceURI, 'path'); e.setAttribute('d', p); s.append(e); }
    d.append(ICONS[k] ? s : document.createElement('i'), b); layer.append(d); return d;
  }
  function gone(key) { const o = shown.get(key); if (!o) return; o.tag.remove(); if (o.group) { scene.remove(o.group); o.group.traverse((x) => { x.geometry?.dispose(); x.material?.map?.dispose(); x.material?.dispose(); }); } shown.delete(key); }
  const tint = (m) => tintOf(m, colourOf);
  const v = new THREE.Vector3();
  return {
    set(list = [], left = 0) {
      marks = list; const got = list.find((m) => m.k === 'flag' && m.by && m.by === mine()), base = got && list[1 - got.team].base;
      if (got) marks = [...list.map((m) => (m === got ? m : { ...m, goal: true, quiet: m.home })), { k: 'home', team: 1 - got.team, p: base }]; // I carry their flag: where to?
      blink = Math.max(140, left / 30); },
    // whether someone is drawn bigger, as the Titan is
    size: (id) => (marks.some((m) => m.k === 'titan' && m.by === id) ? BIG : 1),
    frame(now, on) { // `on`: in a match, so the marks are wanted
      const keys = new Set(on ? marks.map(keyOf) : []);
      for (const key of [...shown.keys()]) if (!keys.has(key)) gone(key);
      if (!on) return;
      marks.forEach((m, i) => {
        const key = keyOf(m, i); let o = shown.get(key);
        if (!o) { o = { tag: tag(m.name ? 'letter' : m.k), group: m.k === 'zone' ? ring() : m.k === 'bomb' ? bombModel() : m.k === 'relic' ? gem() : m.k === 'flag' ? flagModel(m.team, ring()) : null }; if (o.group) scene.add(o.group); shown.set(key, o); }
        const own = m.by > 0 && m.by === mine() && m.k !== 'zone', p = m.p ?? at(m.by), hue = tint(m), css = `#${hue.toString(16).padStart(6, '0')}`;
        if (o.group) {
          o.group.visible = m.k === 'flag' || (!!p && !own);
          if (m.k === 'flag') o.group.userData.show(m, p, { yaw: m.by ? facing(m.by) : 0, own, third: third(), now, eye: camera.position });
          if (p && m.k === 'zone') { o.group.userData.lay(p, m.r); for (const x of o.group.userData.mats) { x.color.set(hue); if (hue === FREE) x.color.multiplyScalar(0.5); if (m.off) x.color.multiplyScalar(0.3); } } // white glares
          if (p && m.k === 'zone') { const c = camera.position, near = Math.hypot(c.x - p[0], c.z - p[2]) < m.r + 0.6 && Math.abs(c.y - p[1]) < 5; o.inside = near; o.group.userData.wall.material.opacity = near ? Math.min(0.3, 0.024 * m.r) : 0.4; o.group.userData.beam.visible = !near; } // from inside it must not hide the fight
          if (p && m.k === 'bomb') { o.group.position.set(...p); o.group.userData.lamp.color.set(now % (blink || 900) < (blink || 900) / 2 ? 0xffe2b0 : 0xff5a14); }
          if (p && m.k === 'relic') { const { stone, hoops } = o.group.userData; o.group.position.set(p[0], p[1] + (m.by ? 2.95 : 1.1) + Math.sin(now / 500) * 0.12, p[2]); stone.rotation.y = now / 900; hoops[0].rotation.set(now / 1100, now / 700, 0); hoops[1].rotation.set(now / 1500, 1 - now / 900, 0.6); }
        }
        const t = o.tag.style; if (!p || own || o.inside || m.quiet) { t.display = 'none'; return; }
        // over it on the screen, or at the edge on the side it is on
        v.set(p[0], p[1] + (m.k === 'zone' ? 4.2 : m.by ? 3.5 : m.k === 'flag' || m.k === 'home' ? 3.1 : 2.1), p[2]); const far = Math.round(Math.hypot(...['x', 'y', 'z'].map((a) => v[a] - camera.position[a])));
        v.applyMatrix4(camera.matrixWorldInverse); const back = v.z > 0; if (back) v.z = -Math.max(0.1, v.z); v.applyMatrix4(camera.projectionMatrix); // behind me: the same side, pushed to the edge
        const rim = Math.min(innerWidth < 700 ? 0.82 : 0.92, m.k === 'home' ? 1 - 150 / innerWidth : 1), k = Math.max(Math.abs(v.x) / rim, Math.abs(v.y) / 0.78), out = back || k > 1; if (out) { v.x /= k || 1; v.y /= k || 1; if (m.k === 'flag' || m.k === 'home') v.y += (m.k === 'home' ? 92 : m.team ? -28 : 28) / innerHeight * 2; } // all may be the same way: one above the other
        t.display = ''; t.color = css; t.transform = `translate(-50%,-50%) translate(${((v.x + 1) * innerWidth / 2).toFixed(1)}px, ${((1 - v.y) * innerHeight / 2).toFixed(1)}px)`; o.tag.classList.toggle('out', out);
        const text = m.take ? `${m.take}%` : m.k === 'home' ? `HOME ${far} m` : `${far} m`; if (o.tag.lastChild.textContent !== text) o.tag.lastChild.textContent = text;
        if (m.name && o.tag.firstChild.textContent !== m.name) o.tag.firstChild.textContent = m.name;
        o.tag.classList.toggle('rest', !!m.off);
      });
    },
    clear() { for (const key of [...shown.keys()]) gone(key); },
  };
}
