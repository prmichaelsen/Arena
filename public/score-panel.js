// @scry.entry
// id: code.arena-score-panel~751085b9
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arenacraft", "arenacraft", "topic:hud", "hud", "topic:scoreboard", "scoreboard", "latency"]
// summary: >
//   Opens and closes ArenaCraft's scoreboard (#board) and fills it. game.js calls panel.frame() in every picture, right after it has read the controller, so
//   the board is there in the first picture after TAB or the controller's SCORES is pressed, and gone in the first one after it is let go. While it is open
//   its numbers are written again every 100 ms. It also opens by itself when you die and closes when you are back: fell() says from the server's messages
//   whether you lie there. The large text ("Fragged by ...") then stands above the board instead of behind it, which is lift().
//   The points of King of the Hill have one decimal, also at the end of the match.
//   Also: score-panel.js, scorePanel(), plainBoard(), points column, 7.6, fell(), lift, TAB, score button, scoreboard opens late, hud tick, EVERY, board on death, respawn wait.
// rationale: >
//   Until 2027-01-02 the 100 ms timer of the other texts opened it, so it came up to 100 ms after the press, and the originator noticed.
// applies: >
//   changing when ArenaCraft's scoreboard shows, changing what is on the screen while somebody waits to come back, adding a score button for phones,
//   changing the columns of the plain scoreboard
// seeded_questions:
//   - "Why did ArenaCraft's scoreboard open late?"
//   - "Where does TAB open the scoreboard?"
//   - "What opens the scoreboard when a player dies?"
//   - "arena scoreboard latency frame not timer"
// @scry.entry.end

export const EVERY = 100; // ms between two fillings while it is open

const FADE = 300; // ms: the large text fades that long, and stays where it is meanwhile

// Whether I lie dead and wait to come back, after message `m` from the server; `down`: whether I did before it. Somebody who has only just come in has not died.
export const fell = (down, m, me) => (m.t === 'kill' ? down || m.who === me : m.t === 'resume' ? !!m.dead : m.t === 'spawn' || (m.t === 'hi' && !m.resumed) ? false : !!down);

// open(): whether it should be there now. corner(): how far down it stands in the left corner, as a CSS length, for whoever looks on; '' in the middle. fill(): what is in it.
// down(): whether it is there because I died. lift(top): the large text goes above `top`, the board's upper edge in px, or null: back to its own place.
export function scorePanel(node, { open, corner, fill, down = () => false, lift = () => {} }) {
  let shown, filled = 0, lifted = 0; // shown starts undefined: an earlier version of the page may have left the board open
  return { frame(now) {
    const on = !!open(), aside = on ? corner() : '', up = on && !aside && down();
    if (on !== shown) { shown = on; filled = -Infinity; node.style.display = on ? 'block' : 'none'; }
    if (up) lifted = now; else if (lifted && now - lifted > FADE) { lifted = 0; lift(null); }
    if (!on || now - filled < EVERY) return;
    filled = now;
    Object.assign(node.style, aside ? { left: 'min(24px, 2vw)', top: aside, transform: 'none', minWidth: '320px' } : { left: '50%', top: '50%', transform: 'translate(-50%,-50%)', minWidth: '420px' });
    node.replaceChildren(fill());
    if (up) lift(node.getBoundingClientRect().top);
  } };
}

// Everybody for themselves. `rows`: ranked, as { name, frags, deaths, colour, points }; points only in a mode that has them, as they are to be written: pointsText() in modes.js.
export function plainBoard(doc, rows, points) {
  const table = doc.createElement('table');
  const row = (cells, tag, colour) => { const r = table.insertRow(); for (const c of cells) { const d = doc.createElement(tag); d.textContent = c; if (colour) d.style.color = colour; r.append(d); } };
  row(['Fighter', ...(points ? ['Points'] : []), 'Frags', 'Deaths'], 'th');
  for (const w of rows) row([w.name, ...(points ? [w.points] : []), w.frags, w.deaths], 'td', w.colour);
  return table;
}
