// @scry.entry
// id: code.arena-boards-in-a-match~bfabf28b
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arenacraft", "arenacraft", "topic:practice-boards", "practice-boards", "topic:target-practice", "target-practice", "sandbox", "tutorial"]
// summary: >
//   What ArenaCraft's practice boards do in a match, on the server: entries in st.players with `board`, which stand, pop up, slide on a rail, take damage, fall and come up again. put(),
//   change(), start(), stop() and remove() are for code that runs them, as the tutorial does; a level's `boards` are put up by themselves. Also: boards.js, pop-up target, rail target,
//   moving target, `fell` message, seen(), leave out of the score, number of bots, prop() in sim.js.
// rationale: >
//   One file holds what a board is to the match, so that sim.js needs only a line where it asks what a shot meets.
// applies: >
//   running practice boards from a tutorial step or a match mode, changing how a board falls or slides, asking why a shot at a moving board hits or misses
// seeded_questions:
//   - "How does code start, stop or change a practice board in ArenaCraft?"
//   - "What does the page hear when a practice board falls?"
//   - "arenacraft boards server put change start stop"
// @scry.entry.end
// The practice boards in a match; public/board.js says what one is made of. Each is an entry in st.players with `board`, marked as a bot as the dummies are, so that every gun works on
// it as on anyone; prop() in sim.js keeps it out of all that counts people. They are plain data, like everything in `st`:
//   board: what it was made with, and `run`, where it is in what it does:
//     on: code has not stopped it; up: it stands or is coming up; since: when that began; s: metres from `at` along its rail; dir: 1 on the way out, -1 on the way back;
//     wait: ms it still rests at an end; hurt: when it was last hit
//   dead: it is down, and no shot meets it. pitch: how far it leans back, 0 standing to FLAT
// On the page: a row in `s` of ten numbers, [id, x, y, z, yaw, lean, health, 0, 0, down], `board` in `who`, and { t: 'fell', who, by, w, h, p } when a shot dropped one.
import { FLAT, checkBoard, plate } from './public/board.js';

export const RISE = 250, FALL = 350, WHOLE = 3000; // ms it takes to come up and to fall; and after the last hit until it is whole again
const MADE = ['at', 'yaw', 'w', 'h', 'shape', 'hp', 'back', 'stay', 'to', 'speed', 'rest', 'off', 'lit', 'full'], SHOWN = ['w', 'h', 'shape', 'hp', 'at', 'to', 'lit', 'full'];
const only = (b, keys) => Object.fromEntries(keys.filter((k) => b[k] !== undefined).map((k) => [k, b[k]]));

