// @scry.entry
// id: code.arena-compass-bar~3ddd53e8
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:compass", "compass", "topic:room-settings", "room-settings", "compass-bar"]
// summary: >
//   ArenaCraft's compass bar: the whole circle as one strip at the top of the screen that slides as you turn. N, E, S and W are letters, north-east and
//   the like are large ticks, and the objectives of the match mode stand below them where they are, also when they are behind you. The scores are its two
//   ends, in King of the Hill with one decimal (7.6), so the line with the score goes. Nothing is behind it. A room setting of the host, "Compass bar", on unless turned off (compass in dials.js).
//   Also has the places of what stands under it. Also: compass.js, heading bar, Halo compass, #compass, compass strip, bearing(), split(), score at the
//   top, --under, --lines, upright phone.
// rationale: >
//   Asked for on 2027-01-01 and picked from three drawn bars on 2027-01-02 (question 1842), without the dark plate it was drawn with.
// applies: >
//   changing the compass or the scores at the top of the screen, adding a line or a mark to the top of the screen, adding a match mode with an objective
// seeded_questions:
//   - "How does ArenaCraft's compass bar slide?"
//   - "Where did the score line go when the compass bar is on?"
//   - "Why is there no bar with scores at its ends on an upright phone?"
//   - "arena compass bar heading room setting"
//   - "Which scores have a decimal at the ends of the compass bar?"
// @scry.entry.end
import { MODES, TEAMS, limitOf, pointsText } from './modes.js';
import { css, markSvg } from './teams.js';

const around = (d) => ((d % 360) + 360) % 360;
// North is -z, where yaw 0 looks (map-position.js), and yaw grows to the left. Both in degrees, 0 north, 90 east.
export const heading = (yaw) => around(-yaw * 180 / Math.PI);
export const bearing = (from, to) => around(Math.atan2(to[0] - from[0], from[2] - to[2]) * 180 / Math.PI);
// How far along the bar something at `at` degrees is for somebody who looks along `to`: 0 the left end, 0.5 the middle, 1 the right end
export const along = (at, to) => around(at - to + 180) / 360;
// The sliding part is two turns long, so that a whole one is in the bar whichever way you look. What is on it: [degrees from its left end, letter or kind of tick]
export const MARKS = Array.from({ length: 720 / 15 }, (_, i) => { const d = i * 15, at = (d + 180) % 360; return [d, at % 90 === 0 ? 'NESW'[at / 90] : at % 45 === 0 ? 'large' : 'small']; });

// The scores as the bar has them: what stands at its left and right end, and `rest`, what the score line said besides.
//   mine: me, { frags, team }; top: the best of the others, or undefined; score: both teams', in a team mode; pts: the points of a mode with points, as [[id, points]]
export function split({ mode, score, pts, mine, top, name, limit }) {
  const rest = mode === 'advance' || MODES[mode]?.own ? '' : `first to ${limitOf(mode, limit)}`;
  if (score) { const [a, b] = mine.team === 1 ? [1, 0] : [0, 1], end = (t) => ({ team: t, name: TEAMS[t].name.toUpperCase(), n: score[t] }); return { left: end(a), right: end(b), rest }; }
  if (!pts) return { left: { name: 'You', n: mine.frags }, right: top ? { name: top.name, n: top.frags } : null, rest };
  const best = pts.filter(([id]) => id !== mine.id).sort((a, b) => b[1] - a[1])[0];
  return { left: { name: 'You', n: pointsText(mode, pts.find(([id]) => id === mine.id)?.[1] ?? 0) }, right: best ? { name: name(best[0]), n: pointsText(mode, best[1]) } : null, rest };
}
export const pointed = (mode) => (!!MODES[mode]?.to && mode !== 'outbreak') || mode === 'firefight'; // whether it has objectives to show below the letters

