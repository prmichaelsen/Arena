// Where people start in Advance. A rule, not a preference: attackers never start within `far` metres of the circle they attack, straight or on
// foot, and defenders never in the circle they defend nor closer to its edge than `clear` metres, but within `near` metres of it on foot.
// The places are in advance-spots.js, written by `node tools/advance-starts.js` from the circles in mode-places.js: run it again when a level or
// its `line` changes. test-advance-starts.js checks them. Whatever the list says, a place that breaks the rule for the circles of now is left out.
import * as S from './public/shared.js';
import { SPOTS } from './advance-spots.js';

export const MANY = 8; // how many places each side has for a circle, where there is room
// By level: how far off attackers start at least (for A, B, C and so on in turn, where that differs), and how long a defender's way is at most;
// `clear`: metres from the circle's edge to where a defender starts at least. People run 18 m a second. The small levels have less room: in Pocket
// nobody can be 45 m from B. In Moonshot a way to A or C is a jump from another island.
const USUAL = { far: 45, near: 45, clear: 5 };
export const REACH = { orbit: { far: [32, 38, 45], near: 40 }, foundry: { far: [32, 28, 34], near: 32 }, moonshot: { far: [40, 32, 40], near: 62 }, pocket: { far: [36, 22, 36], near: 29 }, sandbox: { far: 28, near: 32 }, mirewood: { far: 34, near: 38 }, sunder: { near: 62 } };
export const reach = (id, i) => { const { far, near, clear } = { ...USUAL, ...REACH[id] }; return { far: far[i] ?? far, near, clear }; }; // for circle i
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);
export const farOff = (s, z, { far }) => flat(s, z.p) >= far; // may an attacker of circle z start at s?
export const beside = (s, z, { near, clear }) => flat(s, z.p) >= z.r + clear && flat(s, z.p) <= near; // may a defender?

// for the circles `line` of level `id`: the places for the attackers or the defenders of circle i
export function starts(id, line, i, attack) {
  const z = line[i], of = reach(id, i), ok = (s) => (attack ? farOff : beside)(s, z, of);
  const own = (SPOTS[id]?.[i]?.[attack ? 'attack' : 'defend'] ?? []).filter(ok); if (own.length) return own;
  // a level without a list, or whose circles have moved away from it: the level's own places that fit, and if none does, those that come closest to it
  const fit = S.spawns.filter(ok); if (fit.length) return fit;
  const by = (a, b) => flat(a, z.p) - flat(b, z.p), out = S.spawns.filter((s) => flat(s, z.p) > z.r + 1).sort(by), all = out.length ? out : [...S.spawns].sort(by);
  return attack ? all.slice(-3) : all.slice(0, 3);
}
