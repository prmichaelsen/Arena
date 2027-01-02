// Picks where people start in Advance, for every level or the ones named, and writes advance-spots.js: `node tools/advance-starts.js [level ...]`.
// It tries every place where someone can stand, measures the way to the circle on foot, lets a bot run it, and takes places that are apart from each
// other: for the attackers about ATTACK s from it on the side they come from, for the defenders about DEFEND s, rather on the side of the next circle.
// It prints the metres, the seconds, and what it had to give up.
import { writeFileSync } from 'node:fs';
import * as S from '../public/shared.js';
import { places } from '../mode-places.js';
import { graph, route, walkable } from '../paths.js';
import { LETTERS } from '../public/modes.js';
import { MANY, beside, farOff, reach } from '../advance-starts.js';
import { SPOTS } from '../advance-spots.js';
import { facing, view, walled } from '../facing.js';
import { runner } from './advance-run.js';
import level from '../level.js';

const ATTACK = 4, DEFEND = 2; // seconds
// Moonshot's outer islands can only be reached by the jump from the one before: defenders start there, as on the small island itself they would
// be back in the circle before anyone could take it
// Sunder's C, the Raft, up on a platform with two walkways to it, is a long way for attackers.
const OTHERS = { 'sunder C': [5, 3.2], 'moonshot A': [7.5, 4], 'moonshot C': [7.5, 4] };
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]), down = (x, y, z) => S.rayWorld([x, y, z], [0, -1, 0]);
// how far from s to p on foot, or Infinity: as people walk, while bots give a narrow gap a wide berth (`tight` in paths.js)
export function onFoot(g, s, p) {
  const from = [s[0], s[1] + 0.05, s[2]], way = route({ ...g, tight: new Set() }, from, p); if (!way || !walkable(from, way[1] ?? p)) return Infinity;
  return way.reduce((n, q, i) => n + Math.hypot(...q.map((v, k) => v - (i ? way[i - 1] : from)[k])), 0);
}
// room to stand and take a step to any side, and nothing there that does something to whoever starts on it
export function room([x, y, z]) {
  const s = [x, y, z]; if (S.blocked([x, y + 0.05, z]) || down(x, y + 0.5, z) > 0.8 || S.beltAt(s) || S.wet(s)) return false;
  if (S.pads.some((p) => flat(p.p, s) < 4 && Math.abs(p.p[1] - y) < 2) || S.items.some((i) => flat(i.p, s) < 2.6 && Math.abs(i.p[1] - y) < 2) || S.VEHICLES.some((v) => flat(v.p, s) < 4)) return false;
  let ok = 0; for (let i = 0; i < 8; i++) { const X = x + Math.sin(i * Math.PI / 4) * 1.5, Z = z + Math.cos(i * Math.PI / 4) * 1.5, d = down(X, y + 1.2, Z) - 1.2; if (Math.abs(d) < 0.9 && !S.blocked([X, y - d + 0.05, Z])) ok++; }
  return ok >= 7;
}
function pick(l) {
  S.setLevel(l); S.setCrates(0); const g = graph(l.ways ? l : { ...l, ways: [], free: true }), line = places(l.id, 'line'), run = runner(l.id), round = (s) => s.map((v) => Math.round(v * 100) / 100);
  const known = [...l.spawns.map((s) => ({ s: s.slice(0, 3), own: true })), ...g.nodes.map((s) => ({ s: round(s) }))];
  return line.map(({ p, r }, i) => {
    const of = reach(l.id, i), { far, near } = of, [much, little] = OTHERS[`${l.id} ${LETTERS[i]}`] ?? [ATTACK, DEFEND], a = line[i - 1]?.p ?? p, b = line[i + 1]?.p ?? p, on = [b[0] - a[0], b[2] - a[2]], long = Math.hypot(...on), z = line[i], more = [];
    // and a grid round the circle, on a small level as far out as the attackers
    const small = g.nodes.length < 250, wide = Math.ceil((small ? far + 24 : near) / 2) * 2;
    for (let x = -wide; x <= wide; x += 2) for (let q = -wide; q <= wide; q += 2) for (const h of [1.5, 5, -2]) {
      if (Math.hypot(x, q) > near && (x % 4 || q % 4)) continue;
      const X = p[0] + x, Z = p[2] + q, y = p[1] + h; if (S.blocked([X, y, Z])) continue; const d = down(X, y, Z); if (d < 12) more.push({ s: round([X, y - d + 0.02, Z]) });
    }
    const all = [...known, ...more].filter(({ s }, n, l) => room(s) && !walled(view(s, facing(s.slice(0, 3), p))) && l.findIndex((o) => flat(o.s, s) < 1 && Math.abs(o.s[1] - s[1]) < 1) === n)
      .map((c) => ({ ...c, d: flat(c.s, p), side: ((c.s[0] - p[0]) * on[0] + (c.s[2] - p[2]) * on[1]) / long }));
    // the cheapest first, each at least `apart` from the others; what no bot gets away from does not count
    const take = (list, cost, apart, ok = () => true) => { const got = []; for (const c of list.map((c) => ({ ...c, cost: cost(c) })).sort((a, b) => a.cost - b.cost)) if (got.length < MANY && c.t < Infinity && ok(c) && got.every((o) => flat(o.s, c.s) >= apart || Math.abs(o.s[1] - c.s[1]) > 3)) got.push(c); return got; };
    // where the line has more than three circles it goes to and fro, and "behind" can be anywhere: there attackers rather start near the circle they have just taken, 20 m counting as much as a second
    const from = (s) => (i && line.length > 3 ? flat(s, a) / 20 : 0);
    const walked = (list) => list.map((c) => ({ ...c, w: onFoot(g, c.s, p) })).filter((c) => c.w < Infinity), timed = (list) => list.map((c) => ({ ...c, t: run(c.s, z, i) }));
    const off = timed(walked(all.filter((c) => farOff(c.s, z, of) && c.d < far + 50)).filter((c) => c.w >= far)), behind = off.filter((c) => c.side < 0), late = (c) => Math.abs(c.t - much) * (c.t > much ? 1 : 2) - (c.own ? 0.7 : 0) + from(c.s);
    const fair = (c) => c.t >= much * 0.7 && c.t <= much * 2; let attack = take(behind, late, small ? 4 : 5, fair), note = '';
    if (attack.length < 4) { attack = take(off, (c) => c.side / 15 + late(c), 4, fair); note = `  too little behind ${LETTERS[i]}: attackers start beside or before it`; }
    if (attack.length < 4) { attack = take(off, late, 4); note = `  nothing ${(much * 0.7).toFixed(1)} s from ${LETTERS[i]}`; }
    const least = Math.min(...attack.map((c) => c.w)), soon = Math.min(...attack.map((c) => c.t));
    // not within 25 m of where an attacker starts, where there is a choice, and not back in the circle in no time
    const back = timed(walked(all.filter((c) => beside(c.s, z, of))).filter((c) => c.w <= near && c.w < least)).map((c) => ({ ...c, off: Math.min(...attack.map((o) => flat(o.s, c.s))) }));
    const handy = (c) => Math.abs(c.t - little) * 2 + Math.max(0, 4 - c.side) * 0.08 + Math.max(0, 25 - c.off) * 0.2 - (c.own ? 0.4 : 0);
    let defend = take(back, handy, 4, (c) => c.t < soon * 0.8 && c.t > little * 0.5); if (defend.length < 4) defend = take(back, handy, 4, (c) => c.t < soon * 0.8);
    const span = (l, k) => (l.length ? `${Math.min(...l.map((c) => c[k])).toFixed(k === 't' ? 1 : 0)}-${Math.max(...l.map((c) => c[k])).toFixed(k === 't' ? 1 : 0)}` : 'none');
    console.log(`${l.id.padEnd(9)} ${LETTERS[i]}  attack ${attack.length}: ${span(attack, 'd')} m, on foot ${span(attack, 'w')}, ${span(attack, 't')} s   defend ${defend.length}: ${span(defend, 'd')} m, on foot ${span(defend, 'w')}, ${span(defend, 't')} s${note}`);
    return { attack: attack.map((c) => c.s), defend: defend.map((c) => c.s) };
  });
}
if (process.argv[1]?.endsWith('tools/advance-starts.js')) {
  const only = process.argv.slice(2), out = { ...SPOTS }; for (const l of S.allLevels(level)) if (!only.length || only.includes(l.id)) out[l.id] = pick(l);
  const spots = (l) => `[${l.map((s) => `[${s.join(', ')}]`).join(', ')}]`;
  writeFileSync(new URL('../advance-spots.js', import.meta.url), `// Written by \`node tools/advance-starts.js\`: where the attackers and the defenders of each circle start in Advance. For A, B, C and so on in turn. 78 of them were moved\n// by hand on 2027-01-02, as they looked at a wall; a fourth number is where one looks (facing.js). A new run for a level replaces those, with others that see the circle. Sunder's C and F were put\n// together by hand that day, from two runs and how soon bots take the circle.\nexport const SPOTS = {\n${Object.entries(out).map(([id, l]) => `  ${id}: [\n${l.map((c) => `    { attack: ${spots(c.attack)},\n      defend: ${spots(c.defend)} },\n`).join('')}  ],\n`).join('')}};\n`);
}
