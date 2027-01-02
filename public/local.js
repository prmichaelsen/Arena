// @scry.entry
// id: code.arena-local-store~e28f6a6a
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:settings", "settings", "topic:safe-start", "safe-start", "localstorage"]
// summary: >
//   ArenaCraft's settings on this device, read and written without ever throwing. A browser that blocks site data throws on the word localStorage, and that stopped the game while it
//   started. Here the settings then last until the page closes. Also: local.js, local.getItem, local.setItem, local.plain, SecurityError, cookies blocked, quota, saved settings ignored.
// rationale: >
//   One setting that cannot be read must not keep the game from starting.
// applies: >
//   reading or keeping a setting in ArenaCraft, seeing a SecurityError at start, starting without the saved settings
// seeded_questions:
//   - "How do I keep a setting in ArenaCraft?"
//   - "What happens when the browser blocks localStorage?"
//   - "arena saved settings safe read"
// @scry.entry.end
// Settings on this device. Use this in place of localStorage, which throws in a browser that blocks site data.
const own = new Map(); // what was kept while the page has been open
const MINE = /^arena-(name|pad-)/; // what nobody wants to type or set up again
let bare = false;
export const local = {
  getItem(k) {
    if (own.has(k)) return own.get(k);
    if (bare && !MINE.test(k)) return null;
    try { return globalThis.localStorage?.getItem(k) ?? null; } catch { return null; }
  },
  setItem(k, v) {
    try { globalThis.localStorage.setItem(k, v); own.delete(k); if (bare) own.set(k, String(v)); } catch { own.set(k, String(v)); }
  },
  // on: nothing kept earlier is used, as if this were the first visit. It is not thrown away.
  plain(on) { bare = on; },
};
