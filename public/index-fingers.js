// @scry.entry
// id: code.arena-index-fingers~d8c0c06a
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:touch", "touch", "topic:settings", "settings", "topic:claw-grip", "claw-grip", "topic:hud", "hud", "index-fingers"]
// summary: >
//   ArenaCraft's touch layout for thumbs and index fingers (a claw grip), a setting that starts off: FIRE in the upper corner of the hand that moves, JUMP, CROUCH and SCOPE in the
//   upper corner of the hand that aims. Works out where they stand for a phone and for a tablet, from the two sliders "Button size" and "Height of the hands", and moves the chat,
//   the kill feed, the team's name and the radar out of their way. Upright phones keep the layout for thumbs. Also: index-fingers.js, places(), indexFingers(), four fingers,
//   claw layout, Buttons for, arena-fingers, arena-index-size, arena-index-height, IPAD, Four & Five Finger App Switching, FIRE button that only fires.
// rationale: >
//   Two thumbs cannot move, aim, jump and fire at once. Whoever plays with four fingers needs buttons where the index fingers come over the edge; for anybody else they would be in the way.
// applies: >
//   moving a button of the index-finger layout, adding a touch button, adding something to the upper corners of the screen on phones, offering this layout in the tutorial
// seeded_questions:
//   - "How do I turn on the index-finger layout in ArenaCraft?"
//   - "Where do FIRE and JUMP stand for index fingers?"
//   - "arena claw grip four finger touch layout setting"
//   - "What moves out of the way of the index finger buttons?"
// depends_on: ["code.arena-touch-sides~c5376fe3", "research.arenacraft-claw-grip~2a3b707a"]
// @scry.entry.end
// What each finger does: touch.js. The layout for thumbs, and which hand does what: touch-sides.js.
export const IPAD = 'On an iPad, a swipe with four or five fingers changes apps. To stop that, turn off "Four & Five Finger App Switching" in the iPad\'s own Settings, under "Multitasking & Gestures".';
export const isIpad = (nav = navigator) => /iPad/.test(nav.userAgent) || (/Macintosh/.test(nav.userAgent) && nav.maxTouchPoints > 1); // an iPad says it is a Mac
export const SIZE = { min: 80, max: 130, step: 10, normal: 100 };
const NARROW = '(max-width: 600px) and (min-height: 401px)'; // an upright phone, as in touch-sides.js: there is no holding it this way
const ROW = 66, LINES = 97, GAP = 8; // where the row with pause and chat ends, in px from the top, and, on a small phone, the lines under the compass bar (compass.js); how far things stay apart
const LOW = { gun: [20, 24], ride: [100, 24] }, KEY = 68; // what the aiming thumb keeps: px from its side and from the bottom

// The middle of each button from the inner end of the radar's corner and from the top of them all, and how wide it is. `fire` is under the other hand.
const PHONE = { fire: [52, 52, 104], jump: [48, 50, 92], crouch: [140, 56, 72], scope: [null, 112, 68] }, TABLET = { fire: [60, 88, 124], jump: [56, 88, 112], crouch: [156, 42, 84], scope: [null, 198, 84] };
const keep = (x, a, b) => Math.max(a, Math.min(b, x));

// Where they stand on a screen of w by h: { fire, jump, crouch, scope }, each { x, y, d }: px from the side of its hand and from the top to its middle, and its width.
// size: in percent. height: 0, as low as they go, to 100, as high; null for where they start. `height` comes back as what the slider shows.
export function places(w, h, { size = SIZE.normal, height = null } = {}) {
  const tablet = h >= 600, set = tablet ? TABLET : PHONE, radar = keep(0.2 * Math.min(w, h), 60, 120) + 12 + GAP; // it is in the corner itself, whether it shows or not
  const from = tablet ? 40 : Math.max(98, radar), first = from < radar ? radar : w <= 740 && h <= 430 ? LINES : ROW, deep = set.scope[1] + set.scope[2] / 2, floor = h - LOW.gun[1] - KEY - 12;
  const k = Math.min((tablet ? 1 : keep(h / 390, 0.8, 1)) * size / 100, (floor - first) / deep, (w / 2 - 30 - from) / (set.crouch[0] + set.crouch[2] / 2));
  const last = Math.max(first, floor - deep * k), top = height === null ? keep(tablet ? 236 - set.jump[1] * k : first, first, last) : last - (last - first) * height / 100, all = {};
  for (const [what, [x, y, d]] of Object.entries(set)) all[what] = { x: x === null ? 12 + d * k / 2 : from + x * k, y: top + y * k, d: d * k };
  return { ...all, height: last > first ? Math.round(100 * (last - top) / (last - first)) : 100 };
}
// How far the buttons of one hand reach: in from its side, and down
const reach = (...all) => ({ in: Math.max(...all.map((b) => b.x + b.d / 2)), down: Math.max(...all.map((b) => b.y + b.d / 2)) });

