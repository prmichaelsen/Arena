// @scry.entry
// id: code.arena-radar~a6e3f553
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:radar", "radar", "topic:room-settings", "room-settings", "motion-tracker"]
// summary: >
//   ArenaCraft's radar, made to look like Halo 3's motion tracker: a slightly tilted blue disc at the top right that shows who is near, turned so that up is straight
//   ahead, which is the lighter wedge. No ring inside, and the dots are of one size, with soft edges and no outline. A room setting of the
//   host with three choices (radar in dials.js, off unless turned on): Motion shows whoever moves faster than people crouch, Firing shows where a shot
//   was fired, Off draws nothing. Opponents are red, teammates and you, in the middle, white, and whoever is a floor higher or lower is dimmer. Also: radar.js, motion tracker, Halo radar, Halo 3, #radar,
//   RANGE, faster(), blip, minimap, SHOTS, TILT, soft dots, 40 m, 16:9 corner on an ultrawide screen, body.radar.
// rationale: >
//   People had to guess who was near them. Only the page needs this: it is told where everybody is anyway, and the server and the bots know nothing of it.
// applies: >
//   changing how far the radar sees or what it shows, adding a message that is a shot, adding something to the top right of the screen, asking why
//   somebody does or does not show on the radar
// seeded_questions:
//   - "How far does ArenaCraft's radar see?"
//   - "Who shows on the radar in Motion and in Firing?"
//   - "Why does somebody who crouches not show on the radar?"
//   - "arena radar motion tracker room setting"
//   - "Why is ArenaCraft's radar tilted, and has no ring in it?"
// @scry.entry.end

export const OFF = 0, MOTION = 1, FIRING = 2; // the values of the room's `radar`
export const RANGE = 40, FLOOR = 4; // metres to the rim, a little over two seconds of running; and how much higher or lower somebody is who is drawn dim
export const LASTS = { [MOTION]: 400, [FIRING]: 1000 }; // ms from when somebody was last seen until they are gone, fading over the last 40%
const WINDOW = 300, LEAST = 90, SPARE = 1.25; // how far back speed is measured, ms. Places come over the network unevenly, so a crouch can look up to a quarter faster than it is
const SHOTS = new Set(['rocket', 'rail', 'pulse', 'dash', 'cone']); // the messages that are a shot; `by` says whose

// The disc leans as Halo 3's does, as if drawn on a curved visor: measured on a picture of its HUD, where the edges of the wedge and the rim give this matrix
const TILT = 'matrix(.98 -.06 -.12 .93 0 0)', DOT = 5.2;

// Whether somebody moves faster than `crouch` m/s. `snaps`: where they were, oldest first, { t, p }. Along the ground and up or down are looked at
// apart, or crouching up a ramp would count as faster than crouching.
export function faster(snaps, crouch) {
  const b = snaps.at(-1); let i = snaps.length - 1; while (i > 0 && b.t - snaps[i].t < WINDOW) i--;
  const a = snaps[i], ms = b ? b.t - a.t : 0; if (ms < LEAST) return false;
  return Math.max(Math.hypot(b.p[0] - a.p[0], b.p[2] - a.p[2]), Math.abs(b.p[1] - a.p[1])) * 1000 / ms > crouch * SPARE;
}
// Where `at` is on the radar of somebody at `me` who looks along `yaw`: [right, down], 1 being the rim, or null when it is further off.
export function place(me, yaw, at) {
  const x = at[0] - me[0], z = at[2] - me[2], sin = Math.sin(yaw), cos = Math.cos(yaw); if (Math.hypot(x, z) > RANGE) return null;
  return [(x * cos - z * sin) / RANGE, (x * sin + z * cos) / RANGE];
}

