// Playing with a game controller. game.js calls poll() every frame and reads f, s, x, y, fire, jump, crouch, zoom and scores.
// Browsers know the layout of common controllers. Many PS2-to-USB adapters are not among them and number
// their buttons in their own way, so for those the first layout is a guess and Settings can learn the real one.
const DEAD = 0.2; // how far a stick moves before it counts
const b = (i) => ['b', i], a = (i, way) => ['a', i, way, 0]; // a button, or a stick direction: number, which way, resting value
const KNOWN = { up: [a(1, -1), b(12)], down: [b(13)], left: [b(14)], right: [a(0, 1), b(15)], lookUp: [a(3, -1)], lookRight: [a(2, 1)],
  fire: [b(7), b(5)], jump: [b(0)], crouch: [b(6), b(1)], gun: [b(3)], zoom: [b(4)], scores: [b(8)], pause: [b(9)] };
const guess = (axes) => ({ up: [a(1, -1)], right: [a(0, 1)], lookUp: [a(axes > 5 ? 5 : 3, -1)], lookRight: [a(2, 1)],
  fire: [b(5), b(7)], jump: [b(2)], crouch: [b(4), b(1)], gun: [b(0)], zoom: [b(6)], scores: [b(8)], pause: [b(9)] });
const STEPS = [['up', 'Push the left stick up'], ['right', 'Push the left stick right'], ['lookUp', 'Push the right stick up'], ['lookRight', 'Push the right stick right'],
  ['fire', 'Press the button for FIRE'], ['jump', 'Press the button for JUMP'], ['crouch', 'Press the button for CROUCH'], ['gun', 'Press the button for CHANGE GUN'],
  ['zoom', 'Press the button for ZOOM'], ['scores', 'Press the button for SCORES'], ['pause', 'Press the button for PAUSE']];
const STICKS = 4; // the first four steps are sticks

// Every control that can be moved on its own, as the setup window lists them.
export const ACTIONS = [['up', 'Move forward'], ['down', 'Move back'], ['left', 'Move left'], ['right', 'Move right'],
  ['lookUp', 'Aim up'], ['lookDown', 'Aim down'], ['lookLeft', 'Aim left'], ['lookRight', 'Aim right'],
  ['fire', 'Fire'], ['jump', 'Jump'], ['crouch', 'Crouch'], ['gun', 'Change gun'], ['zoom', 'Zoom'], ['scores', 'Scores'], ['pause', 'Pause']];
const WAIT = 8000; // how long to wait for a press before giving up, as a controller has no other way to cancel
const PAIRS = [['up', 'down'], ['right', 'left'], ['lookUp', 'lookDown'], ['lookRight', 'lookLeft']];
const same = (x, y) => x[0] === y[0] && x[1] === y[1] && (x[0] === 'b' || x[2] === y[2]);
// The starting layouts and those saved before name a stick once, for both ways. This gives each way its own entry, in a copy.
export function expand(from) {
  const out = {}; for (const [k] of ACTIONS) out[k] = [...(from[k] || [])];
  if (from.v === 2) return out;
  for (const [one, other] of PAIRS) for (const [kind, i, way, rest] of from[one] || [])
    if (kind === 'a' && !out[other].some((x) => same(x, ['a', i, -way]))) out[other].unshift(['a', i, -way, rest]);
  return out;
}
// Give a control one input. If another control had it, that one gets what this one had, so the two swap.
export function assign(layout, what, input) {
  const out = { ...layout }, had = layout[what] || [];
  // like for like: a control with a stick and a D-pad direction hands over only the kind that was pressed
  const like = had.filter((x) => x[0] === input[0]), moved = like.length ? like : had;
  let stays = [];
  for (const [k] of ACTIONS) {
    if (k === what || !(layout[k] || []).some((x) => same(x, input))) continue;
    const kept = layout[k].filter((x) => !same(x, input));
    out[k] = [...kept, ...moved.filter((x) => !same(x, input) && !kept.some((y) => same(x, y)))];
    stays = had.filter((x) => !moved.includes(x) && !same(x, input));
  }
  out[what] = [input, ...stays];
  return out;
}
// What an input is called. A recognised controller's buttons have known names; an unrecognised one's only have numbers.
const NAMES = ['Cross', 'Circle', 'Square', 'Triangle', 'L1', 'R1', 'L2', 'R2', 'Select', 'Start', 'Left stick click', 'Right stick click', 'D-pad up', 'D-pad down', 'D-pad left', 'D-pad right', 'Home'];
export function naming([kind, i, way], standard) {
  if (kind === 'b') return (standard && NAMES[i]) || `Button ${i + 1}`;
  if (i < 2 || (standard && i < 4)) return `${i < 2 ? 'Left' : 'Right'} stick ${i % 2 ? (way < 0 ? 'up' : 'down') : way < 0 ? 'left' : 'right'}`;
  return `Axis ${i + 1} ${way < 0 ? '\u2212' : '+'}`;
}

