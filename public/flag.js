// @scry.entry
// id: code.arena-flag-look~7e5cd583
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:capture-the-flag", "capture-the-flag", "topic:objective-marks", "objective-marks"]
// summary: >
//   How Capture the Flag looks and sounds on ArenaCraft's page: stand, pole and waving cloth, the flag on someone's back, the status line, the news and its sounds. Also: CTF, flagModel, flagStatus, flagNews, flagSound.
// applies: >
//   changing how a flag looks, changing the texts of Capture the Flag
// seeded_questions:
//   - "How is a carried flag drawn?"
//   - "ctf flag model status line"
// @scry.entry.end
// How Capture the Flag looks and what it says (rules in ../mode-flag.js): a stand at each base with a light over it, the flag on it, on
// someone's back or on the ground, and the texts. Each cloth has its team's colour and its mark, for whoever cannot tell the colours apart.
import * as THREE from 'three';
import * as S from './shared.js';
import { TEAMS } from './modes.js';
import { drawMark } from './teams.js';

const UP = new THREE.Vector3(0, 1, 0), TALL = 2.5, WIDE = 1.45, HIGH = 0.95, FOLDS = 10; // metres: the pole, and the cloth on it
function cloth(team) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 128; const g = c.getContext('2d'), fill = `#${TEAMS[team].colour.toString(16).padStart(6, '0')}`;
  g.fillStyle = fill; g.fillRect(0, 0, 192, 128); g.fillStyle = '#0008'; g.fillRect(0, 0, 192, 7); g.fillRect(0, 121, 192, 7);
  g.fillStyle = g.strokeStyle = '#10131c'; g.lineWidth = 6; g.lineJoin = 'round'; drawMark(g, team, 100, 64, 36);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return map;
}
// bright at the ground, nothing at the top
function fade() {
  const c = document.createElement('canvas'); c.width = 1; c.height = 64; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 64); k.addColorStop(0, '#000'); k.addColorStop(1, '#fff');
  g.fillStyle = k; g.fillRect(0, 0, 1, 64); return new THREE.CanvasTexture(c);
}
// For one team's flag. show(): m is its mark from the server; p where it is, or null; `yaw` which way whoever has it faces;
// `own` when I have it myself: not there through
// my own eyes, and small in third person, or it would hide what I aim at.
export function flagModel(team) {
  const g = new THREE.Group(), hue = TEAMS[team].colour, glow = new THREE.MeshBasicMaterial({ color: hue, map: fade(), transparent: true, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending });
  const stand = new THREE.Group(), plate = new THREE.Group(), rim = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 8, 48).rotateX(Math.PI / 2).translate(0, 0.14, 0), new THREE.MeshBasicMaterial({ color: hue })), beam = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 40, 20, 1, true).translate(0, 20, 0), glow);
  plate.add(new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 0.6, 32).translate(0, -0.16, 0), new THREE.MeshPhongMaterial({ color: 0x2b303c, emissive: 0x15181f, shininess: 40 })), rim); stand.add(plate, beam); // most of it is in the ground, and on a slope it lies as the ground does
  const pole = new THREE.Group(), sheet = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, HIGH, FOLDS, 1).translate(WIDE / 2, TALL - HIGH / 2 - 0.08, 0), new THREE.MeshBasicMaterial({ map: cloth(team), side: THREE.DoubleSide }));
  pole.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, TALL, 8).translate(0, TALL / 2, 0), new THREE.MeshPhongMaterial({ color: 0xc9d2e6, emissive: 0x3a4050, shininess: 80 })), new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8).translate(0, TALL, 0), new THREE.MeshBasicMaterial({ color: hue })), sheet);
  let laid = ''; pole.rotation.order = 'YXZ'; g.add(stand, pole);
  g.userData = { stand, pole, show(m, p, { yaw = 0, own, third, now }) {
    stand.position.set(...m.base); if (laid !== `${m.base}`) { laid = `${m.base}`; const [x, , z] = m.base, on = S.ground?.over(x, z), h = (i, j) => S.ground.height(x + i, z + j); plate.quaternion.setFromUnitVectors(UP, on ? new THREE.Vector3(h(-1, 0) - h(1, 0), 2, h(0, -1) - h(0, 1)).normalize() : UP); }
    rim.material.color.set(hue).multiplyScalar(m.home ? 1 : 0.35); beam.material.opacity = m.home ? 0.18 : 0.08;
    pole.visible = !!p && !(own && !third); if (!pole.visible) return;
    pole.scale.setScalar(own ? 0.34 : 1);
    if (m.by) { pole.position.set(p[0] + Math.sin(yaw) * 0.32, p[1] + (own ? 0.95 : 0.55), p[2] + Math.cos(yaw) * 0.32); pole.rotation.set(0.28, yaw, 0); } // on their back, leaning away from it
    else { pole.position.set(...p); pole.rotation.set(m.home ? 0 : 0.35, team, 0); }
    const at = sheet.geometry.attributes.position; for (let i = 0; i < at.count; i++) { const x = at.getX(i); at.setZ(i, Math.sin(x * 4.2 - now / (m.by ? 90 : 190)) * 0.13 * x / WIDE); } at.needsUpdate = true;
  } };
  return g;
}

