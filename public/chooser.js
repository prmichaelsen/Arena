// A small menu over the game to pick one thing from a list. A level's `switches` are boxes that open one when shot:
// { p: [x, y, z] of the middle of its foot, menu: which list, name }. The lists are in game.js, under `menus`.
import * as THREE from 'three';

export const SWITCH = 1.6; // metres along each edge

// root: the element with the dialog in it. closed(): it has gone, however that came about.
export function chooser(root, signal, closed) {
  const title = root.querySelector('h2'), about = root.querySelector('p'), list = root.querySelector('[data-list]'), back = root.querySelector('[data-back]');
  let now = null, since = 0;
  const early = () => performance.now() - since < 350; // still the shot that opened it
  function mark() { for (const b of list.children) { const on = b.dataset.id === now.current; b.setAttribute('aria-pressed', on); b.querySelector('i').textContent = on ? 'In use' : ''; } }
  function pick(id) { now.current = id; mark(); now.pick(id); }
  function close() { if (!now) return; const was = now; now = null; root.hidden = true; was.left?.(); closed(); }
  // Nothing done in here reaches the game underneath.
  for (const k of ['mousedown', 'mouseup', 'wheel']) root.addEventListener(k, (e) => e.stopPropagation(), { signal, passive: true });
  addEventListener('keydown', (e) => {
    if (!now) return;
    e.stopPropagation(); if (e.repeat) return;
    const n = /^(?:Digit|Numpad)([1-9])$/.exec(e.code)?.[1];
    if (e.code === 'Escape') { e.preventDefault(); close(); } else if (n && now.options[n - 1] && !early()) pick(now.options[n - 1].id);
    else if (/^Arrow(Up|Down)$/.test(e.code)) { e.preventDefault(); const all = [...list.children, back]; all[(all.indexOf(document.activeElement) + (e.code === 'ArrowUp' ? all.length - 1 : 1)) % all.length]?.focus(); }
  }, { signal, capture: true });
  root.addEventListener('click', (e) => { if (early()) return; const b = e.target.closest('[data-id]'); if (b) pick(b.dataset.id); else if (e.target === root || e.target === back) close(); }, { signal });
  return {
    get open() { return !!now; },
    close,
    // what: { title, about, options: [{ id, name, about }], current, pick(id), left() }
    show(what) {
      now = { ...what }; since = performance.now(); title.textContent = what.title; about.textContent = what.about;
      list.replaceChildren(...what.options.map((o, i) => {
        const b = document.createElement('button'), name = document.createElement('b'), small = document.createElement('small'), tag = document.createElement('i');
        b.type = 'button'; b.dataset.id = o.id; name.textContent = `${i + 1}  ${o.name}`; small.textContent = o.about; b.append(tag, name, small); return b;
      }));
      mark(); root.hidden = false; list.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true });
    },
    here: () => list.querySelector('[aria-pressed=true]') ?? list.firstElementChild, // where a controller starts
  };
}

// The boxes themselves: a lit speaker on every side, and what they are for written over them. The box you bump into is in the level.
let paint = null;
function speaker() {
  if (paint) return paint;
  const c = document.createElement('canvas'), n = c.width = c.height = 256, g = c.getContext('2d');
  g.fillStyle = '#101a30'; g.fillRect(0, 0, n, n); g.strokeStyle = '#37e0ff'; g.lineWidth = 12; g.strokeRect(10, 10, n - 20, n - 20);
  g.fillStyle = '#d8fbff'; g.beginPath(); g.moveTo(56, 88); g.lineTo(88, 88); g.lineTo(130, 52); g.lineTo(130, 180); g.lineTo(88, 144); g.lineTo(56, 144); g.fill();
  g.strokeStyle = '#d8fbff'; g.lineWidth = 11; g.lineCap = 'round'; for (const r of [28, 52]) { g.beginPath(); g.arc(142, 116, r, -0.85, 0.85); g.stroke(); }
  g.fillStyle = '#ffc21f'; g.font = '800 34px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('SHOOT ME', 128, 226);
  paint = new THREE.CanvasTexture(c); paint.colorSpace = THREE.SRGBColorSpace; paint.anisotropy = 8;
  return paint;
}
export function switchLook(world, switches, label) {
  for (const { p, name } of switches) {
    const size = SWITCH + 0.03, box = new THREE.Mesh(new THREE.BoxGeometry(size, size, size), new THREE.MeshLambertMaterial({ map: speaker(), emissive: 0xffffff, emissiveMap: speaker(), emissiveIntensity: 0.45 }));
    box.position.set(p[0], p[1] + SWITCH / 2, p[2]); world.add(box);
    const sign = label(name, '#37e0ff'); sign.position.set(p[0], p[1] + SWITCH + 0.45, p[2]); world.add(sign);
  }
}
// Which of them a shot from `o` along `d` strikes first, if nothing solid is in the way.
export function struck(S, o, d) {
  const wall = S.rayWorld(o, d);
  return S.switches.find(({ p }) => { const h = SWITCH / 2, t = S.rayBox(o, d, [p[0] - h, p[1], p[2] - h], [p[0] + h, p[1] + SWITCH, p[2] + h]); return t < 80 && t <= wall + 0.01; });
}
