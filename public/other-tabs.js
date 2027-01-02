// @scry.entry
// id: code.arena-other-tabs~f4399411
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:private-rooms", "private-rooms", "topic:two-tabs", "two-tabs", "topic:sound", "sound"]
// summary: >
//   Lets the ArenaCraft tabs of one browser know of each other: when one goes into a private room, a firefight or a tutorial, another that
//   has the public game open and paused leaves it, so nobody is in the public game while they play in a room. A tab that comes back to the
//   public game by itself, after its line dropped, asks first. Two tabs in the public game, or two in rooms, leave each other alone.
//   Also: other-tabs.js, otherTabs, BroadcastChannel, second tab, still in the public game, ghost player, public game goes on behind.
// rationale: >
//   Every tab is a player of its own. On 2027-01-02 a tab left open stayed in the public game for 21 minutes, and was heard, while its owner played a firefight in another.
// applies: >
//   changing what happens with two tabs, adding a kind of room, somebody is in two rooms at once
// seeded_questions:
//   - "What happens to the public game when I open a private room in another tab?"
//   - "two tabs public game firefight BroadcastChannel"
// @scry.entry.end

// `place()`: where this tab is connected, 'public' or a room's code, or null. `playing()`: somebody is playing in it right now, not
// paused. `leave()`: leaves the public game. Call joined(again) each time the server has let this tab in; again: it came back by itself.
export function otherTabs({ place, playing, leave }, open = () => new BroadcastChannel('arena-rooms')) {
  let line = null; try { line = open(); } catch { /* an old browser: each tab is on its own */ }
  const isPublic = () => place() === 'public', inRoom = () => !!place() && !isPublic();
  if (line) line.onmessage = ({ data }) => {
    if (data === 'in a room' && isPublic() && !playing()) leave();
    if (data === 'anyone in a room?' && inRoom()) line.postMessage('in a room');
  };
  return { joined(again) { if (inRoom()) line?.postMessage('in a room'); else if (again) line?.postMessage('anyone in a room?'); } };
}
