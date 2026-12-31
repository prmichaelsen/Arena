// The jetpack's sound: one steady loop for as long as it fires. It spools up as the thrust starts, and spools down and fades
// when it stops. The loops are in assets/jet/, all brought to the same loudness; how each was made is in sounds.js.
export const JETS = [
  { id: 'torch', name: 'Blowtorch', about: 'A focused rush of burning gas' },
  { id: 'plasma', name: 'Plasma hiss', about: 'Hot gas with a bright, crackling edge' },
  { id: 'rocket', name: 'Rocket roar', about: 'Low and heavy, with a rumble under it' },
  { id: 'turbine', name: 'Turbine whine', about: 'A high spinning whistle over rushing air' },
  { id: 'hum', name: 'Hover hum', about: 'Soft, low and electric' },
  { id: 'pulse', name: 'Pulsejet', about: 'A fast, raspy buzz' },
];
export const JET = 'torch'; // what everyone hears, but for a pick made in the Sandbox
export const jetFile = (id) => `/assets/jet/${id}.wav`;
const LOUD = 0.25, HERE = 7; // how loud your own is; the metres within which someone else's is as loud
export const jetLoud = (far) => LOUD * Math.min(1, HERE / (1 + far)); // the same falloff as every other sound

// ctx, out: the audio and where it goes. get(url): a promise of the file, decoded.
export function jetSounds(ctx, out, get) {
  const ready = new Map(), asked = new Set(), live = new Map(); // live: who is thrusting, and what plays for them
  function load(id) {
    if (asked.has(id)) return; asked.add(id);
    get(jetFile(id)).then((b) => ready.set(id, b)).catch((e) => { asked.delete(id); console.error(`jetpack sound ${id} not loaded`, e); });
  }
  function start(id, loud) {
    const src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime;
    src.buffer = ready.get(id); src.loop = true; src.connect(g).connect(out);
    g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(loud, t, 0.03);
    src.playbackRate.setValueAtTime(0.75, t); src.playbackRate.setTargetAtTime(1, t, 0.07);
    src.start(t, Math.random() * src.buffer.duration); // two at once must not start in step
    return { id, src, g };
  }
  function stop({ src, g }) {
    const t = ctx.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, 0.09);
    src.playbackRate.cancelScheduledValues(t); src.playbackRate.setTargetAtTime(0.75, t, 0.12);
    src.stop(t + 0.7); src.onended = () => g.disconnect();
  }
  let trial = null, trialEnd = 0, turn = 0;
  const hush = () => { turn++; if (trial) stop(trial); trial = null; clearTimeout(trialEnd); };
  return {
    live, load,
    // Call every frame for each one who is thrusting, then frame(). False while its file is not here yet.
    burn(who, id, loud) {
      if (!ready.has(id)) { load(id); return false; }
      let c = live.get(who);
      if (c && c.id !== id) { stop(c); live.delete(who); c = null; }
      if (!c) live.set(who, c = start(id, loud)); else c.g.gain.setTargetAtTime(loud, ctx.currentTime, 0.03);
      c.told = true; return true;
    },
    frame() { for (const [who, c] of live) { if (!c.told) { stop(c); live.delete(who); } c.told = false; } },
    // Two seconds of one, to choose by. Another one, or hush(), ends it early.
    async hear(id) {
      hush(); const mine = turn; load(id);
      for (let i = 0; i < 60 && !ready.has(id); i++) { await new Promise((r) => setTimeout(r, 50)); if (turn !== mine) return; }
      if (!ready.has(id)) return;
      trial = start(id, LOUD); trialEnd = setTimeout(hush, 2000);
    },
    hush,
    clear() { hush(); for (const c of live.values()) stop(c); live.clear(); },
  };
}
