// Playing with a game controller. game.js calls poll() every frame and reads f, s, x, y, fire, jump, crouch, zoom and scores.
// Browsers know the layout of common controllers. Many PS2-to-USB adapters are not among them and number
// their buttons in their own way, so for those the first layout is a guess and Settings can learn the real one.
import { local } from './local.js';
import { buttonName } from './pickup-choice.js';

const DEAD = 0.2; // how far a stick moves before it counts
const b = (i) => ['b', i], a = (i, way) => ['a', i, way, 0]; // a button, or a stick direction: number, which way, resting value
const KNOWN = { up: [a(1, -1), b(12)], down: [b(13)], left: [b(14)], right: [a(0, 1), b(15)], lookUp: [a(3, -1)], lookRight: [a(2, 1)],
  fire: [b(7), b(5)], jump: [b(0)], crouch: [b(6), b(1)], gun: [b(3)], zoom: [b(4)], ride: [b(2)], view: [b(10)], scores: [b(8)], pause: [b(9)] };
const guess = (axes) => ({ up: [a(1, -1)], right: [a(0, 1)], lookUp: [a(axes > 5 ? 5 : 3, -1)], lookRight: [a(2, 1)],
  fire: [b(5), b(7)], jump: [b(2)], crouch: [b(4), b(1)], gun: [b(0)], zoom: [b(6)], ride: [b(3)], view: [b(10)], scores: [b(8)], pause: [b(9)] });
const STEPS = [['up', 'Push the left stick up'], ['right', 'Push the left stick right'], ['lookUp', 'Push the right stick up'], ['lookRight', 'Push the right stick right'],
  ['fire', 'Press the button for FIRE'], ['jump', 'Press the button for JUMP'], ['crouch', 'Press the button for CROUCH'], ['gun', 'Press the button for CHANGE GUN'],
  ['zoom', 'Press the button for ZOOM'], ['ride', 'Press the button for RIDE (in and out of vehicles)'],
  ['view', 'Press the button for SWITCH VIEW (first and third person)'], ['scores', 'Press the button for SCORES'], ['pause', 'Press the button for PAUSE']];
// The menu's own two buttons, by where they sit and whatever the game's controls are set to: the lower one beside the right
// stick (A or Cross) selects, the one up and to its right (B or Circle) goes back. On a controller the browser does not
// recognise these are the usual numbers, until setup asks for the two buttons.
const MENU = { select: [b(0)], back: [b(1)] }, MENU_GUESS = { select: [b(0), b(2)], back: [b(1)] };
const MENU_STEPS = [['select', 'For the menu, press the LOWER button by the right stick (A or Cross)'], ['back', 'For the menu, press the button UP AND RIGHT of that (B or Circle)']];
const STICKS = 4; // the first four steps are sticks

