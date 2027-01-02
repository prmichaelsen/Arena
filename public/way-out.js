// @scry.entry
// id: code.arena-way-out~2bf06d9d
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:sound", "sound", "topic:volume", "volume", "topic:private-rooms", "private-rooms"]
// summary: >
//   The one knob every sound of ArenaCraft's page goes through on its way to the loudspeaker: how loud it is, which is silent while the page
//   is behind another tab, and how it is shut for good when the page goes to another room, with whatever is still playing. Also: way-out.js,
//   loudness, shut, master gain, silent in the background, hidden tab, sound of the room that was left.
// applies: >
//   adding a sound to the page, changing the volume, hearing a room that was left, hearing a tab in the background
// seeded_questions:
//   - "Does ArenaCraft make a sound while its tab is in the background?"
//   - "What stops the sounds of the old room when I change rooms?"
// @scry.entry.end

export const loudness = (volume, behind) => (behind ? 0 : volume / 100);
// Nothing that is connected to it can be heard any more, now or later. Over 0.1 s, as cutting a sound off clicks.
export function shut(ac, master) {
  if (!ac || !master) return;
  const t = ac.currentTime; master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t); master.gain.linearRampToValueAtTime(0, t + 0.1);
  setTimeout(() => master.disconnect(), 200);
}
