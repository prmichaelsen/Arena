// @scry.entry
// id: code.arena-objective-marks~ccc8a01c
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:objective-marks", "objective-marks", "topic:match-modes", "match-modes"]
// summary: >
//   Shows ArenaCraft's match modes on the page: the circles, the relic, the bomb and the flags in the level, the mark over each with its distance, and the line of text under the score. The circles of Territories and Advance have marks in the form of the flags' (place-mark.js). tintOf() says what colour a mark has: its team's, red for a fight, white for nobody. Also: objective.js, objectives(), status, pointsLine (King of the Hill's points with one decimal), FIGHT, FREE, held zone colour, how strong the ring's wall is from inside and outside.
// applies: >
//   adding a match mode, changing the marks or the line under the score, changing the colour of a held circle
// seeded_questions:
//   - "What decides the colour of a held zone in ArenaCraft?"
//   - "arena objective marks line under the score code"
// @scry.entry.end
// What the page shows of a match mode (rules in ../modes.js): circles on the ground, the relic, a mark over each of them that can be
// seen through walls and points the way from the edge of the screen (way-arrows.js), and the line of text under the score.
// The server says in every snapshot what there is, as `gm`: { left: ms of the match, pts: [[id, points]], marks: [...] and so on }.
//   a mark: { k: 'zone', p, r, by, left } or { k: 'relic', p } or { k: 'relic', by } or { k: 'titan', by }
//   (by: whose it is: a player's id, 0 for nobody, -1 for fought over), or in a team mode
//   { k: 'zone', name, p, r, team, take, taker, off } or { k: 'bomb', p or by, left, planted, take, off }: bomb.js; team: 0, 1, -1 for neither, -2 for fought over; take: per cent done, taker: by which team;
//   off: not its turn; or { k: 'human', by, near }: a survivor, as the infected see them: survivors.js; or { k: 'flag', team, base, p or by, home, left }: flag.js
import * as S from './shared.js';
import * as THREE from 'three';
import { BIG, MODES, TEAMS, pointsText } from './modes.js';
import { bombModel } from './bomb-model.js';
import { beside, bombFace, bombPose, bombStatus } from './bomb.js';
import { flagModel, flagStatus } from './flag.js';
import { hillLight } from './hill-blink.js';
import { foesLine, teamLine } from './firefight.js';
import { ICONS as FIRE } from './firefight-page.js';
import { pin, pinned, words } from './place-mark.js';
import { FREE, ring } from './ring.js';
import { roleOf } from './round-break.js';
import { TOP, inView, pointAt } from './survivors.js';
import { aim, badge, edges, hudOf, seek, spread } from './way-arrows.js';
export { outline } from './ring.js';