// menu() says whether the menu is open. Then press() gets select, back or pause, and otherwise the game's controls.
export function controller({ press, gone, menu }) {
  const pad = { f: 0, s: 0, x: 0, y: 0, fire: false, jump: false, crouch: false, zoom: false, scores: false, name: '', known: true, poll, learn, prompt, label: (what) => buttonName(id, standard, layout?.[what]), stick: stickOf }; // label: what is printed on that button, if we know
  let index = -1, id = '', layout = null, before = null, lesson = null, standard = false, steps = STEPS;
  // Which stick moves or looks, 'left' or 'right': the usual one, unless setup was told otherwise on a controller whose sticks the browser knows
  function stickOf(what) { const [kind, axis] = layout?.[what === 'move' ? 'right' : 'lookRight']?.[0] ?? [], usual = what === 'move' ? 'left' : 'right'; return standard && kind === 'a' ? (axis < 2 ? 'left' : 'right') : usual; }
  const list = () => { try { return [...(navigator.getGamepads?.() || [])].filter((g) => g?.connected); } catch { return []; } };
  const take = (g) => ({ b: g.buttons.map((x) => (x.pressed ? 1 : x.value)), a: [...g.axes] });
  const read = (now, what) => (layout[what] || []).reduce((most, [kind, i, way, rest]) => {
    const v = kind === 'b' ? now.b[i] || 0 : Math.max(-1, Math.min(1, ((now.a[i] ?? rest) - rest) * way)); return Math.abs(v) > Math.abs(most) ? v : most;
  }, 0);
  const still = () => { Object.assign(pad, { f: 0, s: 0, x: 0, y: 0, fire: false, jump: false, crouch: false, zoom: false, scores: false }); };
  // Beyond the dead zone a stick starts from nothing, so small corrections are possible.
  function stick(x, y) { const far = Math.hypot(x, y); if (far < DEAD) return [0, 0]; const k = Math.min(1, (far - DEAD) / (1 - DEAD)) / far; return [x * k, y * k]; }
  // a layout set up before there were vehicles has no RIDE: the usual button for it, if nothing else is on it
  const ridden = (l) => { const usual = standard ? KNOWN.ride : [b(3)]; return l.ride || Object.values(l).flat().some(([k, i]) => k === 'b' && i === usual[0][1]) ? l : { ...l, ride: usual }; };
  // And one from before SWITCH VIEW: the lower button beside the right stick (as setup learned it for the menu, or by its usual
  // number), or else a press of the left stick; the first that does nothing in the game.
  function viewed(l) {
    const lower = standard ? MENU.select : l.select || [b(2), b(0)], taken = Object.entries(l).filter(([what]) => what !== 'select' && what !== 'back').flatMap(([, on]) => on);
    const free = [...lower, ...KNOWN.view].find(([kind, i]) => !taken.some(([k, j]) => k === kind && j === i));
    return l.view || !free ? l : { ...l, view: [free] };
  }
  const menuKeys = () => { layout = { ...layout, ...(standard ? MENU : layout.select && layout.back ? {} : MENU_GUESS) }; };
  function use(g) {
    standard = g.mapping === 'standard'; steps = standard ? STEPS : [...STEPS, ...MENU_STEPS];
    index = g.index; id = g.id; before = null; lesson = null; pad.name = g.id.replace(/\s*\(.*$/, '').trim() || 'Controller';
    let own = null; try { own = JSON.parse(local.getItem(`arena-pad-${id}`)); } catch { /* none saved */ }
    if (own?.v) own = null; // saved by the setup window that was taken out on 2026-12-31, so back to the usual buttons
    pad.known = !!own || g.mapping === 'standard'; layout = (own && viewed(ridden(own))) || (g.mapping === 'standard' ? KNOWN : guess(g.axes.length)); menuKeys();
  }
  function poll() {
    const all = list(), g = all.find((x) => x.buttons.some((y) => y.pressed)) || all.find((x) => x.index === index) || all[0];
    if (!g) { if (index >= 0) { index = -1; id = pad.name = ''; lesson = null; still(); gone(); } return; }
    if (g.index !== index || g.id !== id) use(g);
    const now = take(g);
    if (lesson) { still(); study(now); before = null; return; }
    [pad.s, pad.f] = stick(read(now, 'right') - read(now, 'left'), read(now, 'up') - read(now, 'down'));
    [pad.x, pad.y] = stick(read(now, 'lookRight'), read(now, 'lookUp'));
    const down = {}; for (const k of ['fire', 'jump', 'crouch', 'gun', 'zoom', 'ride', 'view', 'scores', 'pause', 'select', 'back']) down[k] = read(now, k) > 0.4;
    for (const k of ['fire', 'jump', 'crouch', 'zoom', 'scores']) pad[k] = down[k];
    const was = before; before = down; // a button already down when we start looking is not a press
    if (!was) return;
    const fresh = Object.keys(down).filter((k) => down[k] && !was[k]), ours = (k) => k === 'select' || k === 'back';
    if (!menu()) fresh.filter((k) => !ours(k)).forEach((k) => press(k));
    else { const k = fresh.find(ours) || fresh.find((x) => x === 'pause'); if (k) press(k); } // select and back win over a PAUSE set to the same button
  }
  // ---------- learning a layout ----------
  function learn() { lesson = lesson || index < 0 ? null : { i: 0, layout: {}, rest: null, release: false }; }
  function study(now) {
    const l = lesson; if (!l.rest) { if (now.b.some((v) => v > 0.5)) return; l.rest = now; } // not while the press that began this is held
    const moved = now.a.map((v, i) => (Math.abs(l.rest.a[i]) > 1 ? 0 : v - l.rest.a[i])); // resting beyond 1 is a D-pad, not a stick
    const pressed = now.b.findIndex((v, i) => v > 0.5 && l.rest.b[i] < 0.5), most = moved.reduce((m, v, i) => (Math.abs(v) > Math.abs(moved[m]) ? i : m), 0);
    const far = Math.abs(moved[most] || 0);
    if (l.release) { if (pressed < 0 && far < 0.3) { l.release = false; if (l.i === steps.length) finish(); } return; }
    const own = l.i >= STEPS.length; // the menu's buttons may also do something in the game, but not be each other
    const used = (own ? [l.layout.select || []] : Object.values(l.layout)).filter((x) => x.length).map(([[kind, i]]) => kind + i);
    let found = null;
    if (l.i >= STICKS && pressed >= 0) found = b(pressed);
    else if (far > 0.6 && !own) found = ['a', most, Math.sign(moved[most]), l.rest.a[most]];
    if (!found || used.includes(found[0] + found[1])) return; // each control does one thing
    l.layout[steps[l.i][0]] = [found]; l.i++; l.release = true;
  }
  function finish() {
    layout = lesson.layout; lesson = null; pad.known = true; menuKeys();
    try { local.setItem(`arena-pad-${id}`, JSON.stringify(layout)); } catch { /* lasts until the page closes */ }
  }
  function prompt() {
    if (!lesson) return '';
    if (lesson.release) return 'Good. Let go.';
    return `${lesson.i + 1} of ${steps.length}: ${steps[lesson.i][1]}.${lesson.i < STICKS ? ' If nothing happens, press the Analog button so its light is on.' : ''}`;
  }
  return pad;
}
