// @scry.entry
// id: code.arena-score-panel~751085b9
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arenacraft", "arenacraft", "topic:hud", "hud", "topic:scoreboard", "scoreboard", "latency"]
// summary: >
//   Opens and closes ArenaCraft's scoreboard (#board) and fills it. game.js calls panel.frame() in every picture, right after it has read the controller, so
//   the board is there in the first picture after TAB or the controller's SCORES is pressed, and gone in the first one after it is let go. While it is open
//   its numbers are written again every 100 ms. Also: score-panel.js, scorePanel(), plainBoard(), TAB, score button, scoreboard opens late, hud tick, EVERY.
// rationale: >
//   Until 2027-01-02 the 100 ms timer of the other texts opened it, so it came up to 100 ms after the press, and the originator noticed.
// applies: >
//   changing when ArenaCraft's scoreboard shows, showing it at another time such as while somebody waits to come back, adding a score button for phones,
//   changing the columns of the plain scoreboard
// seeded_questions:
//   - "Why did ArenaCraft's scoreboard open late?"
//   - "Where does TAB open the scoreboard?"
//   - "arena scoreboard latency frame not timer"
// @scry.entry.end

export const EVERY = 100; // ms between two fillings while it is open

// open(): whether it should be there now. corner(): whether it stands in the corner, for whoever only watches. fill(): what is in it.
export function scorePanel(node, { open, corner, fill }) {
  let shown, filled = 0; // shown starts undefined: an earlier version of the page may have left the board open
  return { frame(now) {
    const on = !!open();
    if (on !== shown) { shown = on; filled = -Infinity; node.style.display = on ? 'block' : 'none'; }
    if (!on || now - filled < EVERY) return;
    filled = now;
    Object.assign(node.style, corner() ? { left: '24px', top: '24px', transform: 'none', minWidth: '320px' } : { left: '50%', top: '50%', transform: 'translate(-50%,-50%)', minWidth: '420px' });
    node.replaceChildren(fill());
  } };
}

// Everybody for themselves. `rows`: ranked, as { name, frags, deaths, colour, points }; points only in a mode that has them.
export function plainBoard(doc, rows, points) {
  const table = doc.createElement('table');
  const row = (cells, tag, colour) => { const r = table.insertRow(); for (const c of cells) { const d = doc.createElement(tag); d.textContent = c; if (colour) d.style.color = colour; r.append(d); } };
  row(['Fighter', ...(points ? ['Points'] : []), 'Frags', 'Deaths'], 'th');
  for (const w of rows) row([w.name, ...(points ? [w.points] : []), w.frags, w.deaths], 'td', w.colour);
  return table;
}
