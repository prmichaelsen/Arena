// @scry.entry
// id: code.arena-room-switch~96bf92c8
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:private-rooms", "private-rooms", "topic:full-screen", "full-screen"]
// summary: >
//   Which room an address names, and what a page keeps when it goes from one room to another without being loaded again, which is
//   what keeps the browser in full screen. main.js does the going: keep.enter(code), and Back and Forward. Also: rooms.js,
//   roomIn, pathOf, codeIn, inCapitals, personal, 4-letter code in capitals, pushState, popstate, leave, private room, public game link, pointer lock kept.
// applies: >
//   changing what a room's address looks like, adding a way into a room, adding something to what stop() in game.js returns
// seeded_questions:
//   - "How does the game change rooms without leaving full screen?"
//   - "keep.enter private room without page load"
// @scry.entry.end

// The room in an address, /r/<code>, or null for the public game. Nothing else on the page knows what a code looks like.
// A new private room has 4 letters, which people read out to each other: they are shown in capitals and may be typed in either.
// Links made before that have 10 characters and still work.
export const roomIn = (path) => path.match(/^\/r\/([a-z0-9]{4,16})\/?$/i)?.[1].toLowerCase() ?? null;
export const isShort = (room) => /^[a-z]{4}$/.test(room);
export const inCapitals = (room) => (isShort(room) ? room.toUpperCase() : room);
export const pathOf = (room) => (room ? `/r/${inCapitals(room)}` : '/');
// The room somebody means who types a code, with spaces or dashes in it or not, or pastes a link.
export const codeIn = (text) => roomIn(`/r/${(text.match(/\/r\/([^/?#]*)/)?.[1] ?? text).replace(/[\s-]/g, '')}`);

// What belongs to the person and not to the match, out of everything stop() in game.js hands on: sound, the keys they hold, how
// they play (mouse, touch, controller) and where they were in the menu. The rest starts as on a page that was just opened.
const MINE = ['ac', 'noiseBuf', 'muted', 'bloom', 'keys', 'touching', 'loose', 'onPad', 'byTouch', 'wide', 'tab', 'guideAt'];
export const personal = (data) => Object.fromEntries(MINE.filter((k) => data[k] !== undefined).map((k) => [k, data[k]]));
