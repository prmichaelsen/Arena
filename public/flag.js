// @scry.entry
// id: code.arena-flag-look~7e5cd583
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:capture-the-flag", "capture-the-flag", "topic:objective-marks", "objective-marks"]
// summary: >
//   How Capture the Flag looks and sounds on ArenaCraft's page: stand, pole and waving cloth, the flag on someone's back, the status line, what a carrier is told to do (carrying(), also on the card of lower-third.js), the news and its sounds. Also: CTF, flagModel, flagStatus, flagNews, flagSound.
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
import { FLAG_HOME, TEAMS } from './modes.js';
import { drawMark } from './teams.js';

const UP = new THREE.Vector3(0, 1, 0), TALL = 2.5, WIDE = 1.45, HIGH = 0.95, FOLDS = 10; // metres: the pole, and the cloth on it
function cloth(team) {
  const c = document.createElement('canvas'); c.width = 192; c.height = 128; const g = c.getContext('2d'), fill = `#${TEAMS[team].colour.toString(16).padStart(6, '0')}`;
  g.fillStyle = fill; g.fillRect(0, 0, 192, 128); g.fillStyle = '#0008'; g.fillRect(0, 0, 192, 7); g.fillRect(0, 121, 192, 7);
  g.fillStyle = g.strokeStyle = '#10131c'; g.lineWidth = 6; g.lineJoin = 'round'; drawMark(g, team, 100, 64, 36);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; return map;
}
// For one team's flag. `ring`: a circle of light (objective.js), which shows where home is. show(): m is its mark from the server; p where it is, or null; `yaw` which way whoever has it faces;
// `own` when I have it myself: not there through
// my own eyes, and small in third person, or it would hide what I aim at.
export function flagModel(team, ring) {
  const g = new THREE.Group(), hue = TEAMS[team].colour;
  const stand = new THREE.Group(), plate = new THREE.Group(), rim = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 8, 48).rotateX(Math.PI / 2).translate(0, 0.14, 0), new THREE.MeshBasicMaterial({ color: hue }));
  plate.add(new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.25, 0.6, 32).translate(0, -0.16, 0), new THREE.MeshPhongMaterial({ color: 0x2b303c, emissive: 0x15181f, shininess: 40 })), rim);
  const square = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 1).translate(0, -0.18, 0), new THREE.MeshPhongMaterial({ color: hue, emissive: hue, emissiveIntensity: 0.25, shininess: 30 })); // a square in the team's colour under it, on a level with `land.plates`: how wide. Nobody is stopped by it
  plate.add(square); stand.add(plate); // most of it is in the ground, and on a slope it lies as the ground does
  const pole = new THREE.Group(), sheet = new THREE.Mesh(new THREE.PlaneGeometry(WIDE, HIGH, FOLDS, 1).translate(WIDE / 2, TALL - HIGH / 2 - 0.08, 0), new THREE.MeshBasicMaterial({ map: cloth(team), side: THREE.DoubleSide }));
  pole.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, TALL, 8).translate(0, TALL / 2, 0), new THREE.MeshPhongMaterial({ color: 0xc9d2e6, emissive: 0x3a4050, shininess: 80 })), new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 8).translate(0, TALL, 0), new THREE.MeshBasicMaterial({ color: hue })), sheet);
  let laid = ''; pole.rotation.order = 'YXZ'; g.add(stand, pole, ring);
  g.userData = { stand, pole, show(m, p, { yaw = 0, own, third, now, eye }) {
    stand.position.set(...m.base); if (laid !== `${m.base}`) { laid = `${m.base}`; const [x, , z] = m.base, on = S.ground?.over(x, z), h = (i, j) => S.ground.height(x + i, z + j); plate.quaternion.setFromUnitVectors(UP, on ? new THREE.Vector3(h(-1, 0) - h(1, 0), 2, h(0, -1) - h(0, 1)).normalize() : UP); }
    const wide = S.LAND?.plates; square.visible = !!wide; if (wide) square.scale.set(wide, 1, wide);
    rim.material.color.set(hue).multiplyScalar(m.home ? 1 : 0.35);
    // the ring: low and steady, dimmer while the flag is gone; beating and with a high wall while I carry the other flag (m.goal)
    const { mats, wall, beam } = ring.userData, beat = m.goal ? 0.75 + 0.25 * Math.sin(now / 160) : m.home ? 0.6 : 0.3, near = Math.hypot(eye.x - m.base[0], eye.z - m.base[2]) < FLAG_HOME + 1 && Math.abs(eye.y - m.base[1]) < 5;
    ring.userData.lay(m.base, FLAG_HOME); for (const x of mats) x.color.set(hue).multiplyScalar(beat); wall.material.opacity = near ? 0.08 : m.goal ? 0.7 : 0.25; beam.visible = !near; beam.material.opacity = m.goal ? 0.4 : 0.13;
    pole.visible = !!p && !(own && !third); if (!pole.visible) return;
    const big = m.by ? S.SIZE : 1; pole.scale.setScalar((own ? 0.34 : 1) * big);
    if (m.by) { pole.position.set(p[0] + Math.sin(yaw) * 0.32 * big, p[1] + (own ? 0.95 : 0.55) * big, p[2] + Math.cos(yaw) * 0.32 * big); pole.rotation.set(0.28, yaw, 0); } // on their back, leaning away from it
    else { pole.position.set(...p); pole.rotation.set(m.home ? 0 : 0.35, team, 0); }
    const at = sheet.geometry.attributes.position; for (let i = 0; i < at.count; i++) { const x = at.getX(i); at.setZ(i, Math.sin(x * 4.2 - now / (m.by ? 90 : 190)) * 0.13 * x / WIDE); } at.needsUpdate = true;
  } };
  return g;
}

