// @scry.entry
// id: code.arena-index-fingers-test~8fe3b9b2
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:tests", "tests", "topic:touch", "touch", "topic:claw-grip", "claw-grip", "index-fingers"]
// summary: >
//   Plays ArenaCraft's FIRE button and its layout for index fingers with simulated fingers, four at once, with the joystick on either side, and works out at every size of screen and every
//   place of the two sliders that no button stands on another, on the row with pause, on the radar or off the screen, and that no mark of an objective goes on one.
//   Also: test-index-fingers.js, move aim jump and fire at once, FIRE let go by clear(), stray index finger, setting starts off, iPad gestures.
// rationale: What four fingers do together, and a button that leaves the screen on a small phone, nobody sees on a computer.
// applies: changing public/touch.js or public/index-fingers.js, adding a button for index fingers
// seeded_questions:
//   - "What tests four fingers at once in ArenaCraft?"
//   - "test FIRE button index-finger layout"
// @scry.entry.end
// `node test-index-fingers.js`. The clock is simulated.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { touchPad } from './public/touch.js';
import { IPAD, SIZE, css, indexFingers, isIpad, places } from './public/index-fingers.js';
import { edges, hudOf, seek, spread } from './public/way-arrows.js';

let now = 1000; performance.now = () => now; globalThis.innerWidth = 844; globalThis.innerHeight = 390;
function play(stick, index) {
  const on = {}, knob = { style: {}, firstElementChild: { style: {} } }, out = { turned: 0, pressed: [], held: new Set() };
  const root = { querySelector: () => knob, classList: { contains: () => false }, addEventListener: (k, f) => { on[k] = f; } };
  out.pad = touchPad(root, undefined, { isStick: (x) => (x > innerWidth / 2) === (stick === 'right'), byIndex: () => index, aim: (x) => { out.turned += x; }, press: (...a) => out.pressed.push(a.join(' ')) });
  const button = (what) => ({ dataset: { do: what }, classList: { toggle: (c, yes) => (yes ? out.held.add(what) : out.held.delete(what)) } });
  out.finger = (type, id, x, y = 300, what) => on[`pointer${type}`]({ type: `pointer${type}`, pointerId: id, clientX: x, clientY: y, preventDefault() {}, target: { closest: () => (what ? button(what) : null) } });
  out.fires = () => out.pad.firing(now); return out;
}
for (const stick of ['left', 'right']) {
  const MOVE = stick === 'left' ? 150 : 694, AIM = 844 - MOVE;
  { // FIRE for two thumbs: at once, for as long as it is held, and a drag from it aims
    const t = play(stick, false); assert(!t.fires()); t.finger('down', 1, AIM, 250, 'fire'); assert(t.fires(), 'no waiting'); assert(t.held.has('fire')); t.pad.fired(); assert(t.fires(), 'and goes on'); t.finger('move', 1, AIM + 30, 250); assert.equal(t.turned, 30, 'dragging aims'); assert(t.fires());
    now += 5000; t.finger('move', 1, AIM + 33, 250); assert.equal(t.turned, 33); assert(t.fires()); t.finger('up', 1, AIM + 33); assert(!t.fires() && !t.held.size, 'let go'); assert.deepEqual(t.pressed, []);
  }
  { // a tap while the gun reloads still counts for a moment, and one tap is one shot
    const t = play(stick, false); t.finger('down', 1, AIM, 250, 'fire'); now += 60; t.finger('up', 1, AIM); now += 100; assert(t.fires()); t.pad.fired(); assert(!t.fires()); t.finger('down', 1, AIM, 250, 'fire'); t.finger('up', 1, AIM); now += 400; assert(!t.fires(), 'too late');
    t.finger('down', 1, AIM, 250, 'fire'); t.finger('cancel', 1, AIM); assert(!t.fires(), 'the system took the finger away');
  }
  { // FIRE held a while and then dragged a little: it aims finely at once
    const t = play(stick, false); t.finger('down', 1, AIM, 250, 'fire'); t.finger('move', 1, AIM + 5, 250); assert.equal(t.turned, 0, 'a tap does not shake the view'); now += 300; t.finger('move', 1, AIM + 6, 250); assert.equal(t.turned, 6);
  }
  { // what was there before: tap, hold and drag on the half that aims; the joystick anywhere on the other
    const t = play(stick, false); t.finger('down', 1, AIM); now += 50; t.finger('up', 1, AIM); assert(t.fires()); t.pad.fired(); t.finger('down', 1, AIM); now += 300; assert(t.fires()); t.finger('up', 1, AIM); assert(!t.fires()); t.finger('down', 2, MOVE, 20); t.finger('move', 2, MOVE, -40); assert.equal(t.pad.f, 1, 'the joystick from the top edge too');
  }
  { // one finger turns the view. A second one on that half still fires, and goes on when the first is let go
    const t = play(stick, false); t.finger('down', 1, AIM); t.finger('move', 1, AIM + 40); t.finger('down', 2, AIM - 60, 200); t.finger('move', 2, AIM - 20, 200); assert.equal(t.turned, 40, 'the second does not aim'); t.finger('up', 2, AIM - 20, 200);
    t.finger('down', 2, AIM - 60, 200); now += 50; t.finger('up', 2, AIM - 60, 200); assert(t.fires(), 'its tap fires'); t.pad.fired(); t.finger('down', 3, AIM, 250, 'fire'); t.finger('move', 3, AIM + 50, 250); assert.equal(t.turned, 40, 'nor does FIRE while the thumb aims'); assert(t.fires());
    t.finger('up', 1, AIM + 40); t.finger('move', 3, AIM + 60, 250); assert.equal(t.turned, 50);
  }
  { // four fingers: move, aim, hold JUMP and fire, all at once
    const t = play(stick, true); t.finger('down', 1, MOVE, 300); t.finger('move', 1, MOVE, 240); t.finger('down', 2, AIM, 300); t.finger('move', 2, AIM + 40, 300); t.finger('down', 3, AIM, 116, 'jump'); t.finger('down', 4, MOVE, 120, 'fire');
    t.finger('move', 2, AIM + 90, 300); assert.equal(t.pad.f, 1); assert.equal(t.turned, 90); assert(t.fires()); assert.deepEqual(t.pressed, ['jump true']);
    t.finger('move', 4, MOVE + 60, 140); t.finger('move', 3, AIM + 60, 140); assert.equal(t.turned, 90, 'index fingers that slide do not aim'); t.finger('up', 4, MOVE); now += 400; assert(!t.fires()); assert.equal(t.pad.f, 1);
    t.finger('down', 4, MOVE, 120, 'fire'); t.pad.clear(); assert(!t.fires() && !t.pad.f && !t.held.size, 'the game lost its touches'); assert.deepEqual(t.pressed, ['jump true', 'jump false']);
  }
  { // an index finger beside its button: on the moving half it is not the joystick, on the aiming half the thumb aims although it came later
    const t = play(stick, true); t.finger('down', 1, MOVE, 100); t.finger('move', 1, MOVE, 40); assert.equal(t.pad.f, 0); t.finger('down', 2, MOVE, 300); t.finger('move', 2, MOVE, 240); assert.equal(t.pad.f, 1);
    t.finger('down', 3, AIM, 100); t.finger('down', 4, AIM, 300); t.finger('move', 4, AIM + 30, 300); t.finger('move', 3, AIM + 90, 100); assert.equal(t.turned, 30);
  }
  { // a finger that lands high right after an index button does not pause the game; otherwise the row at the top works
    const t = play(stick, true); t.finger('down', 1, MOVE, 30, 'pause'); t.finger('up', 1, MOVE, 30); assert.deepEqual(t.pressed.splice(0), ['pause true', 'pause false']); t.finger('down', 1, MOVE, 120, 'fire'); t.finger('up', 1, MOVE, 120); now += 200; t.finger('down', 1, 40, 30, 'pause'); t.finger('up', 1, 40, 30); assert.deepEqual(t.pressed, []);
    now += 800; t.finger('down', 1, 40, 30, 'pause'); t.finger('up', 1, 40, 30); assert.deepEqual(t.pressed, ['pause true', 'pause false']);
    const u = play(stick, false); u.finger('down', 1, AIM, 250, 'fire'); u.finger('up', 1, AIM); u.finger('down', 1, 40, 30, 'pause'); assert.deepEqual(u.pressed, ['pause true'], 'for thumbs it always does');
  }
}

