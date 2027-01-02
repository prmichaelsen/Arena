// @scry.entry
// id: code.arena-creature-sounds~58273781
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "topic:sounds", "sounds", "web-audio", "synthesised"]
// summary: >
//   The sounds of ArenaCraft's creatures, made in code: steps, a blade that goes up, a leap, a death, and a nest that opens. A large one sounds deep and heavy, a larva
//   like a tick, and each is heard from the side it is on. What to play is worked out on the page from where a creature is and whether its blade is up. Also:
//   creature-sounds.js, stereo panner, footsteps, screech, wind-up warning, budget of steps a second, nearest first.
// rationale: >
//   Creatures come from behind as well, and a raised blade that is heard can be dodged. No recording was paid for.
// applies: >
//   changing how a creature sounds, adding a sound to a new stage, hearing where a sound comes from, making a sound in code
// seeded_questions:
//   - "How are the creatures' sounds made in ArenaCraft?"
//   - "Which sounds does a creature make, and when?"
//   - "arena stereo direction of a sound"
// @scry.entry.end
import { KINDS } from './creature-kinds.js';

const EARS = 45, STEPS = 14; // metres from which a creature is heard; steps played in a second at most, all of them together
const deep = (kind) => Math.max(0, Math.min(1, Math.log(KINDS[kind].body.tall / 0.45) / Math.log(4.9 / 0.45))); // 0 for a larva, 1 for the crab
const between = (a, b, k) => a * (b / a) ** k;

// The tones each sound is made of: { from, to } in Hz, `wait` and `time` in seconds, `vol`, and `noise` or the shape of its wave. `s`: how large the creature is, 0 to 1
export const SOUNDS = {
  step: (s) => [{ noise: true, from: between(5200, 1500, s), to: between(2600, 260, s), time: 0.03 + 0.07 * s, vol: 0.05 + 0.2 * s }, ...(s > 0.5 ? [{ from: between(170, 84, s), to: 38, time: 0.16, vol: 0.5 * s }] : [])],
  raise: (s) => [{ shape: 'sawtooth', from: between(950, 170, s), to: between(2300, 560, s), time: 0.16 + 0.3 * s, vol: 0.05 + 0.1 * s }, { noise: true, from: between(3000, 900, s), to: between(6500, 4200, s), time: 0.16 + 0.34 * s, vol: 0.06 + 0.13 * s }],
  leap: (s) => [{ shape: 'sawtooth', from: between(1500, 420, s), to: between(700, 130, s), time: 0.3 + 0.25 * s, vol: 0.07 + 0.1 * s }, { noise: true, from: 700, to: 3400, time: 0.28, vol: 0.12 + 0.12 * s }],
  die: (s) => [{ shape: 'sawtooth', from: between(1700, 330, s), to: between(420, 46, s), time: 0.18 + 0.6 * s, vol: 0.08 + 0.17 * s }, { noise: true, from: between(4200, 1700, s), to: 120, time: 0.12 + 0.4 * s, vol: 0.12 + 0.25 * s }, { from: 92, to: 30, wait: 0.25 * s, time: 0.35, vol: 0.55 * s }],
  nest: () => [{ noise: true, from: 260, to: 1500, time: 0.9, vol: 0.34 }, { shape: 'sawtooth', from: 42, to: 96, time: 1.0, vol: 0.2 }, { from: 64, to: 34, wait: 0.5, time: 0.8, vol: 0.5 }],
};
// How loud and from which side: -1 left, 1 right. ear: { at, right }: where the listener is, and the way to its right
export function heard(at, ear, range = EARS) {
  const d = at.map((v, i) => v - ear.at[i]), far = Math.hypot(...d); if (far > range) return null;
  return { much: Math.min(1, 6 / (2 + far)) * (1 - (far / range) ** 2), side: far < 0.5 ? 0 : Math.max(-1, Math.min(1, (d[0] * ear.right[0] + d[1] * ear.right[1] + d[2] * ear.right[2]) / far)) * 0.85 };
}

// out(): { ac, to, noise } to play into, or null while there is no sound; ear(): see heard().
//   see(id, kind, p, up, dt)  once a frame for each creature that is about; frame(dt)  after them: plays what they did, the nearest first
//   play(name, kind, at)      at once
export function creatureSounds(out, ear) {
  const about = new Map(); let did = [], room = STEPS;
  function play(name, kind, at) {
    const o = out(), h = o && heard(at, ear(), name === 'nest' ? 90 : EARS); if (!h) return false; const { ac, to, noise } = o, side = ac.createStereoPanner?.(); if (side) { side.pan.value = h.side; side.connect(to); }
    for (const { shape = 'sine', from, to: end, wait = 0, time, vol, noise: hiss } of SOUNDS[name](kind ? deep(kind) : 1)) {
      const t = ac.currentTime + wait, g = ac.createGain(), much = Math.max(0.0009, vol * h.much); g.gain.setValueAtTime(much, t); g.gain.exponentialRampToValueAtTime(0.0008, t + time); g.connect(side ?? to); let src, pitch;
      if (hiss) { src = ac.createBufferSource(); src.buffer = noise; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 0.7; pitch = f.frequency; src.connect(f).connect(g); } else { src = ac.createOscillator(); src.type = shape; pitch = src.frequency; src.connect(g); }
      const off = 0.94 + 0.12 * Math.random(); pitch.setValueAtTime(from * off, t); pitch.exponentialRampToValueAtTime(end * off, t + time); if (hiss) src.start(t, Math.random() * 0.5); else src.start(t); src.stop(t + time);
    }
    return true;
  }
  return {
    play,
    see(id, kind, p, up, dt) {
      if (!Object.hasOwn(KINDS, kind)) return; const was = about.get(id), k = KINDS[kind]; if (!was || was.kind !== kind || dt <= 0) { about.set(id, { kind, p: [...p], up, ran: 0, air: 0, here: true }); return; }
      const far = Math.hypot(p[0] - was.p[0], p[2] - was.p[2]), rise = (p[1] - was.p[1]) / dt; was.here = true; was.air = Math.max(0, was.air - dt); if (far > 4) { was.p = [...p]; return; } // put somewhere else
      if (up && !was.up) did.push(['raise', kind, p]); was.up = up;
      if (k.leap && rise > 4 && was.air === 0) { did.push(['leap', kind, p]); was.air = 1.2; }
      was.ran += far; const stride = Math.max(1.5, 0.8 + 0.35 * k.body.tall); if (was.ran > stride) { was.ran %= stride; if (Math.abs(rise) < 3) did.push(['step', kind, p]); } was.p = [...p];
    },
    frame(dt) {
      for (const [id, c] of about) { if (!c.here) about.delete(id); c.here = false; }
      room = Math.min(STEPS / 4, room + STEPS * dt); if (!did.length) return; const { at } = ear(), off = ([, , p]) => Math.hypot(...p.map((v, i) => v - at[i]));
      for (const [name, kind, p] of did.sort((a, b) => off(a) - off(b))) { if (name === 'step') { if (room < 1) continue; if (play(name, kind, p)) room--; } else play(name, kind, p); } did = [];
    },
  };
}
