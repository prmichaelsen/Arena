// @scry.entry
// id: code.arena-vote-screen~964901ed
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:match-vote", "match-vote", "topic:controller", "controller", "topic:touch", "touch"]
// summary: >
//   The screen on which people pick the next ArenaCraft match: eight cards with a mode, a level and its votes, picked with the number
//   keys, the mouse, a controller or a finger. Also: ballot, map vote screen, vote cards, drawn mouse pointer, tally, big screen view,
//   last countdown, flashing header, last chance to change your vote.
// applies: >
//   changing how the vote after a match looks, adding a way to vote
// seeded_questions:
//   - "How do you click a card while the browser holds the mouse?"
//   - "Which buttons vote for the next match in ArenaCraft?"
//   - "arena vote screen phone controller"
// @scry.entry.end
// The page's side of the vote between matches (next-vote.js). What is offered and who picked what comes with every snapshot, as `vt`, so
// this keeps nothing that matters. While you play the browser holds the mouse, so the pointer here is a drawn one that game.js moves.
import { MODES } from './modes.js';
import { KITS } from './kits.js';

const CSS = `
#vote { position: fixed; inset: 0; display: grid; place-items: center; pointer-events: none; background: #05060d99; padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)) }
#vote[hidden] { display: none }
#vote > div { display: grid; gap: 12px; width: min(1180px, 100%); max-height: 100%; padding: 18px; background: #0a0d1ff2; border: 1px solid #00e5ff }
#vote header { display: flex; align-items: baseline; gap: 6px 18px; flex-wrap: wrap } #vote h2 { margin: 0; font-size: 26px; color: #00e5ff } #vote header span { font-size: 18px } #vote header b { margin-left: auto; font-size: 26px; font-variant-numeric: tabular-nums }
/* the last countdown: dark on yellow and yellow on dark by turns, once a second, so that it can be read all the time */
#vote.last header { margin: -6px -8px; padding: 6px 8px; color: #05060d; background: #ffc21f; animation: votelast 1s step-end infinite } #vote.last header { flex-wrap: nowrap } #vote.last h2 { color: inherit; min-width: 0 } #vote.last header span { display: none } #vote.last [data-time] i { background: #ffc21f }
@keyframes votelast { 50% { color: #ffc21f; background: #05060d } } @media (prefers-reduced-motion: reduce) { #vote.last header { animation: none } }
#vote [data-time] { height: 4px; background: #fff2 } #vote [data-time] i { display: block; height: 100%; background: #00e5ff }
#vote [data-cards] { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: 1fr; gap: 12px }
#vote button { position: relative; display: flex; flex-direction: column; justify-content: end; min-width: 0; min-height: 150px; padding: 10px 12px; overflow: hidden; text-align: left; font: inherit; font-size: 16px; line-height: 1.25; color: #fff; background: #05060d; border: 1px solid #fff5; touch-action: manipulation }
#vote canvas { position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; opacity: .75 }
#vote button::before { content: ''; position: absolute; inset: 0; z-index: 1; background: linear-gradient(#05060d66 0%, #05060d33 30%, #05060df0 75%) }
#vote button > :not(canvas) { position: relative; z-index: 2; text-shadow: 0 1px 4px #000 } #vote button b { font-size: 19px } #vote button em { font-style: normal; color: #7cff4f } #vote button em.kit { color: #00e5ff }
#vote button kbd { position: absolute; left: 0; top: 0; min-width: 28px; padding: 2px 8px; font: inherit; text-align: center; background: #05060dd0 }
#vote button strong { position: absolute; right: 0; top: 0; min-width: 40px; padding: 2px 10px; font-size: 26px; text-align: center; background: #05060dd0; font-variant-numeric: tabular-nums } #vote strong:empty { display: none } #vote strong svg { width: 20px; height: 20px; margin-right: 6px; vertical-align: -1px; display: none }
#vote .ahead { border-color: #ffc21f } #vote .ahead strong { color: #ffc21f } #vote .mine { border-color: #7cff4f; box-shadow: 0 0 0 2px #7cff4f } #vote .mine strong { color: #7cff4f } #vote .mine strong svg { display: inline }
#vote .on { outline: 4px solid #ff2bd6; outline-offset: 2px }
#vote footer { min-height: 63px; font-size: 16px } #vote footer p { margin: 0; font-weight: 400; opacity: .9 }
#vote > svg { position: absolute; left: 0; top: 0; width: 30px; height: 30px; filter: drop-shadow(0 1px 3px #000) }
#vote.direct button { pointer-events: auto; cursor: pointer }
@media (max-width: 900px), (max-height: 600px) { #vote footer { display: none } #vote > div { padding: 10px; gap: 8px } #vote [data-cards] { gap: 8px } #vote h2, #vote header b { font-size: 20px } #vote header span { font-size: 16px } #vote button { min-height: 96px; padding: 8px 10px } #vote button b { font-size: 17px } #vote strong { font-size: 20px !important } }
.touch #vote { padding-top: calc(68px + env(safe-area-inset-top)) } .touch #vote kbd { display: none } .touch #vote button em:not(.kit) { position: absolute; left: 0; top: 0; padding: 2px 8px; background: #05060dd0 }
@media (max-height: 420px) { #vote { padding-bottom: max(8px, env(safe-area-inset-bottom)) } #vote > div { padding: 8px; gap: 6px } #vote [data-cards] { gap: 6px } #vote button { min-height: 0; padding: 4px 8px } #vote button b, #vote button { font-size: 16px } }
@media (max-width: 700px) and (orientation: portrait) { #vote [data-cards] { grid-template-columns: repeat(2, minmax(0, 1fr)) } #vote button b, #vote button { font-size: 16px } }
@media (max-width: 480px) { #vote.last h2 { font-size: 17px; line-height: 1.15 } #vote.last header { margin-bottom: -1px } }
@media (max-width: 360px), (max-height: 340px) { #vote > div { gap: 5px } #vote button b, #vote button { font-size: 14px; line-height: 1.15 } #vote button em.kit { font-size: 12px } #vote button em:not(.kit) { padding: 0 6px } }
/* the match just played, with weapons of its own: four lines on a small card, so all of them smaller and none in the corner */
.touch #vote button:has(.kit + em), .touch #vote button:has(.kit + em) :is(b, em) { font-size: 13px; line-height: 1.1 } .touch #vote button .kit + em { position: relative; padding: 0; background: none }
@media (max-height: 340px) { .touch #vote button:has(.kit + em), .touch #vote button:has(.kit + em) :is(b, em) { font-size: 11px; line-height: 1 } }
/* what a match needs on the screen and a vote does not */
.voting :is(#big, #board, #dash, #cross, #how, #ride, #goalline) { visibility: hidden } .voting #touch button:not([data-do=pause], [data-do=chat]) { visibility: hidden }`;
const TICK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"/></svg>'; // Lucide's check
const ARROW = '<svg viewBox="0 0 24 24" fill="#fff" stroke="#05060d" stroke-width="1.5" stroke-linejoin="round" aria-hidden="true"><path d="M4 2l15 12h-7.500l-4 7z"/></svg>';
const WAYS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right' };
const JUST = 500; // ms after it opens in which a click is still meant for the fight

