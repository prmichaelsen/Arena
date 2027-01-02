// The part of the page that stays put. It holds the connection and the canvas, and
// swaps game.js underneath the player: position, speed, held keys and the captured
// mouse all carry over. If a new version fails, the old one is put back.
// It also goes from room to room without loading the page again, as that would end full screen and let go of the mouse.
import { roomIn, pathOf } from './rooms.js';
import { SAYS, cards, opener, tell } from './safe-start.js';
import { arrive, missing } from './arrive.js';
import { otherTabs } from './other-tabs.js';
const query = new URLSearchParams(location.search);
// the room in the link, /r/<code>; without one the server picks a public room. ?watch=<code> watches that room.
const room = roomIn(location.pathname) || query.get('watch') || null;
const keep = { watching: query.has('watch'), room, data: null, renderer: null, level: null };
let key = null; try { key = sessionStorage.getItem('arena-key'); } catch { /* blocked: the place is kept until the page closes */ }
if (!key) { key = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); try { sessionStorage.setItem('arena-key', key); } catch { /* same */ } }

let ws = null, mod = null, game = null, v = 0, wanted = 0, busy = false;
let old = null, oldMod = null, oldUi = null, oldPage = null, swappedAt = 0; // for going back
const ui = document.getElementById('ui'), style = document.querySelector('style');
let page = [ui.innerHTML, style.textContent]; // as this version has them before the game writes in them
keep.tell = (m) => ws?.readyState === 1 && ws.send(JSON.stringify(m));
keep.connected = () => !!ws;
let joining = false; // they have pressed Fight, so the next room is joined too
// This browser's other tabs: the public game in one of them ends when another goes into a room (other-tabs.js).
const tabs = otherTabs({ place: () => (ws && !keep.watching ? keep.room ?? 'public' : null), playing: () => game?.playing?.() ?? true, leave: () => { joining = false; keep.tell({ t: 'leave' }); change(null); attempt(() => game.message({ t: 'elsewhere', room: true })); } });
keep.connect = (name, again = false) => { // again: by itself, after the line dropped
  const mine = ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`); // whatever an earlier one still says is from a room we left
  let full = false; joining = true;
  ws.onopen = () => ws === mine && keep.tell({ t: 'join', name, key, watch: keep.watching, room: keep.room });
  ws.onmessage = (e) => {
    if (ws !== mine) return;
    const m = JSON.parse(e.data);
    if (m.level?.boxes) keep.level = m.level;
    if (m.t === 'full') full = true;
    if (m.t === 'hi' || m.t === 'code') swap(m.v);
    if (m.t !== 'code') attempt(() => game.message(m));
    if (m.t === 'hi') tabs.joined(again);
  };
  ws.onclose = (e) => {
    if (ws !== mine) return;
    if (full) { ws = null; return; }
    if (e.code === 4000) return attempt(() => game.message({ t: 'elsewhere' }));
    attempt(() => game.message({ t: 'lost' }));
    setTimeout(() => { if (ws === mine) keep.connect(name, true); }, 400);
  };
};
function setUi(html, css) {
  const typed = document.getElementById('name')?.value;
  ui.innerHTML = html; style.textContent = css;
  if (typed) document.getElementById('name').value = typed;
}
async function swap(to) {
  wanted = to;
  if (busy) return;
  busy = true;
  while (wanted !== v) {
    const next = wanted;
    try {
      const [m, text] = await Promise.all([arrive(next), fetch(`/v/${next}/index.html`).then((r) => { if (!r.ok) throw new Error('page missing'); return r.text(); })]);
      const doc = new DOMParser().parseFromString(text, 'text/html');
      old?.dispose(); old = game; oldMod = mod; oldUi = [ui.innerHTML, style.textContent]; oldPage = page;
      keep.data = game.stop(); mod = m; v = next; swappedAt = performance.now();
      page = [doc.getElementById('ui').innerHTML, doc.querySelector('style').textContent]; setUi(...page);
      try { game = null; keep.plain = false; game = m.start(keep); game.note('Game updated'); } catch (e) { back(e); }
    } catch (e) { console.error('update not loaded, staying on this version', e); if (wanted === next) wanted = v; }
  }
  busy = false;
}
function back(e) {
  console.error('update failed, going back', e);
  try { const d = game?.stop(); if (d) keep.data = d; } catch { /* use what we had */ }
  try { game?.dispose(); } catch { /* it was broken anyway */ }
  mod = oldMod; old?.dispose(); old = null; page = oldPage; setUi(...oldUi);
  game = mod.start(keep);
}
// Into the room with this code, or with null back to the public game.
let bound = room; // the room last asked for
keep.enter = (to) => { if (to === bound) return; history.pushState(null, '', pathOf(to)); move(to); };
addEventListener('popstate', () => { const to = roomIn(location.pathname); if (!keep.watching && to !== bound) move(to); });
function change(to) {
  const left = ws; ws = null; left?.close(); // the server takes whoever is let into a private room out of the public game
  keep.room = to; keep.data = game.leave(); // from here on nothing of the game that is left can be heard
  old?.dispose(); old = game; oldMod = mod; oldUi = oldPage = page; swappedAt = performance.now();
  setUi(...page); if (joining) keep.connect(document.getElementById('name').value); // first, so that the menu says Resume
  game = mod.start(keep);
}
async function move(to) {
  bound = to;
  const next = await fetch(`/boot?room=${to || ''}`).then((r) => r.json()).catch(() => null); // without an answer, the level comes when the server lets us in
  if (bound !== to) return; // asked for yet another meanwhile
  try {
    if (next) { keep.level = next.level; if (next.v !== v) { await swap(next.v); if (bound !== to) return; keep.level = next.level; } }
    change(to);
  } catch (e) { console.error('could not change rooms in place', e); location.reload(); } // the address is the new room's already
}
// Until the game has started, the menu says what it is waiting for, and Fight does not send the form, which would load the page again.
const open = opener(keep, { fresh: () => setUi(...page), tell, cards });
addEventListener('submit', (e) => { if (!game) e.preventDefault(); });
const slow = setTimeout(() => tell(SAYS.loading), 1000);
async function run() {
  clearTimeout(slow); game = await open(mod); if (!game) return;
  const canvas = keep.renderer?.domElement;
  if (canvas && !keep.guarded) { keep.guarded = true; canvas.addEventListener('webglcontextlost', () => tell(SAYS.lost)); canvas.addEventListener('webglcontextrestored', () => tell('')); }
}
// Every picture fails: once more without effects and saved settings. The player keeps their place, as when the game is updated.
async function again(e) {
  if (keep.plain || busy) { tell(SAYS.broken(e)); return; }
  const g = game; game = null; keep.plain = true; keep.fault = e;
  try { keep.data = g.stop(); } catch { /* it starts from the menu */ }
  try { g.dispose(); } catch { /* it was broken anyway */ }
  setUi(...page); await run();
}
function attempt(f) {
  try { return f(); } catch (e) {
    if (old && performance.now() - swappedAt < 5000) back(e); else console.error(e);
  }
}
// The same version once more, for a setting that is read while it starts (Performance mode). The player keeps their place, as when the game is updated.
keep.restart = () => setTimeout(async () => {
  if (!game || busy) return;
  const g = game, at = document.getElementById('menu')?.scrollTop ?? 0; game = null;
  try { keep.data = g.stop(); g.dispose(); setUi(...page); game = mod.start(keep); } catch (e) { console.error('not started again', e); keep.plain = true; keep.fault = e; setUi(...page); await run(); }
  const menu = document.getElementById('menu'); if (menu) menu.scrollTop = at;
}, 0);
let failed = 0; // pictures in a row
function frame(now) {
  requestAnimationFrame(frame);
  if (game) try { game.frame(now); failed = 0; } catch (e) {
    if (old && performance.now() - swappedAt < 5000) back(e); else { if (!failed++) console.error(e); if (failed === 60) again(e); }
  }
  // keep the replaced version until the new one has proved itself
  if (old && now - swappedAt > 5000) { old.dispose(); old = null; }
}
let boot = null;
while (!boot) try {
  const r = await fetch(`/boot?room=${keep.room || ''}`); if (!r.ok) throw new Error(`the server answered ${r.status}`); boot = await r.json();
} catch (e) { clearTimeout(slow); console.error('no answer from the server', e); tell(SAYS.files(e)); await new Promise((r) => setTimeout(r, 3000)); }
v = wanted = boot.v; keep.level = boot.level;
try { mod = await arrive(v); } catch (e) { // a browser does not ask twice for a file that failed, so the page is loaded again
  clearTimeout(slow); console.error('the game did not load', e); cards(keep.level); tell(SAYS.files(e)); setTimeout(() => location.reload(), 5000);
  missing(v).then((lost) => lost.length && tell(SAYS.files(e, lost)));
}
if (mod) { requestAnimationFrame(frame); await run(); }
