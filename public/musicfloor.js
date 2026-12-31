import * as THREE from 'three';
import { MODELS, REACH, STOP, track } from './music.js';

// How the music circles look: a painted disc for each track, with its model, number and name, and the one that is playing lit up.
function paint(c) {
  const el = document.createElement('canvas'), n = el.width = el.height = 256, g = el.getContext('2d'), t = track(c.play), colour = t ? `#${t.colour.toString(16).padStart(6, '0')}` : '#ff4040';
  g.fillStyle = '#0b1226'; g.beginPath(); g.arc(128, 128, 126, 0, 7); g.fill();
  g.strokeStyle = colour; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 119, 0, 7); g.stroke();
  g.textAlign = 'center'; g.fillStyle = colour;
  const line = (text, y, size, wide) => { do g.font = `800 ${size}px system-ui, sans-serif`; while (g.measureText(text).width > wide && --size > 8); g.fillText(text, 128, y); };
  if (t) { line(t.model, 72, 34, 176); g.fillStyle = '#b9c3d6'; line(String(t.n), 160, 96, 200); line(t.name, 200, 32, 176); } else { g.fillRect(92, 62, 72, 72); g.fillStyle = '#b9c3d6'; line('STOP', 196, 52, 200); }
  const map = new THREE.CanvasTexture(el); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; return map;
}
// label: makes a sign that always faces you. Returns light(id): the track that is playing, or null.
export function circleLook(world, circles, label) {
  const discs = circles.map((c) => {
    // the writing is the right way up for someone who comes from where people start, walking towards +z
    const m = new THREE.Mesh(new THREE.CircleGeometry(REACH, 40).rotateX(-Math.PI / 2).rotateY(Math.PI), new THREE.MeshBasicMaterial({ map: paint(c), transparent: true, color: 0xb3b3b3 }));
    m.position.set(c.p[0], c.p[1] + 0.03, c.p[2]); world.add(m);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(REACH, 0.07, 8, 48).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff })); ring.position.set(c.p[0], c.p[1] + 0.06, c.p[2]); ring.visible = false; world.add(ring);
    return { play: c.play, ring, m };
  });
  // each model's name stands at both ends of its row
  for (const { name, colour } of MODELS) {
    const row = circles.filter((c) => track(c.play)?.model === name); if (!row.length) continue;
    const xs = row.map((c) => c.p[0]), rank = MODELS.findIndex((m) => m.name === name);
    for (const x of [Math.min(...xs) - 2.4, Math.max(...xs) + 2.4]) { const s = label(name, `#${colour.toString(16).padStart(6, '0')}`); s.scale.set(4.4, 0.69, 1); s.position.set(x, row[0].p[1] + 0.7 + rank * 0.75, row[0].p[2]); world.add(s); }
  }
  return (id) => { for (const d of discs) { d.ring.visible = d.play === id && id !== STOP; d.m.material.color.setScalar(d.ring.visible ? 1.3 : 0.7); } };
}