export function controller({ press, gone }) {
  const pad = { f: 0, s: 0, x: 0, y: 0, fire: false, jump: false, crouch: false, zoom: false, scores: false, name: '', known: true, choosing: '', poll, learn, pick, cancel, prompt, bindings };
  let index = -1, id = '', standard = false, layout = null, before = null, lesson = null;
  const list = () => { try { return [...(navigator.getGamepads?.() || [])].filter((g) => g?.connected); } catch { return []; } };
  const take = (g) => ({ b: g.buttons.map((x) => (x.pressed ? 1 : x.value)), a: [...g.axes] });
  const read = (now, what) => (layout[what] || []).reduce((most, [kind, i, way, rest]) => {
    const v = kind === 'b' ? now.b[i] || 0 : Math.min(1, ((now.a[i] ?? rest) - rest) * way); return v > most ? v : most;
  }, 0);
  const still = () => { Object.assign(pad, { f: 0, s: 0, x: 0, y: 0, fire: false, jump: false, crouch: false, zoom: false, scores: false }); };
  // Beyond the dead zone a stick starts from nothing, so small corrections are possible.
  function stick(x, y) { const far = Math.hypot(x, y); if (far < DEAD) return [0, 0]; const k = Math.min(1, (far - DEAD) / (1 - DEAD)) / far; return [x * k, y * k]; }
  function use(g) {
    index = g.index; id = g.id; standard = g.mapping === 'standard'; before = null; cancel(); pad.name = g.id.replace(/\s*\(.*$/, '').trim() || 'Controller';
    let own = null; try { own = JSON.parse(localStorage.getItem(`arena-pad-${id}`)); } catch { /* none saved */ }
    pad.known = !!own || g.mapping === 'standard'; layout = expand(own || (g.mapping === 'standard' ? KNOWN : guess(g.axes.length)));
  }
  function poll() {
    const all = list(), g = all.find((x) => x.buttons.some((y) => y.pressed)) || all.find((x) => x.index === index) || all[0];
    if (!g) { if (index >= 0) { index = -1; id = pad.name = ''; cancel(); still(); gone(); } return; }
    if (g.index !== index || g.id !== id) use(g);
    const now = take(g);
    if (lesson) { still(); study(now); before = null; return; }
    [pad.s, pad.f] = stick(read(now, 'right') - read(now, 'left'), read(now, 'up') - read(now, 'down'));
    [pad.x, pad.y] = stick(read(now, 'lookRight'), read(now, 'lookUp'));
    const down = {}; for (const k of ['fire', 'jump', 'crouch', 'gun', 'zoom', 'scores', 'pause']) down[k] = read(now, k) > 0.4;
    for (const k of ['fire', 'jump', 'crouch', 'zoom', 'scores']) pad[k] = down[k];
    const was = before; before = down; // a button already down when we start looking is not a press
    if (was) for (const k in down) if (down[k] && !was[k]) press(k);
  }
  // ---------- learning a layout ----------
  function learn() { const stop = lesson || index < 0; cancel(); if (!stop) lesson = { i: 0, layout: {}, rest: null, release: false }; }
  // one control only; choosing it again while it waits gives up
  function pick(what) { const stop = index < 0 || pad.choosing === what; cancel(); if (!stop) { lesson = { one: what, rest: null, release: false, until: performance.now() + WAIT }; pad.choosing = what; } }
  function cancel() { lesson = null; pad.choosing = ''; }
  function bindings() { return ACTIONS.map(([key, label]) => [key, label, (layout?.[key] || []).map((x) => naming(x, standard)).join(' or ')]); }
  function save(next) {
    layout = next; pad.known = true;
    try { localStorage.setItem(`arena-pad-${id}`, JSON.stringify({ v: 2, ...layout })); } catch { /* lasts until the page closes */ }
  }
  function study(now) {
    const l = lesson; if (l.one && !l.release && performance.now() > l.until) return cancel();
    if (!l.rest) { if (now.b.some((v) => v > 0.5)) return; l.rest = now; } // not while the press that began this is held
    const moved = now.a.map((v, i) => (Math.abs(l.rest.a[i]) > 1 ? 0 : v - l.rest.a[i])); // resting beyond 1 is a D-pad, not a stick
    const pressed = now.b.findIndex((v, i) => v > 0.5 && l.rest.b[i] < 0.5), most = moved.reduce((m, v, i) => (Math.abs(v) > Math.abs(moved[m]) ? i : m), 0);
    const far = Math.abs(moved[most] || 0);
    if (l.release) { if (pressed < 0 && far < 0.3) { l.release = false; if (l.one) cancel(); else if (l.i === STEPS.length) finish(); } return; }
    let found = null;
    if ((l.one || l.i >= STICKS) && pressed >= 0) found = b(pressed);
    else if (far > 0.6) found = ['a', most, Math.sign(moved[most]), l.rest.a[most]];
    if (!found) return;
    if (l.one) { save(assign(layout, l.one, found)); l.release = true; return; } // saved at once; the press is not a menu press
    if (Object.values(l.layout).some(([[kind, i]]) => kind === found[0] && i === found[1])) return; // each control does one thing
    l.layout[STEPS[l.i][0]] = [found]; l.i++; l.release = true;
  }
  function finish() {
    const next = expand(lesson.layout); cancel(); save(next);
  }
  function prompt() {
    if (!lesson) return '';
    if (lesson.release) return 'Good. Let go.';
    if (lesson.one) return `${ACTIONS.find(([k]) => k === lesson.one)[1]}: press its new button or push a stick.`;
    return `${lesson.i + 1} of ${STEPS.length}: ${STEPS[lesson.i][1]}.${lesson.i < STICKS ? ' If nothing happens, press the Analog button so its light is on.' : ''}`;
  }
  return pad;
}
