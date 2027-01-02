// @scry.entry
// id: code.arena-safe-start~fda1ec5a
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:safe-start", "safe-start", "topic:webgl", "webgl", "topic:error-handling", "error-handling"]
// summary: >
//   What ArenaCraft's page does when the game cannot start: it tries once more without effects and saved settings, and when the browser gives no 3D drawing it shows the level cards with
//   a plain message and the browser's reason, and tries again every three seconds. main.js uses it. Also: safe-start.js, opener, tell, cards, only the menu, black background, no level
//   cards, no scene, blank menu, Error creating WebGL context, webglcontextcreationerror, blocked WebGL, graphics acceleration, GPU reset, address ends in a question mark.
// rationale: >
//   On 2027-01-02 the page stood there with its menu, no cards and no scene, and said nothing about why.
// applies: >
//   changing how ArenaCraft starts, seeing only the menu, adding something that can fail while the page starts, reading a player's screenshot with a fault message
// seeded_questions:
//   - "Why does ArenaCraft show only the menu, with no levels and no scene?"
//   - "What happens when a browser has no WebGL?"
//   - "What is keep.plain?"
//   - "arena start-up fails blank menu"
// @scry.entry.end
// Starting the game so that it never ends in a menu that does nothing. No three.js in here: this has to work when that does not.
export const why = (e) => String(e?.message ?? e).replace(/^(THREE\.\w+: )+/, '').slice(0, 240);
export const SAYS = {
  loading: 'Loading the game...',
  no3d: (reason) => `Your browser is not giving this page 3D drawing (WebGL), so the game cannot start yet. This page tries again every few seconds. If that does not help, close other tabs with games in them, then quit the browser and open it again. In Chrome, "Use graphics acceleration when available" has to be on, under Settings, System.${reason ? ` The browser says: ${reason}` : ''}`,
  plain: (e) => `Something failed while the game started, so it runs without its graphics effects and without your saved settings. Reload the page to try with them. What failed: ${why(e)}`,
  broken: (e) => `The game could not start, also not without its graphics effects. Reload the page to try again. What failed: ${why(e)}`,
  files: (e, lost = []) => `The game's files did not arrive. This page tries again in a few seconds. ${lost.length ? `Missing: ${lost.slice(0, 5).join(', ')}${lost.length > 5 ? ` and ${lost.length - 5} more` : ''}. If this stays, an ad blocker or another browser extension may be refusing them.` : `What failed: ${why(e)}`}`,
  lost: 'The browser has stopped the 3D picture, which happens when the graphics card restarts. If it does not come back, reload the page.',
};

// A message at the top of the menu; '' takes it away.
export function tell(text, doc = document) {
  let p = doc.getElementById('fault');
  if (!text) { p?.remove(); return; }
  if (!p) { p = doc.createElement('p'); p.id = 'fault'; p.setAttribute('role', 'status'); doc.querySelector('#menu h1').after(p); }
  if (p.textContent !== text) p.textContent = text;
}
// A test level's card says so (trial-levels.js): what goes behind its name, nothing for the others.
export function testMark(m, doc = document) {
  if (!m.trial) return [];
  const e = doc.createElement('b'); e.className = 'test'; e.textContent = 'TEST'; return [' ', e];
}
// The level cards while there is no game to draw them. They cannot be pressed yet.
export function cards(level, doc = document) {
  const box = doc.getElementById('levels'); if (!box || box.children.length) return;
  box.replaceChildren(...(level?.menu || []).map((m) => {
    const b = doc.createElement('button'), about = doc.createElement('small'); b.type = 'button'; b.disabled = true; about.textContent = m.about;
    if (m.card) { const i = doc.createElement('img'); i.alt = ''; i.src = `/assets/${m.card}`; b.append(i); }
    b.append(m.name, ...testMark(m, doc), about); return b;
  }));
}

// open(mod) starts the game with what `keep` holds and resolves to it, or to null when it cannot be started at all.
// A start that fails is tried once more with keep.plain: no effects, no saved settings. Without 3D it waits until there is some.
// fresh(): puts the page back as it was before a start that failed half way.
export function opener(keep, { fresh, tell, cards, wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
  return async function open(mod) {
    for (;;) {
      let first = null;
      for (const plain of keep.plain ? [true] : [false, true]) {
        keep.plain = plain;
        try { const game = mod.start(keep); tell(plain ? SAYS.plain(first ?? keep.fault) : ''); return game; } catch (e) {
          console.error(plain ? 'not started without effects either' : 'not started', e); first ??= e;
          if (!keep.renderer) break; // it did not get past the first step: there is no 3D
          keep.off?.abort(); fresh();
        }
      }
      cards(keep.level);
      if (keep.renderer) { tell(SAYS.broken(first)); return null; }
      keep.plain = false; tell(SAYS.no3d(keep.why3d || why(first))); await wait(3000);
    }
  };
}
