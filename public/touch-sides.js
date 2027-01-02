// @scry.entry
// id: code.arena-touch-sides~c5376fe3
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:touch", "touch", "topic:settings", "settings", "topic:hud", "hud", "joystick-side", "touch-sides"]
// summary: >
//   On which half of a phone's or tablet's screen ArenaCraft's joystick is (Settings, "Joystick side"; the left unless the player chose the right), and everything that
//   follows from it: which half aims and fires, where each button stands, where the texts at the bottom go, and the words that name a side. Ask sides.stick or
//   sides.aim, "left" or "right". Also: touch-sides.js, arena-joystick, left-handed, swap sides, Fortnite layout, FIRE JUMP CROUCH GUN SCOPE RIDE button places, PLACES, SMALL, UPRIGHT,
//   stick-left, stick-right, tap the right side, touch layout.
// rationale: >
//   The sides were written out in nine places, and a button or a text that stays behind lies under the wrong thumb or tells players the wrong thing.
// applies: >
//   adding or moving a button on a touch screen, writing a text that says where to tap, adding something to the bottom of the screen on phones
// seeded_questions:
//   - "Which half of the screen is the joystick on in ArenaCraft?"
//   - "How do I find out which side aims on a touch screen?"
//   - "Where do I add a touch button in ArenaCraft?"
//   - "arena joystick side setting"
// @scry.entry.end
// For thumbs and index fingers four of them stand elsewhere: index-fingers.js. FIRE is where the thumb lies that aims.
// The buttons stand on the half that aims, for the thumb that is not on the joystick. Pause and chat are in the row at the top left for both, and so is the camera's
// button, except on an upright phone, where the score is up there: then it stands beside CROUCH. The health and the gun (upright), how to use the gun in hand and
// the gun just picked up go to the joystick's half, where no button is.
export const PLACES = { jump: [20, 20, 84], crouch: [116, 16], gun: [20, 118], fire: [106, 98, 84], scope: [204, 102], ride: [204, 184] }; // px from that side, from the bottom, and the size when it is not 68
export const UPRIGHT = { fire: [98, 96, 80], scope: [108, 16], crouch: [20, 200], gun: [20, 114], ride: [20, 286], view: [100, 210, 48] }; // what stands elsewhere on a narrow screen
export const SMALL = { jump: [16, 16, 76], crouch: [100, 14, 60], gun: [16, 100, 60], fire: [92, 84, 76], scope: [178, 88, 60], ride: [178, 156, 60] }; // and on a small phone on its side, where the texts at the top reach further down
const FLAT = '(min-width: 501px) and (max-height: 379px)';
const NARROW = '(max-width: 600px) and (min-height: 401px)'; // a small phone on its side is as narrow, but too low for a column of four buttons

const BESIDE = PLACES.crouch[0] + 68 + 8; // how far the lowest row of buttons reaches in, and a gap

const at = (places) => Object.entries(places).map(([what, [x, y, size]]) => `#touch [data-do=${what}] { --x: ${x}px; --y: ${y}px${size ? `; width: ${size}px; height: ${size}px` : ''} }`).join('\n');
const stand = (places) => { const all = `#touch :is(${Object.keys(places).map((w) => `[data-do=${w}]`).join(', ')})`; return `${all} { top: auto; bottom: calc(var(--y) + env(safe-area-inset-bottom)); left: calc(var(--x) + env(safe-area-inset-left)) }
.stick-left ${all} { left: auto; right: calc(var(--x) + env(safe-area-inset-right)) }`; };
export const CSS = `#touch [data-do=pause] { left: calc(16px + env(safe-area-inset-left)) } #touch [data-do=chat] { left: calc(76px + env(safe-area-inset-left)); font-size: 13px } #touch [data-do=view] { left: calc(136px + env(safe-area-inset-left)) }
#touch :is([data-do=pause], [data-do=chat], [data-do=view]) { top: calc(12px + env(safe-area-inset-top)); width: 48px; height: 48px } #touch [data-do=view] svg { display: block; width: 24px; height: 24px; margin: auto }
#touch [data-do=ride] { border-color: #ffc21f; color: #ffc21f } #touch [hidden] { display: none }
${at(PLACES)}
${stand(PLACES)}
@media ${FLAT} { ${at(SMALL)}
.stick-right.touch #log > :nth-last-child(n+3) { display: none } }
@media ${NARROW} { ${at(UPRIGHT)}
${stand(UPRIGHT)} }
.stick-left.touch :is(#how, #pick) { right: auto; left: clamp(8px, env(safe-area-inset-left), 18px); text-align: left }
@media (min-width: 601px) { /* health and gun: in the middle, or beside your own soldier, but never under CROUCH, however long the name of the gun is */
.touch #dash, .touch.behind #dash { --mid: 50vw; left: 0 } .touch.behind #dash { --mid: 60vw }
.stick-left.touch #dash { transform: translateX(min(var(--mid) - 50%, 100vw - ${BESIDE}px - env(safe-area-inset-right) - 100%)) }
.stick-right.touch #dash { transform: translateX(max(var(--mid) - 50%, ${BESIDE}px + env(safe-area-inset-left))) } }
@media (max-width: 600px) { .stick-left.touch :is(#dash, #pick, #ride:not(.seated)) { right: auto; left: calc(16px + env(safe-area-inset-left)); text-align: left } }`;

// store: local.js. doc: the page. The choice is kept on the device; without one the joystick is on the left, as in Fortnite and Call of Duty Mobile.
export function touchSides(store, doc = document) {
  let stick = store.getItem('arena-joystick') === 'right' ? 'right' : 'left';
  const sides = {
    get stick() { return stick; },
    get aim() { return stick === 'left' ? 'right' : 'left'; },
    isStick: (x, wide) => (x > wide / 2) === (stick === 'right'),
    get tap() { return `Tap the ${sides.aim} side`; }, // what fires
    set(to) { stick = to === 'right' ? 'right' : 'left'; store.setItem('arena-joystick', stick); show(); },
  };
  // Words in the page that name a side: <span data-side="stick"> or "aim", with a capital where the page has one
  function show() {
    for (const s of ['left', 'right']) doc.body.classList.toggle(`stick-${s}`, s === stick);
    for (const e of doc.querySelectorAll('[data-side]')) { const s = sides[e.dataset.side]; e.textContent = /^[A-Z]/.test(e.textContent) ? s[0].toUpperCase() + s.slice(1) : s; }
  }
  let style = doc.getElementById('touch-sides'); if (!style) { style = doc.createElement('style'); style.id = 'touch-sides'; doc.head.append(style); }
  style.textContent = CSS; show();
  return sides;
}