// Upright there is no room for the scores beside the bar: they stay in the corner, and the bar goes under the radar, or where that would be.
const UPRIGHT = '(max-width: 600px) and (min-height: 401px)';
// --under: where the lines begin that stand under the bar; --lines: how many there are; --line: how high each is
export const CSS = `
#compass { left: 0; right: 0; top: var(--bar); display: grid; grid-template-columns: minmax(0, 1fr) auto minmax(0, 1fr); --high: 34px; --mark: 24px } body:not(.compass) #compass, body:not(.in) #compass { display: none }
body.compass { --bar: 12px; --line: 22px; --under: calc(var(--bar) + 40px) } body.compass.compass-marks { --under: calc(var(--bar) + 66px) }
#compass .strip { position: relative; width: min(760px, 50vw); height: var(--high) } #compass .window { position: absolute; inset: 0; overflow: hidden; -webkit-mask-image: linear-gradient(90deg, #0000, #000 4%, #000 96%, #0000); mask-image: linear-gradient(90deg, #0000, #000 4%, #000 96%, #0000) }
#compass .slide { position: absolute; left: 0; top: 0; width: 200%; height: 100%; will-change: transform }
#compass .slide b { position: absolute; top: 0; width: 40px; margin-left: -20px; text-align: center; font-size: 25px; line-height: var(--high); font-weight: 800; text-shadow: 0 0 3px #000, 0 0 2px #000, 0 1px 5px #000 }
#compass .slide i { position: absolute; top: 12px; width: 2px; height: 10px; margin-left: -1px; background: #fff; box-shadow: 0 0 0 1px #000a } #compass .slide i.large { top: 7px; width: 4px; height: 20px; margin-left: -2px }
#compass .notch { position: absolute; left: 50%; top: -3px; width: 16px; height: 9px; margin-left: -8px; overflow: visible } #compass .notch path { fill: #fff; stroke: #000b; stroke-width: 2; paint-order: stroke }
#compass .to { position: absolute; left: 0; top: calc(var(--high) + 2px); width: 100%; height: var(--mark); will-change: transform } #compass .to > * { position: absolute; left: calc(var(--mark) / -2); top: 0; width: var(--mark); height: var(--mark); overflow: visible } #compass .to.off { opacity: .5 }
#compass .to path { fill: none; stroke: #000c; stroke-width: 6; stroke-linecap: round; stroke-linejoin: round } #compass .to .face path { fill: currentColor; fill-opacity: .5; stroke: currentColor; stroke-width: 2.4 } #compass .to b { text-align: center; font-size: calc(var(--mark) * .9); line-height: var(--mark); font-weight: 800; text-shadow: 0 0 3px #000, 0 0 2px #000, 0 1px 4px #000 }
#compass .end { height: var(--high); line-height: var(--high); padding: 0 14px; font-size: 20px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 0 3px #000, 0 2px 6px #000 } #compass .left { text-align: right } #compass .end b { font-weight: 800; font-size: 1.15em; font-variant-numeric: tabular-nums } #compass .end svg { filter: drop-shadow(0 0 2px #000) }
.compass.compass-ends #score { top: var(--under); font-size: 16px; color: #ffd98a } .compass.compass-ends #goalline { top: calc(var(--under) + var(--above) * var(--line)) } .compass.compass-ends #feed { top: calc(var(--under) + var(--lines) * var(--line)) }
.compass #where { top: calc(var(--under) + var(--lines) * var(--line)) } .compass #ride.seated { top: calc(var(--under) + var(--lines) * var(--line) + 6px) } .compass #where:not(:empty) ~ #ride.seated { top: calc(var(--under) + (var(--lines) + 1) * var(--line) + 6px) }
@media (max-width: 1200px) { .compass.compass-ends #where:not(:empty) ~ #feed { top: calc(var(--under) + (var(--lines) + 1) * var(--line)) } body.compass:not(.touch) { --high-up: calc(var(--under) + max(1, var(--lines)) * var(--line) + 4px) } }
@media (max-width: 700px) { body:not(.touch) #compass .strip { width: 40vw } body:not(.touch) #compass .long { display: none } } /* a narrow window of a desktop: only the numbers */
.touch #compass { --high: 23px; --mark: 15px } body.compass.touch { --bar: calc(9px + env(safe-area-inset-top)); --line: 15px; --under: calc(var(--bar) + 26px) } body.compass.touch.compass-marks { --under: calc(var(--bar) + 43px) }
.touch #compass .strip { width: min(520px, 39vw, 100vw - 2 * (246px + env(safe-area-inset-left))) } .touch #compass .slide b { font-size: 17px } .touch #compass .slide i { display: none } .touch #compass .slide i.large { display: block; top: 5px; width: 3px; height: 13px } .touch #compass .notch { width: 11px; height: 6px; margin-left: -5.5px; top: -2px } .touch #compass .end { font-size: 12px; padding: 0 8px } .touch #compass .team .long { display: none }
.compass.compass-ends.touch :is(#score, #goalline) { left: 50%; right: auto; transform: translateX(-50%); max-width: none; white-space: nowrap; text-align: center; font-size: 11px } .compass.compass-ends.touch #score { top: var(--under) } .compass.compass-ends.touch #goalline { top: calc(var(--under) + var(--above) * var(--line)) } .compass.compass-ends.touch #feed { top: calc(var(--bar) + 26px) !important } .compass.compass-ends.touch #chat { top: max(68px + env(safe-area-inset-top), var(--under) + var(--lines) * var(--line) + 2px) } .compass.compass-ends.touch #where:not(:empty) ~ #chat { top: max(68px + env(safe-area-inset-top), var(--under) + (var(--lines) + 1) * var(--line) + 2px) }
/* a small phone on its side: the buttons at the top reach nearly to the middle, so the bar is shorter, only numbers stand at its left end, and the lines go under the buttons */
@media (max-width: 740px) and (max-height: 430px) { body.compass.compass-ends.touch, body.compass.compass-ends.compass-marks.touch { --under: calc(var(--bar) + 54px) } .touch #compass .strip { width: min(36vw, 100vw - 2 * (232px + env(safe-area-inset-left))) } .touch #compass .left .long { display: none } .touch #compass .end { padding: 0 6px } .compass.compass-ends.touch #feed { top: calc(var(--under) + var(--lines) * var(--line)) !important } .compass.compass-ends.touch #where:not(:empty) ~ #feed { top: calc(var(--under) + (var(--lines) + 1) * var(--line)) !important } }
/* the radar is beside the score at the right end: a long name there ends before it */
@media (min-width: 1201px) { .compass.radar:not(.touch) #compass .right { margin-right: calc(var(--aside) + var(--radar) + 8px) } } .compass.touch.radar #compass .right { margin-right: calc(var(--aside) + var(--radar) + 6px) }
.compass.touch #where { top: calc(var(--under) + var(--lines) * var(--line)) } .compass.compass-ends.touch #ride.seated { top: calc(var(--under) + var(--lines) * var(--line) + 4px) } .compass.compass-ends.touch #where:not(:empty) ~ #ride.seated { top: calc(var(--under) + (var(--lines) + 1) * var(--line) + 4px) }
@media ${UPRIGHT} { body.compass.touch { --bar: calc(70px + var(--named, 0px) + env(safe-area-inset-top)) } body.compass.touch.radar { --bar: calc(78px + var(--radar) + var(--named, 0px) + env(safe-area-inset-top)) } .touch #compass { display: block } .touch #compass .strip { width: min(358px, 92vw); margin: 0 auto } .touch #compass .end { display: none }
.compass.touch #chat, .compass.touch.radar #chat { top: var(--under) } .compass.touch #where { top: calc(var(--under) + 82px) } .compass.touch:not(.radar) #feed { top: var(--under) !important } .compass.touch:not(.radar) #ride.seated, .compass.touch:not(.radar) #where:not(:empty) ~ #ride.seated { top: calc(var(--under) + 4px) } }
.voting #compass .strip { visibility: hidden }`;

