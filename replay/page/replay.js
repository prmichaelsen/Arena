// The replay page: the list of recordings, and watching one or all of them.
//
//   /replay#play=<id>        opens one
//   /replay#play=all&bare    plays all, over and over, with a camera that finds the action and nothing else on the screen
//   replay.step(ms)          draws the picture `ms` further on, for a video; the page then no longer runs by itself
import { clock, real, takeOver } from './clock.js';
import { cameras } from './camera.js';
import { ICONS } from './icons.js';
import { Player } from './player.js';
import { sound, stages } from './stage.js';
takeOver();

const $ = (q) => document.querySelector(`#rp ${q}`), body = document.body.classList;
const asked = new URLSearchParams(location.hash.slice(1)), bare = asked.has('bare');
const store = { get() { try { return localStorage.getItem('arena-replay-key'); } catch { return null; } }, set(k) { try { localStorage.setItem('arena-replay-key', k); } catch { /* until the page closes */ } } };
let key = asked.get('key') || store.get() || '';
if (asked.has('key')) { store.set(key); asked.delete('key'); history.replaceState(null, '', location.pathname + (asked.size ? `#${asked}` : '')); } // not left in the address, where it would be copied along

async function get(what) {
  const r = await fetch(`/replay/api/${what}`, { headers: { 'x-replay-key': key } });
  if (r.status === 401) { door(key ? 'That is not the key.' : ''); throw new Error('this needs the key'); }
  if (r.status === 404) throw new Error('this recording has been deleted');
  if (!r.ok) throw new Error(`the server answered ${r.status}`);
  return r;
}
const mmss = (ms) => { const s = Math.floor(ms / 1000), h = Math.floor(s / 3600); return `${h ? `${h}:${String(Math.floor(s / 60) % 60).padStart(2, '0')}` : Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const many = (n, what) => `${n || 'no'} ${what}${n === 1 ? '' : 's'}`, el = (tag, text) => { const e = document.createElement(tag); e.textContent = text; return e; };

// ---------- the list ----------
let rows = [];
function door(said = '') { $('#rp-list').hidden = false; $('#rp-door').hidden = false; $('#rp-door p').textContent = said; $('#rp-about').hidden = $('#rp-all').hidden = true; $('#rp-rows').replaceChildren(); }
$('#rp-door').onsubmit = (e) => { e.preventDefault(); key = e.target.key.value.trim(); list().then(() => store.set(key), () => {}); };
async function list() {
  rows = await (await get('list')).json();
  $('#rp-door').hidden = true; $('#rp-about').hidden = false; $('#rp-all').hidden = !rows.length;
  if (!rows.length) $('#rp-about').textContent = 'Nothing is recorded yet. A match is here a few seconds after it was played, and for 3 days.';
  $('#rp-rows').replaceChildren(...rows.map((r) => {
    const b = el('button', ''), li = el('li', ''), what = el('span', ''); b.type = 'button'; b.dataset.id = r.id;
    what.append(el('b', r.levels.join(', ')), el('br', ''), el('i', `${r.people.join(', ')}${r.bots ? ` and ${many(r.bots, 'bot')}` : ''}, ${many(r.kills, 'kill')}`));
    b.append(el('span', new Date(r.start).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })), what, el('span', mmss(r.length)));
    b.onclick = () => open([r.id]); li.append(b); return li;
  }));
}
const inOrder = () => rows.map((r) => r.id).reverse(); // all of them, the oldest first
$('#rp-all').onclick = () => open(inOrder());

// ---------- watching ----------
let player = null, cams = null, queue = [], turn = 0, opening = 0, playing = false, speed = 1, dirty = 0, manual = false, waiting = 0, moved = 0;
const stage = stages((camera) => !!cams?.place(camera));
const source = { rec: '', piece: (i) => get(`rec/${source.rec}/${i}`).then((r) => r.text()), level: (hash) => (levels[hash] ??= get(`level/${hash}`).then((r) => r.text()).catch((e) => { delete levels[hash]; throw e; })) }, levels = {};

async function open(ids, n = 0) {
  const mine = ++opening; queue = ids; turn = n; playing = false; player = null; card(''); $('#rp-list').hidden = true; $('#rp-bar').hidden = bare; body.add('rp-on');
  let rec; try { rec = await (await get(`rec/${ids[n]}`)).json(); } catch (e) { if (mine === opening && $('#rp-door').hidden) failed(e.message); return; }
  if (mine !== opening) return;
  source.rec = rec.id; const p = player = new Player(rec, { piece: source.piece, level: source.level }, stage), mode = cams?.mode ?? 'auto';
  cams = cameras(p, stage.world, clock); cams.mode = mode; pickWho();
  $('#rp-seek input').max = Math.ceil(p.length); $('#rp-ticks').replaceChildren(...rec.kills.map(([at]) => { const i = el('i', ''); i.style.left = `${100 * p.posOf(at) / p.length}%`; return i; }));
  await seek(0); if (mine !== opening) return;
  play(true);
}
async function seek(pos) { const p = player; if (!p) return; card(''); cams.cut(); await p.seek(pos); if (p !== player) return; cams.cut(); dirty = 8; if (p.state === 'refused' || p.state === 'failed') stuck(); show(); }
function play(on) { playing = on; sound.pause(!on); woke(); show(); }
// This recording is over, or the rest of it cannot be shown.
async function next() {
  if (queue.length < 2 && !bare) return play(false);
  if (turn + 1 < queue.length) return open(queue, turn + 1);
  if (bare) { try { await list(); } catch { return void real.setTimeout(next, 5000); } $('#rp-list').hidden = true; return open(inOrder()); } // from the start, with what has been played since
  return play(false);
}
function stuck() {
  const p = player, on = p.plays(p.i + 1);
  if (p.state === 'failed') { failed(p.why); return; }
  if (queue.length > 1 || bare) { if (on < 0) next(); else seek(p.starts[on]); return; } // nobody is there to press a button
  play(false); card(`This part cannot be replayed: ${p.why}. A replay is only drawn by the very version of the game the match was played on.`, on < 0 ? null : p.starts[on]);
}
function failed(why) { if (queue.length > 1 || bare) { real.setTimeout(next, 3000); player = null; return; } play(false); card(`This cannot be shown now: ${why}.`, null); }
function card(text, skip = null) { $('#rp-card').hidden = !text; $('#rp-card p').textContent = text; $('#rp-card [data-skip]').hidden = skip === null; $('#rp-card [data-skip]').onclick = () => seek(skip).then(() => play(player.state === 'ready')); }
function close() { opening++; play(false); player = null; card(''); body.remove('rp-on', 'rp-idle'); $('#rp-bar').hidden = true; $('#rp-list').hidden = false; history.replaceState(null, '', location.pathname); list().catch(() => {}); }
$('#rp-card [data-list]').onclick = close;

// ---------- controls ----------
function pickWho() {
  const all = Object.entries(player.rec.who).sort(([, a], [, b]) => a.bot - b.bot || a.name.localeCompare(b.name)); cams.chosen = +(all[0]?.[0] ?? 0);
  $('[data-pick=who]').replaceChildren(...all.map(([id, p]) => { const o = el('option', p.name + (p.bot ? ' (bot)' : '')); o.value = id; return o; }));
}
function shoot(mode) { if (mode === 'free') cams.takeOver(); if (mode === 'follow' && cams.at) cams.chosen = cams.at; cams.mode = mode; cams.cut(); dirty = 4; show(); }
function show() {
  const p = player, over = p?.state === 'ended', label = over ? 'Play again' : playing ? 'Pause' : 'Play', button = $('[data-do=play]'), icon = over ? 'again' : playing ? 'pause' : 'play';
  if (button.dataset.icon !== icon) { button.dataset.icon = icon; button.innerHTML = ICONS[icon]; button.setAttribute('aria-label', label); }
  if (!p) return;
  $('#rp-time').textContent = `${mmss(p.pos)} / ${mmss(p.length)}`; if (!sliding) $('#rp-seek input').value = p.pos; $('#rp-seek input').setAttribute('aria-valuetext', mmss(p.pos));
  for (const b of document.querySelectorAll('#rp [data-cam]')) b.setAttribute('aria-pressed', b.dataset.cam === cams.mode);
  const who = $('[data-pick=who]'), at = cams.mode === 'follow' ? cams.chosen : cams.at; who.hidden = cams.mode === 'free'; if (at && +who.value !== at && document.activeElement !== who) who.value = at;
  const w = at && p.where(at, clock.wall - 80); $('#rp-name').textContent = cams.mode === 'free' || !w ? '' : w.dead ? 'dead' : w.away ? 'not in the arena' : `${w.hp} health, ${w.frags} frags`;
  const help = cams.mode === 'free' ? (touch ? 'Drag to look. Two fingers: slide to move, pinch to go forward or back.' : 'Drag to look. W A S D to fly, Space and C for up and down, Shift for faster.') : ''; $('#rp-help').textContent = help; $('#rp-help').hidden = !help;
  body.toggle('rp-free', cams.mode === 'free');
}
const DO = {
  list: close, play: async () => { if (player?.state === 'ended') { await seek(0); play(true); } else if (player) play(!playing); },
  scores: (b) => b.setAttribute('aria-pressed', body.toggle('rp-scores')),
  sound: (b) => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', on); b.innerHTML = ICONS[on ? 'sound' : 'silent']; sound.on(on); },
  wide: () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.())?.catch?.(() => {}),
};
for (const b of document.querySelectorAll('#rp [data-do]')) { b.innerHTML = ICONS[b.dataset.do] ?? b.innerHTML; b.onclick = () => DO[b.dataset.do](b); }
if (!document.documentElement.requestFullscreen) $('[data-do=wide]').hidden = true; // an iPhone
for (const b of document.querySelectorAll('#rp [data-cam]')) b.onclick = () => player && shoot(b.dataset.cam);
$('[data-pick=speed]').onchange = (e) => { speed = +e.target.value; e.target.blur(); };
$('[data-pick=who]').onchange = (e) => { cams.chosen = +e.target.value; cams.mode = 'follow'; cams.cut(); dirty = 4; e.target.blur(); show(); };
let sliding = false, settle = 0;
$('#rp-seek input').oninput = (e) => { sliding = true; $('#rp-time').textContent = `${mmss(+e.target.value)} / ${mmss(player.length)}`; real.clearTimeout(settle); settle = real.setTimeout(() => { const to = +e.target.value; seek(to).then(() => { sliding = false; show(); }); }, 120); };

let seen = real.now(), touch = false; const held = new Set(), fingers = new Map();
function woke() { seen = real.now(); body.remove('rp-idle'); }
// a sheet over the picture takes the mouse and the fingers, so that the game below gets none of it
const sheet = document.createElement('div'); sheet.id = 'rp-view'; document.getElementById('rp').before(sheet);
for (const t of ['pointermove', 'pointerdown', 'keydown', 'wheel']) addEventListener(t, woke, { capture: true, passive: true });
sheet.onpointerdown = (e) => { touch = e.pointerType === 'touch'; fingers.set(e.pointerId, [e.clientX, e.clientY]); try { sheet.setPointerCapture(e.pointerId); } catch { /* it has gone already */ } };
sheet.onpointermove = (e) => {
  const was = fingers.get(e.pointerId); if (!was || cams?.mode !== 'free') return;
  const now = [e.clientX, e.clientY], dx = now[0] - was[0], dy = now[1] - was[1], other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]; fingers.set(e.pointerId, now); dirty = 2;
  if (!other) return cams.look(-dx * 0.004, -dy * 0.004);
  const far = (p) => Math.hypot(p[0] - other[0], p[1] - other[1]); cams.move((far(now) - far(was)) * 0.08, -dx * 0.03, dy * 0.03);
};
sheet.onpointerup = sheet.onpointercancel = (e) => { fingers.delete(e.pointerId); };
sheet.onwheel = (e) => { if (cams?.mode === 'free') { cams.move(-Math.sign(e.deltaY) * 2, 0, 0); dirty = 2; } };
const FLY = { KeyW: [1, 0, 0], ArrowUp: [1, 0, 0], KeyS: [-1, 0, 0], ArrowDown: [-1, 0, 0], KeyD: [0, 1, 0], ArrowRight: [0, 1, 0], KeyA: [0, -1, 0], ArrowLeft: [0, -1, 0], Space: [0, 0, 1], KeyC: [0, 0, -1] };
for (const t of ['keydown', 'keyup']) addEventListener(t, (e) => { // the game's own keys do nothing here
  if (!player || e.ctrlKey || e.metaKey || e.altKey) return;
  const field = e.target.closest?.('#rp button, #rp select, #rp input'); e.stopImmediatePropagation();
  if (t === 'keyup') { held.delete(e.code); return; }
  if (field && ['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab', 'Home', 'End'].includes(e.code)) return;
  if (cams.mode === 'free' && (FLY[e.code] || e.key === 'Shift')) { held.add(e.code); e.preventDefault(); return; }
  if (e.repeat && !e.code.startsWith('Arrow')) return;
  if (e.code === 'Space' || e.code === 'KeyK') { e.preventDefault(); DO.play(); }
  if (e.code === 'ArrowLeft' || e.code === 'ArrowRight') { e.preventDefault(); seek(player.pos + (e.code === 'ArrowLeft' ? -5000 : 5000)); }
}, { capture: true });
addEventListener('blur', () => held.clear());

// ---------- pictures ----------
function go(ms) { // the match goes on by this much, and a picture is drawn
  const p = player, far = p.advance(ms), to = clock.wall;
  clock.step(far); clock.wall = to; stage.draw();
  return far;
}
let last = real.now(), shown = 0;
function frame() {
  requestAnimationFrame(frame);
  const now = real.now(), dt = Math.min(100, now - last); last = now;
  if (manual || !player) return;
  if (held.size) { const d = [0, 0, 0]; for (const k of held) FLY[k]?.forEach((x, i) => { d[i] += x; }); const v = (held.has('ShiftLeft') || held.has('ShiftRight') ? 40 : 14) * dt / 1000; cams.move(...d.map((x) => x * v)); dirty = 2; }
  if (playing) {
    const far = go(dt * speed), { state } = player; waiting = far || state !== 'waiting' ? 0 : waiting + dt;
    if (state === 'refused' || state === 'failed') stuck(); else if (state === 'ended') next();
  } else if (player.on >= 0 && (dirty > 0 || now - shown > 250)) { dirty--; shown = now; clock.step(dirty > 0 ? 2 : 0); stage.draw(); } // standing still; now and then once more, for a model that has just arrived
  if (stage.broken && $('#rp-card').hidden) { failed('the game stopped drawing'); }
  if (now - moved > 100) { moved = now; if (player) show(); }
  $('#rp-wait').hidden = !(player?.state === 'waiting' && (!playing || waiting > 400));
  body.toggle('rp-idle', bare || (playing && now - seen > 3500 && !document.activeElement?.closest?.('#rp-bar')));
}
requestAnimationFrame(frame);

// For a program that makes a video: each call gives the next picture, however long it takes to draw.
globalThis.replay = {
  async step(ms) {
    manual = true;
    for (let tries = 0; tries < 600; tries++) {
      if (player?.on >= 0 && !(stage.loading && tries < 400) && go(ms) > 0) { stage.finish(); return { id: player.rec.id, pos: player.pos, length: player.length, time: clock.wall, following: cams.at }; }
      if (player && ['refused', 'failed'].includes(player.state)) stuck(); else if (player?.state === 'ended') { if (queue.length < 2 && !bare) return null; await next(); }
      await new Promise((r) => real.setTimeout(r, 50));
    }
    return null;
  },
  get state() { return { playing, state: player?.state ?? 'list', id: player?.rec.id, pos: player?.pos, length: player?.length, camera: cams?.mode, following: cams?.at, why: player?.why, turn }; },
  open, seek, play, get canvas() { return stage.canvas; },
};

if (bare) body.add('rp-bare');
list().then(() => { const one = asked.get('play'); if (one === 'all') { if (rows.length) open(inOrder()); else if (bare) next(); } else if (one) open([one]); }, () => {});
