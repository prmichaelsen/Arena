// Bots in a match with a kit (public/kits.js), where everyone starts with the same guns. In Shotty Snipers half of them climb to a high
// place and snipe from there, and the other half run at people, as bots who have found a sniper rifle do; within the shotgun's
// reach all of them use that. In Railgun Insta-kill they aim worse and shoot later than with the usual railgun, as with every gun that kills in one hit.
// Far off they aim better with the sniper rifle than those do who have found one, or on the big levels hardly anybody would be hit. tools/kit-bots.js has the figures.
import * as S from './public/shared.js';

const CARE = { insta: { rail: { miss: 2, react: 250, rest: [300, 900] } }, shotty: { sniper: { miss: 2, react: 500, rest: [500, 1500] } } }; // as SNIPE in sim.js
export const care = (kit, gun) => CARE[kit]?.[gun] ?? null;
// the gun for someone that far off
export const hand = (b, dist) => { const near = S.WEAPONS.shotgun; return near && (dist < near.range || !S.WEAPONS.sniper || (dist < near.range * 2 && b.cool?.sniper > Date.now())) ? 'shotgun' : S.WEAPONS.sniper ? 'sniper' : Object.keys(S.WEAPONS)[0]; };
// where one who snipes goes: one of the high places nearest to it, or null on a level without any
export function lookout(b, goals) {
  const far = (g) => Math.hypot(...g.map((x, i) => x - b.p[i])), high = goals.filter((g) => g[1] > 5).sort((p, q) => far(p) - far(q)).slice(0, 5);
  return high.length ? high[Math.floor(Math.random() * high.length)] : null;
}
// One who has not got anywhere for two seconds, as on a ledge under a window with somebody behind it, steps off in any direction. Everyone
// runs at everyone in such a match, so it happens far more often than with the guns of the map.
export function shake(b, now) {
  const a = b.ai, m = a.mark ??= { at: now, p: [...b.p] };
  if (Math.hypot(b.p[0] - m.p[0], b.p[2] - m.p[2]) > 1.5) { a.mark = { at: now, p: [...b.p] }; return; }
  if (now - m.at < 2000) return;
  const way = Math.random() * 2 * Math.PI; a.mark = null; a.off = now + 700; a.aside = [b.p[0] + Math.sin(way) * 12, b.p[1], b.p[2] + Math.cos(way) * 12]; a.path = a.goal = null;
}
