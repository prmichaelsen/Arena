// @scry.entry
// id: code.arena-lower-third~5273d70d
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:bomb-mode", "bomb-mode", "topic:capture-the-flag", "capture-the-flag", "topic:relic", "relic", "lower-third", "topic:king-of-the-hill", "king-of-the-hill"]
// summary: >
//   The card in the centre of the lower third of ArenaCraft's screen, where the originator wants what a player really needs to see: that you hold the bomb, the
//   enemy flag or the relic and what to do with it; a bar while you plant or defuse the bomb; and, once it is planted, what your side has to do and the
//   seconds until it explodes, for everybody on a team. In King of the Hill it says that you control the hill, as a plate filled with your own colour (`solid`),
//   and there is no card while it is fought over, somebody else's or nobody's. cardOf() says what it shows and when it is there, place() where it stands: above health and gun, between the
//   buttons of a phone held sideways, above them on one held upright. Also: lower-third.js, #hold, carrier display, carrier HUD, plant bar, planting
//   progress, defuse bar, bomb countdown, You have the bomb, You have the relic, Keep them off the bomb, You control the hill, hold the hill, lowerThird().
// rationale: >
//   People forgot that they carried something, and read "planting 40%" off the top of the screen in the middle of a fight (the originator, 2027-01-02).
// applies: >
//   changing what somebody sees who carries the bomb, a flag or the relic, changing the plant or defuse bar, changing the countdown of a planted bomb, changing how somebody sees that they hold the hill, adding something a
//   player must not miss, putting anything else in the lower middle of ArenaCraft's screen
// seeded_questions:
//   - "How does an ArenaCraft player see that they carry the bomb?"
//   - "Where is the plant bar drawn?"
//   - "Where on the screen does something go that a player must not miss?"
//   - "arena carrier display lower third"
//   - "How does a player see that they control the hill in King of the Hill?"
// depends_on:
//   - "code.arena-bomb-hud~34bea28c"
//   - "code.arena-way-arrows~cd23694e"
// @scry.entry.end
import { HAVE, HOLD } from './bomb.js';
import { carrying } from './flag.js';
import { TEAMS } from './modes.js';
import { GAINED, ICONS, clockText, tintOf } from './objective.js';

export const CONTROL = 'You control the hill'; // nothing is there when you do not, so that seeing the plate is enough in a fight
export const SOON = 10; // seconds: from here on the countdown is red
const parts = (text) => { const [title, ...rest] = text.split(': '), more = rest.join(': '); return [title, more && more[0].toUpperCase() + more.slice(1)]; };

// What the card shows, or null for no card. `gm`: how the match mode stands (objective.js); `mine`: my id; `side`: my team; `alive`: me; `colour`: my character's.
// { icon, title, text, tint, bar: per cent done, secs: until the bomb explodes, solid: filled with the tint }
export function cardOf(mode, gm, { mine, side, alive, colour = 0xffffff }) {
  if (!gm?.marks || !mine) return null;
  if (mode === 'relic') { const m = gm.marks.find((x) => x.k === 'relic'); return alive && m?.by === mine ? of('relic', GAINED, m) : null; }
  if (mode === 'hill') { const m = gm.marks[0]; return alive && m?.by === mine ? { icon: 'zone', title: CONTROL, text: `It moves in ${clockText(m.left)}`, tint: colour, solid: true } : null; }
  if (side === undefined) return null;
  if (mode === 'flag') { const m = gm.marks.find((x) => x.k === 'flag' && x.by === mine && x.team !== side); return alive && m ? of('flag', `You have the enemy flag: ${carrying(gm, side)}`, m) : null; }
  const m = mode === 'bomb' && gm.round ? gm.marks.find((x) => x.k === 'bomb') : null; if (!m) return null; // between two rounds nobody has anything to do with it
  if (gm.planted) {
    const secs = Math.ceil(gm.round / 1000), doing = alive && gm.work && gm.who === mine, [title, text] = doing ? ['Defusing', ''] : parts(HOLD[+(gm.attack !== side)]);
    return { icon: 'bomb', title, text: `${text ? `${text}. ` : ''}It explodes in`, tint: doing ? TEAMS[side].colour : tintOf(m), secs, ...(doing ? { bar: gm.work } : {}) };
  }
  if (!alive || m.by !== mine) return null;
  return gm.work ? { icon: 'bomb', title: 'Planting', text: 'Stay on the site', tint: tintOf(m), bar: gm.work } : of('bomb', HAVE, m);
}
function of(icon, line, m) { const [title, text] = parts(line); return { icon, title, text, tint: tintOf(m, () => 0xffffff) }; }

// Where it stands, in px. `taken`: what is there already, as getBoundingClientRect() has it: `below` it goes above (health and gun, the line about a vehicle),
// `beside` it stays between. On a screen held upright there is no room between a phone's buttons, so there it goes above them;
// on a small one there is none above them either, and it stands beside the upper ones, narrow (`tight`).
// Gives the lower edge, and how far it may reach to the left and the right.
export const GAP = 8, ROOM = 80; // ROOM: the height it needs
export function place(w, h, { below = [], beside = [] }) {
  const there = (r) => r.right > r.left && r.bottom > r.top && r.top > h * 0.3, over = (l) => Math.min(h - 20, ...l.filter(there).map((r) => r.top - GAP)), high = h / 2 + 22;
  const tight = w < h && over(beside) < high + ROOM, up = w < h && !tight, low = tight ? Math.min(high + ROOM, over(below)) : over([...below, ...(up ? beside : [])]);
  let left = GAP, right = w - GAP;
  if (!up) for (const r of beside.filter((b) => there(b) && b.top < low && b.bottom > low - (tight ? ROOM : 130))) if (r.left + r.right < w) left = Math.max(left, r.right + GAP); else right = Math.min(right, r.left - GAP);
  return { low, left, right, tight };
}
// The left edge of a card `wide` px across: in the middle of the screen, or as near to it as there is room.
export const across = (w, wide, { left, right }) => Math.round(Math.max(left, Math.min(right - wide, (w - wide) / 2)));

