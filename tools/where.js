// Where was someone standing, and what were they aiming at? Answers from the match recordings.
//
//   node tools/where.js                        now, everyone who is playing
//   node tools/where.js 10:08:48               that time today (UTC), or yesterday if it has not come yet
//   node tools/where.js 2026-12-31T10:08:48Z Ann
//   node tools/where.js -30 Ann                30 seconds ago
//
// --dir FOLDER   where the recordings are (default: ARENA_RECORD, or .record)
// --span N       how many seconds to show either side (default 5), as people often speak a little after they look
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as S from '../public/shared.js';
import { level as levelOf, read, recordings } from '../record/read.js';

const cm = (v) => Math.round(v * 100) / 100, spot = (p) => `x ${cm(p[0])}, y ${cm(p[1])}, z ${cm(p[2])}`;
const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// x is east and z is south, as on the plan in the game's menu
const compass = (dx, dz) => ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'][Math.round(Math.atan2(dx, -dz) / (Math.PI / 4) + 8) % 8];
const itemName = (l, it) => (it.gun ? l.weapons[it.gun]?.name ?? it.gun : it.power ? S.POWERS[it.power]?.name ?? it.power : `health +${it.hp}`);
const nearest = (list, p) => list.map((x) => ({ x, far: far(x.p, p) })).sort((a, b) => a.far - b.far)[0];