// What the page needs for that. stick: 'left' or 'right', the hand on the joystick.
export function css(w, h, stick, how) {
  const at = places(w, h, how), aim = stick === 'left' ? 'right' : 'left', px = (x) => `${Math.round(x * 10) / 10}px`, rules = [], phone = h < 600;
  const put = (what, side, x, more) => rules.push(`.index-fingers #touch#touch [data-do=${what}] { ${side}: calc(${px(x)} + env(safe-area-inset-${side})); ${side === 'left' ? 'right' : 'left'}: auto; ${more} }`);
  for (const what of ['fire', 'jump', 'crouch', 'scope']) { const { x, y, d } = at[what]; put(what, what === 'fire' ? stick : aim, x - d / 2, `top: calc(${px(y - d / 2)} + env(safe-area-inset-top)); bottom: auto; width: ${px(d)}; height: ${px(d)}`); }
  for (const [what, [x, y]] of Object.entries(LOW)) put(what, aim, x, `top: auto; bottom: calc(${y}px + env(safe-area-inset-bottom)); width: ${KEY}px; height: ${KEY}px`);
  // the left hand's buttons: the team's name goes inward past them, and the chat too or, where that would lead over the crosshair, under them
  const left = stick === 'left' ? reach(at.fire) : reach(at.jump, at.crouch), right = stick === 'left' ? reach(at.jump, at.crouch) : reach(at.fire), inward = left.in + 10, room = w / 2 - inward - 12;
  const beside = room >= 150, where = `left: calc(${px(beside ? inward : stick === 'left' ? 16 : at.scope.x + at.scope.d / 2 + 10)} + env(safe-area-inset-left))`, under = beside ? '' : `; top: calc(${px(left.down + 6)} + env(safe-area-inset-top)) !important`;
  const name = beside || w < 800 ? `${where}${under}` : `left: calc(${px(inward)} + env(safe-area-inset-left))`; // under the buttons a mark of an objective can come over it, so it goes there only where the lines under the compass bar need the room
  return `${rules.join('\n')}
.index-fingers.touch #chat#chat#chat { ${where}${under}; width: ${beside ? px(Math.min(300, room)) : 'min(220px, 24vw)'} }
.index-fingers.touch #team#team#team { ${name} }${beside ? '' : `\nbody.index-fingers.teamed.touch.touch.touch { --named: ${w < 800 ? 18 : 0}px }`}${h < 380 && !beside ? '\n.index-fingers.touch #log > :nth-last-child(n+3) { display: none }' : ''}
body.index-fingers.touch { --aside: calc(env(safe-area-inset-right) + 12px) }
.index-fingers.touch #feed#feed#feed#feed { top: calc(${phone ? 14 : 16}px + env(safe-area-inset-top)) !important; right: var(--aside) } .index-fingers.compass.touch #feed#feed#feed#feed { top: calc(var(--bar) + 26px) !important } .index-fingers.touch.radar #feed#feed#feed#feed { right: calc(var(--aside) + var(--radar) + 10px) }
${phone ? '.index-fingers.touch #feed > :nth-last-child(n+4) { display: none }\n' : ''}.index-fingers.touch #tune#tune { right: calc(${px(right.in + 10)} + env(safe-area-inset-right)); top: calc(${ROW}px + env(safe-area-inset-top)) }`;
}

// store: local.js. sides: touchSides(). off(): whether the on-screen buttons are turned off.
export function indexFingers(store, sides, { off = () => false, signal, doc = document, win = window } = {}) {
  const number = (key, { min, max }) => { const kept = store.getItem(key), v = +kept; return kept !== null && kept !== '' && v >= min && v <= max ? v : null; }, upright = win.matchMedia?.(NARROW);
  let chosen = store.getItem('arena-fingers') === 'index', size = number('arena-index-size', SIZE) ?? SIZE.normal, height = number('arena-index-height', { min: 0, max: 100 });
  let style = doc.getElementById('index-fingers'); if (!style) { style = doc.createElement('style'); style.id = 'index-fingers'; doc.head.append(style); }
  const fingers = {
    get chosen() { return chosen; },
    get on() { return chosen && !upright?.matches && !off(); },
    get size() { return size; },
    get height() { return places(win.innerWidth, win.innerHeight, { size, height }).height; }, // for the slider
    choose(yes) { chosen = !!yes; store.setItem('arena-fingers', chosen ? 'index' : 'thumbs'); show(); },
    set size(v) { size = +v; store.setItem('arena-index-size', size); show(); },
    set height(v) { height = +v; store.setItem('arena-index-height', height); show(); },
    show,
  };
  function show() {
    const on = fingers.on; doc.body.classList.toggle('index-fingers', on);
    const text = on ? css(win.innerWidth, win.innerHeight, sides.stick, { size, height }) : ''; if (style.textContent !== text) style.textContent = text;
  }
  win.addEventListener?.('resize', show, { signal }); show();
  return fingers;
}
