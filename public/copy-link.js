// @scry.entry
// id: code.arena-copy-link~932d0f85
// kind: code
// status: active
// weight: 0.35
// tags: ["topic:arena", "arena", "topic:private-rooms", "private-rooms", "topic:controller", "controller", "topic:clipboard", "clipboard"]
// summary: >
//   The button Copy link in a private room of ArenaCraft. Pressed with a game controller, it waits for the next click or key before it
//   copies, because browsers let a page write to the clipboard only right after one of those, and a controller's press does not count.
//   Also: copy-link.js, clipboard, writeText, NotAllowedError, user activation, Now click or press a key.
// applies: >
//   changing Copy link, copying something from a controller's press
// seeded_questions:
//   - "Why does Copy link say Now click or press a key?"
//   - "clipboard writeText gamepad user activation"
// @scry.entry.end

// button and link: the button, and the field that holds the address. page is the document. The full screen button waits in the same way (game.js).
export function copyLink(button, link, page, signal) {
  let due = false; const may = () => navigator.userActivation?.isActive !== false; // false too while only Shift or Escape went down
  const write = () => { due = false; return navigator.clipboard.writeText(link.value).then(() => { button.textContent = 'Copied'; }, () => { button.textContent = 'Copy link'; link.select(); }); };
  button.onclick = () => { if (may()) return write(); due = true; button.textContent = 'Now click or press a key'; };
  for (const k of ['click', 'keydown']) page.addEventListener(k, (e) => { if (due && e.isTrusted && e.code !== 'Escape' && e.target !== button && may()) write(); }, { signal, capture: true });
}
