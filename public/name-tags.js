// @scry.entry
// id: code.arena-name-tags~620ca7e4
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:names", "names", "name-tags"]
// summary: >
//   Draws the signs of text that stand in ArenaCraft's world: the names over heads, over guns and power-ups to pick up, and over the music floor. Also: name-tags.js, label,
//   sprite, name over a head, rainbow name, team mark beside a name.
// rationale: >
//   Was in game.js, which many changes meet in.
// applies: >
//   changing how the names over heads or over pickups look
// seeded_questions:
//   - "Where are the names over people's heads drawn in ArenaCraft?"
// @scry.entry.end
import * as THREE from 'three';
import { SPARKS } from './rainbow.js';
import { drawMark } from './teams.js';

// A sign with `text` on it. colour: css, or 'rainbow'. team: whose mark stands beside it, if any.
export function label(text, colour, team) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 80;
  const g = c.getContext('2d'); g.font = '600 46px monospace'; g.textAlign = 'center';
  g.lineWidth = 8; g.strokeStyle = '#000'; g.strokeText(text, 256, 55);
  g.fillStyle = colour; if (colour === 'rainbow') { const half = g.measureText(text).width / 2, fade = g.fillStyle = g.createLinearGradient(256 - half, 0, 256 + half, 0); SPARKS.forEach((c, i) => fade.addColorStop(i / (SPARKS.length - 1), `#${c.toString(16)}`)); }
  g.fillText(text, 256, 55);
  if (team !== undefined) drawMark(g, team, Math.max(26, 256 - g.measureText(text).width / 2 - 28), 39, 17);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); // or its clear corners would hide the planet's rings behind it
  s.scale.set(3.2, 0.5, 1); s.position.y = 2.35;
  return s;
}
