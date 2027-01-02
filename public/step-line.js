// @scry.entry
// id: code.arena-step-line~34fc839e
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:tutorial", "tutorial", "topic:hud", "hud", "topic:touch", "touch"]
// summary: >
//   The line at the top of the screen in ArenaCraft's tutorial: which step it is, what to do, how far one is, and by touch a SKIP button. Measures what stands at
//   the top of the screen and goes between the buttons, or under them where there is no room. Also the list of steps in the menu. Also: step-line.js, stepLine,
//   stepList, SKIP, N skips, tutorial text, overlap with touch buttons, index-finger layout.
// rationale: >
//   The buttons for index fingers stand in the upper corners and a phone has pause, chat and camera there, so no fixed place is free on every screen.
// applies: >
//   changing how the tutorial's text looks or where it stands, adding something at the top of the screen, a button lies over the tutorial's line
// seeded_questions:
//   - "Where does the tutorial's line of text stand on a phone?"
//   - "tutorial SKIP button"
//   - "step line overlaps touch buttons"
// implements: ["design.arenacraft-tutorial~80d1bbd1"]
// @scry.entry.end
// What it says: line() in course.js.
export const GAP = 8, LEAST = 260, LOW = 0.3; // px: how far it stays off everything, and how narrow it may get between two buttons before it goes under them; and the share of the screen's height below which it never begins, clear of the crosshair

// Where a line `high` px high goes on a screen of w by h: { top, left, right }. taken: what stands there, as getBoundingClientRect() has it. In the middle, as wide as that leaves.
export function room(w, h, high, taken, top = GAP) {
  const at = (y) => {
    const by = taken.filter((r) => r.right > r.left && r.bottom > r.top && r.top < y + high && r.bottom + GAP > y); let side = GAP;
    for (const r of by) side = Math.max(side, (r.left + r.right) / 2 < w / 2 ? r.right + GAP : w - r.left + GAP);
    return { top: y, left: side, right: w - side, by };
  };
  let here = at(top), best = here;
  for (let i = 0; i < 4 && here.right - here.left < Math.min(LEAST, w - 2 * GAP); i++) { here = at(Math.min(...here.by.map((r) => r.bottom)) + GAP); if (here.top > h * LOW) break; if (here.right - here.left > best.right - best.left) best = here; }
  return { top: best.top, left: best.left, right: best.right };
}

const CSS = `#step-line { left: 0; top: 0; z-index: 3; width: max-content; display: flex; align-items: center; gap: 18px; padding: 9px 18px; border: 2px solid #00e5ff; background: #05070fd9; text-shadow: 0 1px 3px #000 } #step-line[hidden], body:not(.in) #step-line { display: none }
#step-line > div { display: grid; grid-template-columns: auto auto; column-gap: 18px; align-items: center } #step-line output { grid-area: 1 / 2 / 3 } #step-line small { grid-area: 1 / 1; display: block; font-size: 14px; line-height: 1.3; color: #9fe9ff } #step-line b { grid-area: 2 / 1; display: block; font-size: 20px; line-height: 1.3; font-weight: 700 } #step-line output { width: auto; white-space: nowrap; font-size: 28px; line-height: 1; font-weight: 800 } #step-line output:empty { display: none }
#step-line svg { flex: none; width: 32px; height: 32px; fill: none; stroke: #7cff4f; stroke-width: 3; stroke-linecap: round; stroke-linejoin: round } #step-line:not(.passed) svg { display: none } #step-line.passed { border-color: #7cff4f }
#step-line button { display: none; flex: none; min-width: 60px; min-height: 44px; padding: 0 10px; border: 2px solid #fff9; background: #0a0d1f; color: #fff; font: inherit; font-size: 16px; pointer-events: auto; touch-action: manipulation } .touch #step-line:not(.end) button { display: block }
.touch #step-line > div { grid-template-columns: 1fr auto; column-gap: 8px } .touch #step-line output { grid-area: 1 / 2 } .touch #step-line b { grid-area: 2 / 1 / 3 / 3 } .touch #step-line { gap: 10px; padding: 2px 4px 2px 10px; border-width: 1.5px } .touch #step-line small { font-size: 11px; line-height: 1.2 } .touch #step-line b { font-size: 14px; line-height: 1.2 } .touch #step-line output { font-size: 14px } .touch #step-line svg { width: 24px; height: 24px }
@media (min-width: 1000px) and (min-height: 600px) { .touch #step-line { padding: 6px 6px 6px 14px } .touch #step-line small { font-size: 14px } .touch #step-line b { font-size: 17px } .touch #step-line output { font-size: 18px } }
@media (max-width: 600px) { .touch.stepping #chat { top: calc(var(--under-line, 140px)) } }
.steps #levels button { min-height: 64px } .steps #levels i { float: none; display: block; line-height: 1.3 } .steps #levels button:disabled { opacity: .55 }`;

