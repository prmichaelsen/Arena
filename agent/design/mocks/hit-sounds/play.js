// Plays a hit sound by itself, or inside a moment of the fight it belongs to. The gun sounds are the game's own
// (public/game.js, sfx), at the game's volumes; `boop` is the hit sound the game has now.
export const HIT = 0.5; // how loud a candidate is played, on the game's scale
let grain;
function noise(ac) { // a second of noise
  if (grain?.sampleRate === ac.sampleRate) return grain;
  grain = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = grain.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return grain;
}
function tone(ac, out, t, { type = 'sine', from, to = from, time, vol, noisy }) {
  const g = ac.createGain(); let src; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0008, t + time);
  if (noisy) {
    src = ac.createBufferSource(); src.buffer = noise(ac); const f = ac.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + time); src.connect(f).connect(g);
  } else {
    src = ac.createOscillator(); src.type = type; src.frequency.setValueAtTime(from, t); src.frequency.exponentialRampToValueAtTime(to, t + time); src.connect(g);
  }
  g.connect(out); src.start(t); src.stop(t + time);
}
function clip(ac, out, t, buffer, vol, rate = 1) {
  const g = ac.createGain(), s = ac.createBufferSource(); g.gain.value = vol; s.buffer = buffer; s.playbackRate.value = rate; s.connect(g).connect(out); s.start(t);
}
// a candidate's buffer, 'boop' for the sound of today, or null for no hit sound at all
export function hit(ac, out, t, sound) {
  if (sound === 'boop') tone(ac, out, t, { type: 'square', from: 1200, time: 0.07, vol: 0.12 }); else if (sound) clip(ac, out, t, sound, HIT);
}
// One moment of a fight. `guns`: the rifle's and the plasma gun's buffers. Returns how long it lasts.
export function fight(ac, out, t, family, sound, guns) {
  if (family === 'ballistic') { for (let i = 0; i < 5; i++) { for (const r of [1, 0.5, 0.25]) clip(ac, out, t + i * 0.1, guns.rifle, 0.294, r); if (i % 2 === 0) hit(ac, out, t + i * 0.1 + 0.03, sound); } return 1.2; }
  if (family === 'energy') { for (let i = 0; i < 5; i++) { clip(ac, out, t + i * 0.12, guns.plasma, 0.35); if (i % 2 === 0) hit(ac, out, t + i * 0.12 + 0.15, sound); } return 1.2; }
  if (family === 'beam') { // the beam's hum, which climbs as it heats up
    const g = ac.createGain(), f = ac.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 6; f.connect(g).connect(out);
    g.gain.setValueAtTime(0.001, t); g.gain.linearRampToValueAtTime(0.035, t + 0.08); g.gain.linearRampToValueAtTime(0.058, t + 1.5); g.gain.linearRampToValueAtTime(0.0001, t + 1.6);
    f.frequency.setValueAtTime(380, t); f.frequency.linearRampToValueAtTime(2030, t + 1.5);
    for (const [type, k] of [['sawtooth', 1], ['square', 1.505], ['sine', 0.5]]) { const o = ac.createOscillator(); o.type = type; o.frequency.setValueAtTime(85 * k, t); o.frequency.linearRampToValueAtTime(227 * k, t + 1.5); o.connect(f); o.start(t); o.stop(t + 1.65); }
    for (let i = 0; i < 6; i++) hit(ac, out, t + 0.1 + i * 0.25, sound); return 1.7;
  }
  if (family === 'explosive') { tone(ac, out, t, { noisy: true, from: 1400, to: 50, time: 0.7, vol: 0.9 }); tone(ac, out, t, { from: 110, to: 30, time: 0.5, vol: 0.7 }); hit(ac, out, t + 0.03, sound); return 0.9; }
  tone(ac, out, t, { noisy: true, from: 500, to: 7000, time: 0.42, vol: 0.5 }); tone(ac, out, t, { type: 'sawtooth', from: 70, to: 420, time: 0.34, vol: 0.13 }); tone(ac, out, t, { type: 'triangle', from: 900, to: 2600, time: 0.36, vol: 0.1 });
  hit(ac, out, t + 0.32, sound); return 0.8;
}