const secs = (ms) => `${Math.max(1, Math.ceil(ms / 1000))} s`;
// What somebody of team `side` has to do who has the enemy flag.
export const carrying = (gm, side) => (gm.marks[side].home || gm.free ? `Bring it home: your ${TEAMS[side].name.toLowerCase()} ring` : 'It counts once your own flag is home');
// The line under the score. Whoever has the enemy flag has a card in the lower third too (lower-third.js). `side`: my team, or undefined for someone who watches. gm.hint: I have just come in, or a match has begun. gm.free: it counts without our own flag too (the room setting flaghome).
export function flagStatus(gm, who, mine, side) {
  const at = (m) => (m.home ? 'home' : m.by ? `${who(m.by)} has it` : `dropped, home in ${secs(m.left)}`);
  if (side === undefined) return gm.marks.map((m) => `${TEAMS[m.team].name} flag: ${at(m)}`).join('  ·  ');
  const ours = gm.marks[side], theirs = gm.marks[1 - side], colour = (t) => TEAMS[t].name.toLowerCase();
  if (theirs.by === mine) return `${carrying(gm, side)}${ours.home || gm.free ? '' : `. Now: ${at(ours)}`}`;
  if (gm.hint) return `You are ${TEAMS[side].name}. Take the ${colour(1 - side)} flag and bring it home, to your own ${colour(side)} flag`;
  return `Your flag: ${at(ours)}  ·  Enemy flag: ${at(theirs)}`;
}
// What the announcer says, from my team's side (flag-voice.js says it). Recorded in assets/voice/, and in LINES in announcer.js.
const SAYS = { take: ['Enemy flag taken', 'Your flag was taken'], drop: ['Enemy flag dropped', 'Your flag was dropped'], score: ['Flag captured', 'Enemy captured your flag'], home: [null, 'Your flag is home again'] };
export const FLAG_LINES = Object.values(SAYS).flat().filter(Boolean);
// What to tell of an event { what, team: whose flag, by }: { note, line }: for the kill feed, and for the announcer.
export function flagNews({ what, team, by }, { side, name }) {
  const own = side === team, flag = side === undefined ? `the ${TEAMS[team].name.toLowerCase()} flag` : own ? 'your flag' : 'the enemy flag', line = side === undefined ? null : (SAYS[what] ?? SAYS.home)[+own];
  return { line, note: what === 'take' ? `${name(by)} has ${flag}` : what === 'score' ? `${name(by)} captured ${flag}` : what === 'drop' ? `${name(by)} dropped ${flag}` : what === 'return' ? `${name(by)} returned ${flag}` : `${flag[0].toUpperCase()}${flag.slice(1)} is home again` };
}
// Says one line after the other, as a flag is often dropped and taken within a second. `play` starts a line and returns how many seconds
// it lasts, or 0 when it cannot. What has waited longer than LATE ms is old news and left out.
const LATE = 4000;
export function caller(play, now = () => performance.now()) {
  let until = 0, wait = [], timer = 0;
  const next = () => { timer = 0; wait = wait.filter((w) => now() - w.at < LATE); const w = wait.shift(); if (!w) return; until = now() + play(w.line) * 1000; if (wait.length) later(); };
  const later = () => { timer ||= setTimeout(next, Math.max(0, until - now()) + 30); };
  return { say(line) { wait.push({ line, at: now() }); if (now() >= until && !timer) next(); else later(); }, clear() { clearTimeout(timer); timer = 0; wait = []; } };
}
