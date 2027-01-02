// The music circles in the Sandbox, the jukebox's list, the tracks, and the player that loops them.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import level from './level.js';
import { MODELS, MOODS, TRACKS, STOP, LOUD, REACH, EXTRA, INTO, track, musicFile, under, musicPlayer } from './public/music.js';

const wait = (ms = 1) => new Promise((r) => setTimeout(r, ms)), sandbox = S.allLevels(level).find((l) => l.id === 'sandbox');
{ // ten tracks from each model, all of them there, and the manifest says how each was made and what it cost
  assert(MODELS.length >= 3 && MODELS.length <= 4 && MOODS.length === 10); assert.equal(new Set(TRACKS.map((t) => t.id)).size, MODELS.length * 10);
  const read = (f) => fs.readFileSync(new URL(`.${f}`, import.meta.url)), { tracks, usd } = JSON.parse(read('/assets/music/manifest.json'));
  assert.deepEqual(tracks.map((t) => t.id).sort(), TRACKS.map((t) => t.id).sort());
  for (const t of tracks) {
    const b = read(musicFile(t.id)); assert.equal(b.length, t.bytes, t.id); assert(t.seconds >= 30 && t.seconds <= 90 && Number.isInteger(t.seconds), `${t.id}: ${t.seconds} s`);
    assert(Math.abs(b.length / 12000 - t.seconds - EXTRA) < 0.4, `${t.id} is as long as the manifest says`); assert(t.lufs > -27 && t.lufs < -19, `${t.id}: ${t.lufs} LUFS`);
    assert((t.input.prompt ?? t.input.tags).length > 20 && t.model && t.version && t.usd > 0, t.id); assert.equal(track(t.id).name, t.name);
  }
  assert(Math.abs(tracks.reduce((n, t) => n + t.usd, 0) - usd) < 0.01); assert(usd < 15);
}
{ // the floor: in the Sandbox alone, one circle a track, each clear of the others, of where people start and of everything solid
  for (const l of S.allLevels(level)) { assert.equal(l.circles?.length ?? 0, l.id === 'sandbox' ? TRACKS.length + 2 : 0, l.name); assert.equal((l.switches ?? []).filter((s) => s.menu === 'music').length, l.id === 'sandbox' ? 1 : 0, l.name); }
  S.checkLevel(sandbox); S.setLevel(sandbox);
  assert.deepEqual(S.circles.map((c) => c.play).filter((p) => p !== STOP).sort(), TRACKS.map((t) => t.id).sort());
  S.circles.forEach((c, i) => {
    assert.equal(under(S.circles, c.p), c); assert.equal(under(S.circles, [c.p[0], 2, c.p[2]]), undefined, 'not while in the air');
    for (const o of S.circles.slice(i + 1)) assert(Math.hypot(c.p[0] - o.p[0], c.p[2] - o.p[2]) > 2 * REACH, `${c.play} touches ${o.play}`);
    for (const s of [...S.spawns, ...S.items.map((x) => x.p)]) assert(Math.hypot(c.p[0] - s[0], c.p[2] - s[2]) > REACH + 1, `${c.play} is where someone starts or picks something up`);
    for (const x of [-REACH, 0, REACH]) for (const z of [-REACH, 0, REACH]) { const p = [c.p[0] + x, 0.01, c.p[2] + z]; assert.deepEqual(S.unstick(p, S.tall({})), p, `${c.play} is in something solid`); }
  });
  // a row is walked from end to end, one track after the other
  const heard = []; for (let x = 18; x >= -18; x -= 0.1) { const c = under(S.circles, [x, 0, 59.6]); if (c && c.play !== heard.at(-1)) heard.push(c.play); }
  assert.deepEqual(heard, TRACKS.slice(0, 10).map((t) => t.id));
  assert.throws(() => S.checkLevel({ ...sandbox, circles: [{ p: [0, 0, 0] }] }), /circles/);
  S.setLevel(S.allLevels(level)[0]); assert.deepEqual(S.circles, [], 'gone with the level');
}
{ // the player: one track at a time, looped, and only the last one asked for
  const made = [], param = () => { const p = { value: 0 }; p.setValueAtTime = p.setTargetAtTime = (v) => { p.value = v; }; return p; }, node = (x) => ({ connect: (to) => to, disconnect() {}, ...x });
  const ctx = { currentTime: 0, createGain: () => node({ gain: param() }), createBufferSource: () => { const s = node({ start(t, at) { this.at = at; }, stop(t) { this.ends = t; } }); s.connect = (g) => { s.g = g; return node(); }; made.push(s); return s; } };
  const asked = []; let slow = 0; const m = musicPlayer(ctx, node(), async (url) => { asked.push(url); if (slow) await wait(slow); if (/bad/.test(url)) throw new Error('404'); return { duration: 60 + EXTRA + 0.03, url }; });
  const [a, b, c] = TRACKS.map((t) => t.id), on = () => made.filter((s) => s.ends === undefined).map((s) => s.buffer.url);
  await m.play(a); assert.equal(m.playing, a); assert.deepEqual(on(), [musicFile(a)]); assert(made[0].loop && made[0].loopStart === INTO && made[0].loopEnd === INTO + 60 && made[0].g.gain.value === LOUD);
  await m.play(a); assert.equal(made.length, 1, 'standing on the circle that is playing does nothing');
  await m.play(b); assert.deepEqual(on(), [musicFile(b)], 'another circle, another track, and the first one ends'); assert.equal(made[0].g.gain.value, 0);
  slow = 5; const one = m.play(c), two = m.play(TRACKS[5].id); await Promise.all([one, two]); assert.deepEqual(on(), [musicFile(TRACKS[5].id)], 'run over two, hear the second');
  m.volume(0); assert.equal(made.at(-1).g.gain.value, 0); m.volume(LOUD); assert.equal(made.at(-1).g.gain.value, LOUD);
  const late = m.play(a); m.stop(); await late; assert.deepEqual(on(), [], 'stopped while it was still loading'); assert.equal(m.playing, null);
  await assert.rejects(m.play('bad')); assert.equal(m.playing, null); slow = 0; await m.play(b); assert.deepEqual(on(), [musicFile(b)], 'and it plays again after a failure');
  assert(new Set(asked).size <= asked.length);
}
console.log('music circles, jukebox and tracks ok');
