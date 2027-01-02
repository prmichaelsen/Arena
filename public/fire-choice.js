// @scry.entry
// id: code.arena-fire-choice~1b0563ee
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:touch", "touch", "topic:settings", "settings", "topic:auto-fire", "auto-fire", "first-match", "fire-choice"]
// summary: >
//   How somebody on a touch screen fires in ArenaCraft: auto fire or by hand, kept on the device as `arena-fire`, and the question about it that comes once, when they
//   press Fight for their first match. Auto fire is marked as recommended. The same choice is in Settings, and choosing there counts as an answer. Until there is one
//   they fire by hand. Also: fire-choice.js, fireChoice, How do you want to fire, arena-fire, set-fire, prompt, first match question, dialog, recommended, unasked.
// rationale: >
//   New players do not look in Settings, and firing with the thumb that aims is hard, so the better way is offered before their first match.
// applies: >
//   changing the question at the first match, adding another question for new players, keeping the question out of a room such as the tutorial's, changing how touch
//   players fire
// seeded_questions:
//   - "When does ArenaCraft ask touch players how they want to fire?"
//   - "Where is the choice of auto fire kept?"
//   - "arena first match question how do you want to fire"
// @scry.entry.end
// What the gun does by itself is in auto-fire.js.
export const WAYS = {
  auto: { name: 'Auto fire', about: 'Your gun fires by itself while an enemy is on the crosshair. Works with the rail, shotgun and assault rifle. Tap to fire the others.' },
  hand: { name: 'Fire by hand', about: 'Press FIRE or tap. Hold to keep firing.' },
};
const CSS = `#fire-ask { position: fixed; inset: 0; z-index: 5; display: grid; place-items: center; overflow: auto; touch-action: manipulation; background: #05060dd9; color: #fff;
  padding: max(16px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) max(16px, env(safe-area-inset-bottom)) max(16px, env(safe-area-inset-left)) }
#fire-ask > div { display: grid; gap: 14px; width: min(720px, 100%); padding: 20px; font-weight: 400; background: #0a0d1f; border: 1px solid #00e5ff } #fire-ask h2 { margin: 0; font-size: 26px; text-align: center } #fire-ask p { margin: 0; font-size: 16px; text-align: center; opacity: .85 }
#fire-ask [data-ways] { display: grid; grid-template-columns: 1fr 1fr; gap: 14px } #fire-ask button { display: grid; align-content: start; gap: 8px; min-height: 130px; padding: 14px 16px; text-align: left; background: #05060d; color: #fff; border: 2px solid #fff6; font: inherit; cursor: pointer }
#fire-ask button b { font-size: 22px } #fire-ask button small { font-size: 16px; font-weight: 400; line-height: 1.35 } #fire-ask button i { justify-self: start; padding: 2px 8px; font-size: 16px; font-style: normal; font-weight: 700; background: #7cff4f; color: #04120a }
#fire-ask button[data-way=auto] { border-color: #7cff4f } #fire-ask button:focus-visible { outline: 3px solid #00e5ff; outline-offset: 2px }
@media (max-width: 600px) { #fire-ask [data-ways] { grid-template-columns: 1fr } #fire-ask button { min-height: 0 } }
@media (max-height: 420px), (max-width: 340px) { #fire-ask { padding-block: max(6px, env(safe-area-inset-top)) max(6px, env(safe-area-inset-bottom)) } #fire-ask > div { padding: 8px 16px; gap: 6px } #fire-ask h2, #fire-ask button b { font-size: 20px } #fire-ask button { min-height: 0; padding: 8px 12px; gap: 4px } #fire-ask button small { line-height: 1.25 } }`;

// store: local.js. signal: the page's own; the question goes with it.
export function fireChoice(store, signal) {
  const kept = store.getItem('arena-fire'); let way = Object.hasOwn(WAYS, kept ?? '') ? kept : null, root = null;
  const shut = () => { root?.remove(); root = null; };
  signal?.addEventListener('abort', shut);
  return {
    get way() { return way ?? 'hand'; },
    get unasked() { return way === null; },
    get open() { return !!root; },
    set(to) { way = Object.hasOwn(WAYS, to) ? to : 'hand'; store.setItem('arena-fire', way); },
    shut,
    // Asks, and calls then() once they have picked one: inside the tap itself, as only a tap may ask for the whole screen.
    ask(then, doc = document) {
      if (root) return; const make = (tag, text, more) => Object.assign(doc.createElement(tag), { textContent: text, ...more });
      root = make('div', '', { id: 'fire-ask' }); for (const [k, v] of [['role', 'dialog'], ['aria-modal', 'true'], ['aria-labelledby', 'fire-ask-title']]) root.setAttribute(k, v);
      const box = make('div', ''), ways = make('div', ''); ways.dataset.ways = '';
      for (const [id, { name, about }] of Object.entries(WAYS)) {
        const b = make('button', '', { type: 'button' }); b.dataset.way = id; b.append(make('b', name), ...(id === 'auto' ? [make('i', 'Recommended')] : []), make('small', about));
        b.onclick = () => { if (!root) return; this.set(id); shut(); then(); }; ways.append(b);
      }
      box.append(make('h2', 'How do you want to fire?', { id: 'fire-ask-title' }), ways, make('p', 'You can change this in Settings at any time.')); root.append(make('style', CSS), box); doc.body.append(root); ways.children[0].focus?.({ preventScroll: true });
    },
  };
}
