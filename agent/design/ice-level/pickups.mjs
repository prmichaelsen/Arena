// @scry.entry
// id: code.arena-ice-pickup-map~e943ca68
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "ice-level", "guns", "pickups", "topic:level-design", "level-design"]
// summary: >
//   Draws Ice Caverns from above with every gun, health pack and power-up marked, and a numbered list of the guns with X, Y, Z, side and the time until each
//   is back: plan.svg with the level's own items over it, as pickups.svg. Also: pickups.mjs, pickups.png, top-down map, gun map, pickup list.
// rationale: >
//   Somebody who wants a gun moved can name it by its number or its place.
// applies: >
//   moving a gun on the ice level, showing somebody where its guns lie
// seeded_questions:
//   - "Is there a map of the guns on Ice Caverns?"
//   - "ice level pickups picture"
// @scry.entry.end
// node agent/design/ice-level/pickups.mjs     Run plan.mjs first when ice-plan.js has changed.
import { readFileSync, writeFileSync } from 'node:fs';
import * as S from '../../../public/shared.js';
import level from '../../../level.js';
import { HALF_X, HALF_Z } from '../../../ice-plan.js';

const l = S.allLevels(level).find((x) => x.id === 'ice'), here = (f) => new URL(f, import.meta.url), K = 6, X = (x) => (x + HALF_X + 6) * K, Z = (z) => (z + HALF_Z + 6) * K, H = (2 * HALF_Z + 12) * K, MAP = (2 * HALF_X + 12) * K, WIDE = MAP + 620;
const hex = (c) => `#${c.toString(16).padStart(6, '0')}`, n1 = (v) => (Math.abs(v) < 0.3 ? 0 : Math.round(v * 2) / 2), o = [];
const plan = readFileSync(here('plan.svg'), 'utf8').split('\n').filter((t) => !/<text [^>]*>(big bridge|lower|bridge)<\/text>/.test(t)).join('\n').replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '');
for (const i of l.items.filter((i) => !i.gun)) { const x = X(i.p[0]), z = Z(i.p[2]), r = i.hp === 50 ? 7 : 10; o.push(i.power ? `<rect x="${x - 15}" y="${z - 15}" width="30" height="30" transform="rotate(45 ${x} ${z})" fill="#ff8a1f" stroke="#06222f" stroke-width="2"/>` : `<circle cx="${x}" cy="${z}" r="${r}" fill="#fff" stroke="#06222f" stroke-width="2"/><path d="M${x - r * 0.6} ${z}h${r * 1.2}M${x} ${z - r * 0.6}v${r * 1.2}" stroke="#1f9d4d" stroke-width="${r * 0.45}"/>`); }
const side = ({ p }, far = 12) => (Math.abs(p[0] - 1.5) < far ? 'middle' : p[0] < 0 ? 'west' : 'east');
l.items.filter((i) => i.gun).forEach((i, k) => {
  const x = X(i.p[0]), z = Z(i.p[2]), c = hex(level.weapons[i.gun].colour), y = 78 + k * 46, name = level.weapons[i.gun].name, badge = (x, z) => `<circle cx="${x}" cy="${z}" r="16" fill="#06121c" stroke="${c}" stroke-width="5"/><text x="${x}" y="${z + 6}" font-size="17" fill="#fff" text-anchor="middle" font-weight="700">${k + 1}</text>`;
  o.push(badge(x, z), badge(MAP + 40, y), `<text x="${MAP + 68}" y="${y + 6}" font-size="18" fill="#eafcff" font-weight="600">${name}</text><text x="${MAP + 240}" y="${y + 6}" font-size="17" fill="#bfe3f0">X ${n1(i.p[0])}, Y ${n1(i.p[1])}, Z ${n1(i.p[2])}</text><text x="${MAP + 440}" y="${y + 6}" font-size="17" fill="#bfe3f0">${side(i)}</text><text x="${MAP + 520}" y="${y + 6}" font-size="17" fill="#bfe3f0">${i.wait / 1000} s</text>`);
});
o.push(`<text x="${MAP + 24}" y="36" font-size="20" fill="#fff" font-weight="700">Guns on Ice Caverns</text><text x="${MAP + 520}" y="36" font-size="16" fill="#bfe3f0">back after</text>`, `<text x="${MAP + 24}" y="${H - 60}" font-size="16" fill="#bfe3f0">White with a cross: health, the larger ones 100.</text><text x="${MAP + 24}" y="${H - 86}" font-size="16" fill="#bfe3f0">Orange, under 11: Overdrive, on the lower bridge.</text><text x="${MAP + 24}" y="${H - 34}" font-size="16" fill="#bfe3f0">X runs east, Z south, Y is the height: canyons 0, ledges 12, labyrinth -10.</text>`);
writeFileSync(here('pickups.svg'), `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${WIDE} ${H + 126}" width="${WIDE}" height="${H + 126}" font-family="system-ui,sans-serif"><rect width="100%" height="100%" fill="#0b1c2a"/>${plan}${o.join('\n')}</svg>\n`);
