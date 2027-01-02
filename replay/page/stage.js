// Runs the game a match was played on, as its big screen view, and gives it what player.js says. Like main.js in the game's
// own page it starts another version when the match comes to one, on the same canvas.
import { DefaultLoadingManager as loads } from 'three';
import { clock } from './clock.js';

let loading = false; loads.onStart = () => { loading = true; }; loads.onLoad = () => { loading = false; }; // models and pictures on their way

// One audio output for all versions, with a volume and a pause of its own. The game makes its own when a page is first clicked.
let heard = null, loud = true, still = true;
const Audio = globalThis.AudioContext;
if (Audio) {
  class Heard extends Audio { constructor() { super(); this.out = this.createGain(); this.out.connect(super.destination); } get destination() { return this.out ?? super.destination; } }
  globalThis.AudioContext = function () { if (!heard) { heard = new Heard(); tune(); } return heard; };
}
function tune() { if (!heard) return; heard.out.gain.value = loud ? 1 : 0; if (still) heard.suspend(); else heard.resume(); }
export const sound = { on(x) { loud = x; tune(); }, pause(x) { if (still !== x) { still = x; tune(); } } };

export function stages(view) {
  const ui = document.getElementById('ui'), style = document.getElementById('rp-game'), got = new Map();
  const keep = { watching: true, room: null, data: null, renderer: null, level: null, tell() {}, connect() {}, connected: () => true, view };
  let game = null, on = null, map = null, faults = 0;
  function restart(commit) {
    const { mod, html, css } = got.get(commit).done;
    if (game) { try { keep.data = game.leave(); } catch { keep.data = null; } try { game.dispose(); } catch (e) { console.error(e); } }
    game = null; clock.clear(); ui.innerHTML = html; style.textContent = css; faults = 0;
    keep.plain = false; keep.tell = () => {};
    try { game = mod.start(keep); } catch (e) { console.error('not started', e); keep.off?.abort(); clock.clear(); ui.innerHTML = html; keep.plain = true; game = mod.start(keep); } // as in the game: once more without its effects
    dispatchEvent(new Event('pointerdown')); // its sound starts at the first click, which has been given
  }
  const stage = {
    world: () => got.get(on).done,
    // the files of a version, ahead of time
    fetch(commit) {
      if (!got.has(commit)) {
        const at = `/replay/build/${commit}/`, slot = { done: null };
        slot.promise = Promise.all([import(`${at}game.js`), import(`${at}shared.js`), import(`${at}third.js`), fetch(`${at}index.html`).then((r) => { if (!r.ok) throw new Error(`the page of this version: ${r.status}`); return r.text(); })]).then(([mod, S, third, text]) => {
          const doc = new DOMParser().parseFromString(text, 'text/html');
          slot.done = { mod, S, stand: third.stand, html: doc.getElementById('ui').innerHTML, css: doc.querySelector('style').textContent };
        });
        slot.promise.catch(() => got.delete(commit)); got.set(commit, slot);
      }
      return got.get(commit).promise;
    },
    enter(commit, hash, text) {
      if (commit !== on || !game) { keep.level = JSON.parse(text); on = commit; restart(commit); } else if (hash !== map) { const level = JSON.parse(text); keep.level = level; stage.send({ t: 'level', level }); }
      map = hash;
    },
    send(m) { if (m.t === 'hi') { document.getElementById('feed')?.replaceChildren(); keep.level = m.level; } try { game.message(m); } catch (e) { console.error(m.t, e); } },
    at(t) { clock.wall = t; },
    draw() { if (!game) return; try { game.frame(clock.run); faults = 0; } catch (e) { if (!faults++) console.error(e); } },
    get loading() { return loading; },
    finish() { const gl = keep.renderer.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4)); }, // comes back when the picture is there
    get broken() { return faults > 60; },
    get canvas() { return keep.renderer?.domElement; },
  };
  return stage;
}
