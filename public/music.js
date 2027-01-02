// Ambient music: the tracks, the circles on the Sandbox's floor that play them, and the player that loops one. Which track a match has is in match-music.js.
// On a level with `circles`, standing on one plays its track until you stand on another. Only you hear it. The tracks are in assets/music/, four music models with the same ten moods;
// how each was made and what it cost is in assets/music/manifest.json, and the scripts are in agent/design/sandbox-music/.
export const MODELS = [
  { id: 'lyria', name: 'Lyria 3 Pro', by: 'Google', colour: 0x37e0ff },
  { id: 'stable', name: 'Stable Audio 2.5', by: 'Stability AI', colour: 0xffc21f },
  { id: 'musicgen', name: 'MusicGen', by: 'Meta', colour: 0xff4fd0 },
  { id: 'ace', name: 'ACE-Step', by: 'open source', colour: 0x7cff4f },
];
export const MOODS = [['deep-drone', 'Deep drone'], ['warm-pads', 'Warm pads'], ['slow-arpeggio', 'Slow arpeggio'], ['dark-station', 'Dark station'], ['stardust-bells', 'Stardust bells'],
  ['low-pulse', 'Low pulse'], ['nebula-strings', 'Nebula strings'], ['alien-signals', 'Alien signals'], ['engine-room', 'Engine room'], ['cold-horizon', 'Cold horizon']];
export const TRACKS = MODELS.flatMap((m) => MOODS.map(([id, name], i) => ({ id: `${m.id}-${id}`, model: m.name, colour: m.colour, n: i + 1, name })));
export const track = (id) => TRACKS.find((t) => t.id === id);
export const musicFile = (id) => `/assets/music/${id}.mp3`;
export const STOP = 'stop'; // the circle, and the line in the menu, that ends the music
// How loud: where the tracks are there to be compared, and in a fight, where the loud parts of some would cover a rifle 30 m away and come close to the announcer.
export const LOUD = 0.5, UNDER_FIRE = 0.25;
export const REACH = 1.2; // metres from the middle of a circle to its edge

// The floor: a row for each model, its ten tracks from left to right as you face it, and a stop circle at both ends. (x, z): the middle of the row nearest
// to where people start; the other rows lie behind it, towards +z.
export function musicFloor(x, z) {
  return [...TRACKS.map((t, i) => { const n = i % 10; return { p: [x - (n - 4.5) * 3.2 - (n < 5 ? -0.8 : 0.8), 0, z + Math.floor(i / 10) * 2.8], play: t.id }; }),
    ...[-1, 1].map((s) => ({ p: [x + s * 21, 0, z + 4.2], play: STOP }))];
}
// The circle under someone's feet, if there is one.
export const under = (circles, p) => circles.find((c) => Math.abs(p[1] - c.p[1]) < 0.4 && Math.hypot(p[0] - c.p[0], p[2] - c.p[2]) < REACH);

// Every file holds its loop and then a little of the start again, so any stretch of `loop` seconds joins up with itself. That is
// what plays, a moment in, whatever silence a browser leaves at the front of an MP3.
export const EXTRA = 0.6, INTO = 0.2;
const FADE = 0.8, KEEP = 2; // seconds from one track to the next; how many decoded tracks to hold on to, at 20 MB each

// ctx, out: the audio and where it goes. get(url): a promise of the file, decoded.
export function musicPlayer(ctx, out, get) {
  const ready = new Map(); // id -> the file, decoded or on its way
  let want = null, live = null, loud = LOUD;
  function fade() { if (!live) return; const t = ctx.currentTime; live.g.gain.setTargetAtTime(0, t, FADE / 4); live.src.stop(t + FADE * 2); live = null; }
  function fetched(id) {
    const got = ready.get(id) ?? get(musicFile(id)); ready.delete(id); ready.set(id, got); // the last one asked for goes last
    for (const old of ready.keys()) if (ready.size > KEEP && old !== id) ready.delete(old);
    return got;
  }
  return {
    get playing() { return want; },
    // Again for the track that is on does nothing.
    async play(id) {
      if (id === want) return;
      want = id;
      let buffer; try { buffer = await fetched(id); } catch (e) { ready.delete(id); if (want === id) { want = null; fade(); } throw e; }
      if (want !== id) return; // they have walked on
      fade();
      const src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
      src.buffer = buffer; src.loop = true; src.loopStart = INTO; src.loopEnd = INTO + Math.round(buffer.duration - EXTRA); // loops are whole seconds long
      src.connect(g).connect(out); g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(loud, t, FADE / 4); src.start(t, INTO);
      live = { src, g };
    },
    stop() { want = null; fade(); },
    volume(x) { if (x === loud) return; loud = x; live?.g.gain.setTargetAtTime(x, ctx.currentTime, 0.05); }, // 0: silent, and it goes on
  };
}
