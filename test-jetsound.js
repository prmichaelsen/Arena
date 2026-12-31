// The jetpack's loop, its files, and the box in the Sandbox that opens the menu of them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import level from './level.js';
import { JETS, JET, jetFile, jetLoud, jetSounds } from './public/jetsound.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
{ // every candidate is there, and its loop has no click where the end meets the start
  assert(JETS.length >= 4 && JETS.length <= 6 && JETS.some((j) => j.id === JET) && new Set(JETS.map((j) => j.id)).size === JETS.length);
  for (const { id, name, about } of JETS) {
    assert(name && about, id);
    const b = fs.readFileSync(new URL(`.${jetFile(id)}`, import.meta.url)), at = b.indexOf('data') + 8, x = new Int16Array(b.buffer.slice(b.byteOffset + at, b.byteOffset + at + ((b.length - at) & ~1)));
    assert.equal(b.toString('latin1', 0, 4), 'RIFF'); assert(x.length > 2 * b.readUInt32LE(24), `${id} is shorter than two seconds`);
    let step = 0, sum = 0; for (let i = 1; i < x.length; i++) { step += Math.abs(x[i] - x[i - 1]); sum += x[i] ** 2; }
    assert(Math.abs(x[0] - x.at(-1)) < 6 * step / x.length, `${id} clicks where it loops`); assert(Math.sqrt(sum / x.length) > 500, `${id} is silent`);
  }
}
{ // it starts once, keeps going while told, changes when another is picked, and fades out when they stop
  const made = [], param = () => { const p = { value: 0 }; p.setValueAtTime = p.setTargetAtTime = (v) => { p.value = v; }; p.cancelScheduledValues = () => {}; return p; };
  const node = (x) => ({ connect: (to) => to, disconnect() {}, ...x });
  const ctx = { currentTime: 0, createGain: () => node({ gain: param() }), createBufferSource: () => { const s = node({ playbackRate: param(), start() { this.on = true; }, stop(t) { this.ends = t; } }); const c = s.connect; s.connect = (g) => { s.g = g; return c(g); }; made.push(s); return s; } };
  const asked = [], jets = jetSounds(ctx, node({}), async (url) => { asked.push(url); return { duration: 3, url }; });
  assert.equal(jets.burn(1, 'torch', 0.2), false, 'not here yet, so the caller plays something else'); jets.burn(1, 'torch', 0.2); await wait(5);
  assert.deepEqual(asked, [jetFile('torch')], 'fetched once, and only the one in use');
  for (let i = 0; i < 50; i++) { assert(jets.burn(1, 'torch', 0.2)); jets.burn(2, 'torch', 0.05); jets.frame(); }
  assert.equal(made.length, 2, 'one loop for each, not one a frame'); assert(made.every((s) => s.loop && s.on && s.ends === undefined)); assert.deepEqual(made.map((s) => s.g.gain.value), [0.2, 0.05]);
  jets.burn(2, 'torch', 0.05); jets.frame(); assert(made[0].ends > 0.2 && made[0].g.gain.value === 0, 'fades out, then ends'); assert(made[1].ends === undefined, 'the other goes on');
  jets.load('hum'); await wait(5); jets.burn(2, 'hum', 0.05); jets.frame(); assert(made[1].ends && made[2].buffer.url === jetFile('hum') && made[2].ends === undefined, 'a new pick is heard at once');
  await jets.hear('torch'); await jets.hear('hum'); assert(made[3].ends && !made[4].ends, 'one trial at a time'); jets.clear(); assert(made.every((s) => s.ends) && !jets.live.size);
  assert(jetLoud(0) === jetLoud(5) && jetLoud(20) < jetLoud(5) / 2 && jetLoud(100) < 0.02, 'falls off with distance');
}
{ // the box: in the Sandbox alone, solid, and found by a shot from where people start, but not through something
  const { struck, SWITCH } = await import('./public/chooser.js');
  for (const l of S.allLevels(level)) assert.equal((l.switches ?? []).filter((s) => s.menu === 'jetpack').length, l.id === 'sandbox' ? 1 : 0, l.name);
  const l = S.allLevels(level).find((x) => x.id === 'sandbox'); S.checkLevel(l); S.setLevel(l);
  const [box] = S.switches, mid = [box.p[0], box.p[1] + SWITCH / 2, box.p[2]], to = (o, p) => { const d = p.map((x, i) => x - o[i]), n = Math.hypot(...d); return d.map((x) => x / n); };
  let seen = 0; for (const s of l.spawns) { const o = [s[0], s[1] + S.EYE, s[2]]; if (struck(S, o, to(o, mid)) === box) seen++; assert(!struck(S, o, to(o, [mid[0], mid[1] + 3, mid[2]])), 'over the top of it'); }
  assert.equal(seen, l.spawns.length, 'in plain sight of every start');
  const o = [mid[0], mid[1], mid[2] - 10]; assert(struck(S, o, [0, 0, 1])); S.setLevel({ ...l, boxes: [...l.boxes, { min: [mid[0] - 1, 0, mid[2] - 5], max: [mid[0] + 1, 4, mid[2] - 4], c: 0 }] }); assert(!struck(S, o, [0, 0, 1]), 'not through a wall');
  assert.throws(() => S.checkLevel({ ...l, switches: [{ p: [0, 0, 0], menu: 'jetpack' }] }), /switches/);
  S.setLevel(S.allLevels(level)[0]); assert.deepEqual(S.switches, [], 'gone with the level');
}
console.log('jetpack sounds and their box ok');
