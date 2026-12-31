// The part of the page that stays put. It holds the connection and the canvas, and
// swaps game.js underneath the player: position, speed, held keys and the captured
// mouse all carry over. If a new version fails, the old one is put back.
const query = new URLSearchParams(location.search);
// the room in the link, /r/<code>; without one the server picks a public room. ?watch=<code> watches that room.
const room = location.pathname.match(/^\/r\/([a-z0-9]{4,16})\/?$/)?.[1] || query.get('watch') || null;
const keep = { watching: query.has('watch'), room, data: null, renderer: null, level: null };
let key = sessionStorage.getItem('arena-key');
if (!key) { key = [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join(''); sessionStorage.setItem('arena-key', key); }

let ws = null, mod = null, game = null, v = 0, wanted = 0, busy = false;
let old = null, oldMod = null, oldUi = null, swappedAt = 0; // for going back
const ui = document.getElementById('ui'), style = document.querySelector('style');
keep.tell = (m) => ws?.readyState === 1 && ws.send(JSON.stringify(m));
keep.connected = () => !!ws;
keep.connect = (name) => {
  ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}`);
  let full = false;
  ws.onopen = () => keep.tell({ t: 'join', name, key, watch: keep.watching, room: keep.room });
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.level?.boxes) keep.level = m.level;
    if (m.t === 'full') full = true;
    if (m.t === 'hi' || m.t === 'code') swap(m.v);
    if (m.t !== 'code') attempt(() => game.message(m));
  };
  ws.onclose = (e) => {
    if (full) { ws = null; return; }
    if (e.code === 4000) return attempt(() => game.message({ t: 'elsewhere' }));
    attempt(() => game.message({ t: 'lost' }));
    setTimeout(() => keep.connect(name), 400);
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
      const [m, page] = await Promise.all([import(`/v/${next}/game.js`), fetch(`/v/${next}/index.html`).then((r) => { if (!r.ok) throw new Error('page missing'); return r.text(); })]);
      const doc = new DOMParser().parseFromString(page, 'text/html');
      old?.dispose(); old = game; oldMod = mod; oldUi = [ui.innerHTML, style.textContent];
      keep.data = game.stop(); mod = m; v = next; swappedAt = performance.now();
      setUi(doc.getElementById('ui').innerHTML, doc.querySelector('style').textContent);
      try { game = null; game = m.start(keep); game.note('Game updated'); } catch (e) { back(e); }
    } catch (e) { console.error('update not loaded, staying on this version', e); if (wanted === next) wanted = v; }
  }
  busy = false;
}
function back(e) {
  console.error('update failed, going back', e);
  try { const d = game?.stop(); if (d) keep.data = d; } catch { /* use what we had */ }
  try { game?.dispose(); } catch { /* it was broken anyway */ }
  mod = oldMod; old?.dispose(); old = null; setUi(...oldUi);
  game = mod.start(keep);
}
function attempt(f) {
  try { return f(); } catch (e) {
    if (old && performance.now() - swappedAt < 5000) back(e); else console.error(e);
  }
}
function frame(now) {
  requestAnimationFrame(frame);
  attempt(() => game?.frame(now));
  // keep the replaced version until the new one has proved itself
  if (old && now - swappedAt > 5000) { old.dispose(); old = null; }
}
const boot = await (await fetch(`/boot?room=${keep.room || ''}`)).json();
v = wanted = boot.v; keep.level = boot.level;
mod = await import(`/v/${v}/game.js`);
game = mod.start(keep);
requestAnimationFrame(frame);