// where the buttons stand, in px of the page: [name, w, h]
const SCREENS = [['small phone', 568, 320], ['phone 667', 667, 375], ['phone', 844, 390], ['large phone', 932, 430], ['fold', 800, 560], ['small tablet', 960, 600], ['tablet', 1180, 820], ['large tablet', 1366, 1024], ['tablet upright', 820, 1180]];
const box = (w, side, x, y, d) => { const left = side === 'left' ? x - d / 2 : w - x - d / 2; return { left, right: left + d, top: y - d / 2, bottom: y + d / 2, width: d, height: d }; };
const apart = (a, b) => a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top || Math.hypot(a.left + a.right - b.left - b.right, a.top + a.bottom - b.top - b.bottom) / 2 >= (a.width + b.width) / 2;
let looked = 0;
for (const [name, w, h] of SCREENS) for (const stick of ['left', 'right']) for (const size of [80, 90, 100, 110, 120, 130]) for (const height of [null, 0, 25, 50, 75, 100]) {
  const aim = stick === 'left' ? 'right' : 'left', p = places(w, h, { size, height }), all = Object.fromEntries(['fire', 'jump', 'crouch', 'scope'].map((k) => [k, box(w, k === 'fire' ? stick : aim, p[k].x, p[k].y, p[k].d)])), say = `${name}, stick ${stick}, size ${size}, height ${height}`;
  Object.assign(all, { gun: box(w, aim, 54, h - 58, 68), ride: box(w, aim, 134, h - 58, 68) });
  const radar = Math.max(60, Math.min(120, 0.2 * Math.min(w, h))), fixed = { row: { left: 16, right: 184, top: 12, bottom: 60, width: 1e-9, height: 48 }, radar: { left: w - 12 - radar, right: w - 12, top: 12, bottom: 12 + radar, width: 1e-9, height: radar } };
  for (const [a, r] of Object.entries(all)) { looked++; assert(r.left >= 8 && r.right <= w - 8 && r.top >= 60 && r.bottom <= h - 8, `${say}: ${a} is off the screen or too high`); assert(r.right < w / 2 - 15 || r.left > w / 2 + 15, `${say}: ${a} is near the crosshair's line`); assert(r.width >= 44, `${say}: ${a} is too small`);
    for (const [b, q] of Object.entries({ ...all, ...fixed })) if (a !== b) assert(apart(a in all && b in fixed ? { ...r, width: 1e9 } : r, q) || (b in fixed && (r.right <= q.left || q.right <= r.left || r.bottom <= q.top || q.bottom <= r.top)), `${say}: ${a} is on ${b}`); }
  if (height !== null && h > 380) assert(Math.abs(p.height - height) <= 1, say); assert(p.height >= 0 && p.height <= 100);
}
{ // where they start: what was sketched for a phone and for a tablet, within a finger's width, further in where the radar and the lines under the compass bar are
  const near = (a, x, y) => assert(Math.hypot(a.x - x, a.y - y) < 48, `${a.x}, ${a.y} and not ${x}, ${y}`), p = places(844, 390), t = places(1180, 820); near(p.fire, 130, 104); near(p.jump, 130, 104); near(p.crouch, 222, 78); near(p.scope, 46, 176); near(t.fire, 100, 236); near(t.jump, 96, 236); near(t.crouch, 196, 190); near(t.scope, 62, 346);
  assert(places(844, 390, { size: 130 }).jump.d > p.jump.d); assert(places(1180, 820, { height: 100 }).fire.y < t.fire.y && places(1180, 820, { height: 0 }).fire.y > t.fire.y);
}
// the marks of objectives go round them, as they do round the radar. Only on a phone less than 380 px high there is no room for that between SCOPE and GUN
for (const [name, w, h] of SCREENS) for (const stick of ['left', 'right']) for (const seen of [false, true]) {
  const aim = stick === 'left' ? 'right' : 'left', p = places(w, h), el = (what, r) => ({ dataset: { do: what }, getBoundingClientRect: () => r }), radar = Math.max(60, Math.min(120, 0.2 * Math.min(w, h)));
  const all = [...['jump', 'crouch', 'scope', 'fire'].map((k) => el(k, box(w, k === 'fire' ? stick : aim, p[k].x, p[k].y, p[k].d))), el('gun', box(w, aim, 54, h - 58, 68)), el('ride', box(w, aim, 134, h - 58, 68)), el('pause', { left: 16, right: 64, top: 12, bottom: 60, width: 48, height: 48 })];
  const hud = hudOf({ body: { classList: { contains: (c) => c === 'index-fingers' } }, querySelectorAll: () => all, getElementById: (id) => (id === 'dash' ? el('', { left: w / 2 - 90, right: w / 2 + 90, top: h - 62, bottom: h - 10, width: 180, height: 50 }) : id === 'radar' && seen ? el('', { left: w - 12 - radar, right: w - 12, top: 12, bottom: 12 + radar, width: radar, height: radar }) : null) }, w, h), e = edges(w, h, hud), tan = Math.tan(40 * Math.PI / 180); let n = 0;
  assert.equal(hud.side, aim === 'left' ? -1 : 1); assert.equal(hud.keys.length, 2); assert(hud.upper[0] && hud.upper[1]);
  for (let i = 0; i < 720; i++) { const a = i * Math.PI / 360, list = [0, 0.3, 2].map((by, key) => ({ ...seek([Math.sin(a + by) * 40, (i % 7) * 4 - 8, -Math.cos(a + by) * 40], tan, e), key })); spread(list, e);
    for (const m of list.filter((q) => q.out)) { n++; const x = m.x + w / 2, y = m.y + h / 2; assert(x >= e.disc && x <= w - e.disc && y >= e.disc && y <= h - e.disc); for (const b of all) { const r = b.getBoundingClientRect(); assert(x + e.disc <= r.left || x - e.disc >= r.right || y + e.disc <= r.top || y - e.disc >= r.bottom || (h < 380 && b.dataset.do === 'scope'), `${name}, stick ${stick}: an arrow at ${x.toFixed(0)}, ${y.toFixed(0)} is on ${b.dataset.do}`); }
      if (seen) assert(x + e.disc <= w - 12 - radar || y - e.disc >= 12 + radar, `${name}: on the radar`); } }
  assert(n > 500, name);
}
// the setting
function page(kept = {}, { w = 844, h = 390, upright = false, off = false, stick = 'left' } = {}) {
  const on = new Set(), made = {}, sides = { stick }, doc = { body: { classList: { toggle: (c, yes) => (yes ? on.add(c) : on.delete(c)) } }, head: { append(e) { made[e.id] = e; } }, createElement: () => ({ textContent: '' }), getElementById: (id) => made[id] }, win = { innerWidth: w, innerHeight: h, matchMedia: () => ({ matches: upright }) };
  return { kept, on, made, sides, tips: indexFingers({ getItem: (k) => kept[k] ?? null, setItem(k, v) { kept[k] = String(v); } }, sides, { off: () => off, doc, win }) };
}
{
  const p = page(); assert(!p.tips.chosen && !p.tips.on && !p.on.size && p.made['index-fingers'].textContent === '', 'it starts off and changes nothing'); assert.deepEqual(p.kept, {}, 'and nothing is written');
  p.tips.choose(true); assert(p.tips.on && p.on.has('index-fingers')); const first = p.made['index-fingers'].textContent; assert.match(first, /data-do=fire\] \{ left:/); assert.match(first, /data-do=jump\] \{ right:/); p.sides.stick = 'right'; p.tips.show(); assert.match(p.made['index-fingers'].textContent, /data-do=fire\] \{ right:/); assert.match(p.made['index-fingers'].textContent, /data-do=jump\] \{ left:/); p.sides.stick = 'left';
  p.tips.size = 120; p.tips.height = 0; assert.notEqual(p.made['index-fingers'].textContent, first); const next = page(p.kept); assert(next.tips.on && next.tips.size === 120 && next.tips.height === 0, 'the next visit'); next.tips.choose(false); assert(!next.tips.on && !next.on.size && !page(p.kept).tips.chosen);
  assert(!page({ 'arena-fingers': 'index' }, { upright: true }).tips.on, 'not on an upright phone'); assert(!page({ 'arena-fingers': 'index' }, { off: true }).tips.on, 'not without buttons'); assert.equal(page({ 'arena-index-size': '900', 'arena-index-height': 'x' }).tips.size, SIZE.normal);
  const name = (w, h, stick) => /#team#team#team \{ left: calc\(([\d.]+)px(?:[^}]*(; top))?/.exec(css(w, h, stick, {})); assert(+name(844, 390, 'right')[1] > 270 && !name(844, 390, 'right')[2], 'the name is beside CROUCH, where no mark comes'); assert(name(667, 375, 'right')[2]);
  for (const rule of css(844, 390, 'left', {}).split('\n')) assert(/^(body)?\.index-fingers/.test(rule), rule);
}
{ // the page
  const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8'), html = read('public/index.html'), game = read('public/game.js');
  assert.match(html, /data-do="fire">FIRE</); assert.match(html, /<select id="set-fingers"><option value="thumbs">Thumbs<\/option><option value="index">/); assert.match(html, /id="set-index-size" type="range" min="80" max="130" step="10"/); assert.match(html, /id="set-index-height"/); assert.match(game, /byIndex: \(\) => tips\.on/); assert.match(IPAD, /Four & Five Finger App Switching/);
  const ipad = (userAgent, maxTouchPoints) => isIpad({ userAgent, maxTouchPoints }); assert(ipad('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 5)); assert(ipad('Mozilla/5.0 (iPad; CPU OS 18_0)', 5)); assert(!ipad('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 0)); assert(!ipad('Mozilla/5.0 (Linux; Android 15)', 10));
}
console.log(`index fingers ok: four at once, both sides, ${looked} places of buttons`);