// Lucide's icons (ISC licence)
export const ICONS = {
  vein: FIRE.vein, foe: FIRE.foe, // the firefight's
  zone: ['M11.562 3.266a.5.5 0 0 1 .876 0L15.39 8.87a1 1 0 0 0 1.516.294L21.183 5.5a.5.5 0 0 1 .798.519l-2.834 10.246a1 1 0 0 1-.956.734H5.81a1 1 0 0 1-.957-.734L2.02 6.02a.5.5 0 0 1 .798-.519l4.276 3.664a1 1 0 0 0 1.516-.294z', 'M5 21h14'], // crown
  relic: ['M10.5 3 8 9l4 13 4-13-2.5-6', 'M17 3a2 2 0 0 1 1.6.8l3 4a2 2 0 0 1 .013 2.382l-7.99 10.986a2 2 0 0 1-3.247 0l-7.99-10.986A2 2 0 0 1 2.4 7.8l2.998-3.997A2 2 0 0 1 7 3z', 'M2 9h20'], // gem
  bomb: ['M20 13a9 9 0 1 1-18 0 9 9 0 0 1 18 0', 'M14.35 4.65 16.3 2.7a2.41 2.41 0 0 1 3.4 0l1.6 1.6a2.4 2.4 0 0 1 0 3.4l-1.95 1.95', 'm22 2-1.5 1.5'],
  home: ['M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8', 'M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z'],
  flag: ['M4 22V4a1 1 0 0 1 .4-.8A6 6 0 0 1 8 2c3 0 5 2 7.333 2q2 0 3.067-.8A1 1 0 0 1 20 4v10a1 1 0 0 1-.4.8A6 6 0 0 1 16 16c-3 0-5-2-8-2a6 6 0 0 0-4 1.528'],
  human: ['M12 21 3 5h18z'], // pointing down at them
  titan: ['M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z'], // shield
};
export const GAINED = 'You have the relic: stay alive'; // and on the card in the lower third (lower-third.js)
const FIGHT = 0xff4040, GOLD = 0xffc861;
export const clockText = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// The line under the score. `who(id)`: a name; `mine`: my id; `side`: mine in Outbreak.
export function status(mode, gm, who, mine, side) {
  const m = gm.marks?.[0];
  if (mode === 'hill' && m) return `${m.by === mine ? 'You hold the hill' : m.by > 0 ? `${who(m.by)} holds the hill` : m.by < 0 ? 'The hill is contested' : 'Nobody holds the hill'}  ·  it moves in ${clockText(m.left)}`;
  if (mode === 'relic' && m) return m.by === mine ? GAINED : m.by ? `${who(m.by)} has the relic` : 'The relic is there for the taking';
  if (mode === 'titan') return !m ? 'The next Titan is about to be chosen' : m.by === mine ? 'You are the Titan: every frag is a point' : `${who(m.by)} is the Titan`;
  if (mode === 'firefight') return teamLine(gm, mine);
  // the team modes; `side`: my team
  if (mode === 'flag') return m ? `${flagStatus(gm, who, mine, side)}  ·  ${clockText(gm.left)}` : '';
  if (mode === 'territories') { const n = (t) => gm.marks.filter((z) => z.team === t).length, taken = gm.marks.find((z) => z.take); return `${side === undefined ? `Magenta holds ${n(0)}, cyan ${n(1)}` : `You hold ${n(side)} of ${gm.marks.length}`}${taken ? `  ·  ${taken.name} is being taken: ${taken.take}%` : ''}  ·  ${clockText(gm.left)}`; }
  const ours = gm.attack === side, team = TEAMS[gm.attack]?.name;
  if (mode === 'bomb') return bombStatus(gm, who, mine, side, clockText);
  if (mode === 'advance') {
    if (!gm.round) return !gm.go ? 'The teams swap sides' : side === undefined ? `${team} attacks` : roleOf(mode, gm, side);
    const done = gm.marks.find((z) => z.take)?.take; return `${side === undefined ? `${team} attacks ${gm.name}` : `${ours ? 'Attack: take' : 'Defend'} ${gm.name}`}${done ? `  ·  ${done}% taken` : ''}  ·  ${clockText(gm.round)}`;
  }
  if (mode === 'outbreak') return `${gm.round ? `${side === 'sick' ? 'You are infected: dash at the survivors' : 'Survive'}  ·  ` : ''}${gm.sick} infected  ·  ${gm.well} ${gm.well === 1 ? 'survivor' : 'survivors'}${gm.round ? `  ·  ${clockText(gm.round)}` : '  ·  next round'}`;
  return '';
}
// The line at the top: my points and the best of the others.
export function pointsLine(mode, gm, mine, who) {
  if (mode === 'firefight') return foesLine(gm, clockText);
  const mark = new Map(gm.pts), top = gm.pts.filter(([id]) => id !== mine).sort((a, b) => b[1] - a[1])[0];
  return `You ${pointsText(mode, mark.get(mine) ?? 0)}${top ? `  ·  ${who(top[0])} ${pointsText(mode, top[1])}` : ''}  ·  first to ${MODES[mode].to}  ·  ${clockText(gm.left)}`;
}

// What colour a mark has. A circle that someone holds has the colour of their character, also when that is you; red is a fight, white nobody.
export const tintOf = (m, colourOf) => (m.team !== undefined ? TEAMS[m.team]?.colour ?? (m.team === -2 ? FIGHT : FREE) : m.k === 'bomb' ? 0xff8a3d : m.k === 'foe' ? FIGHT : m.k === 'vein' ? 0xffa83c : m.k === 'relic' ? GOLD : m.k === 'titan' ? 0xff8a3d : m.by < 0 ? FIGHT : m.by > 0 ? colourOf(m.by) : FREE);

