// Playing on a phone or tablet. One half is a joystick for moving, which appears under
// the thumb. On the other a tap fires, holding still keeps firing, and dragging aims. Which
// half is which is the player's choice: isStick(x, width) of touch-sides.js.
// Buttons marked data-do in #touch do the rest. game.js reads f, s and firing() every frame.
const REACH = 56, DEAD = 10; // pixels: a full push of the stick, and how far before it counts
const STILL = 12, HOLD = 220; // a tap moves less than this many pixels; a hold starts after this many ms
const BUFFER = 300; // a tap while the gun reloads still fires if the gun is ready within this many ms

export function touchPad(root, signal, { aim, press, isStick }) {
  const pad = { f: 0, s: 0, firing, fired: () => { tapped = 0; }, clear };
  const stick = root.querySelector('#stick'), knob = stick.firstElementChild;
  const fingers = new Map(); // finger id: what it is doing
  let tapped = 0;
  function firing(now) {
    for (const t of fingers.values()) if (t.role === 'aim' && !t.dragged && now - t.at > HOLD) t.hold = true;
    return (tapped && now - tapped < BUFFER) || [...fingers.values()].some((t) => t.hold);
  }
  function clear() {
    for (const t of fingers.values()) if (t.role === 'button') press(t.what, false);
    fingers.clear(); tapped = pad.f = pad.s = 0; stick.style.display = 'none';
  }
  root.addEventListener('pointerdown', (e) => {
    e.preventDefault(); // no imitation mouse clicks
    const what = e.target.closest('[data-do]')?.dataset.do;
    if (!what && root.classList.contains('bare')) return; // on-screen controls turned off: only the pause button is left
    const role = what ? 'button' : isStick(e.clientX, innerWidth) ? 'stick' : 'aim';
    if (role === 'stick' && [...fingers.values()].some((t) => t.role === 'stick')) return;
    fingers.set(e.pointerId, { role, what, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, at: performance.now() });
    if (what) press(what, true);
    if (role === 'stick') { Object.assign(stick.style, { display: 'block', left: `${e.clientX}px`, top: `${e.clientY}px` }); knob.style.transform = ''; }
  }, { signal });
  root.addEventListener('pointermove', (e) => {
    const t = fingers.get(e.pointerId); if (!t) return;
    if (t.role === 'aim') {
      if (!t.dragged && !t.hold && Math.hypot(e.clientX - t.x0, e.clientY - t.y0) < STILL) return;
      if (!t.hold) t.dragged = true;
      aim(e.clientX - t.x, e.clientY - t.y); t.x = e.clientX; t.y = e.clientY;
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
    if (t.role === 'button') press(t.what, false);
    if (t.role === 'stick') { pad.f = pad.s = 0; stick.style.display = 'none'; }
    if (t.role === 'aim' && !t.dragged && !t.hold && e.type === 'pointerup') tapped = performance.now();
  };
  for (const k of ['pointerup', 'pointercancel']) root.addEventListener(k, lift, { signal });
  return pad;
}