// Draws into `root`.
//   people  a map of id -> { snaps, dead, paused, beast, board }
//   view()  { mode, id, me, yaw } now, or null while there is nothing to show; `id` is my own
//   mate(w) whether that one is on my side
//   crouch() how fast people crouch in this room, m/s
// heard(m) takes every message from the server; frame(now) draws. A dot stays where somebody was last seen, as the red mark of a hit does: after a
// shot it says where that came from and does not follow whoever fired.
export function radar(root, { people, view, mate, crouch }) {
  const make = (tag, at) => { const el = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) el.setAttribute(k, at[k]); return el; };
  const svg = make('svg', { viewBox: '-50 -50 100 100', 'aria-hidden': 'true' }), dots = make('g', { class: 'dots' }), seen = new Map(); // id -> { p, at, mate, el }
  const shade = (tag, id, at, ...stops) => { const g = make(tag, { id, ...at }); g.append(...stops.map(([offset, colour, opacity]) => make('stop', { offset, 'stop-color': colour, 'stop-opacity': opacity }))); return g; };
  const soft = (id, colour) => shade('radialGradient', id, {}, [0, colour, 1], [0.5, colour, 1], [1, colour, 0]), defs = make('defs', {}), disc = make('g', { transform: TILT }), range = make('text', { class: 'range', x: 31, y: 46 }); range.textContent = `${RANGE} m`;
  defs.append(shade('linearGradient', 'radar-face', { x1: 0, y1: 0, x2: 0, y2: 1 }, [0, '#1b769f', 0.66], [0.45, '#147098', 0.66], [1, '#3f8ab9', 0.66]), soft('radar-foe', '#ff2f2f'), soft('radar-mate', '#ffffff'));
  disc.append(make('circle', { r: 48, class: 'face', fill: 'url(#radar-face)' }), make('path', { class: 'ahead', d: 'M0 0L-33.9-33.9A48 48 0 0 1 33.9-33.9Z' }), dots, make('circle', { r: DOT, class: 'me', fill: 'url(#radar-mate)' }));
  svg.append(defs, disc, range);
  root.replaceChildren(svg); root.hidden = true; let mode = OFF, shown = false;
  const gone = (id) => { seen.get(id).el.remove(); seen.delete(id); };
  function see(id, w) {
    let s = seen.get(id); if (!s) { s = { el: make('circle', { r: DOT }) }; dots.append(s.el); seen.set(id, s); }
    const friend = !!mate(w); if (s.mate !== friend) { s.mate = friend; s.el.setAttribute('class', friend ? 'mate' : 'foe'); s.el.setAttribute('fill', `url(#radar-${friend ? 'mate' : 'foe'})`); }
    s.p = w.snaps.at(-1).p; s.at = null; // from the next frame on, or a page that draws slowly could miss a shot
  }
  return {
    heard(m) {
      if (mode !== FIRING || !SHOTS.has(m.t)) return; const v = view(), w = people.get(m.by); if (v && w && m.by !== v.id && !w.dead && !w.beast && !w.board && w.snaps.length) see(m.by, w);
    },
    frame(now) {
      const v = view(), want = v?.mode ?? OFF;
      if (want !== mode) { mode = want; for (const id of [...seen.keys()]) gone(id); }
      if (shown !== (mode !== OFF)) { shown = !shown; root.hidden = !shown; document.body.classList.toggle('radar', shown); } // the feed, the scores and the arrows make room for it
      if (!shown) return;
      if (mode === MOTION) for (const [id, w] of people) if (id !== v.id && !w.dead && !w.paused && !w.beast && !w.board && w.snaps.length && faster(w.snaps, crouch())) see(id, w);
      for (const [id, s] of seen) {
        s.at ??= now; const left = 1 - (now - s.at) / LASTS[mode]; if (left <= 0 || !people.has(id) || people.get(id).dead) { gone(id); continue; }
        const at = place(v.me, v.yaw, s.p); s.el.style.opacity = at ? ((Math.abs(s.p[1] - v.me[1]) > FLOOR ? 0.5 : 1) * Math.min(1, left / 0.4)).toFixed(2) : 0;
        if (at) s.el.setAttribute('transform', `translate(${(at[0] * 45).toFixed(1)} ${(at[1] * 45).toFixed(1)})`);
      }
    },
  };
}
