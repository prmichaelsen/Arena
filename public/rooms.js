// @scry.entry
// id: code.arena-room-switch~96bf92c8
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:private-rooms", "private-rooms", "topic:full-screen", "full-screen"]
// summary: >
//   Which room an address names, and what a page keeps when it goes from one room to another without being loaded again, which is
//   what keeps the browser in full screen. main.js does the going: keep.enter(code), and Back and Forward. Also: rooms.js,
//   roomIn, pathOf, personal, pushState, popstate, leave, private room, public game link, pointer lock kept.
// applies: >
//   changing what a room's address looks like, adding a way into a room, adding something to what stop() in game.js returns
// seeded_questions:
//   - "How does the game change rooms without leaving full screen?"
//   - "keep.enter private room without page load"
// @scry.entry.end

// The room in an address, /r/<code>, or null for the public game. Nothing else on the page knows what a code looks like.
export const roomIn = (path) => path.match(/^\/r\/([a-z0-9]{4,16})\/?$/)?.[1] ?? null;
export const pathOf = (room) => (room ? `/r/${room}` : '/');

// What belongs to the person and not to the match, out of everything stop() in game.js hands on: sound, the keys they hold, how
// they play (mouse, touch, controller) and where they were in the menu. The rest starts as on a page that was just opened.
const MINE = ['ac', 'noiseBuf', 'muted', 'bloom', 'keys', 'touching', 'loose', 'onPad', 'byTouch', 'wide', 'tab', 'guideAt'];
export const personal = (data) => Object.fromEntries(MINE.filter((k) => data[k] !== undefined).map((k) => [k, data[k]]));
