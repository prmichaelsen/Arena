// What the page shows of a match mode (rules in ../modes.js): circles on the ground, the relic, a mark over each of them that can be
// seen through walls and points the way from the edge of the screen, and the line of text under the score.
// The server says in every snapshot what there is, as `gm`: { left: ms of the match, pts: [[id, points]], marks: [...] and so on }.
//   a mark: { k: 'zone', p, r, by, left } or { k: 'relic', p } or { k: 'relic', by } or { k: 'titan', by }
//   (by: whose it is: a player's id, 0 for nobody, -1 for fought over)
import * as THREE from 'three';
import { BIG, MODES } from './modes.js';

// Lucide's icons (ISC licence)
const ICONS = {
  zone: ['M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z', 'M5 21h14'], // crown
  relic: ['M10.5 3 8 9l4 13 4-13-2.5-6', 'M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z', 'M2 9h20'], // gem
  titan: ['M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'], // shield
};
const FREE = 0xf4f7ff, MINE = 0xffd21f, FIGHT = 0xff4040, GOLD = 0xffc861;
export const clockText = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// The line under the score. `who(id)`: a name; `mine`: my id; `side`: mine in Outbreak.
export function status(mode, gm, who, mine, side) {
  const m = gm.marks?.[0];
  if (mode === 'hill' && m) return `${m.by === mine ? 'You hold the circle' : m.by > 0 ? `${who(m.by)} holds the circle` : m.by < 0 ? 'The circle is fought over' : 'Nobody is in the circle'}  ·  it moves in ${clockText(m.left)}`;
  if (mode === 'relic' && m) return m.by === mine ? 'You have the relic: stay alive' : m.by ? `${who(m.by)} has the relic` : 'The relic is there for the taking';
  if (mode === 'titan') return !m ? 'The next Titan is about to be chosen' : m.by === mine ? 'You are the Titan: every frag is a point' : `${who(m.by)} is the Titan`;
  if (mode === 'outbreak') return `${gm.round ? `${side === 'sick' ? 'You are infected: get close and claw' : 'Survive'}  ·  ` : ''}${gm.sick} infected  ·  ${gm.well} ${gm.well === 1 ? 'survivor' : 'survivors'}${gm.round ? `  ·  ${clockText(gm.round)}` : '  ·  next round'}`;
  return '';
}
// The line at the top: my points and the best of the others.
export function pointsLine(mode, gm, mine, who) {
  const mark = new Map(gm.pts), top = gm.pts.filter(([id]) => id !== mine).sort((a, b) => b[1] - a[1])[0];
  return `You ${mark.get(mine) ?? 0}${top ? `  ·  ${who(top[0])} ${top[1]}` : ''}  ·  first to ${MODES[mode].to}  ·  ${clockText(gm.left)}`;
}