// What a ray from the eye meets first, in the level as it was then.
export function target(l, f, row) {
  S.setLevel(l); S.setCrates(f.other?.cr ?? 0);
  const o = [row[1], row[2] + S.eyeUp({ low: row[12] }), row[3]], d = S.dir(row[4], row[5]), world = S.rayWorld(o, d);
  const on = (t) => o.map((x, i) => x + d[i] * t);
  let t = world, what = null;
  for (const e of f.ps) {
    if (e[0] === row[0] || e[9]) continue;
    const at = S.rayPlayer(o, d, e.slice(1, 4), S.tall({ low: e[12] }));
    if (at < t) { t = at; const p = f.who.find((x) => x.id === e[0]); what = { kind: 'fighter', id: e[0], text: `${p?.name ?? 'someone'}#${e[0]}` }; }
  }
  if (t >= 500) return { d, far: Infinity, at: null, what: { kind: 'sky', text: 'nothing: open sky' } };
  if (!what) {
    const b = l.boxes.find((b) => Math.abs(S.rayBox(o, d, b.min, b.max) - t) < 1e-6);
    const crate = S.crates.find((c, i) => !((f.other?.cr ?? 0) >> i & 1) && Math.abs(S.rayBox(o, d, c.min, c.max) - t) < 1e-6);
    if (crate) what = { kind: 'crate', text: `a crate that blows up, standing at ${spot([(crate.min[0] + crate.max[0]) / 2, crate.min[1], (crate.min[2] + crate.max[2]) / 2])}` };
    else if (!b) what = { kind: 'ground', text: 'the ground' };
    else {
      const size = b.max.map((v, i) => cm(v - b.min[i])), at = on(t), touch = (v, i) => Math.abs(at[i] - v[i]) < 1e-3;
      const face = touch(b.max, 1) ? 'top' : touch(b.min, 1) ? 'underside' : touch(b.max, 0) ? 'east side' : touch(b.min, 0) ? 'west side' : touch(b.max, 2) ? 'south side' : 'north side';
      what = { kind: 'box', box: b, text: `the ${face} of a ${b.bare ? 'landmark' : b.roof ? 'roof' : 'box'} ${size[0]} wide, ${size[1]} high, ${size[2]} deep, middle of its base at ${spot([(b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2])}, colour #${(b.c >>> 0).toString(16).padStart(6, '0')}` };
    }
  }
  // a pickup or jump pad blocks nothing, but may well be what is being looked at
  const by = [...l.items.map((it) => ({ p: it.p, name: `the ${itemName(l, it)} pickup` })), ...l.pads.map((p) => ({ p: p.p, name: 'a jump pad' }))].map((x) => {
    const m = [x.p[0], x.p[1] + 0.6, x.p[2]], along = m.reduce((n, v, i) => n + (v - o[i]) * d[i], 0);
    return { ...x, along, off: far(on(along), m) };
  }).filter((x) => x.along > 0 && x.along < t + 1 && x.off < 0.8 + x.along * 0.02).sort((a, b) => a.off - b.off)[0];
  return { d, far: t, at: on(t), what, near: by };
}
// The people in the recordings within `span` ms of `t`, each with every frame of theirs: [{ who, room, frames: [{ at, f, row }] }]
export function find(dir, t, { name, span = 5000 } = {}) {
  const out = new Map(), want = name?.toLowerCase().replace(/^#/, '');
  for (const { file, start } of recordings(dir)) {
    if (start > t + span || fs.statSync(file).mtimeMs < t - span - 1000) continue;
    for (const f of read(file, t - span, t + span)) if (f.ps) for (const row of f.ps) {
      const p = f.who.find((x) => x.id === row[0]);
      if (!p || (want ? p.name.toLowerCase() !== want && String(p.id) !== want : p.bot || row[10])) continue;
      const k = `${f.room}#${p.id}`; if (!out.has(k)) out.set(k, { who: p, room: f.room, frames: [] });
      out.get(k).frames.push({ at: f.at, f, row });
    }
  }
  for (const x of out.values()) x.frames.sort((a, b) => a.at - b.at);
  // someone who dropped and came back as new has two places for a moment: the one that is played is meant
  const here = [...out.values()].filter((x) => x.frames.some((f) => !f.row[10]));
  return here.length ? here : [...out.values()];
}
export const closest = (frames, t) => frames.reduce((best, x) => (Math.abs(x.at - t) < Math.abs(best.at - t) ? x : best));

const hms = (at) => new Date(at).toISOString().slice(11, 21);
export function describe(dir, t, { who, room, frames }, span = 5000) {
  const x = closest(frames, t), l = levelOf(dir, x.f.level.hash), row = x.row, p = row.slice(1, 4), aim = target(l, x.f, row);
  const down = S.rayWorld([p[0], p[1] + 0.5, p[2]], [0, -1, 0]) - 0.5;
  const area = l.areas?.length ? nearest(l.areas, p) : null, item = l.items.length ? nearest(l.items, p) : null;
  const off = Math.abs(x.at - t) > 100 ? `, ${cm(Math.abs(x.at - t) / 1000)} s ${x.at < t ? 'before' : 'after'} the time asked for` : '';
  const lines = [`${who.name}#${who.id} on ${l.name}, ${new Date(x.at).toISOString()}${off} (room ${room})`,
    `  stood at   ${spot(p)}${row[9] ? row[10] ? ', paused' : ', dead and waiting to come back' : down > 0.3 ? `, ${down > 400 ? 'over open space' : `${cm(down)} m above the floor`}` : ''}${row[12] ? ', crouched' : ''}, health ${row[6]}`];
  if (area) lines.push(`  area       ${area.far < 6 ? 'at' : `${Math.round(area.far)} m ${compass(p[0] - area.x.p[0], p[2] - area.x.p[2])} of`} the ${area.x.name}`);
  if (item) lines.push(`  close by   the ${itemName(l, item.x)} pickup at ${spot(item.x.p)}, ${cm(item.far)} m away`);
  const deg = Math.round(row[5] * 180 / Math.PI);
  lines.push(`  facing     ${compass(aim.d[0], aim.d[2])}${deg ? `, ${Math.abs(deg)}° ${deg > 0 ? 'up' : 'down'}` : ', level'} (yaw ${row[4]}, pitch ${row[5]})`,
    `  aiming at  ${aim.what.text}${aim.at ? `\n             it meets it at ${spot(aim.at)}, ${cm(aim.far)} m away` : ''}${aim.near ? `\n             the aim passes ${aim.near.name} at ${spot(aim.near.p)}` : ''}`);
  if (span) {
    lines.push('  either side, a line a second:');
    for (let s = Math.ceil(-span / 1000); s * 1000 <= span; s++) {
      const y = closest(frames, t + s * 1000); if (Math.abs(y.at - t - s * 1000) > 300) continue;
      const a = target(y.f.level.hash === x.f.level.hash ? l : levelOf(dir, y.f.level.hash), y.f, y.row);
      lines.push(`    ${s > 0 ? '+' : s ? '' : ' '}${s} s  ${hms(y.at)}  at ${spot(y.row.slice(1, 4))}  aim meets ${a.at ? spot(a.at) : 'sky'}${a.what.kind === 'fighter' ? ` (${a.what.text})` : ''}`);
    }
  }
  return lines.join('\n');
}
export function when(text, now = Date.now()) {
  if (!text || text === 'now') return now;
  if (/^-\d+(\.\d+)?s?$/.test(text)) return now + parseFloat(text) * 1000;
  if (/^\d{1,2}:\d\d(:\d\d(\.\d+)?)?Z?$/.test(text)) {
    const [h, ...rest] = text.replace('Z', '').split(':'), t = Date.parse(`${new Date(now).toISOString().slice(0, 10)}T${h.padStart(2, '0')}:${rest.join(':')}Z`);
    return t > now ? t - 86400000 : t;
  }
  return Date.parse(/(Z|[+-]\d\d:?\d\d)$/.test(text) ? text : `${text}Z`); // no zone given: UTC
}

if (process.argv[1] && fs.realpathSync(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2), opt = (k) => { const i = args.indexOf(k); return i < 0 ? undefined : args.splice(i, 2)[1]; };
  const root = path.join(import.meta.dirname, '..'), given = opt('--dir'), span = +(opt('--span') ?? 5) * 1000;
  const dir = given ? path.resolve(given) : path.resolve(root, process.env.ARENA_RECORD || '.record');
  const [time, ...name] = args, t = when(time), who = name.join(' ') || undefined;
  if (!Number.isFinite(t) || !Number.isFinite(span)) { console.error('usage: node tools/where.js [now | 10:08:48 | 2026-12-31T10:08:48Z | -30] [name] [--span seconds] [--dir folder]'); process.exit(2); }
  let found = find(dir, t, { name: who, span });
  // the last few seconds are still on their way to the disk
  for (let i = 0; i < 14 && Date.now() - t < 9000 && !found.some((x) => x.frames.at(-1).at >= t - 100); i++) { await new Promise((r) => setTimeout(r, 500)); found = find(dir, t, { name: who, span }); }
  if (found.length) console.log(found.map((x) => describe(dir, t, x, span)).join('\n\n'));
  else {
    console.log(`${who ?? 'Nobody'} ${who ? 'is not in a recording' : 'was playing in a recording'} at ${new Date(t).toISOString()}, or within ${span / 1000} s of it. Looked in ${dir}.`);
    let last = null; // the last moment before it
    for (const { file } of recordings(dir).filter((r) => r.start <= t).reverse()) { for (const f of read(file, -Infinity, t)) if (f.ps?.some((row) => f.who.some((p) => p.id === row[0] && !p.bot && !row[10] && (!who || p.name.toLowerCase() === who.toLowerCase())))) last = f.at; if (last) break; }
    if (last) console.log(`The last moment before it: node tools/where.js ${new Date(last).toISOString()}${who ? ` ${who}` : ''}`);
    process.exitCode = 1;
  }
}
