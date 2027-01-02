// The sliders of the room's dials (dials.js) in Settings: player speed, size and jump under Room settings, the guns' under Advanced room
// settings. Only the host can move them (showHost in game.js). `send(set)` gets what was moved, a moment after the last move.
import { DIALS, clean, fits, normal, says } from './dials.js';

const WAIT = 250; // ms: a slider pushed along with a controller or the arrow keys changes at every step
export function dialMenu(root, { now, wish = {}, send, ready }) { // wish: what was chosen before joining, kept until it can be sent
  let set = clean(now), timer = 0, moved = {};
  const rows = {}, reset = root.querySelector('[data-dials=reset]');
  const at = (k) => (rows[k].tick ? +rows[k].input.checked : +rows[k].input.value), put = (k, v) => { if (rows[k].tick) rows[k].input.checked = !!v; else rows[k].input.value = v; };
  for (const more of [false, true]) root.querySelector(`[data-dials=${more ? 'more' : 'room'}]`).replaceChildren(...Object.entries(DIALS).filter(([, d]) => !!d.more === more).flatMap(([k, d], i, all) => {
    const row = document.createElement('label'), name = document.createElement('span'), input = document.createElement(d.pick ? 'select' : 'input'), out = document.createElement('output');
    name.textContent = d.name; if (d.about) { const s = document.createElement('small'); s.textContent = d.about; name.append(' ', s); }
    const tick = !d.pick && d.words?.length === 2; if (d.pick) input.append(...d.words.map((w, n) => new Option(w, d.min + n))); else Object.assign(input, tick ? { type: 'checkbox' } : { type: 'range', min: d.min, max: d.max, step: d.step }); input.dataset.dial = k; input.setAttribute('aria-label', d.name);
    input.oninput = () => say(k); input.onchange = () => move({ [k]: at(k) });
    row.append(name, input); if (!tick && !d.pick) row.append(out); rows[k] = { input, out, tick };
    if (!d.group || all[i - 1]?.[1].group === d.group) return [row];
    const head = document.createElement('h3'); head.textContent = d.group; return [head, row];
  }));
  function say(k) { const { input, out } = rows[k], text = says(k, at(k)); out.textContent = text; if (input.type === 'range') input.setAttribute('aria-valuetext', text); reset.hidden = Object.keys(DIALS).every((x) => at(x) === DIALS[x].normal); }
  function draw() { const now = { ...set, ...wish, ...moved }; for (const k in rows) put(k, now[k]); for (const k in rows) say(k); }
  function move(some) {
    for (const k in some) if (fits(k, some[k])) moved[k] = some[k];
    draw(); clearTimeout(timer); timer = setTimeout(flush, WAIT);
  }
  function flush() {
    clearTimeout(timer); const some = Object.fromEntries(Object.entries({ ...wish, ...moved }).filter(([k, v]) => v !== set[k])); moved = {};
    if (!ready()) { wish = some; return; }
    wish = {}; if (Object.keys(some).length) send(some);
  }
  reset.onclick = () => move(normal());
  draw();
  return {
    flush, // also to send what was chosen before joining
    show(next) { if (!next || Object.keys(set).every((k) => set[k] === next[k])) return; set = clean(next); draw(); },
    enable(on) {
      if (reset.disabled === !on) return;
      for (const x of [reset, ...Object.values(rows).map((r) => r.input)]) x.disabled = !on;
      if (!on) { clearTimeout(timer); moved = {}; wish = {}; draw(); } // somebody else is the host: what I chose does not hold
    },
    get wish() { return { ...wish, ...moved }; },
  };
}