// Gives show(line, say, { skip, how }): `line` from course.js or null, say() from control-words.js, `skip`: called by the button, `how`: how else one skips, for the small line.
export function stepLine(doc = document) {
  let style = doc.getElementById('step-look'); if (!style) { style = doc.createElement('style'); style.id = 'step-look'; doc.head.append(style); } if (style.textContent !== CSS) style.textContent = CSS;
  let el = doc.getElementById('step-line'); if (!el) { el = doc.createElement('div'); el.id = 'step-line'; el.className = 'hud'; doc.getElementById('goals').after(el); }
  const make = (tag, ...kids) => { const e = doc.createElement(tag); e.append(...kids); return e; }, NS = 'http://www.w3.org/2000/svg', tick = doc.createElementNS(NS, 'svg'), path = doc.createElementNS(NS, 'path'); // Lucide's check (ISC licence)
  tick.setAttribute('viewBox', '0 0 24 24'); tick.setAttribute('aria-hidden', 'true'); path.setAttribute('d', 'M20 6 9 17l-5-5'); tick.append(path);
  const small = make('small'), text = make('b'), count = make('output'), button = make('button', 'SKIP'), win = doc.defaultView; button.type = 'button'; button.setAttribute('aria-label', 'Skip this step'); text.setAttribute('role', 'status');
  el.replaceChildren(tick, make('div', small, count, text), button); el.hidden = true; doc.body.classList.remove('stepping');
  const put = (e, t) => { if (e.textContent !== t) e.textContent = t; }, boxes = (q) => [...doc.querySelectorAll(q)].filter((e) => !e.hidden).map((e) => e.getBoundingClientRect()); let stood = -1e9, was = '', at = { left: 0, right: 1e4 };
  return (line, say, { skip, how = '' } = {}, now = performance.now()) => {
    if (!line) { if (!el.hidden) { el.hidden = true; doc.body.classList.remove('stepping'); was = ''; } return; }
    const w = win.innerWidth, touch = doc.body.classList.contains('touch'); let tight = touch && at.right - at.left < 340;
    const parts = line.parts > 1 && line.phase === 'run' ? `  ·  part ${line.part} of ${line.parts}` : '';
    const head = () => put(small, line.phase === 'end' ? 'Tutorial' : tight ? `Step ${line.n}/${line.of}${line.phase === 'run' ? `  ·  part ${line.part}/${line.parts}` : ''}` : `Step ${line.n} of ${line.of}  ·  ${line.name}${parts}${how && line.phase === 'run' ? `  ·  ${how}` : ''}`); head(); put(text, say(line.text)); put(count, line.need > 1 ? `${line.count} / ${line.need}` : '');
    el.classList.toggle('passed', line.phase === 'passed'); el.classList.toggle('end', line.phase === 'end'); button.onclick = skip; el.hidden = false; doc.body.classList.add('stepping');
    const key = `${line.n}|${line.part}|${line.phase}|${how}|${text.textContent}|${count.textContent}`; if (key === was && now - stood < 250) return; was = key; stood = now;
    const taken = boxes('#touch button, #radar, #feed, #team'); let high = 0; at = { left: GAP, right: w - GAP };
    for (let i = 0; i < 4; i++) { tight = touch && at.right - at.left < 340; head(); el.style.maxWidth = `${Math.min(900, at.right - at.left)}px`; const now = el.offsetHeight; if (now === high) break; high = now; at = room(w, win.innerHeight, high, taken); } // as it gets narrower it gets higher
    el.style.transform = `translate(${Math.round((w - el.offsetWidth) / 2)}px, ${Math.round(at.top)}px)`; doc.body.style.setProperty('--under-line', `${Math.round(at.top + el.offsetHeight + GAP)}px`);
  };
}

// The list of steps in the pause menu, in place of the levels. pick(id, e): one was chosen, by the event e.
export function stepList(root, list, pick, doc = document) {
  root.replaceChildren(...list.map((s, i) => {
    const b = doc.createElement('button'), tag = doc.createElement('i'); b.type = 'button'; b.dataset.step = s.id; b.disabled = !s.built; b.setAttribute('aria-pressed', s.now);
    tag.textContent = !s.built ? 'Not built yet' : s.passed ? 'Passed' : s.now ? 'You are here' : ''; b.append(tag, `${i + 1}. ${s.name}`); b.onclick = (e) => pick(s.id, e); return b;
  }));
}
