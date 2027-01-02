// @scry.entry
// id: code.arena-firefight-page~fe23e124
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arenacraft", "arenacraft", "topic:firefight", "firefight", "topic:hud", "hud", "topic:announcer", "announcer", "spectate", "co-op"]
// summary: >
//   What a player of ArenaCraft's firefight reads and sees besides the level: the line with the team's lives and the bar that shows how far the vein has got, the warnings
//   and what is said with them, the marks on the vein's front and on the last creatures of a wave, a teammate's eyes to look through while you are out, and the table at the
//   end that says why it ended and who did how much. Also: firefight-page.js, fireNews, fireMarks, lifeLine, fireBoard, teammate, #goalline, LAST, heart, bug icon,
//   watching a teammate, no lives left, vein at three quarters, won, lost.
// rationale: >
//   Everything the page says of this mode stands in one file; the vein and the nests themselves are in firefight-vein.js, the sounds in creature-sounds.js.
// applies: >
//   changing a text or a warning of the firefight, changing what somebody sees who is out, adding a number to the end table, adding a mark to the mode
// seeded_questions:
//   - "What does a player see in ArenaCraft's firefight?"
//   - "Whose eyes does somebody see through who has no lives left?"
//   - "When do the last creatures of a wave get a mark?"
//   - "arena firefight hud lives vein bar"
// @scry.entry.end
import { WAVES } from './firefight.js';

export const LAST = 5; // so many creatures or fewer are marked
export const ICONS = { // Lucide: heart, bug. The vein is drawn by hand
  lives: ['M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5'],
  foe: ['M12 20v-9', 'M14 7a4 4 0 0 1 4 4v3a6 6 0 0 1-12 0v-3a4 4 0 0 1 4-4z', 'M14.12 3.88 16 2', 'M21 21a4 4 0 0 0-3.81-4', 'M21 5a4 4 0 0 1-3.55 3.97', 'M22 13h-4', 'M3 21a4 4 0 0 1 3.81-4', 'M3 5a4 4 0 0 0 3.55 3.97', 'M6 13H2', 'm8 2 1.88 1.88', 'M9 7.13V6a3 3 0 1 1 6 0v1.13'],
  vein: ['M2 15c4 0 4-6 8-6s4 6 8 6h2', 'M10 9c0-3 2-4 4-6', 'M6 12c0 4-1 6-3 8', 'M15 13c0 4 2 5 2 8'],
};

// ---------- warnings ----------
// Each: { big, ms, tell }: large on the screen, and said by the browser's own voice, as nothing was recorded for this mode. `wait`: ms until then, as two come at once
export function fireNews(m) {
  const both = (text, ms, wait = 0) => ({ big: text, ms, tell: text, wait });
  if (m.what === 'wave') return both(m.n === WAVES.length ? 'The last wave' : `Wave ${m.n}`, 2400);
  if (m.what === 'clear') return m.n === WAVES.length ? null : both(`Wave ${m.n} is over`, 2400); // after the last one the match is won
  if (m.what === 'nest') return both(`The ${m.name.toLowerCase()} has opened`, 2600, 2500);
  if (m.what === 'near') return both('The vein is close to your base', 2800);
  if (m.what === 'lives') return both('No lives are left', 2800, 1800); // after how you died
  return null;
}
export const OUT = { big: 'You are out until the wave ends', ms: 2600, tell: 'You are out until the wave ends' }; // once I look through somebody else's eyes
export const reason = ({ why, wave }) => (why === 'waves' ? `Won: all ${WAVES.length} waves are over` : why === 'empty' ? 'Over: everybody has left' : `Lost in wave ${wave} of ${WAVES.length}: ${why === 'vein' ? 'the vein reached your base' : 'the team ran out of lives'}`);

// ---------- marks ----------
// at: where the vein's front is; people: id -> { beast, pen, dead, snaps }; eye: where I am; small: a small screen, where only the two nearest get one
export function fireMarks(gm, at, people, eye, small = false) {
  const far = ({ snaps }) => { const p = snaps?.at(-1)?.p; return p && eye ? Math.hypot(p[0] - eye.x, p[1] - eye.y, p[2] - eye.z) : 0; };
  const last = !gm.rest && gm.wave && gm.foes <= LAST ? [...people].filter(([, w]) => w.beast && !w.pen && !w.dead).sort(([, a], [, b]) => far(a) - far(b)).slice(0, small ? 2 : LAST).map(([id]) => ({ k: 'foe', by: id })) : [];
  return [...(at ? [{ k: 'vein', p: at }] : []), ...last];
}

