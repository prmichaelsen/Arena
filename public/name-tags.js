// @scry.entry
// id: code.arena-name-tags~620ca7e4
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:names", "names", "topic:teams", "teams", "topic:room-settings", "room-settings", "name-tags", "enemy-names"]
// summary: >
//   The names over heads in ArenaCraft: red for an enemy and blue for a teammate, whatever team you are on, and in a match without teams all red, drawn before a blizzard that is behind them. Says when an
//   enemy's name shows: always, or only while the crosshair is on them (the room setting "Enemy names", enemynames in dials.js). The mark beside a name keeps
//   its team's colour. Practice figures and creatures keep their own colours. Also draws the other signs of text in the world: over guns and
//   power-ups to pick up, and over the music floor. Also: name-tags.js, label, sprite, nameTag, nameTags, relation, FOE, MATE, AIMED, name colour, friend or foe, ally colour, Halo names, who is my enemy, crosshair on an enemy.
// rationale: >
//   People forgot which team they were on, and a name in magenta or cyan only helps whoever remembers (asked for on 2027-01-02, question 1863).
// applies: >
//   changing how the names over heads or over pickups look, changing who sees whose name, adding a figure to a level that is not a fighter
// seeded_questions:
//   - "Where are the names over people's heads drawn in ArenaCraft?"
//   - "Why is an enemy's name red and not in their team's colour?"
//   - "When does an enemy's name show with Only when aimed at?"
//   - "arena name colour enemy red teammate blue"
// @scry.entry.end
import * as THREE from 'three';
import { SPARKS } from './rainbow.js';
import { css, drawMark } from './teams.js';
import { TEAMS } from './modes.js';
import { thick } from './storm.js';

export const FOE = '#ff4b4b', MATE = '#4da3ff'; // drawn exactly so. Every other sign comes out paler than its colour, which made this red a pink
export const AIMED = 1; // the value of the room's `enemynames` with which an enemy's name shows only while the crosshair is on them
export const HOLD = 500, FADE = 250; // ms: how long it stays after the crosshair has left them, and then fades

// A picture of `text`. colour: css, or 'rainbow'. team: whose mark stands beside it, in that team's colour.
function picture(text, colour, team) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 80;
  const g = c.getContext('2d'); g.font = '600 46px monospace'; g.textAlign = 'center';
  g.lineWidth = 8; g.strokeStyle = '#000'; g.strokeText(text, 256, 55);
  g.fillStyle = colour; if (colour === 'rainbow') { const half = g.measureText(text).width / 2, fade = g.fillStyle = g.createLinearGradient(256 - half, 0, 256 + half, 0); SPARKS.forEach((c, i) => fade.addColorStop(i / (SPARKS.length - 1), `#${c.toString(16)}`)); }
  g.fillText(text, 256, 55);
  if (TEAMS[team]) { g.fillStyle = css(TEAMS[team].colour); drawMark(g, team, Math.max(26, 256 - g.measureText(text).width / 2 - 28), 39, 17); }
  return new THREE.CanvasTexture(c);
}
function sign(map) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false })); // or its clear corners would hide the planet's rings behind it
  s.scale.set(3.2, 0.5, 1); s.position.y = 2.35;
  return s;
}
export const label = (text, colour) => sign(picture(text, colour));

// The name over the head of `w`, one of the page's `people`. nameTags() paints it before it is first drawn.
export function nameTag(w) {
  const s = sign(null); s.visible = false;
  s.userData.name = { at: -Infinity, paint(colour, exact) { s.material.map?.dispose(); const map = s.material.map = picture(w.name, colour, w.team); if (exact) map.colorSpace = THREE.SRGBColorSpace; s.material.needsUpdate = true; } };
  return s;
}
// What `w` is to me: 'foe' or 'mate', or 'other' for a figure that is part of the level, and for everybody while I am only watching.
export const relation = (w, me, mate) => (!me || w.dummy || w.flyer || w.wander || w.beast || w.board ? 'other' : mate(w) ? 'mate' : 'foe');

// The wall of a blizzard round a level is drawn after the names (blizzard.js, 0.5) and made those before it pale. Where neither they nor I are in it, it is behind
// them all the way, and their name is drawn after it. Somebody in it stays hidden by it.
export const order = (storm, eye, p) => (storm && !storm.inward && !thick(storm, eye.x, eye.z) && !thick(storm, p.x, p.z) ? 0.6 : 0);

// Gives frame(now), to be called once everybody is where they are drawn.
//   people   a map of id -> { name, c, team, mesh }, where mesh.userData.tag is the nameTag
//   mate(w)  whether that one is on my side
//   view()   { id, mode, aim, storm, eye }: my own id, the room's `enemynames`, aim(), the ids of those the crosshair is on, the level's blizzard, and where the camera is
export function nameTags({ people, mate, view }) {
  return {
    frame(now) {
      const { id: mine, mode, aim, storm, eye } = view(), me = people.get(mine), on = me && mode === AIMED ? aim() : null;
      for (const [id, w] of people) {
        const tag = w.mesh?.userData.tag, name = tag?.userData.name; if (!name || id === mine) continue;
        const is = relation(w, me, mate); if (name.is !== is) { name.is = is; name.paint(is === 'foe' ? FOE : is === 'mate' ? MATE : css(w.c), is !== 'other'); } // I changed sides, or they did
        if (on?.includes(id)) name.at = now;
        const seen = on && is === 'foe' ? Math.max(0, Math.min(1, 1 - (now - name.at - HOLD) / FADE)) : 1;
        tag.renderOrder = storm ? order(storm, eye, w.mesh.position) : 0; tag.material.opacity = seen; if (!seen) tag.visible = false;
      }
    },
  };
}
