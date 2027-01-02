// @scry.entry
// id: code.arena-tutorial-room~e3ae3772
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:tutorial", "tutorial", "topic:private-rooms", "private-rooms", "topic:menu", "menu"]
// summary: >
//   A tutorial room of ArenaCraft: a private room for one person that starts on the level `training`, with no bots and fixed settings. What its code looks
//   like, what the server starts it with, how many there may be, and the menu's side: the button Tutorial, "Play with others", and what is said to
//   somebody who opens another person's room. Also: tutorial-room.js, isTutorial, MAX_TUTORIALS, turned away, somebody's own tutorial, st.tutorial,
//   st.owner, /tutorial, keep.go, all tutorial rooms are in use, play at once after changing rooms.
// rationale: >
//   Learners must not use up the places for private rooms, and nobody may walk in on them or change what they practise with.
// applies: >
//   changing who may enter a tutorial room or how many there are, changing the Tutorial button, asking on the page whether this is a tutorial room,
//   letting the tutorial's room go on as an ordinary one
// seeded_questions:
//   - "How does the page know that it is in a tutorial room?"
//   - "How many tutorial rooms can be open in ArenaCraft?"
//   - "What does somebody see who opens another person's tutorial?"
//   - "st.tutorial st.owner room for one person"
// @scry.entry.end
// The server and the page both use this file. What makes a room a tutorial is `tutorial: true` in its state: sim.js then refuses every change of level and of
// settings, server.js lets in nobody but its `owner`, and the level that the page is given carries `tutorial: true` as well.
export const MAX_TUTORIALS = 20; // at once. They are counted apart from the other rooms, which they take no places from
// The code says it too, so that a page that is loaded again after the room is gone gets a new one.
const CODE = /^tutorial[0-9a-f]{8}$/;
export const isTutorial = (code) => typeof code === 'string' && CODE.test(code);
export const tutorialCode = (hex, taken) => { let c; do c = `tutorial${hex()}`; while (taken(c)); return c; }; // hex(): 8 random hexadecimal digits
export const opening = () => ({ level: 'training', tutorial: true });

// Until its steps can be played, the button does not show on the public game: a new player would find empty halls. Take this out with the tutorial's last unit.
export const notYet = (host) => host === 'arena.us.org' || host === 'www.arena.us.org';

const AWAY = { taken: 'This is somebody\'s own tutorial, for one person only. Press Tutorial to open one for yourself.', full: 'All tutorial rooms are in use. Try again in a few minutes, or press Fight to play with others.' };

// The menu's part. `enter(code)` goes to a room, or with null to the public game; `keep` is main.js's; `release()` lets go of the mouse and shows the menu.
// Whoever presses one of these buttons wants to play, so the room they come to does not wait for Fight: `keep.go` is the room to start in at once.
export function tutorialMenu($, { enter, keep, release }) {
  const button = $('tutorial'), line = $('tutorial-note'), others = $('others'), say = (text) => { line.textContent = text; line.hidden = !text; }, own = isTutorial(keep.room);
  let away = false; // turned away from this room
  const go = (to, pad) => { keep.go = { room: to, pad }; enter(to); }; // `pad`: pressed with a controller, which needs no captured mouse
  button.onclick = async (e) => {
    button.disabled = true; say('');
    try {
      const r = await fetch('/tutorial'); if (!r.ok) throw new Error(`no tutorial room: ${r.status}`);
      const { code } = await r.json(); if (code) return go(code, !e.isTrusted);
      say('All tutorial rooms are in use. Try again in a few minutes.');
    } catch (e) { console.error(e); say('That did not work. Try again.'); }
    button.disabled = false;
  };
  others.onclick = (e) => go(null, !e.isTrusted); // choose() in game.js clicks for a controller
  const show = () => { button.hidden = (own && !away) || notYet(globalThis.location?.hostname); others.hidden = !own; };
  show();
  return {
    get away() { return away; }, say,
    others: (pad = false) => go(null, pad),
    // the server does not let us in: `why` is 'taken' or 'full'
    turnedAway(why) { away = true; release(); show(); $('go').textContent = 'Fight'; $('paused').style.display = 'none'; /* the menu had said Resume: nobody is in a game here */ say(AWAY[why] ?? AWAY.full); },
    // what led here, if one of the buttons did: { room, pad }. Once only
    started() { const g = keep.go; if (!g || g.room !== keep.room) return null; keep.go = null; return g; },
  };
}
