// Gusts of sand: a level whose `fog` has a `gust` is clear most of the time, and every so often the sand comes up until
// nobody sees further than a few metres, and settles again. The look and the sound are in storm.js.
//   gust: { every, rise, hold, fall: seconds, far: metres that can be seen at its thickest, sight: how far bots see then }
// It runs on the server's clock alone, so everyone is in the same gust and nothing has to be sent.
// The browser and the server both run this file.

const soft = (t) => t * t * (3 - 2 * t);
// how thick the sand is at a time in ms, 0 to 1
export function gust(g, now) {
  if (!g) return 0;
  const s = (now / 1000) % g.every - (g.every - g.rise - g.hold - g.fall); // a cycle starts clear and ends with the gust
  return s <= 0 ? 0 : s < g.rise ? soft(s / g.rise) : s < g.rise + g.hold ? 1 : soft(Math.max(0, 1 - (s - g.rise - g.hold) / g.fall));
}
// how far can be seen when it is `k` thick: from `clear` metres down to g.far, closing in evenly to the eye
export const reach = (g, k, clear) => 1 / (1 / clear + (1 / g.far - 1 / clear) * k);
// how far a bot sees through it: always a little less than a person
export const botSight = (g, k) => (k > 0.02 ? reach(g, k, 500) * g.sight / g.far : Infinity);
// Throws a readable reason if a gust is malformed.
export function checkGust(g) {
  if (!['every', 'rise', 'hold', 'fall', 'far', 'sight'].every((k) => Number.isFinite(g?.[k]) && g[k] > 0) || g.rise + g.hold + g.fall >= g.every || g.far < 5 || g.sight > g.far) throw new Error('level: a gust needs every, rise, hold and fall in seconds, with clear air between two gusts, a far of at least 5 m and a sight no further than that');
}