// How many voted for each, which is mine and which are ahead
export function tally(vt, me) {
  const n = vt.o.map(() => 0); for (const [, i] of vt.by) n[i]++;
  const top = Math.max(...n); return { n, mine: vt.by.find(([id]) => id === me)?.[1] ?? -1, ahead: n.map((x) => top > 0 && x === top) };
}
// The card one step that way from card i, of n in rows of `wide`; stays where it is at an edge
export function step(i, way, n, wide) {
  if (i < 0) return 0;
  const to = i + { up: -wide, down: wide, left: i % wide ? -1 : 0, right: i % wide < wide - 1 ? 1 : 0 }[way]; return to < 0 || to >= n ? i : to;
}

// send(i): my vote; level(id): its name; paint(id, canvas): draws its picture
export function ballot(ui, signal, { send, level, paint }) {
  document.getElementById('vote')?.remove();
  const root = document.createElement('div'); root.id = 'vote'; root.hidden = true; ui.append(root);
  root.innerHTML = `<style>${CSS}</style><div role="group" aria-label="Vote for the next match"><header><h2 aria-live="polite"></h2><span></span><b></b></header><div data-time><i></i></div><div data-cards></div><footer><span></span><p></p></footer></div>${ARROW}`;
  const $ = (q) => root.querySelector(q), arrow = root.lastElementChild, cards = () => [...$('[data-cards]').children], wide = () => cards().filter((c) => c.offsetTop === cards()[0].offsetTop).length;
  let on = -1, at = null, built = '', drawn = '', since = 0, whole = 1; // on: the card pointed at; at: the drawn pointer, null while keys or a controller choose; whole: how long the vote is
  const put = (e, text) => { if (e.textContent !== text) e.textContent = text; };
  function build(vt) {
    on = -1; at = null; since = performance.now(); whole = vt.left; drawn = '';
    $('[data-cards]').replaceChildren(...vt.o.map(([mode, id, kit], i) => {
      const b = document.createElement('button'), c = document.createElement('canvas'), name = document.createElement('b'), where = document.createElement('span'), key = document.createElement('kbd'), n = document.createElement('strong');
      b.type = 'button'; b.tabIndex = -1; c.width = 520; c.height = 192; paint(id, c); key.textContent = i + 1; name.textContent = MODES[mode]?.name ?? mode; where.textContent = level(id);
      b.append(c, key, n, name, where); if (KITS[kit]) { const guns = document.createElement('em'); guns.className = 'kit'; guns.textContent = KITS[kit].name; b.append(guns); } if (i === vt.o.length - 1) { const again = document.createElement('em'); again.textContent = 'Play again'; b.append(again); }
      b.onclick = () => { if (root.classList.contains('direct')) vote(i); };
      return b;
    }));
  }
  function vote(i) { if (i >= 0 && performance.now() - since > JUST) send(i); }
  function point(i) { on = i; cards().forEach((c, k) => c.classList.toggle('on', k === i)); }
  function draw(vt, me) {
    const { n, mine, ahead } = tally(vt, me);
    cards().forEach((c, i) => { c.classList.toggle('mine', i === mine); c.classList.toggle('ahead', ahead[i]); c.setAttribute('aria-pressed', i === mine); c.querySelector('strong').innerHTML = n[i] ? `${TICK}${n[i]}` : ''; });
  }
  return {
    get open() { return !root.hidden; },
    // vt: as it came, or nothing to put it away; direct: cards are tapped, or clicked with a pointer the browser shows
    frame(vt, { me, won, hint, direct }) {
      if (root.hidden !== !vt) { root.hidden = !vt; document.body.classList.toggle('voting', !!vt); }
      if (!vt) return;
      const key = JSON.stringify(vt.o); if (key !== built) { built = key; build(vt); }
      const said = JSON.stringify([vt.by, me]); if (said !== drawn) { drawn = said; draw(vt, me); }
      root.classList.toggle('direct', direct); root.classList.toggle('last', !!vt.last); whole = Math.max(whole, vt.left);
      put($('header h2'), !vt.last ? 'Next match' : vt.by.some(([id]) => id === me) ? 'Last chance to change your vote' : 'Last chance to vote'); put($('header span'), won); put($('header b'), String(Math.max(0, Math.ceil(vt.left / 1000)))); $('[data-time] i').style.width = `${100 * vt.left / whole}%`;
      put($('footer span'), hint); put($('footer p'), [MODES[vt.o[on]?.[0]]?.about, KITS[vt.o[on]?.[2]]?.about].filter(Boolean).join(' '));
      arrow.style.display = at && !direct ? '' : 'none'; if (at) arrow.style.transform = `translate(${at[0] - 5}px, ${at[1] - 2}px)`;
    },
    done() { built = ''; },
    move(dx, dy) {
      if (Math.abs(dx) + Math.abs(dy) < (at ? 1 : 3)) return; // browsers also report moves of nothing, which must not undo what a key or a stick chose
      if (!at) { const r = $('header').getBoundingClientRect(); at = [r.left + r.width / 2, r.bottom]; }
      at = [Math.max(0, Math.min(innerWidth - 4, at[0] + dx)), Math.max(0, Math.min(innerHeight - 4, at[1] + dy))];
      const i = cards().findIndex((c) => { const r = c.getBoundingClientRect(); return at[0] >= r.left && at[0] <= r.right && at[1] >= r.top && at[1] <= r.bottom; }); if (i !== on) point(i);
    },
    steer(way) { at = null; point(step(on, way, cards().length, wide())); },
    choose() { vote(on); },
    // whether the key was for the vote
    key(code) {
      const n = /^(?:Digit|Numpad)([1-9])$/.exec(code)?.[1];
      if (n) { if (cards()[n - 1]) vote(n - 1); return true; }
      if (WAYS[code]) { this.steer(WAYS[code]); return true; }
      if (code === 'Space' || ((code === 'Enter' || code === 'NumpadEnter') && on >= 0)) { vote(on); return true; }
      return false;
    },
  };
}
