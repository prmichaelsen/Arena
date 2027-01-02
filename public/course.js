// @scry.entry
// id: code.arena-tutorial-course~aa3d30e7
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:tutorial", "tutorial", "topic:tutorial-steps", "tutorial-steps"]
// summary: >
//   Runs the steps of ArenaCraft's tutorial on the page. It reads the level's list `steps` and knows no place by name: which round one is in, when it is passed
//   (looked at, been there, shot), what stands in the line at the top, which marks and boards are lit, skipping, choosing a step, and what is kept in the browser.
//   Nothing here touches the page or the network, so it runs in Node. Also: course.js, course(), step runner, round, passed, skip, tutorial progress,
//   arena-tutorial, hot reload in the middle of a step, kept().
// rationale: >
//   Each later step of the tutorial is data in the level and needs code only for a new way to pass a round.
// applies: >
//   adding a way to pass a round of the tutorial, changing what happens between two steps, a step does not go on
// seeded_questions:
//   - "How does ArenaCraft's tutorial know that a step is passed?"
//   - "Where is the tutorial's progress kept?"
//   - "tutorial step runner course.js round pass"
// implements: ["design.arenacraft-tutorial~80d1bbd1"]
// @scry.entry.end
// What a step and a round are made of: steps.js. The line: step-line.js. The server's part, and the `step` messages: step-targets.js.
export const SHOWN = 1700; // ms that "Passed" stands before the next step
const KEY = 'arena-tutorial', AGAIN = 2500; // ms after which the server is asked once more
const built = (s) => !!s?.rounds?.length;