// `layer`: the element the marks go in. at(id): where someone is now, as [x, y, z] of their feet, or null.
export function objectives(scene, layer, { at, colourOf, mine, camera, facing = () => 0, third = () => false }) {
  let marks = [], mode, blink = 0; // mode: the match mode; blink: ms of one blink of the bomb
  const shown = new Map(); // key -> { group, tag, m }
  const keyOf = (m, i) => `${m.k}${i}${m.name ?? ''}${pinned(m, mode) ? 'pin' : ''}`;
  function gem() {
    const g = new THREE.Group(), stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.3).scale(1, 1.5, 1), new THREE.MeshPhongMaterial({ color: GOLD, emissive: 0xc77b1a, specular: 0xffffff, shininess: 90, flatShading: true }));
    const hoops = [0.5, 0.62].map((r, i) => { const h = new THREE.Mesh(new THREE.TorusGeometry(r, 0.02, 6, 48), new THREE.MeshBasicMaterial({ color: i ? 0xfff1cf : 0xffd98a })); return h; });
    g.add(stone, ...hoops); g.userData = { mats: [], stone, hoops }; return g;
  }
  function tag(k, name) { // name: of a place whose letter is in its icon (place-mark.js)
    const d = document.createElement('div'), s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), b = document.createElement('b');
    d.className = `goal ${k}`; s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    if (name) s.append(...pin(document, name)); else if (ICONS[k]) for (const p of ICONS[k]) { const e = document.createElementNS(s.namespaceURI, 'path'); e.setAttribute('d', p); s.append(e); }
    d.append(ICONS[k] || name ? s : document.createElement('i'), ...(k === 'human' ? [] : [badge(document)]), b); layer.append(d); return d;
  }
  function gone(key) { const o = shown.get(key); if (!o) return; o.tag.remove(); if (o.group) { o.group.userData.free?.(); scene.remove(o.group); o.group.traverse((x) => { if (x.userData.shared) return; /* the bomb's: every bomb has the same */ x.geometry?.dispose(); x.material?.map?.dispose(); x.material?.dispose(); }); } shown.delete(key); }
  const tint = (m) => tintOf(m, colourOf);
  // puts a mark at x, y on the screen, and says in it how far off that is
  function draw(o, m, far, now, css, light, x, y, out, by) {
    const t = o.tag.style; t.display = ''; t.color = css; t.opacity = light < 1 ? 0.12 : ''; t.transform = `translate(${by}) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`; o.tag.classList.toggle('out', out);
    if (o.face) { o.face(m, far, now); return; }
    const pins = pinned(m, mode), text = words(m, far, pins); if (o.tag.lastChild.textContent !== text) o.tag.lastChild.textContent = text;
    if (m.name && !pins && o.tag.firstChild.textContent !== m.name) o.tag.firstChild.textContent = m.name;
    o.tag.classList.toggle('rest', !!m.off);
  }
  const v = new THREE.Vector3(); let hud = null, looked = -1e9, order = [], before = 0; // what else is on the screen, when that was last looked at, and the order of the marks at its edge
  return {
    set(list = [], left = 0, now) {
      mode = now; marks = list; const got = list.find((m) => m.k === 'flag' && m.by && m.by === mine()), base = got && list[1 - got.team].base;
      if (got) marks = [...list.map((m) => (m === got ? m : { ...m, goal: true, quiet: m.home })), { k: 'home', team: 1 - got.team, p: base }]; // I carry their flag: where to?
      blink = Math.max(140, left / 30); },
    // whether someone is drawn bigger, as the Titan is
    size: (id) => (marks.some((m) => m.k === 'titan' && m.by === id) ? BIG : 1),
    frame(now, on) { // `on`: in a match, so the marks are wanted
      const keys = new Set(on ? marks.map(keyOf) : []);
      for (const key of [...shown.keys()]) if (!keys.has(key)) gone(key);
      if (!on) return;
      if (now - looked > 250 || hud.w !== innerWidth || hud.h !== innerHeight) { looked = now; hud = { ...hudOf(document, innerWidth, innerHeight), w: innerWidth, h: innerHeight }; }
      const edge = edges(innerWidth, innerHeight, hud), list = [], glide = 1 - Math.exp(-Math.min(100, now - before) / 50); before = now;
      marks.forEach((m, i) => {
        const key = keyOf(m, i); let o = shown.get(key);
        if (!o) { o = { tag: pinned(m, mode) ? tag('place', m.name) : tag(m.name ? 'letter' : m.k), group: m.k === 'zone' ? ring() : m.k === 'bomb' ? bombModel() : m.k === 'relic' ? gem() : m.k === 'flag' ? flagModel(m.team, ring()) : null }; if (m.k === 'bomb') o.face = bombFace(o.tag); if (o.group) scene.add(o.group); shown.set(key, o); }
        const light = hillLight(m), own = m.by > 0 && m.by === mine() && m.k !== 'zone', p = m.p ?? at(m.by), hue = tint(m), css = `#${hue.toString(16).padStart(6, '0')}`;
        if (o.group) {
          o.group.visible = m.k === 'flag' || (!!p && !own);
          if (m.k === 'flag') o.group.userData.show(m, p, { yaw: m.by ? facing(m.by) : 0, own, third: third(), now, eye: camera.position });
          if (p && m.k === 'zone') { o.group.userData.lay(p, m.r); for (const x of o.group.userData.mats) { x.color.set(hue); if (hue === FREE) x.color.multiplyScalar(0.5); if (m.off) x.color.multiplyScalar(0.3); } } // white glares
          if (p && m.k === 'zone') { const c = camera.position, near = Math.hypot(c.x - p[0], c.z - p[2]) < m.r + 0.6 && Math.abs(c.y - p[1]) < 5; o.inside = near; o.group.userData.wall.material.opacity = near ? Math.min(0.3, 0.036 * m.r) : 0.6; o.group.userData.take(m, now, near, hue); } // from inside it must not hide the fight
          if (m.k === 'bomb') bombPose(o.group, m, p, { yaw: m.by ? facing(m.by) : 0, own, third: third(), now, blink });
          if (p && m.k === 'relic') { const { stone, hoops } = o.group.userData; o.group.position.set(p[0], p[1] + (m.by ? 2.95 * S.SIZE : 1.1) + Math.sin(now / 500) * 0.12, p[2]); stone.rotation.y = now / 900; hoops[0].rotation.set(now / 1100, now / 700, 0); hoops[1].rotation.set(now / 1500, 1 - now / 900, 0.6); }
          if (light !== 1) for (const x of o.group.userData.mats) x.color.multiplyScalar(light); // the hill is about to move
        }
        const t = o.tag.style; if (!p || own || o.inside || m.quiet) { t.display = 'none'; o.to = null; return; }
        // over it on the screen, or at its edge with an arrow
        v.set(p[0], p[1] + (m.pin ? 3 : m.k === 'zone' ? 4.2 : m.k === 'foe' ? 1.4 : m.k === 'vein' ? 2.6 : m.k === 'human' ? 2.7 * S.SIZE : m.by ? 3.5 * S.SIZE : m.k === 'flag' || m.k === 'home' ? 3.1 : m.k === 'bomb' ? 1.5 : 2.1), p[2]); const far = Math.round(Math.hypot(...['x', 'y', 'z'].map((a) => v[a] - camera.position[a])));
        v.applyMatrix4(camera.matrixWorldInverse);
        if (m.k !== 'human') { o.to = Object.assign(seek([v.x, v.y, v.z], 1 / camera.projectionMatrix.elements[5], edge, o.to), { key, o, m, p, far, css, light }); list.push(o.to); return; }
        const back = v.z > 0; if (back) v.z = -Math.max(0.1, v.z); v.applyMatrix4(camera.projectionMatrix); // behind me: the same side, pushed to the edge
        const k = Math.max(Math.abs(v.x) / (innerWidth < 700 ? 0.82 : 0.92), Math.abs(v.y) / 0.78), out = !inView(v, back, far); if (out && m.near === false) { t.display = 'none'; return; } if (out) { v.x /= k || 1; v.y /= k || 1; }
        pointAt(o.tag, out, v.x * innerWidth, v.y * innerHeight); draw(o, m, far, now, css, light, (v.x + 1) * innerWidth / 2, Math.max((1 - v.y) * innerHeight / 2, TOP), out, `-50%,${out ? -50 : -100}%`);
      });
      // those out of view go round the edge of the screen and point the way (way-arrows.js)
      order = spread(list, edge, order);
      for (const p of list) {
        const { o } = p; let x = p.x + innerWidth / 2, y = p.y + innerHeight / 2;
        if (p.out) { if (o.at && now - o.at[2] < 200) { x = o.at[0] + (x - o.at[0]) * glide; y = o.at[1] + (y - o.at[1]) * glide; } aim(o.tag.querySelector('.way'), p); } // it glides, so that nothing jumps
        else if (o.face) y = beside(x, y, list.filter((q) => q !== p).map((q) => q.o.at ?? [q.x + innerWidth / 2, q.y + innerHeight / 2]));
        o.at = [x, y, now]; draw(o, p.m, p.far, now, p.css, p.light, x, y, p.out, p.out ? '-50%,calc(-1*var(--mid))' : '-50%,-50%');
      }
    },
    // those that have a mark now, for the compass bar (compass.js): what is drawn for each, and where it is
    seen: () => [...shown.values()].filter((o) => o.to).map(({ to: { key, m, p, css, far } }) => ({ key, icon: m.name ? null : ICONS[m.k], name: m.name, p, css, far, off: m.off })),
    clear() { for (const key of [...shown.keys()]) gone(key); },
  };
}