const secs = (ms) => `${Math.max(1, Math.ceil(ms / 1000))} s`;
// The line under the score. `side`: my team, or undefined for someone who watches.
export function flagStatus(gm, who, mine, side) {
  const at = (m) => (m.home ? 'at home' : m.by ? `${m.by === mine ? 'you have' : `${who(m.by)} has`} it` : `on the ground, back in ${secs(m.left)}`);
  if (side === undefined) return gm.marks.map((m) => `${TEAMS[m.team].name} flag: ${at(m)}`).join('  ·  ');
  const ours = gm.marks[side], theirs = gm.marks[1 - side];
  if (theirs.by === mine) return ours.home ? 'You have their flag: bring it to yours' : `You have their flag. Yours has to be home before it counts: ${at(ours)}`;
  return `Your flag: ${at(ours)}  ·  Their flag: ${at(theirs)}`;
}
// What to tell of an event { what, team: whose flag, by }: { big, note, mood }. `mood`: 1 good for my team, -1 bad, 0 neither.
export function flagNews({ what, team, by }, { mine, side, name }) {
  const own = side === team, flag = side === undefined ? `the ${TEAMS[team].name.toLowerCase()} flag` : own ? 'your flag' : 'their flag', mood = (good) => (side === undefined ? 0 : good ? 1 : -1);
  if (what === 'take') return { note: `${name(by)} has ${flag}`, big: by === mine ? 'You have their flag: bring it home' : own ? 'Your flag is taken' : side !== undefined ? 'Your team has their flag' : '', mood: mood(!own) };
  if (what === 'score') return { note: `${name(by)} brought ${flag} home`, big: side === undefined ? `${TEAMS[1 - team].name} scores` : own ? 'They score' : by === mine ? 'You score' : 'Your team scores', mood: mood(!own), score: true };
  if (what === 'drop') return { note: `${name(by)} dropped ${flag}`, mood: 0 };
  return { note: what === 'return' ? `${name(by)} returned ${flag}` : `${flag[0].toUpperCase()}${flag.slice(1)} is home again`, big: own ? 'Your flag is home again' : '', mood: own ? 1 : 0 };
}
export function flagSound(sound, { mood, score }) {
  if (score) { const up = mood >= 0; [0, 1, 2].forEach((i) => setTimeout(() => sound({ type: 'square', from: (up ? 520 : 440) * (up ? 1.26 : 0.8) ** i, time: 0.2, vol: 0.13 }), i * 130)); return; }
  if (mood > 0) sound({ type: 'square', from: 300, to: 1300, time: 0.35, vol: 0.12 });
  else if (mood < 0) for (const t of [0, 220]) setTimeout(() => sound({ type: 'square', from: 760, to: 380, time: 0.18, vol: 0.13 }), t);
}