// store: local.js. tell(m): to the server. touch(): whether they play by touch. sound('part' or 'step'): a part of a round, or a step, is done. gun(name): takes it in hand.
// was: what kept() gave, when new code takes over.
export function course({ steps = [], store, tell, touch = () => false, sound = () => {}, gun = () => {}, was = null }) {
  const saved = (() => { try { const k = JSON.parse(store.getItem(KEY)); return { passed: Array.isArray(k?.passed) ? k.passed : [], at: k?.at }; } catch { return { passed: [], at: null }; } })();
  const save = () => store.setItem(KEY, JSON.stringify(saved));
  const index = (id) => steps.findIndex((s) => s.id === id), step = () => steps[index(s.id)], round = () => step()?.rounds?.[s.r];
  const fresh = (id, r = 0) => ({ id, r, phase: 'run', got: [], held: [], count: 0, sure: false, hint: false, boards: [], until: 0 });
  const first = () => (built(steps[index(saved.at)]) ? saved.at : (steps.find((x) => built(x) && !saved.passed.includes(x.id)) ?? steps.find(built))?.id);
  let s = was && built(steps[index(was.id)]) && steps[index(was.id)].rounds[was.r] ? { ...was } : fresh(first()), last = 0, asked = 0, answered = !!was?.answered;
  const ask = (put, now = 0) => { asked = now; answered = false; if (round()) tell({ t: 'step', id: s.id, r: s.r, put, touch: touch() }); };
  function go(id) { s = fresh(id); saved.at = id; save(); ask(true); if (round().gun) gun(round().gun); }
  const next = () => steps.slice(index(s.id) + 1).find(built);
  function on() { const n = next(); if (n) go(n.id); else { s.phase = 'end'; saved.at = null; save(); } }
  function done(now) { // the round
    if (s.r + 1 < step().rounds.length) { s = fresh(s.id, s.r + 1); ask(false, now); if (round().gun) gun(round().gun); sound('part'); return; }
    s.phase = 'passed'; s.until = now + SHOWN; if (!saved.passed.includes(s.id)) saved.passed.push(s.id); save(); sound('step');
  }
  const near = (p, to, far) => Math.hypot(p[0] - to[0], p[2] - to[2]) <= far && Math.abs(p[1] - to[1]) < 1.5;
  const need = ({ look, go: to, hit, } = {}, r = round()) => (look !== undefined ? r.boards.length : to ? to.length : hit ?? 0);
  function part(now, more = 1) { s.count += more; if (s.count >= need(round().pass)) done(now); else sound('part'); }
  return {
    get on() { return built(step()); },
    get hold() { return s.phase === 'run' ? round()?.hold : undefined; },
    // we are in the room, perhaps again: the server is asked for the round, and goes on with one that is running
    begin() { if (!built(step())) return; if (s.phase === 'run') { const now = s.got.length || s.count || s.r; ask(!now); if (!now && round().gun) gun(round().gun); } },
    // the level has changed
    level(to) { steps = to ?? []; if (!round()) { const id = first(); if (id) go(id); } },
    choose(id) { if (built(steps[index(id)])) go(id); },
    skip() { if (built(step()) && s.phase !== 'end') on(); },
    said(m, now = performance.now()) { // what stands, and what was shot of it
      if (m.id !== s.id || m.r !== s.r || s.phase !== 'run') return; answered = true; s.boards = m.boards;
      if (round().pass.hit && m.hits > s.count) part(now, m.hits - s.count);
    },
    // me: { p, yaw, on }: where they stand and look, and the board on their crosshair, or null
    frame(now, me) {
      const ms = Math.min(100, now - (last || now)); last = now; if (!built(step())) return;
      if (s.phase === 'passed') { if (now >= s.until) on(); return; } if (s.phase !== 'run') return;
      if (!answered) { if (now - (asked ||= now) > AGAIN) ask(false, now); return; } // until the server has answered, `me` is still where one was before
      const { look, go: to, near: far, face } = round().pass;
      if (look !== undefined) { const i = s.boards.indexOf(me.on); if (i < 0 || s.got[i]) return; s.held[i] = (s.held[i] ?? 0) + ms; if (s.held[i] >= look) { s.got[i] = true; part(now); } return; }
      if (!to) return;
      const later = step().rounds.findIndex((r, i) => i > s.r && r.pass.past && near(me.p, r.pass.go[0], r.pass.near)); // somebody got there another way: what lies before it is behind them
      if (later > 0) { s = fresh(s.id, later); ask(false, now); return; }
      const mark = to[s.count], there = near(me.p, mark, far);
      if (face) { // sideways: looking that way from somewhere away from the mark until they are there
        const off = Math.abs(Math.atan2(Math.sin(me.yaw - face[0] * Math.PI / 180), Math.cos(me.yaw - face[0] * Math.PI / 180))) * 180 / Math.PI;
        if (off > face[1]) { if (s.sure || there) s.hint = true; s.sure = false; } else if (!near(me.p, mark, far + 1.5)) { s.sure = true; s.hint = false; }
        if (!s.sure) return;
      }
      if (there) part(now);
    },
    // what objective.js is to show: a ring on the floor with its number, and an arrow to it from the edge of the screen
    marks() {
      const { go: to, near: r, show } = (s.phase === 'run' && round()?.pass) || {}; if (!to) return [];
      const before = step().rounds.slice(0, s.r).reduce((n, x) => n + (x.pass.go?.length ?? 0), 0); return [{ k: 'zone', name: String(before + s.count + 1), p: show ?? to[s.count], r: show ? 2 : r, team: -1, pin: true }];
    },
    // what each board shows: [id, { lit, full }]
    lights() { const look = round()?.pass.look; return look === undefined || s.phase !== 'run' ? [] : s.boards.map((id, i) => [id, s.got[i] ? { lit: false } : { lit: true, ...(s.held[i] ? { full: s.held[i] / look } : {}) }]); },
    // what stands at the top: { n, of, name, part, parts, text, count, need, phase }. text still has its {words}
    line() {
      if (!built(step())) return null; const r = round(), n = next();
      const text = s.phase === 'end' ? 'That was the last step for now. To play one again, {menu}.' : s.phase === 'passed' ? (n ? `Passed. Next: ${n.name}` : 'Passed') : s.hint && r.hint ? r.hint : r.text;
      return { n: index(s.id) + 1, of: steps.length, name: step().name, part: s.r + 1, parts: step().rounds.length, text, count: s.count, need: s.phase === 'run' ? need(r.pass) : 0, phase: s.phase };
    },
    list: () => steps.map((x) => ({ id: x.id, name: x.name, built: built(x), passed: saved.passed.includes(x.id), now: x.id === s.id && s.phase !== 'end' })),
    kept: () => ({ ...s, answered, boards: [...s.boards], got: [...s.got], held: [...s.held] }),
  };
}
