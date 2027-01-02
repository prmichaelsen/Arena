// @scry.entry
// id: code.arena-hit-sounds-test~0b664e60
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:hit-sounds", "hit-sounds", "topic:testing", "testing"]
// summary: >
//   Checks ArenaCraft's hit sounds: every gun, vehicle and blast is in a family; the server names it in the `hit` message for people, dummies and vehicles; each
//   family has its recording, under 0.3 s; the page plays it, the Range Beam's at most every 250 ms, and the plain beep only while a recording has not arrived;
//   the headshot and "you were hit" sounds are as they were. Also: test-hit-sounds.js, a gun without a family.
// rationale: >
//   A new gun without a family would go back to the beep and nobody would notice.
// applies: >
//   adding a gun, a vehicle or a blast, changing public/hit-sounds.js or the hit message
// seeded_questions:
//   - "Why does test-hit-sounds.js fail for my new gun?"
//   - "test-hit-sounds.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { VOLUME, family, files, hitSounds } from './public/hit-sounds.js';
import { GUNS, KINDS } from './public/vehicles.js';
import { BLAST } from './crates.js';
import { WRECK } from './cars.js';
import { BOMB } from './mode-bomb.js';
import * as S from './public/shared.js';
import level from './level.js';
import { create } from './sim.js';

const at = (p) => new URL(p, import.meta.url);
for (const w of [...Object.values(level.weapons), ...Object.values(GUNS), ...Object.values(KINDS), BLAST, WRECK, BOMB, { name: 'VOID' }]) assert(VOLUME[family(w.name)], `${w.name} is in no family of hit sounds: add it to FAMILIES in public/hit-sounds.js`);
assert.equal(new Set(Object.values(level.weapons).map((w) => family(w.name))).size, 5, 'all five are in use');
console.log('every weapon, vehicle and blast has a family');

{ // what the server says
  let now = 1e12; Date.now = () => now;
  const flat = { ...level, id: 'flat', name: 'Flat', levels: undefined, boxes: [{ min: [-90, -1, -90], max: [90, 0, 90], c: 0 }], pads: [], crates: [], items: [], spawns: [[80, 0, 80], [-80, 0, 80]], vehicles: [{ kind: 'buggy', p: [30, 0, 0], yaw: 0 }], vehiclesAlways: true };
  const log = [], st = { bots: 0 }, game = create(st, flat, { send: (to, m) => log.push({ to, ...m }), cast() {} }), join = (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return st.players[id]; };
  const me = join('Me'), foe = join('Foe'), run = (secs) => { for (let i = 0; i < secs * 60; i++) { now += 1000 / 60; game.tick(1 / 60, now); } };
  const put = (p, q) => Object.assign(p, { p: [...q], v: [0, 0, 0], hist: [], ready: 0, cool: {}, bars: {}, dead: false, hp: 1e4, dash: null, charging: null });
  for (const [w, far, d] of [['rail', 10, S.dir(0, -0.08)], ['shotgun', 6, S.dir(0, -0.08)], ['rocket', 10, S.dir(0, -0.08)], ['plasma', 8, S.dir(0, -0.08)], ['gravity', 8, S.dir(0, -0.08)], ['cone', 6, S.dir(0, -0.08)], ['pulse', 4, S.dir(0, 0)], ['dash', 8, S.dir(0, 0)]]) {
    put(me, [0, 0.01, 0]); put(foe, [0, 0.01, -far]); me.ammo = { [w]: 9 }; log.length = 0; game.message(me.id, { t: 'fire', w, d }); run(0.6);
    const heard = log.filter((m) => m.t === 'hit' && m.to === me.id); assert(heard.length, `${w} hits`); assert(heard.every((m) => m.f === family(level.weapons[w].name)), `${w}: ${JSON.stringify(heard[0])}`); run(1);
  }
  put(me, [30, 0.01, 12]); put(foe, [-60, 0.01, 60]); log.length = 0; game.message(me.id, { t: 'fire', w: 'rail', d: S.dir(0, -0.08) }); run(0.1); assert.deepEqual(log.filter((m) => m.t === 'hit').map((m) => [m.to, m.f]), [[me.id, 'ballistic']], 'a hit on a vehicle');
  console.log('the shooter is told the family of every hit, on a vehicle too');
}
{ // the recordings
  assert.deepEqual(fs.readdirSync(at('./assets/hits')).sort(), files().map(([, url]) => url.split('/').pop()).sort(), 'one each and no other');
  for (const [id, url] of files()) {
    const b = fs.readFileSync(at(`.${url}`)), x = new Int16Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + 44 + ((b.length - 44) & ~1))), long = x.length / b.readUInt32LE(24), top = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
    assert.equal(b.toString('latin1', 0, 4), 'RIFF'); assert(long <= 0.3, `${id} lasts ${long} s`); assert(top > 8000, `${id} peaks at ${top}`); assert(x.findIndex((v) => Math.abs(v) > top * 0.05) / b.readUInt32LE(24) < 0.02, `${id} starts late`);
  }
  console.log('five recordings under 0.3 s');
}
{ // the page
  const played = []; let here = true; const play = hitSounds({ clip: (name, vol) => { if (here) played.push([name, vol]); return here; }, tone: () => played.push('beep') });
  for (let t = 0; t < 2000; t += 100) play('beam', t); assert(played.length <= 8 && played.length >= 6, `the beam's ${played.length} times in two seconds`);
  played.length = 0; for (let t = 0; t < 500; t += 100) play('ballistic', t); assert.equal(played.length, 5, 'every bullet of the assault rifle');
  played.length = 0; here = false; play('impact', 0); here = true; play(undefined, 50); assert.deepEqual(played, ['beep', 'beep'], 'before they have arrived, and from a server that does not say');
  const game = fs.readFileSync(at('./public/game.js'), 'utf8');
  assert.match(game, /if \(m\.h\) \{ if \(now - critAt > 40\) sfx\.crit\(\); critAt = hitAt = now; \} else if \(now - hitAt > 40\) \{ hitAt = now; hitSound\(m\.f, now\); \}/, 'a headshot keeps its own');
  assert.match(game, /crit: \(\) => \{ sound\(\{ type: 'square', from: 2100, time: 0\.09, vol: 0\.13 \}\); sound\(\{ type: 'triangle', from: 3200, time: 0\.28, vol: 0\.2 \}\); \}/);
  assert.match(game, /ouch: \(\) => sound\(\{ type: 'sawtooth', from: 200, to: 90, time: 0\.18, vol: 0\.2 \}\)/, 'and so does being hit');
  console.log('the page plays them; headshots and being hit sound as before');
}
