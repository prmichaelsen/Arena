// How the page shows two teams: the mark by a name, the score line, the scoreboard and the kill feed. Which mode is on and
// who is on which team comes from the server (teams.js there).
import { MODES, TEAMS, limitOf } from './modes.js';

export const css = (c) => `#${c.toString(16).padStart(6, '0')}`;
const el = (tag, text, colour) => { const e = document.createElement(tag); if (text !== undefined) e.textContent = text; if (colour) e.style.color = colour; return e; };

// Each team's mark: a diamond for magenta, a triangle for cyan. `g`: a canvas; x, y: its middle; r: half its height.
export function drawMark(g, team, x, y, r) {
  const at = TEAMS[team].mark === 'diamond' ? [[0, -r], [r, 0], [0, r], [-r, 0]] : [[0, -r], [r, r * 0.8], [-r, r * 0.8]];
  g.beginPath(); at.forEach(([i, j], n) => (n ? g.lineTo(x + i, y + j) : g.moveTo(x + i, y + j))); g.closePath(); g.stroke(); g.fill();
}
export function markSvg(team) {
  const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(s.namespaceURI, 'path');
  s.setAttribute('viewBox', '-10 -10 20 20'); s.setAttribute('width', '0.8em'); s.setAttribute('height', '0.8em'); s.setAttribute('aria-hidden', 'true');
  p.setAttribute('d', TEAMS[team].mark === 'diamond' ? 'M0-9 9 0 0 9-9 0Z' : 'M0-9 9 7-9 7Z'); p.setAttribute('fill', css(TEAMS[team].colour)); s.append(p);
  return s;
}
export const teamName = (team, text) => { const s = el('span', undefined, css(TEAMS[team].colour)); s.append(markSvg(team), ` ${text}`); return s; };

// The line at the top: both scores, my own team's first, and what ends it.
export function scoreLine(mode, score, mine, frags) { // Advance has no number to reach: each team attacks once
  const order = mine?.team === 1 ? [1, 0] : [0, 1], out = [];
  for (const t of order) out.push(teamName(t, `${TEAMS[t].name.toUpperCase()} ${score[t]}`), '  ·  ');
  return mode === 'advance' ? out.slice(0, -1) : [...out, `first to ${limitOf(mode, frags)}`];
}
// Who the lines are drawn for changes ten times a second, the text seldom: only then is the page touched.
export function put(node, parts) { const key = parts.map((p) => p.textContent ?? p).join(''); if (node.dataset.said === key) return; node.dataset.said = key; node.replaceChildren(...parts); }

// The scoreboard: the team ahead first, each with its people under it. `rows`: ranked, as { name, frags, deaths, team }.
export function teamBoard(rows, score) {
  const table = el('table'), line = (cells, tag, colour) => { const r = table.insertRow(); for (const c of cells) { const d = el(tag, typeof c === 'object' ? undefined : c, colour); if (typeof c === 'object') d.append(c); r.append(d); } return r; };
  line(['Fighter', 'Frags', 'Deaths'], 'th');
  for (const t of score[1] > score[0] ? [1, 0] : [0, 1]) {
    const its = rows.filter((w) => w.team === t), head = line([teamName(t, TEAMS[t].name.toUpperCase()), score[t], its.reduce((n, w) => n + w.deaths, 0)], 'td', css(TEAMS[t].colour));
    head.style.fontWeight = 800; for (const d of head.cells) { d.style.borderTop = `2px solid ${css(TEAMS[t].colour)}`; d.style.paddingTop = '6px'; }
    for (const w of its) line([w.name, w.frags, w.deaths], 'td', css(TEAMS[t].colour));
  }
  return table;
}
// A line of the kill feed with the names in their colours: `parts` are texts, or people as { name, c }.
export const feedLine = (parts) => { const d = el('div'); for (const p of parts) d.append(typeof p === 'string' ? p : el('span', p.name, css(p.c))); return d; };
export const teamWins = (team) => `Team ${TEAMS[team].name} wins!`; // on the screen, and what the announcer says
export const lineFile = (text) => `/assets/voice/${text.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-$/, '')}.mp3`; // the recording of an announcer's line
export const teamsOn = (mode) => !!MODES[mode]?.teams;
