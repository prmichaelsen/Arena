// @scry.entry
// id: code.arena-firefight-room~fc344cf4
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arenacraft", "arenacraft", "topic:firefight", "firefight", "topic:private-rooms", "private-rooms", "topic:menu", "menu", "scope:dev", "dev"]
// summary: >
//   The menu button Firefight of ArenaCraft, on dev only: it opens a new private room that starts on the test level `firefight-yard` in the mode
//   `firefight`, so the firefight can be played before any public level has nests and a vein. Others can join by the room's link. What the room's code
//   looks like, what the server starts it with, and the button, which needs a server that has its test levels (ARENA_TRIALS=on, trial-levels.js). Added by reflect on the originator's word on 2027-01-02. Also: firefight-room.js,
//   isFirefight, firefightCode, play Firefight, firefight menu item, Firefight Yard, try the firefight, co-op room, st.level, st.mode.
// rationale: >
//   No level anyone can choose has nests and a vein yet, so no menu offered the firefight and the originator could not play it.
// applies: >
//   changing the Firefight button, letting the firefight be played on another level, taking the button out once Ice Caverns has the firefight,
//   showing the button on arena.us.org
// seeded_questions:
//   - "How do I play Firefight in ArenaCraft?"
//   - "Why is there a Firefight button in the menu?"
//   - "Why is the Firefight button missing on my own server?"
//   - "firefight room code firefight-yard button"
// @scry.entry.end
// The server and the page both use this file. A room whose code matches is started by server.js with `opening()`: an ordinary private room, on the
// firefight's test level and in its mode. Nothing else about it is special: the host can change the mode, or go to another level, as in any room.
const CODE = /^firefight[0-9a-f]{7}$/; // 16 characters, the most a room code may have (server.js)
export const isFirefight = (code) => typeof code === 'string' && CODE.test(code);
export const firefightCode = () => `firefight${Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => b.toString(16).padStart(2, '0')).join('').slice(0, 7)}`;
export const opening = () => ({ level: 'firefight-yard', mode: 'firefight' });

// Only on dev until the firefight is on a level people can choose, and only from a server that has the test level (trial-levels.js).
export const notYet = (host) => host === 'arena.us.org' || host === 'www.arena.us.org';

// The menu's part, as in tutorial-room.js: `enter(code)` goes to a room, `keep` is main.js's. Whoever presses it wants to play, so the room does not wait for Fight.
export function firefightMenu($, { enter, keep }) {
  const button = $('firefight');
  if (!button) return;
  button.hidden = notYet(globalThis.location?.hostname) || isFirefight(keep.room) || !keep.level?.menu?.some((l) => l.id === opening().level);
  button.onclick = (e) => { const to = firefightCode(); keep.go = { room: to, pad: !e.isTrusted }; enter(to); };
}
