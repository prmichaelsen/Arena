// @scry.entry
// id: code.arena-edge-marks~a556cea4
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:hud", "hud", "edge-marks", "hit-marks", "damage-direction"]
// summary: >
//   The thin marks near the edge of ArenaCraft's screen that point somewhere and fade, and the rule for the red ones: when somebody
//   else hurts you, a mark points to where they shot from, for 1.5 s. edgeMarks() draws any such mark, hitMarks() decides which red ones there are:
//   hits from about the same side share one mark. Also: edge-marks.js, damage direction indicator, where was I shot from,
//   red marker, hit direction, hitmarks room setting, bearing, oval, BOW, gunfire side marks, #edges, behind you.
// rationale: >
//   Whoever was hit saw only a red flash and had to guess where it came from. One file draws all marks at the edge, so that they look alike.
// applies: >
//   changing how the red hit mark looks or how long it stays, adding another mark at the edge of the screen, asking what the mark points to
// seeded_questions:
//   - "How does ArenaCraft show where you were shot from?"
//   - "What does the red mark point to after a rocket's splash?"
//   - "arena damage direction indicator edge marks"
// @scry.entry.end

// Angles are in radians from straight ahead, clockwise: 0 ahead, PI / 2 to the right, PI behind.
const TURN = 2 * Math.PI, FLAT = 1.8; // the marks sit on an oval, and that is at most this much longer one way than the other
const wrap = (a) => a - TURN * Math.round(a / TURN);

// Where `to` lies for somebody at `at` who looks along `yaw`, or null when it is right above, below or inside them.
export function bearing(at, yaw, to) {
  const x = to[0] - at[0], z = to[2] - at[2]; if (Math.hypot(x, z) < 0.5) return null;
  const ahead = -x * Math.sin(yaw) - z * Math.cos(yaw), right = x * Math.cos(yaw) - z * Math.sin(yaw);
  return Math.atan2(right, ahead);
}
// The place of a mark on a screen of `w` by `h`, from its middle: in the direction it points, `inset` px in from the edge.
// On a very wide or a tall screen it stays nearer the middle than the far edges are, where it would be out of sight.
export function oval(angle, w, h, inset, flat = FLAT) {
  const a = Math.max(20, w / 2 - inset), b = Math.max(20, h / 2 - inset), rx = Math.min(a, b * flat), ry = Math.min(b, a * flat), s = Math.sin(angle), c = -Math.cos(angle), r = 1 / Math.hypot(s / rx, c / ry);
  return [s * r, c * r];
}

// A thin bow with a small point in its middle, drawn as it lies straight ahead: the point is up, which is outwards.
export const BOW = 'M-44 10Q-22-1-7-1L0-10L7-1Q22-1 44 10Q0-2-44 10Z';

// Draws marks into `root`. show() adds one, or starts the one with that `key` again; a mark that is gone costs nothing.
//   angle     where it points, or a function that says so at each frame
//   ms        how long it lasts; it fades over the last 40% of that
//   strength  how opaque it is at first, 0 to 1
//   inset     px from the edge of the screen to its middle; `size` 1 is 88 px wide; `path` its shape; `flat` as FLAT, for a mark that is to be further out
export function edgeMarks(root) {
  const marks = new Map(); let n = 0;
  root.replaceChildren();
  return {
    show({ key = n++, angle, color = '#ff3b3b', strength = 0.85, ms = 1500, inset = 24, size = 1, path = BOW, flat }, now = performance.now()) {
      let m = marks.get(key);
      if (!m) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), p = document.createElementNS(el.namespaceURI, 'path');
        el.setAttribute('viewBox', '-50 -25 100 50'); el.setAttribute('aria-hidden', 'true'); el.append(p); root.append(el); marks.set(key, m = { el, p });
      }
      m.p.setAttribute('d', path); m.p.setAttribute('fill', color);
      Object.assign(m, { angle, strength, ms, inset, size, flat, born: now });
    },
    frame(now, w = innerWidth, h = innerHeight) {
      for (const [key, m] of marks) {
        const left = 1 - (now - m.born) / m.ms; if (left <= 0) { m.el.remove(); marks.delete(key); continue; }
        const a = typeof m.angle === 'function' ? m.angle() : m.angle, [x, y] = oval(a, w, h, m.inset, m.flat);
        m.el.style.opacity = m.strength * Math.min(1, left / 0.4); m.el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${a.toFixed(3)}rad) scale(${m.size})`;
      }
    },
    clear() { for (const { el } of marks.values()) el.remove(); marks.clear(); },
    get count() { return marks.size; },
  };
}

// ---------- where you were hit from ----------
export const LASTS = 1500, SAME = 25 * Math.PI / 180, MOST = 6; // ms, how far apart two hits may come from and share a mark, and how many marks at once
// How far in they sit and how big they are: behind you is just above the health and the gun's name, on a phone as well.
export const fit = (w, h) => (Math.min(w, h) >= 560 ? { inset: 132, size: 1 } : { inset: h < 560 ? 60 : 46, size: 0.7 });
// `edges`: an edgeMarks(). `me()`: { p, yaw } now. The server says with each hit where it was fired from (hurt() in sim.js), when the room's
// `hitmarks` is on. A mark stays on that place while you run and turn; it does not follow whoever shot, so it gives away nothing more.
export function hitMarks(edges, me) {
  let live = [];
  return {
    hit(from, now = performance.now()) {
      const { p, yaw } = me(), a = bearing(p, yaw, from); if (a === null) return;
      live = live.filter((x) => now - x.at < LASTS);
      let m = live.filter((x) => Math.abs(wrap(x.angle() - a)) < SAME).sort((x, y) => Math.abs(wrap(x.angle() - a)) - Math.abs(wrap(y.angle() - a)))[0];
      if (!m) {
        if (live.length >= MOST) { m = live.reduce((x, y) => (y.at < x.at ? y : x)); } // the oldest makes room
        else { const free = [...Array(MOST).keys()].find((i) => !live.some((x) => x.key === `hit-${i}`)); m = { key: `hit-${free}` }; live.push(m); }
      }
      // as you run through the place itself it keeps the direction it had
      m.from = from; m.at = now; m.last = a; m.angle = () => { const q = me(); return m.last = bearing(q.p, q.yaw, m.from) ?? m.last; };
      edges.show({ key: m.key, angle: m.angle, ms: LASTS, ...fit(innerWidth, innerHeight) }, now);
    },
    get marks() { return live.map((x) => x.angle()); },
  };
}
