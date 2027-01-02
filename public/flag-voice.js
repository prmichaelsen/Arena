// @scry.entry
// id: code.arena-flag-voice~4ec39844
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:capture-the-flag", "capture-the-flag", "topic:announcer", "announcer", "topic:two-tabs", "two-tabs"]
// summary: >
//   Tells an event of Capture the Flag on ArenaCraft's page: a line in the feed, and one announcer line from my team's side. A page whose player is paused (the menu is open, or the tab is in the background) only writes it. Otherwise somebody with the game open in two tabs, one player on each team, hears "Enemy flag taken" from one and "Your flag was taken" from the other at once. Also: flag-voice.js, flagVoice, both lines at once, doubled announcement, second tab, paused, out.
// applies: >
//   changing when a flag is announced, hearing two flag lines for one grab, adding a mode whose lines differ by team
// seeded_questions:
//   - "Why did the announcer say both enemy flag taken and your flag was taken?"
//   - "Does a paused page announce flags?"
//   - "two tabs of ArenaCraft announce for both teams"
// @scry.entry.end
import { caller, flagNews } from './flag.js';

// `voice`: announcer.js; `out()`: whether my player is out of the arena; `side()`: my team; `name(id)`; `note(text)` writes into the feed.
export function flagVoice({ voice, out, side, name, note, now }) {
  const calls = caller((text) => { if (out() || !voice.has(text)) return 0; voice.say(text); return voice.has(text); }, now);
  return {
    news(m) { const n = flagNews(m, { side: side(), name }); note(n.note); if (n.line && !out()) calls.say(n.line); },
    clear: calls.clear,
  };
}
