// @scry.entry
// id: code.arena-bomb-hud~34bea28c
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:bomb-mode", "bomb-mode", "topic:hud", "hud", "topic:objective-marks", "objective-marks"]
// summary: >
//   What ArenaCraft's page shows of the Bomb mode: who sees the mark over the bomb and when, the seconds to the explosion as a number over it, the ring round that number which empties while someone defuses it, the flash before a dropped bomb is back at the start, the bomb on its carrier's back, the line under the score and the news, with "Round won" or "Round lost" when a round is over. Also: Round won, Round lost, ENDED, bombMarks, bombFace, bombPose, bombStatus, bombNews, FLASH, respawn flash, defuse ring, fuse countdown, bomb carrier. The card in the lower third with the plant bar and the countdown is in lower-third.js, and takes its words from here (HAVE, HOLD).
// rationale: >
//   Keeps the mode's look and texts in one file, out of objective.js and game.js.
// applies: >
//   changing how the bomb is marked, changing the defuse ring or the countdown, changing the texts of the Bomb mode
// seeded_questions:
//   - "Who can see where the bomb is in ArenaCraft?"
//   - "How is the defuse ring drawn?"
//   - "bomb countdown number over the bomb"
// @scry.entry.end
// What the page shows of the Bomb mode (rules in ../mode-bomb.js; the case itself is in bomb-model.js). The attackers have a mark over the
// bomb at all times. The defenders have one once it is planted. Then the seconds that are left stand over it, with a ring round them
// that is full when someone starts to defuse it and empty when it is done.
import * as THREE from 'three';
import { TEAMS } from './modes.js';
import { SIZE } from './shared.js';
import { FROM, land } from './last-ten.js';

export const FLASH = 5000; // ms before a bomb that lies there is back at the start: it flashes
const PULSE = 340; // ms from one flash to the next: fewer than three a second, for the eyes' sake
export const flashing = (m, now) => m.left !== undefined && m.left < FLASH && !m.off && now % PULSE < PULSE / 2;

// The marks of `gm` as `side` gets to see them. `quiet`: the bomb is there to be seen, with no mark over it.
export const bombMarks = (gm, side) => gm?.marks?.map((m) => (m.k !== 'bomb' ? m : { ...m, secs: m.planted && !m.off ? Math.ceil(gm.round / 1000) : undefined, ring: TEAMS[1 - gm.attack]?.colour, quiet: !!m.off || (!m.planted && side === 1 - gm.attack) }));

// A white copy of every part of the model over it, so it flashes in its own shape whatever model it is and whenever that has loaded.
const WHITE = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
function flash(g, on) {
  const parts = []; g.traverse((x) => { if (x.isMesh) parts.push(x); });
  for (const x of parts) { if (x.userData.flash) { x.visible = on; continue; } if (on && !x.children.some((c) => c.userData.flash)) { const w = new THREE.Mesh(x.geometry, WHITE); w.userData = { flash: true, shared: true }; x.add(w); } }
}
// The case `g` where it is: on the ground, or upright on someone's back. `own`: on mine, where it is small, or it would hide what I aim at.
export function bombPose(g, m, p, { yaw = 0, own, third, now, blink }) {
  g.visible = !!p && !(own && !third); if (!g.visible) return;
  const back = (own ? 0.3 : 0.4) * SIZE; g.scale.setScalar(!m.by ? 1 : (own ? 0.45 : 0.72) * SIZE); g.rotation.set(0, m.by ? yaw : 0, 0);
  if (m.by) g.position.set(p[0] + Math.sin(yaw) * back, p[1] + 0.95 * SIZE, p[2] + Math.cos(yaw) * back); else g.position.set(...p);
  const ms = m.planted ? blink || 900 : 1600; g.userData.lamp.color.set(!m.off && now % ms < ms / 2 ? 0xffe2b0 : 0xff5a14); // faster as the time runs out
  flash(g, flashing(m, now));
}

// Inside a mark's element `d`, which has an icon: the number and its ring, in place of the icon once the bomb is planted.
export function bombFace(d) {
  const NS = 'http://www.w3.org/2000/svg', icon = d.querySelector('svg'), text = d.lastChild, s = document.createElementNS(NS, 'svg'); let n = document.createElementNS(NS, 'text');
  const hoop = (cls) => { const c = document.createElementNS(NS, 'circle'); for (const [k, v] of Object.entries({ class: cls, cx: 24, cy: 24, r: 20, pathLength: 100, transform: 'rotate(-90 24 24)' })) c.setAttribute(k, v); return c; };
  const track = hoop('track'), left = hoop('left'); s.setAttribute('viewBox', '0 0 48 48'); s.setAttribute('class', 'fuse'); s.setAttribute('aria-hidden', 'true'); n.setAttribute('x', 24); n.setAttribute('y', 24); s.append(track, left, n); d.insertBefore(s, text);
  let was = '';
  return (m, far, now) => {
    d.style.opacity = flashing(m, now) ? 0.25 : ''; // over the bomb that flashes the mark does too
    const on = m.secs !== undefined, part = on ? ringLeft(m.take) : 0, key = `${m.secs} ${part} ${m.ring} ${far}`; if (key === was) return; was = key;
    icon.style.display = on ? 'none' : ''; s.style.display = on ? '' : 'none'; text.textContent = on && far < 4 ? '' : `${far} m`; if (!on) return;
    if (m.secs <= FROM && n.textContent !== `${m.secs}`) { const next = land(n.cloneNode(), m.secs); n.replaceWith(next); n = next; } else if (m.secs > FROM) n.removeAttribute('class');
    n.textContent = m.secs; s.classList.toggle('soon', m.secs <= 10); left.style.display = m.take ? '' : 'none'; left.style.stroke = `#${(m.ring ?? 0xffffff).toString(16).padStart(6, '0')}`; left.setAttribute('stroke-dasharray', `${part} 100`);
  };
}
export const ringLeft = (take = 0) => Math.max(0, Math.min(100, 100 - take)); // per cent of the ring that is still there