export const CSS = `#hold { left: 0; top: 0; width: max-content; min-width: 340px; padding: 10px 18px; border: 2px solid var(--tint); background: #05070fd9; box-shadow: 0 0 18px -2px var(--tint); text-shadow: 0 1px 3px #000 } #hold[hidden], body:not(.in) #hold { display: none }
#hold > div { display: flex; align-items: center; gap: 16px } #hold svg { flex: none; width: 44px; height: 44px; fill: none; stroke: var(--tint); stroke-width: 2.2; stroke-linecap: round; stroke-linejoin: round }
#hold b { display: block; font-size: 24px; line-height: 1.2; font-weight: 800 } #hold span { display: block; font-size: 17px; line-height: 1.3; color: #ffe9c4 }
#hold output { width: auto; min-width: 2ch; font-size: 50px; line-height: 1; font-weight: 800 } #hold output:empty { display: none } #hold.soon output { color: #ff6a5a }
#hold.solid { border: 3px solid #fff; background: var(--tint); box-shadow: 0 0 34px 4px var(--tint); color: #05070f; text-shadow: none } #hold.solid svg { stroke: #05070f } #hold.solid b { font-size: 30px } #hold.solid span { color: #05070f; font-weight: 700 }
#hold.busy { min-width: 440px } #hold > i { display: none; height: 26px; margin-top: 8px; border: 2px solid #fff; background: #000a } #hold.busy > i { display: block } #hold > i i { display: block; width: 0; height: 100%; background: var(--tint) } #hold.busy > i i { transition: width .1s linear }
.touch #hold { min-width: 210px; padding: 5px 10px; border-width: 1.5px } .touch #hold > div { gap: 9px } .touch #hold svg { width: 28px; height: 28px } .touch #hold b { font-size: 16px } .touch #hold.solid { border-width: 2px } .touch #hold.solid b { font-size: 20px } .touch #hold span { font-size: 13px } .touch #hold output { font-size: 32px } .touch #hold.busy { min-width: 270px } .touch #hold > i { height: 16px; margin-top: 4px }
.touch #hold.tight { min-width: 0 !important; padding: 4px 7px } .touch #hold.tight svg { display: none } .touch #hold.tight b { font-size: 14px !important } .touch #hold.tight span { font-size: 11px } .touch #hold.tight output { font-size: 26px } .touch #hold.tight > i { height: 11px; margin-top: 3px }`;

// Gives a function that shows a card, or takes it away for null. It makes its own element, so that a page opened before there was one has it too.
export function lowerThird(doc = document) {
  let style = doc.getElementById('hold-look'); if (!style) { style = doc.createElement('style'); style.id = 'hold-look'; doc.head.append(style); } if (style.textContent !== CSS) style.textContent = CSS;
  let el = doc.getElementById('hold'); if (!el) { el = doc.createElement('div'); el.id = 'hold'; el.className = 'hud'; doc.getElementById('goals').after(el); }
  const NS = 'http://www.w3.org/2000/svg', make = (tag, ...kids) => { const e = doc.createElement(tag); e.append(...kids); return e; };
  const icon = doc.createElementNS(NS, 'svg'), title = make('b'), text = make('span'), secs = make('output'), fill = make('i'), win = doc.defaultView; icon.setAttribute('viewBox', '0 0 24 24'); icon.setAttribute('aria-hidden', 'true');
  el.replaceChildren(make('div', icon, make('div', title, text), secs), make('i', fill)); el.hidden = true;
  const say = (e, t) => { if (e.textContent !== t) e.textContent = t; }, boxes = (q) => [...doc.querySelectorAll(q)].map((e) => e.getBoundingClientRect());
  let was = '', drawn = '', stood = -1e9;
  return (card, now = performance.now()) => {
    const key = card ? JSON.stringify(card) : ''; if (key === was && !(card && now - stood > 100)) return;
    const look = card ? `${card.title}${card.text}` : '', other = look !== drawn; was = key; drawn = look;
    if (!card) { el.hidden = true; return; }
    if (icon.dataset.of !== card.icon) { icon.dataset.of = card.icon; icon.replaceChildren(...ICONS[card.icon].map((d) => { const p = doc.createElementNS(NS, 'path'); p.setAttribute('d', d); return p; })); }
    say(title, card.title); say(text, card.text); say(secs, card.secs === undefined ? '' : `${card.secs}`);
    el.style.setProperty('--tint', `#${card.tint.toString(16).padStart(6, '0')}`); el.classList.toggle('soon', card.secs <= SOON); el.classList.toggle('solid', !!card.solid);
    el.classList.toggle('busy', card.bar !== undefined); fill.style.width = `${card.bar ?? 0}%`; el.hidden = false;
    if (!other && now - stood < 100) return; // where it stands: looked at ten times a second
    stood = now; const w = win.innerWidth, h = win.innerHeight, at = place(w, h, { below: boxes('#dash, #ride'), beside: boxes('#touch button, #chat, #how, #pick:not([style*="hidden"])') });
    el.classList.toggle('tight', at.tight); el.style.maxWidth = `${at.right - at.left}px`; const r = el.getBoundingClientRect();
    el.style.transform = `translate(${across(w, r.width, at)}px, ${Math.round(Math.max(h / 2 + 22, at.low - r.height))}px)`; // never on the crosshair
  };
}