// ---------- the line under the wave: lives and the vein ----------
const CSS = `.fireline { display: inline-flex; align-items: center; gap: .5em; vertical-align: top; white-space: nowrap } .fireline > * { flex: none } .fireline svg { width: 1.15em; height: 1.15em; fill: none; stroke: currentColor; stroke-width: 2.4; stroke-linecap: round; stroke-linejoin: round; filter: drop-shadow(0 0 2px #000) }
.fireline .lives { display: inline-flex; align-items: center; gap: .3em; color: #ff8f8f } .fireline .lives svg { fill: currentColor } .fireline .lives.none { color: #ff4a4a } .fireline .lives.none svg { fill: none } .fireline .out { color: #fff } .touch .fireline.gone .much { display: none } .touch .fireline .out { overflow: hidden; text-overflow: ellipsis; max-width: 176px } /* a phone has no room for the metres beside a name */
.fireline .vein { position: relative; width: 9.5em; height: .62em; border-radius: .31em; background: #0009; box-shadow: 0 0 0 1px #ffb25a88, 0 0 4px #000; overflow: hidden } .fireline .vein i { position: absolute; inset: 0 auto 0 0; background: linear-gradient(90deg, #7a3c10, #ff9a2e); transition: width .3s linear } .fireline .vein u { position: absolute; left: 75%; top: 0; bottom: 0; width: 2px; background: #fff9 }
.fireline.near .vein { box-shadow: 0 0 0 1px #ff4a4a, 0 0 6px #ff2a2a } .fireline.near .vein i { background: linear-gradient(90deg, #7a1410, #ff4a2e) } .fireline.near { color: #ff9a8a } .touch .fireline { gap: .4em } .touch .fireline .vein { width: 6.5em }
.fireboard h3 { margin: 0 0 .7em; font-size: 1.1em; text-align: center } .fireboard tr.me { background: #ffffff1c }`;
function style(doc) { let s = doc.getElementById('firefight-look'); if (!s) { s = doc.createElement('style'); s.id = 'firefight-look'; doc.head.append(s); } if (s.textContent !== CSS) s.textContent = CSS; }
const el = (doc, tag, cls, ...kids) => { const e = doc.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; };
function icon(doc, paths) { const NS = 'http://www.w3.org/2000/svg', s = doc.createElementNS(NS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); for (const d of paths) { const p = doc.createElementNS(NS, 'path'); p.setAttribute('d', d); s.append(p); } return s; }

export const near = (gm, long) => gm.front >= long * 0.75;
// what the line says, in words
export function lifeText(gm, mine, long, seen) {
  const lives = `${gm.lives || 'No'} ${gm.lives === 1 ? 'life' : 'lives'}`, out = gm.down.includes(mine);
  return { out: out ? seen ? `Out  ·  ${seen}'s view` : 'Out until the wave ends' : '', lives, vein: `${Math.floor(gm.front)} of ${Math.round(long)} m` };
}
// Writes it into `node`. Returns what it says; the mode's other texts go there when this one is not called
export function lifeLine(node, gm, mine, long, seen) {
  const doc = node.ownerDocument, t = lifeText(gm, mine, long, seen), said = [t.out || t.lives, t.vein].join('  ·  '), key = `${said}|${near(gm, long)}`; let line = node.firstElementChild;
  if (line?.dataset.fire !== key) {
    style(doc); const bar = el(doc, 'span', 'vein', el(doc, 'i'), el(doc, 'u')), old = line?.querySelector?.('.vein i')?.style.width; bar.firstChild.style.width = old || '0%';
    line = el(doc, 'span', `fireline${near(gm, long) ? ' near' : ''}${t.out ? ' gone' : ''}`, t.out ? el(doc, 'span', 'out', t.out) : el(doc, 'span', `lives${gm.lives ? '' : ' none'}`, icon(doc, ICONS.lives), t.lives), bar, el(doc, 'span', 'much', t.vein)); line.dataset.fire = key; line.setAttribute('role', 'img'); line.setAttribute('aria-label', `${t.out || `${t.lives} left for the team`}. The vein has grown ${t.vein}`); node.replaceChildren(line);
  }
  const w = `${(100 * Math.min(1, gm.front / long)).toFixed(1)}%`, fill = line.querySelector('.vein i'); if (fill.style.width !== w) fill.style.width = w; return said;
}

// ---------- the end ----------
// rows: [{ id, name, colour, deaths }], the people and bots of the match
export const ranks = (fire, rows) => rows.map((r) => ({ ...r, slain: fire.did?.[r.id]?.[0] ?? 0, health: Math.round(fire.did?.[r.id]?.[1] ?? 0) })).sort((a, b) => b.slain - a.slain || b.health - a.health);
export function fireBoard(doc, fire, rows, mine) {
  style(doc); const table = el(doc, 'table'), row = (cells, tag, r) => { const t = el(doc, 'tr', r?.id === mine && r ? 'me' : ''); for (const c of cells) { const d = el(doc, tag, '', String(c)); if (r) d.style.color = r.colour; t.append(d); } table.append(t); };
  row(['Defender', 'Creatures', 'Damage', 'Deaths'], 'th'); for (const r of ranks(fire, rows)) row([r.name, r.slain, r.health.toLocaleString('en'), r.deaths], 'td', r);
  return el(doc, 'div', 'fireboard', el(doc, 'h3', '', reason(fire)), table);
}

// ---------- a teammate's eyes ----------
// Who is out looks through a teammate's eyes until the wave ends, and a click or a tap goes on to the next one.
//   of(list, now)  list: [[id, w], ...] of those who are up. Gives one of them, the same as before while that one is up, or null; asked with null while I am not out
const FIRST = 1300; // ms that you still see where you died
export function teammate() {
  let id = null, since = 0, skip = false, y = null;
  return {
    told: false, // whether I was told that I am out
    of(list, now) {
      if (!list) { id = null; since = 0; skip = false; y = null; this.told = false; return null; } since ||= now; if (now - since < FIRST || !list.length) return null;
      const i = list.findIndex(([k]) => k === id); if (i < 0 || skip) { [id] = list[(i + 1) % list.length]; y = null; } skip = false; return list.find(([k]) => k === id);
    },
    next() { if (since) skip = true; },
    get id() { return id; }, out: () => !!since,
    height(to, dt) { y = y === null || Math.abs(to - y) > 1.2 ? to : y + (to - y) * (1 - Math.exp(-18 * dt)); return y; }, // soft over stairs, as your own eyes are
  };
}