// Draws into `root`.
//   frame(v)   every frame. v: { yaw, eye, marks } or null while there is none to show; marks: what objective.js gives as seen()
//   lines(s, text)  s: what split() gave; text: what stands under the score. Gives what the two lines under the bar say, [first, second]
//   on         whether it shows; ends: whether the scores stand beside it, or stay in the corner (an upright phone)
export function compass(root, doc = document) {
  let style = doc.getElementById('compass-look'); if (!style) { style = doc.createElement('style'); style.id = 'compass-look'; doc.head.append(style); } if (style.textContent !== CSS) style.textContent = CSS;
  const NS = 'http://www.w3.org/2000/svg', el = (tag, cls, ...kids) => { const e = doc.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e; }, make = (tag, at, ...kids) => { const e = doc.createElementNS(NS, tag); for (const k in at) e.setAttribute(k, at[k]); e.append(...kids); return e; };
  const slide = el('div', 'slide', ...MARKS.map(([d, what]) => { const e = what.length === 1 ? el('b', '', what) : el('i', what); e.style.left = `${d / 7.2}%`; return e; }));
  const strip = el('div', 'strip', el('div', 'window', slide), make('svg', { class: 'notch', viewBox: '0 0 16 9' }, make('path', { d: 'M0 0H16L8 9Z' }))), left = el('div', 'end left'), right = el('div', 'end right');
  strip.setAttribute('aria-hidden', 'true'); doc.body.classList.remove('compass'); // left on by this file as it was before a hot reload
  root.replaceChildren(left, strip, right);
  const upright = globalThis.matchMedia?.(UPRIGHT), body = doc.body, shown = new Map(), set = (e, k, v) => { if (e.style[k] !== v) e.style[k] = v; }; let on = false, was = '';
  const icon = (m) => { if (!m.icon) return el('b', '', m.name); const paths = () => m.icon.map((d) => make('path', { d })); return make('svg', { viewBox: '0 0 24 24' }, make('g', {}, ...paths()), make('g', { class: 'face' }, ...paths())); };
  function write(node, e, side) {
    const key = e ? `${e.team ?? ''}|${e.name}|${e.n}` : ''; if (node.dataset.said === key) return; node.dataset.said = key; node.classList.toggle('team', e?.team !== undefined); node.style.color = e?.team === undefined ? '' : css(TEAMS[e.team].colour); if (!e) { node.replaceChildren(); return; }
    const n = el('b', '', String(e.n)), name = el('span', 'long', e.name), all = [...(e.team === undefined ? [] : [markSvg(e.team), ' ']), name, ' ', n]; node.replaceChildren(...(side ? all.reverse() : all)); // the numbers are next to the bar
  }
  return {
    get on() { return on; }, get ends() { return on && !(upright?.matches && body.classList.contains('touch')); },
    frame(v) {
      if (on !== !!v) { on = !!v; body.classList.toggle('compass', on); } if (!on) return;
      const to = heading(v.yaw); set(slide, 'transform', `translateX(${(-to / 7.2).toFixed(3)}%)`);
      const keep = new Set(); for (const m of v.marks) {
        keep.add(m.key); let s = shown.get(m.key); if (!s) { s = el('span', 'to', icon(m)); strip.append(s); shown.set(m.key, s); }
        set(s, 'color', m.css); set(s, 'zIndex', String(1000 - Math.min(999, Math.round(m.far)))); s.classList.toggle('off', !!m.off); // the nearer one is in front
        set(s, 'transform', `translateX(${(along(bearing(v.eye, m.p), to) * 100).toFixed(2)}%)`);
      }
      for (const [k, s] of shown) if (!keep.has(k)) { s.remove(); shown.delete(k); }
    },
    // Without `clock` all stands in one line, but for a long hint at the start of a match, which fills a small phone by itself; a mode with points has the clock of its match in the first and its own in the second.
    lines(s, text, clock, mode) {
      write(left, s?.left); write(right, s?.right, true); const first = s ? (clock ? [s.rest, clock].filter(Boolean).join('  ·  ') : '') : '', rest = s && !clock && text.length < 75 ? s.rest : '', second = [rest, text].filter(Boolean).join('  ·  ');
      const now = `${!!s}|${pointed(mode)}|${+!!first}|${s ? +!!first + +!!second : 0}`; if (now !== was) { was = now; body.classList.toggle('compass-ends', !!s); body.classList.toggle('compass-marks', pointed(mode)); body.style.setProperty('--above', String(+!!first)); body.style.setProperty('--lines', String(s ? +!!first + +!!second : 0)); }
      const upper = (t) => t.replace(/^f/, 'F'); return [upper(first), upper(second)];
    },
  };
}