export function boards(st, { all, add, cast, level, roster }) {
  const list = () => all().filter((p) => p.board), long = (b) => (b.to ? Math.hypot(...b.to.map((x, i) => x - b.at[i])) : 0);
  function put3(p) { const b = p.board, { s } = b.run, l = long(b); p.p = b.at.map((x, i) => (l ? x + (b.to[i] - x) * s / l : x)); p.yaw = b.yaw ?? 0; }
  function raise(p, now = Date.now()) { const r = p.board.run; r.up = true; r.since = now; r.hurt = 0; p.hp = p.board.hp ?? 1; p.dead = false; }
  function lower(p, now = Date.now()) { const r = p.board.run; r.up = false; r.since = now; }
  function fresh(p, spec) { // as it was made, at the start of what it does
    p.board = { ...structuredClone(only(spec, MADE)), slot: p.board?.slot, from: p.board?.from, run: { on: !spec.off, up: false, since: 0, s: 0, dir: 1, wait: 0, hurt: 0 } };
    Object.assign(p, { v: [0, 0, 0], pitch: FLAT, low: false, ground: true, flung: false, hist: [], has: {}, ammo: {}, ai: {}, hp: spec.hp ?? 1, dead: true }); put3(p); if (!spec.off) raise(p);
  }
  function put(spec) { checkBoard(spec); const p = add('Board', null); p.colour = 0xffc21f; fresh(p, spec); roster(); return p; }
  // Anything it is made with, while it runs: what is not named stays, `undefined` takes it away. It goes on from where it is; with another `at` or `to` it starts at `at`.
  function change(p, set) {
    const b = p.board, next = { ...only(b, MADE), ...set }, was = [...p.p]; if (!next.to) { delete next.to; delete next.speed; delete next.rest; if (b.to && !set.at) next.at = was; } checkBoard(next);
    const there = JSON.stringify([next.at, next.to]) === JSON.stringify([b.at, b.to]), hp = next.hp !== b.hp;
    for (const k of MADE) if (next[k] === undefined) delete b[k]; else b[k] = structuredClone(next[k]);
    if (!there) Object.assign(b.run, { s: 0, dir: 1, wait: 0 }); if (hp) p.hp = b.hp ?? 1;
    put3(p); roster(); return p;
  }
  const start = (p) => { p.board.run.on = true; raise(p); }; // comes up, whole, and does what it does
  const stop = (p) => { p.board.run.on = false; if (p.board.run.up) lower(p); }; // goes down and stays there
  function remove(p) { delete st.players[p.id]; cast({ t: 'left', id: p.id }); }

  function slide(b, dt) { // along the rail: whatever of the step is left at an end goes into the rest there, and on into the way back
    const r = b.run, l = long(b); let ms = dt * 1000; if (!l) return;
    for (let i = 0; ms > 1e-9 && i < 50; i++) {
      if (r.wait > 0) { const t = Math.min(ms, r.wait); r.wait -= t; ms -= t; continue; }
      if (!b.speed) return;
      const left = r.dir > 0 ? l - r.s : r.s, t = Math.min(ms, left / b.speed * 1000); r.s += r.dir * b.speed * t / 1000; ms -= t;
      if (t >= left / b.speed * 1000 - 1e-9) { r.s = r.dir > 0 ? l : 0; r.dir = -r.dir; r.wait = b.rest ?? 0; }
    }
  }
  return {
    put, change, start, stop, remove, all: list,
    spawn(p) { fresh(p, p.board); }, // a new match
    setBoards() { // those of the level, and no others of that kind
      const want = level().boards ?? [];
      for (const p of list()) if (p.board.slot !== undefined && !want[p.board.slot]) remove(p);
      want.forEach((spec, i) => {
        const from = JSON.stringify(spec), p = list().find((x) => x.board.slot === i); if (p?.board.from === from) return; // `from`: what the level said when it was made, so that only a changed level makes it anew
        if (p) { fresh(p, spec); p.board.from = from; roster(); } else Object.assign(put(spec).board, { slot: i, from });
      });
    },
    step(p, dt, now) {
      const b = p.board, r = b.run, age = now - r.since;
      p.pitch = Math.min(FLAT, Math.max(0, p.pitch + (r.up ? -dt * 1000 / RISE : dt * 1000 / FALL) * FLAT));
      if (r.up) {
        slide(b, dt); put3(p);
        if (r.hurt && now - r.hurt > WHOLE) { r.hurt = 0; p.hp = b.hp ?? 1; }
        if (b.stay !== undefined && age >= RISE + b.stay) lower(p, now);
      } else {
        if (p.pitch >= FLAT) p.dead = true; // until then it can be hit, also by somebody who sees it a little late
        if (r.on && b.back !== undefined && age >= Math.max(FALL, b.back)) raise(p, now);
      }
    },
    hurt(p, amount, by, weapon, head) {
      const b = p.board; p.hp = b.hp === undefined ? 0 : p.hp - Math.round(amount); b.run.hurt = Date.now(); if (p.hp > 0) return;
      p.dead = true; lower(p); cast({ t: 'fell', who: p.id, by: by?.id, w: weapon, h: head, p: p.p.map((x) => Math.round(x * 100) / 100) });
    },
    row: (p) => only(p.board, SHOWN),
    // where it was when whoever shot saw it, as the page drew it between two messages; now, without a time
    seen(p, at) {
      const h = p.hist, i = at ? h.findLastIndex((x) => x.t <= at) : -1; if (i < 0 || i === h.length - 1) return plate(p.board, { p: i < 0 ? p.p : h[i].p, yaw: p.yaw, lean: i < 0 ? p.pitch : h[i].lean });
      const a = h[i], z = h[i + 1], k = (at - a.t) / (z.t - a.t || 1);
      return plate(p.board, { p: a.p.map((x, j) => x + (z.p[j] - x) * k), yaw: z.yaw, lean: a.lean + (z.lean - a.lean) * k });
    },
  };
}
