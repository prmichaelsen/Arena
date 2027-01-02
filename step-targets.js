// @scry.entry
// id: code.arena-step-targets~09dc886c
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:tutorial", "tutorial", "topic:practice-boards", "practice-boards", "topic:target-practice", "target-practice"]
// summary: >
//   The server's part of ArenaCraft's tutorial: in a tutorial room it puts up the practice boards of the round that the page asks for, lets targets come up one
//   after the other until each was shot, and puts the player at the start of a step, also after they died. Everything else about a step is the page's
//   (public/course.js). Also: step-targets.js, `step` message, st.step, pop-up targets, turns, resend, tutorial targets.
// rationale: >
//   Whatever can be shot has to be the server's. A target that went down by itself has to come up again later, and the count must survive a lost connection.
// applies: >
//   changing how the tutorial's targets come up, adding a kind of target for a step, a board of the tutorial does not appear
// seeded_questions:
//   - "How does a tutorial step get its targets?"
//   - "What does the page send to start a round of the tutorial?"
//   - "st.step message step hits"
// @scry.entry.end
// From the page: { t: 'step', id, r, put, touch }: round r of step `id`. `put`: from its beginning, and at the step's start. Without it a round that is running goes on
// as it is, so the page may ask again at any time. touch: they play by touch.
// To the page, as the answer and after every hit: { t: 'step', id, r, boards: [ids, as the round lists them], hits }
// st.step: { id, r, boards, hits, wait: places still to come up at, board: the target's id, next: when it comes up, size }
import { FLAT } from './public/board.js';

const PAUSE = 450; // ms from when a target lies flat until the next one comes up: the page moves it meanwhile

// targets: what boards.js gives; put(p, start): puts somebody at a place
export function stepTargets(st, { level, targets, send, put }) {
  const stepOf = (id) => level().steps?.find((s) => s.id === id), board = (id) => st.players[id];
  const tell = (me) => send(me.id, { t: 'step', id: st.step.id, r: st.step.r, boards: st.step.boards, hits: st.step.hits });
  function clear() { for (const id of [...(st.step?.boards ?? []), st.step?.board]) if (board(id)?.board) targets.remove(board(id)); }
  const spot = ([x, y, z, yaw]) => ({ at: [x, y, z], yaw });
  return {
    ask(me, m, now) {
      const step = st.tutorial && stepOf(m.id), round = Number.isInteger(m.r) && step?.rounds?.[m.r]; if (!round) return;
      const same = st.step?.id === step.id; if (same && st.step.r === m.r && !m.put) return tell(me);
      clear(); const t = round.targets; st.step = { id: step.id, r: m.r, boards: [], hits: 0 };
      if (m.put || !same) put(me, step.start);
      for (const b of round.boards ?? []) st.step.boards.push(targets.put(b).id);
      if (t) { const { places, touch, ...size } = t; Object.assign(st.step, { wait: places.map((_, i) => i), board: targets.put({ ...size, ...(m.touch ? touch : {}), ...spot(places[0]), off: true }).id, next: now + PAUSE }); }
      tell(me);
    },
    // where whoever died starts again
    get start() { return st.tutorial ? stepOf(st.step?.id)?.start : undefined; },
    tick(now, me) {
      const s = st.step, p = s?.board && board(s.board), places = stepOf(s?.id)?.rounds?.[s.r]?.targets?.places; if (!p || !places || !s.wait.length) return;
      if (s.next) { if (now >= s.next) { s.next = 0; targets.start(p); } return; }
      if (p.board.run.up || p.pitch < FLAT) return; // it stands, or is still falling
      if (p.hp <= 0) { s.wait.shift(); s.hits++; if (me) tell(me); } else s.wait.push(s.wait.shift()); // nobody shot it: later once more
      if (!s.wait.length) return;
      targets.stop(p); targets.change(p, spot(places[s.wait[0] % places.length])); s.next = now + PAUSE;
    },
  };
}