// `layer`: the element the marks go in. at(id): where someone is now, as [x, y, z] of their feet, or null.
export function objectives(scene, layer, { at, colourOf, mine, camera }) {
  let marks = [];
  const shown = new Map(); // key -> { group, tag, m }
  const keyOf = (m, i) => `${m.k}${i}`;
  function ring() { // a line on the ground, a low wall of light on it, and a beam that can be seen from afar
    const g = new THREE.Group(), mat = (o, extra) => new THREE.MeshBasicMaterial({ color: FREE, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, ...extra });
    const fade = document.createElement('canvas'); fade.width = 1; fade.height = 64; const c = fade.getContext('2d'), k = c.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, '#000'); k.addColorStop(1, '#fff'); c.fillStyle = k; c.fillRect(0, 0, 1, 64);
    const map = new THREE.CanvasTexture(fade), wall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 64, 1, true), mat(0.5, { map })), beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 24, 1, true), mat(0.16, { map }));
    const line = new THREE.Mesh(new THREE.TorusGeometry(1, 0.012, 6, 96).rotateX(Math.PI / 2), mat(1));
    g.add(wall, beam, line); g.userData = { mats: [wall.material, beam.material, line.material], wall, beam, size(r) { wall.scale.set(r, 3.4, r); wall.position.y = 0.5; beam.scale.set(r * 0.12, 60, r * 0.12); beam.position.y = 30; line.scale.set(r, 3, r); line.position.y = 0.06; } };
    return g;
  }
  function gem() {
    const g = new THREE.Group(), stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.3).scale(1, 1.5, 1), new THREE.MeshPhongMaterial({ color: GOLD, emissive: 0xc77b1a, specular: 0xffffff, shininess: 90, flatShading: true }));
    const hoops = [0.5, 0.62].map((r, i) => { const h = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 6, 48), new THREE.MeshBasicMaterial({ color: i ? 0xfff1cf : 0xffd98a })); return h; });
    g.add(stone, ...hoops); g.userData = { mats: [], stone, hoops }; return g;
  }
  function tag(k) {
    const d = document.createElement('div'), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), b = document.createElement('b');
    d.className = 'goal'; s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    for (const p of ICONS[k]) { const e = document.createElementNS(s.namespaceURI, 'path'); e.setAttribute('d', p); s.append(e); }
    d.append(s, b); layer.append(d); return d;
  }
  function gone(key) { const o = shown.get(key); if (!o) return; o.tag.remove(); if (o.group) { scene.remove(o.group); o.group.traverse((x) => { x.geometry?.dispose(); x.material?.map?.dispose(); x.material?.dispose(); }); } shown.delete(key); }
  const tint = (m) => (m.k === 'relic' ? GOLD : m.k === 'titan' ? 0xff8a3d : m.by === mine() ? MINE : m.by < 0 ? FIGHT : m.by > 0 ? colourOf(m.by) : FREE);
  const v = new THREE.Vector3();
  return {
    set(list = []) { marks = list; },
    // whether someone is drawn bigger, as the Titan is
    size: (id) => (marks.some((m) => m.k === 'titan' && m.by === id) ? BIG : 1),
    frame(now, on) { // `on`: in a match, so the marks are wanted
      const keys = new Set(on ? marks.map(keyOf) : []);
      for (const key of [...shown.keys()]) if (!keys.has(key)) gone(key);
      if (!on) return;
      marks.forEach((m, i) => {
        const key = keyOf(m, i); let o = shown.get(key);
        if (!o) { o = { tag: tag(m.k), group: m.k === 'zone' ? ring() : m.k === 'relic' ? gem() : null }; if (o.group) scene.add(o.group); shown.set(key, o); }
        const own = m.by > 0 && m.by === mine() && m.k !== 'zone', p = m.p ?? at(m.by), hue = tint(m), css = `#${hue.toString(16).padStart(6, '0')}`;
        if (o.group) {
          o.group.visible = !!p && !own;
          if (p && m.k === 'zone') { o.group.position.set(...p); o.group.userData.size(m.r); for (const x of o.group.userData.mats) x.color.set(hue); }
          if (p && m.k === 'zone') { const c = camera.position, near = Math.hypot(c.x - p[0], c.z - p[2]) < m.r + 0.6 && Math.abs(c.y - p[1]) < 5; o.inside = near; o.group.userData.wall.material.opacity = near ? 0.14 : 0.5; o.group.userData.beam.visible = !near; } // from inside it must not hide the fight
          if (p && m.k === 'relic') { const { stone, hoops } = o.group.userData; o.group.position.set(p[0], p[1] + (m.by ? 2.95 : 1.1) + Math.sin(now / 500) * 0.12, p[2]); stone.rotation.y = now / 900; hoops[0].rotation.set(now / 1100, now / 700, 0); hoops[1].rotation.set(now / 1500, 1 - now / 900, 0.6); }
        }
        const t = o.tag.style; if (!p || own || o.inside) { t.display = 'none'; return; }
        // over it on the screen, or at the edge on the side it is on
        v.set(p[0], p[1] + (m.k === 'zone' ? 4.2 : m.by ? 3.5 : 2.1), p[2]); const far = Math.round(Math.hypot(...['x', 'y', 'z'].map((a) => v[a] - camera.position[a])));
        v.applyMatrix4(camera.matrixWorldInverse); const back = v.z > 0; if (back) v.z = -Math.max(0.1, v.z); v.applyMatrix4(camera.projectionMatrix); // behind me: the same side, pushed to the edge
        const rim = innerWidth < 700 ? 0.82 : 0.92, k = Math.max(Math.abs(v.x) / rim, Math.abs(v.y) / 0.78), out = back || k > 1; if (out) { v.x /= k || 1; v.y /= k || 1; }
        t.display = ''; t.color = css; t.transform = `translate(-50%,-50%) translate(${((v.x + 1) * innerWidth / 2).toFixed(1)}px, ${((1 - v.y) * innerHeight / 2).toFixed(1)}px)`; o.tag.classList.toggle('out', out);
        const text = `${far} m`; if (o.tag.lastChild.textContent !== text) o.tag.lastChild.textContent = text;
      });
    },
    clear() { for (const key of [...shown.keys()]) gone(key); },
  };
}
