// @scry.entry
// id: code.arena-control-words~62a320bb
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:controls", "controls", "topic:tutorial", "tutorial", "topic:touch", "touch", "topic:controller", "controller"]
// summary: >
//   ArenaCraft's one table of words for the player's own controls: what to press, push, drag or tap to look, move, jump, crouch, fire and open the menu, with
//   keys and mouse, with a controller, by the names printed on it, and by touch, where it knows which side of the screen aims. say(text) puts them in place of
//   {fire} or {Fire} in a text. lastUsed() knows what somebody has just used. Also: control-words.js, key names in a text, button names, {jump}, {crouch},
//   joystick side, FIRE, toggle crouch, changed from keys to a controller.
// rationale: >
//   A text that names a control the player does not have teaches nothing. With one table a changed layout changes every text.
// applies: >
//   writing a text that tells players what to press, adding a control, changing the touch layout or a controller's buttons
// seeded_questions:
//   - "How does a text in ArenaCraft name the player's own button?"
//   - "Where do I change the words for a control?"
//   - "arena {fire} placeholder text controls"
// @scry.entry.end
// is(): how they play now:
//   { by: 'keys', 'pad' or 'touch',
//     toggles: crouch is pressed once and not held,
//     sides: touchSides() (touch-sides.js), the one place that knows which half of a touch screen aims and which one moves,
//     label(what): what is printed on a controller's button, or '' (pad.js); stick(what): 'left' or 'right', the stick for 'move' or 'look' }
// FIRE and JUMP have the same names in the layout for thumbs and in the one for index fingers, so no word here asks which of them is on.
const WORDS = {
  look: { keys: () => 'move the mouse', pad: (c) => `push the ${c.stick('look')} stick`, touch: (c) => `drag on the ${c.sides.aim} side` },
  move: { keys: () => 'run with W, A, S and D', pad: (c) => `run with the ${c.stick('move')} stick`, touch: (c) => `run with your ${c.sides.stick} thumb` },
  left: { keys: () => 'hold A', pad: (c) => `push the ${c.stick('move')} stick to the left`, touch: () => 'push the joystick to the left' },
  jump: { keys: () => 'press Space', pad: (c) => `press ${c.label('jump') || 'your jump button'}`, touch: () => 'tap JUMP' },
  crouch: { keys: (c) => `${c.toggles ? 'press' : 'hold'} Shift or C`, pad: (c) => `${c.toggles ? 'press' : 'hold'} ${c.label('crouch') || 'your crouch button'}`, touch: (c) => `${c.toggles ? 'tap' : 'hold'} CROUCH` },
  fire: { keys: () => 'left-click', pad: (c) => `press ${c.label('fire') || 'your fire button'}`, touch: () => 'press FIRE' },
  menu: { keys: () => 'press Esc', pad: (c) => `press ${c.label('pause') || 'your pause button'}`, touch: () => 'tap the pause button' },
};
export const NAMES = Object.keys(WORDS);
export const placed = (text) => [...text.matchAll(/\{(\w+)\}/g)].map(([, w]) => w); // the words a text asks for
export function controlWords(is) {
  return (text) => { const c = is(); return text.replace(/\{(\w)(\w*)\}/g, (all, first, rest) => { const w = WORDS[first.toLowerCase() + rest]; if (!w) return all; const t = w[c.by](c); return first < 'a' ? t[0].toUpperCase() + t.slice(1) : t; }); };
}

// What they have used last: 'keys' for a key or the mouse, 'pad', 'touch', or what `start` says. The page tells of a controller itself, as no event does: saw('pad').
export function lastUsed(start, signal, win = window) {
  let by = start, moved = 0; const at = { signal, capture: true };
  win.addEventListener('keydown', () => { by = 'keys'; }, at);
  win.addEventListener('mousemove', (e) => { moved += Math.abs(e.movementX) + Math.abs(e.movementY); if (moved > 40) { by = 'keys'; moved = 0; } }, at); // not a mouse that was only touched
  win.addEventListener('pointerdown', (e) => { by = e.pointerType === 'touch' ? 'touch' : 'keys'; }, at);
  return { get by() { return by; }, saw(what) { by = what; moved = 0; } };
}
