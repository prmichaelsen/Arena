// @scry.entry
// id: code.arena-match-music~3d3d15f1
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:music", "music", "jukebox", "random-track", "topic:settings", "settings"]
// summary: >
//   Which of the forty tracks a match of ArenaCraft has, for each player alone: a random one from the start of the match to its end, never the
//   one before again, or what the player picks in the jukebox's list, which Settings opens too. A pick lasts for that match only and is stored
//   nowhere. Also says when the music is silent and how loud it is. Also: match-music.js, matchMusic, another, called, Music line in Settings,
//   random song per match, No music, music stops at the end of the match, mute, hidden tab, UNDER_FIRE.
// rationale: >
//   Music was only in the Sandbox. The originator wants to get to know the tracks by playing, and the rules are easier to test outside game.js.
// applies: >
//   changing which music plays in a match, when it starts or stops or how loud it is, letting a pick last longer than a match
// seeded_questions:
//   - "How does ArenaCraft choose the music of a match?"
//   - "Does a track picked in Settings stay for the next match?"
//   - "arena random music per match"
// depends_on: ["design.arena-sandbox-music~bfe4ac41"]
// @scry.entry.end
import { STOP, TRACKS, track } from './music.js';

// A track at random, but not `last`.
export function another(last, random = Math.random) { const from = TRACKS.filter((t) => t.id !== last); return from[Math.floor(random() * from.length)].id; }
// What people read: "Lyria 3 Pro · 4 Dark station".
export const called = (id) => { const t = track(id); return t ? `${t.model} · ${t.n} ${t.name}` : 'No music'; };

// tune: what an earlier version of this page had on in this match; undefined on a page that was just opened.
// player(): the musicPlayer, or null while the browser allows no sound. changed(): there is another track, or none.
export function matchMusic({ tune, player, changed, random }) {
  let last = tune;
  function set(id) { tune = id; if (track(id)) last = id; changed(); }
  return {
    get tune() { return tune; }, // a track, STOP when the player wants none, null between matches
    start() { set(another(last, random)); },
    // Let into a room: a match that goes on keeps what it has.
    join(resumed) { if (!resumed || tune === undefined) this.start(); },
    end() { set(null); },
    pick(id) { set(track(id) ? id : STOP); },
    // Every frame. on: this page takes part in a match. loud: how loud, 0 while the sound is off; nothing is fetched then.
    step(on, loud) {
      const p = player(), want = on && track(tune) ? tune : null; if (!p) return;
      p.volume(loud);
      if (p.playing === want) return;
      if (!want || !loud) { if (p.playing) p.stop(); return; }
      p.play(want).catch((e) => { console.error(`music ${want} not loaded`, e); if (tune === want) set(null); }); // not asked for again until the next match or pick
    },
  };
}
