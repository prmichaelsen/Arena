// The controller setup window: every control with what it is on now. Choose one, then press its new button.
import { ACTIONS } from './pad.js';

export function padSetup(root, hand, signal) {
  const q = (s) => root.querySelector(s), list = q('.list');
  let drawn = '';
  for (const [key, label] of ACTIONS) {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.action = key;
    b.append(Object.assign(document.createElement('span'), { textContent: label }), document.createElement('b'));
    b.onclick = () => { hand.pick(key); draw(); };
    list.append(b);
  }
  const setup = { root, open, close, draw, get shown() { return !root.hidden; } };
  function open() { if (!hand.name) return; hand.cancel(); drawn = ''; root.hidden = false; root.firstElementChild.scrollTop = 0; draw(); }
  function close() { if (root.hidden) return; hand.cancel(); root.hidden = true; }
  function draw() {
    if (root.hidden) return;
    const rows = hand.bindings(), say = hand.prompt() || `${hand.name}. Choose a control, then press its new button.`;
    const now = JSON.stringify([rows, say, hand.choosing]); if (now === drawn) return; drawn = now;
    q('.say').textContent = say;
    rows.forEach(([key, , on], i) => {
      const b = list.children[i]; b.lastElementChild.textContent = on; b.setAttribute('aria-pressed', hand.choosing === key);
    });
    q('[data-all]').textContent = hand.prompt() && !hand.choosing ? 'Cancel setup' : 'Set up all in turn';
  }
  q('[data-all]').onclick = () => { hand.learn(); draw(); };
  q('[data-done]').onclick = () => close();
  root.addEventListener('click', (e) => { if (e.target === root) close(); }, { signal }); // a tap beside the window
  // Escape closes the window only, not the menu behind it
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && !root.hidden) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) close(); } }, { signal, capture: true });
  return setup;
}
