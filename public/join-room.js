// @scry.entry
// id: code.arena-join-room~4a0167a8
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:private-rooms", "private-rooms", "topic:room-codes", "room-codes"]
// summary: >
//   The menu's two ways into a private room in ArenaCraft: "Make a private room", which asks the server for a 4-letter code that
//   nobody uses, and the "Join a room" field, which takes a code somebody tells you, in capitals or not, or a whole link. Also:
//   join by code, room code field, make-room button, /room, room-note, type a code, friend's code.
// applies: >
//   changing the private room button or the join field, changing what may be typed there
// seeded_questions:
//   - "How do I join a private room by its code in Arena?"
//   - "make a private room button short code"
// @scry.entry.end
import { codeIn } from './rooms.js';

// `enter(code)` goes there; `now` is the room this page is in, if it is a private one.
export function roomMenu($, enter, now) {
  const note = (text) => { $('room-note').textContent = text; }, make = $('make-room'), typed = $('room-typed');
  make.onclick = async () => {
    make.disabled = true; note('');
    try {
      const r = await fetch('/room'); if (!r.ok) throw new Error(`no code: ${r.status}`);
      enter((await r.json()).code);
    } catch (e) { console.error(e); make.disabled = false; note('That did not work. Try again.'); }
  };
  // a form of its own, so that Enter in the field joins the room and does not press Fight
  $('join').onsubmit = (e) => {
    e.preventDefault(); const code = codeIn(typed.value);
    if (!code) { note('A room code has 4 letters.'); typed.focus(); return; }
    if (code === now) { note('You are in this room.'); return; }
    note(''); typed.blur(); enter(code);
  };
  typed.oninput = () => note('');
}