// Where on the screen the bomb's mark goes so that it covers no other: above those it would touch, or below them when there is no room. `others`: their middles, in px.
export function beside(x, y, others, apart = 50) {
  const near = others.filter((q) => Math.abs(q[0] - x) < 40), hits = (h) => near.some((q) => Math.abs(q[1] - h) < apart); if (!hits(y)) return y;
  const free = near.flatMap((q) => [q[1] - apart, q[1] + apart]).filter((h) => !hits(h)), above = free.filter((h) => h < y && h > 110), all = above.length ? above : free.filter((h) => h > y);
  return all.length ? all.reduce((a, h) => (Math.abs(h - y) < Math.abs(a - y) ? h : a)) : y;
}

export const HAVE = 'You have the bomb: plant it on A or B', HOLD = ['Keep them off the bomb', 'Defuse the bomb: stand by it']; // once it is planted: the attackers, the defenders. lower-third.js shows them too
// The line under the score. `side`: my team, or undefined for someone who watches; `clock`: writes a time.
export function bombStatus(gm, who, mine, side, clock) {
  if (!gm.round && !gm.go) return 'The teams swap sides';
  if (!gm.round) return side === undefined ? `${TEAMS[gm.attack].name} attacks` : START[+(gm.attack !== side)];
  const ours = gm.attack === side, bomb = gm.marks.find((m) => m.k === 'bomb'), by = bomb?.by, loose = !!bomb?.p;
  if (gm.planted) return side === undefined ? 'The bomb is planted' : HOLD[+!ours]; // the time is over the bomb, and on the card in the lower third (lower-third.js)
  const doing = gm.work ? `  ·  planting ${gm.work}%` : '', time = `${doing}  ·  ${clock(gm.round)}`;
  if (side !== undefined && !ours) return `Defend A and B${time}`;
  const it = by ? (by === mine ? HAVE : `${who(by)} has the bomb`) : loose ? `${ours ? 'Pick up the bomb' : 'Nobody has the bomb'}${bomb.left !== undefined ? `, ${Math.ceil(bomb.left / 1000)} s left` : ''}` : 'Attack: plant the bomb on A or B';
  return `${ours ? '' : `${TEAMS[gm.attack]?.name} attacks  ·  `}${it}${time}`;
}
export const START = ['You attack: get the bomb', 'You defend A and B'], MINE = 'You have the bomb';
const REASONS = { boom: 'The bomb went off', safe: 'Bomb defused', held: 'No bomb planted' }, ENDED = ['Round won', 'Round lost'], SAID = ['You won the round', 'You lost the round'] /* "Round won" sounds like "Round one" */, LOOSE = 'Bomb dropped', HOME = 'The bomb is back at the start', planted = (site) => `Bomb planted on ${'AB'[site]}`;
export const BOMB_LINES = [...Object.values(REASONS), ...SAID, ...START, MINE, LOOSE, HOME, planted(0), planted(1)]; // recorded in assets/voice/
// What to tell of an event: { big, sub, ms, note, sound, lines }, `sub` under the large text, `lines` for the announcer. The defenders are not told who has the bomb.
export function bombNews(m, { mine, side, name, attack }) {
  const theirs = side !== undefined && side !== (m.attack ?? attack);
  if (m.what === 'round') return side === undefined ? {} : { big: START[+theirs], ms: 2600, lines: [START[+theirs]] };
  if (m.what === 'take') return m.by === mine ? { big: MINE, ms: 1800, sound: true, lines: [MINE] } : theirs ? {} : { note: `${name(m.by)} has the bomb` };
  if (m.what === 'drop') return theirs ? {} : { note: `${name(m.by)} dropped the bomb`, lines: [LOOSE] };
  if (m.what === 'back') return theirs ? {} : { note: HOME, lines: [HOME] };
  if (m.what === 'planted') return { big: planted(m.site), lines: [planted(m.site)], ms: 2200, note: `${name(m.by)} planted the bomb`, sound: true };
  if (m.what === 'defused') return { note: `${name(m.by)} defused the bomb` };
  const i = +(m.won !== side), plays = side !== undefined; // the round is over
  return { big: plays ? ENDED[i] : `${TEAMS[m.won].name} wins the round`, sub: REASONS[m.what], ms: 4000, lines: [REASONS[m.what], ...(plays ? [SAID[i]] : [])] };
}
