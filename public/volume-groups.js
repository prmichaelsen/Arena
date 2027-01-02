// @scry.entry
// id: code.arena-volume-groups~252715af
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:sound", "sound", "topic:volume", "volume", "topic:settings", "settings"]
// summary: >
//   The three groups every sound of ArenaCraft belongs to, each with a slider of its own in Settings under the master volume: the announcer,
//   the music, and the effects, which is everything else. A group is one gain node into the master. Each is kept on the device and starts at 100.
//   Also: volume-groups.js, mixer, mix.out, separate volume, sfx volume, music volume, announcer volume, set-volume-announcer,
//   set-volume-effects, set-volume-music, arena-volume-music, gain node for each group.
// rationale: >
//   People want the music quiet and the shots loud, or the other way round. A sound that goes past its group cannot be turned down.
// applies: >
//   adding a sound to ArenaCraft, changing the volume sliders in Settings, a sound that a slider does not turn down
// seeded_questions:
//   - "Which volume slider does a new ArenaCraft sound belong to?"
//   - "How are ArenaCraft's announcer, effects and music volumes kept apart?"
//   - "arena separate volume sliders gain node"
// depends_on: ["code.arena-way-out~2bf06d9d"]
// @scry.entry.end

export const GROUPS = ['announcer', 'effects', 'music'];

// saved(key, or), store(key, value): what the browser remembers.
export function mixer({ saved, store }) {
  const level = {}, out = {}; // 0 to 100; and what the sounds of each group are connected to, null until there is sound
  for (const g of GROUPS) { level[g] = Math.max(0, Math.min(100, saved(`volume-${g}`, 100))); out[g] = null; }
  return {
    level, out,
    open(ac, master) { for (const g of GROUPS) { out[g] = ac.createGain(); out[g].gain.value = level[g] / 100; out[g].connect(master); } },
    set(g, x) { level[g] = x; store(`volume-${g}`, x); if (out[g]) out[g].gain.value = x / 100; },
  };
}

// The sliders in Settings. tried(group): one was let go of, and may be heard once. Gives back what shows their values.
export function volumeRows($, mix, tried) {
  const show = () => { for (const g of GROUPS) { const e = $(`set-volume-${g}`); e.value = mix.level[g]; e.nextElementSibling.textContent = mix.level[g]; } };
  for (const g of GROUPS) { const e = $(`set-volume-${g}`); e.oninput = () => { mix.set(g, +e.value); show(); }; e.onchange = () => tried(g); }
  show(); return show;
}
