// @scry.entry
// id: code.arena-last-ten~f5a2ad5a
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:match-clock", "match-clock", "topic:match-modes", "match-modes"]
// summary: >
//   The last ten seconds of every clock in ArenaCraft's score lines: on each second from 10 to 0 the number lands big and red, snaps back and fades to white.
//   Says which clock of which mode counts, and which do not. Nothing is spoken here. Also: last-ten.js, match timer, round clock, countdown, slam, pulse red white, hurry, goalClock, 0:10, fuse of the bomb.
// applies: >
//   changing how a match or a round ends on the screen, adding a match mode with a clock, changing the lines at the top of the screen
// seeded_questions:
//   - "What makes the match timer pulse red and white?"
//   - "Which ArenaCraft modes have a clock that pulses in the last ten seconds?"
//   - "match timer last ten seconds slam"
// @scry.entry.end
export const FROM = 10, HOLD = 700, OUT = 250; // the first number that lands; ms that 0:00 stays where the line would change at once; ms: a clock that is gone this near its end, or later, has run out

// The clock in the line under the score: the round's where a mode is played in rounds, else the match's. null: that line has none.
// The hill's "it moves in 0:05" is neither. Its match has its clock in the line above, as Relic, Titan and Outbreak have.
export const goalClock = (mode, gm) => (['flag', 'territories'].includes(mode) ? gm.left : ['outbreak', 'bomb', 'advance'].includes(mode) && gm.round && !gm.planted ? gm.round : null);

// One line with a clock at its end. Gives what to write and the number that counts, or null when it is drawn as always.
export function counter() {
  let n = null, end = Infinity, line = '', until = 0;
  return (text, ms, ended, now) => { // ms: what its clock shows, or null; ended: the match is over, and a clock that still runs means nothing
    if (ms === null) {
      if (n !== null && until === 0 && now > end - OUT) until = now + HOLD;
      if (now < until) return { text: line, n: 0 };
      n = null; end = Infinity; until = 0; return { text, n };
    }
    const s = Math.max(0, Math.ceil(ms / 1000)), was = n; until = 0;
    n = s > FROM || (ended && (s > 0 || was === null)) || (s === 0 && was === null) ? null : s;
    end = now + ms; line = text.replace(/\d+:\d\d$/, '0:00'); return { text, n };
  };
}

// The transform leaves the rest of the line where it is. The number grows to the right, away from the words before it; a phone held upright has the edge of the screen there. Once a second is well below the three flashes a second that can be a danger to some people.
const CSS = `.lastten { display: inline-block; font-weight: 800; color: #fff; transform: scale(1.25); transform-origin: 25% 50%; animation: lastten .95s linear } .touch .lastten { transform-origin: 80% 50% } .lastten.zero { color: #ff3030; animation-name: lastzero }
.fuse.soon { overflow: visible } .fuse.soon text.lastten { --slam: 1.9; fill: currentColor; transform-box: fill-box; transform-origin: center; transform: none }
@keyframes lastten { 0% { color: #ff3030; transform: scale(var(--slam, 2.6)) } 14% { transform: scale(.95) } 24% { transform: scale(1.35) } 34% { transform: scale(1.25) } 45% { color: #ff3030 } 75%, 100% { color: #fff } }
@keyframes lastzero { 0% { transform: scale(var(--slam, 2.6)) } 14% { transform: scale(.95) } 24% { transform: scale(1.35) } 34% { transform: scale(1.25) } }
@media (prefers-reduced-motion: reduce) { .lastten { animation-name: lastcalm } .lastten.zero { animation: none } @keyframes lastcalm { 0%, 45% { color: #ff3030 } 75%, 100% { color: #fff } } }`;
function style(doc) { let s = doc.getElementById('lastten'); if (!s) { s = doc.createElement('style'); s.id = 'lastten'; doc.head.append(s); } if (s.textContent !== CSS) s.textContent = CSS; }
export function land(el, n) { style(el.ownerDocument); el.setAttribute('class', n ? 'lastten' : 'lastten zero'); return el; } // on a new element: that is what starts it again

// Writes the line into `node` and says what it wrote.
export function lastTen(node) {
  const count = counter(), doc = node.ownerDocument; let front = null, clock = null, shown = null;
  return (text, ms = null, ended = false, now = performance.now()) => {
    const r = count(text, ms, ended, now);
    if (r.n === null) { if (clock || node.textContent !== r.text) { node.textContent = r.text; delete node.dataset.said; } clock = null; return r.text; }
    const at = r.text.search(/\d+:\d\d$/), before = r.text.slice(0, at);
    if (!clock || clock.parentNode !== node) { front = doc.createTextNode(''); clock = null; node.replaceChildren(front); delete node.dataset.said; }
    if (front.data !== before) front.data = before; // the rest of the line may change within a second, and the number does not land again for that
    if (!clock || shown !== r.n) { const next = land(doc.createElement('span'), r.n); next.textContent = r.text.slice(at); if (clock) clock.replaceWith(next); else node.append(next); clock = next; shown = r.n; }
    return r.text;
  };
}
