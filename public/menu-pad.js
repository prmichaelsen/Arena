// @scry.entry
// id: code.arena-menu-pad~15a51f1b
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:controller", "controller", "gamepad", "topic:menu", "menu"]
// summary: >
//   Moves through ArenaCraft's menu with a game controller: which controls the outline can stop at, which one a push of the left stick or
//   the D-pad goes to, what the select button does there, and how a push changes a slider or a list. Also: menu-pad.js, menuPad, spots,
//   steer, outline, picked, select button, Cross, Circle, menu navigation.
// rationale: >
//   Whoever plays with a controller has no mouse in hand, so a control that this leaves out cannot be used at all.
// applies: >
//   adding a button or a setting to ArenaCraft's menu, changing where the stick goes in the menu, a control that a controller cannot reach
// seeded_questions:
//   - "How does a controller move through ArenaCraft's menu?"
//   - "Why can a controller not reach a button in the menu?"
//   - "arena menu gamepad outline spots steer"
// @scry.entry.end

// The nearest of `all` from `e` that way, where being out of line counts double. Up and down from one setting to another, each is as
// wide as its row: a tick box at the end of a row is out of line with the sliders above and below it, and was passed over.
export function nearest(e, way, all) {
  const tall = way === 'up' || way === 'down', sign = way === 'down' || way === 'right' ? 1 : -1, row = (x) => tall && x.closest('section label');
  let best = null, least = Infinity;
  for (const x of all) {
    if (x === e) continue;
    const both = row(e) && row(x), r = (both || x).getBoundingClientRect(), a = (both ? row(e) : e).getBoundingClientRect(), [lo, hi, from, to] = tall ? [r.top, r.bottom, a.top, a.bottom] : [r.left, r.right, a.left, a.right];
    const gap = sign > 0 ? lo - to : from - hi; if (gap < -4) continue;
    const off = tall ? Math.max(0, r.left - a.right, a.left - r.right) : Math.max(0, r.top - a.bottom, a.top - r.bottom);
    const far = gap + off * 2 + (tall ? Math.abs(r.left - a.left) : Math.abs(r.top - a.top)) / 100;
    if (far < least) { least = far; best = x; }
  }
  return best;
}

// hand: the controller (pad.js). choice: the menu of a box in the level (chooser.js), open while picking() says so. poll: the vote (vote.js).
// locked() says whether somebody is playing, and play() is what Fight and Resume do from a controller.
export function menuPad($, { hand, choice, poll, picking, locked, play }) {
  // In the menu the left stick or the D-pad moves an outline, Cross presses what it is on, and Circle goes back to
  // Fight. Left and right change a slider or a list: one push is one step, holding it goes faster. The name, the room code and a private room's
  // link are left out, as typing and selecting need a keyboard or a mouse.
  let spot = null, held1 = '', again = 0, outlined = false; // the outlined control, the way being pushed, when it repeats
  const inside = (id) => [...$(id).querySelectorAll('button, a, select, input, summary')].filter((e) => !e.matches('#name, .join *, #room-link') && !e.disabled && e.getClientRects().length);
  const inBar = (e) => $('private').contains(e); // the bar of a private room, which stands above the rest of the menu: up from Fight leads into it, and down from it back to Fight
  function here() {
    if (spot && !spot.isConnected) spot = spot.dataset.level ? $('levels').querySelector(`[data-level="${spot.dataset.level}"]`) : null; // the cards were redrawn
    if (!spot || !spot.getClientRects().length) spot = picking() ? choice.here() : $('go');
    return spot;
  }
  function outline(on) {
    outlined = on; const e = on ? here() : null;
    for (const x of document.querySelectorAll('.picked')) if (x !== e) x.classList.remove('picked');
    e?.classList.add('picked');
  }
  const tells = (e, ...kinds) => { for (const k of kinds) e.dispatchEvent(new Event(k, { bubbles: true })); };
  function choose() {
    const e = here(); outline(true);
    if (e.id === 'go') play();
    else if (e.tagName === 'SELECT') { e.selectedIndex = (e.selectedIndex + 1) % e.options.length; tells(e, 'change'); }
    else if (e.type !== 'range') e.click();
  }
  function steer(way, fresh) {
    const e = here(), side = way === 'left' ? -1 : way === 'right' ? 1 : 0;
    if (!outlined) { outline(true); return; } // the first push only shows where you are
    if (side && e.tagName === 'SELECT') { const i = e.selectedIndex + side; if (e.options[i]) { e.selectedIndex = i; tells(e, 'change'); } return; }
    if (side && e.type === 'range') { const v = e.value, n = fresh ? 1 : Math.max(1, Math.round((e.max - e.min) / e.step / 20)); if (side > 0) e.stepUp(n); else e.stepDown(n); if (e.value !== v) tells(e, 'input', 'change'); return; }
    let to = nearest(e, way, inside(picking() ? 'chooser' : inBar(e) ? 'private' : 'frame'));
    if (!to && !picking() && way === (inBar(e) ? 'down' : 'up')) to = (e === $('go') && nearest(e, way, inside('private'))) || $('go'); // above the top setting is the way out
    if (to) { spot = to; outline(true); to.scrollIntoView({ block: 'nearest' }); }
  }
  function frame(now) {
    const way = Math.max(Math.abs(hand.f), Math.abs(hand.s)) < 0.5 ? '' : Math.abs(hand.f) >= Math.abs(hand.s) ? (hand.f > 0 ? 'up' : 'down') : hand.s > 0 ? 'right' : 'left';
    const fresh = way !== held1; held1 = way;
    if (poll.open && way && (fresh || now > again)) { again = now + (fresh ? 400 : 200); poll.steer(way); }
    if (locked()) { outline(false); return; } // a stick still pushed when the menu opens is not a move
    if (way && (fresh || now > again)) { again = now + (fresh ? 400 : 130); steer(way, fresh); }
    if (outlined) outline(true);
  }
  return {
    frame, choose,
    at(e) { spot = e; }, // the outline goes there; null is the top button
    clear() { spot = null; outline(false); },
  };
}
