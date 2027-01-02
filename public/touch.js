// Playing on a phone or tablet. One half is a joystick for moving, which appears under
// the thumb. On the other a tap fires, holding still keeps firing, and dragging aims. Which
// half is which is the player's choice: isStick(x, width) of touch-sides.js.
// Buttons marked data-do in #touch do the rest. game.js reads f, s and firing() every frame.
// FIRE fires from the moment it is touched until it is let go. For two thumbs it is under the one that aims, and dragging
// from it aims too. For thumbs and index fingers (byIndex(), index-fingers.js) it is under the other hand's index finger and only fires.
const REACH = 56, DEAD = 10; // pixels: a full push of the stick, and how far before it counts
const STILL = 12, HOLD = 220; // a tap moves less than this many pixels; a hold starts after this many ms
const HIGH = 0.4; // the upper part of the screen, where index fingers play: a thumb starts below it
const AGAIN = 700; // ms after an index finger's button in which the small buttons at the top do nothing, or a finger that lands a little high pauses a fight
const BUFFER = 300; // a tap while the gun reloads still fires if the gun is ready within this many ms

const UPPER = new Set(['fire', 'jump', 'crouch', 'scope']), TOP = new Set(['pause', 'chat', 'view']);

export function touchPad(root, signal, { aim, press, isStick, byIndex = () => false }) {
  const pad = { f: 0, s: 0, firing, fired: () => { tapped = 0; }, clear };
  const stick = root.querySelector('#stick'), knob = stick.firstElementChild;
  const fingers = new Map(); // finger id: what it is doing
  let tapped = 0, struck = -Infinity;
  // Only one finger turns the view: the first on that half, and when it is let go the next. In the index layout a thumb comes before a finger that began high up.
  const aimer = () => { const all = [...fingers.values()].filter((t) => t.aims); return all.find((t) => !t.high) ?? all[0]; };
  const light = (t, on) => { if (t.what === 'fire') t.button?.classList?.toggle('held', on); };
  function firing(now) {
    for (const t of fingers.values()) if (t.role === 'aim' && !t.dragged && now - t.at > HOLD) t.hold = true;
    return (tapped && now - tapped < BUFFER) || [...fingers.values()].some((t) => t.hold || t.what === 'fire');
  }
  function clear() {
    for (const t of fingers.values()) if (t.role === 'button') { if (t.what !== 'fire') press(t.what, false); light(t, false); }
    fingers.clear(); tapped = pad.f = pad.s = 0; stick.style.display = 'none';
  }
  root.addEventListener('pointerdown', (e) => {
    e.preventDefault(); // no imitation mouse clicks
    const button = e.target.closest('[data-do]'), what = button?.dataset.do, index = byIndex(), high = index && e.clientY < innerHeight * HIGH, now = performance.now();
    if (!what && root.classList.contains('bare')) return; // on-screen controls turned off: only the pause button is left
    const role = what ? 'button' : isStick(e.clientX, innerWidth) ? 'stick' : 'aim';
    if (TOP.has(what) && index && now - struck < AGAIN) return;
    if (role === 'stick' && high) return; // an index finger beside its button: the thumb is still to come
    if (role === 'stick' && [...fingers.values()].some((t) => t.role === 'stick')) return;
    const t = { role, what, button, high, aims: role === 'aim' || (what === 'fire' && !index), x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: now };
    fingers.set(e.pointerId, t); if (index && UPPER.has(what)) struck = now;
    if (what === 'fire') { tapped = now; light(t, true); } else if (what) press(what, true);
    if (role === 'stick') { Object.assign(stick.style, { display: 'block', left: `${e.clientX}px`, top: `${e.clientY}px` }); knob.style.transform = ''; }
  }, { signal });
  root.addEventListener('pointermove', (e) => {
    const t = fingers.get(e.pointerId); if (!t) return;
    if (t.aims) {
      if (!t.dragged && !t.hold && !(t.what === 'fire' && performance.now() - t.at > HOLD) && Math.hypot(e.clientX - t.x0, e.clientY - t.y0) < STILL) return;
      if (!t.hold) t.dragged = true;
      if (aimer() === t) aim(e.clientX - t.x, e.clientY - t.y);
      t.x = e.clientX; t.y = e.clientY;
    }
    if (t.role === 'stick') {
      const dx = e.clientX - t.x0, dy = e.clientY - t.y0, far = Math.hypot(dx, dy), k = Math.min(1, REACH / (far || 1));
      pad.s = far > DEAD ? dx / far : 0; pad.f = far > DEAD ? -dy / far : 0;
      knob.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
    }
  }, { signal });
  const lift = (e) => {
    const t = fingers.get(e.pointerId); if (!t) return;
    fingers.delete(e.pointerId);
    light(t, false); if (UPPER.has(t.what)) struck = performance.now();
    if (t.what === 'fire') { if (e.type === 'pointercancel') tapped = 0; } else if (t.role === 'button') press(t.what, false);
    if (t.role === 'stick') { pad.f = pad.s = 0; stick.style.display = 'none'; }
    if (t.role === 'aim' && !t.dragged && !t.hold && e.type === 'pointerup') tapped = performance.now();
  };
  for (const k of ['pointerup', 'pointercancel']) root.addEventListener(k, lift, { signal });
  return pad;
}
