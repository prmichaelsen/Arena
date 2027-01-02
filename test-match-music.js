// The music of a match: a random track from its start to its end, for each player alone; a pick holds for that match only.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LOUD, STOP, TRACKS, UNDER_FIRE, track } from './public/music.js';
import { another, called, matchMusic } from './public/match-music.js';

const ids = TRACKS.map((t) => t.id);
{ // every track can come, and never the one before
  assert.deepEqual(new Set(Array.from({ length: 39 }, (_, i) => another(ids[3], () => (i + 0.5) / 39))), new Set(ids.filter((id) => id !== ids[3])));
  assert.equal(another(undefined, () => 0), ids[0]); assert.equal(another(undefined, () => 0.9999), ids.at(-1));
  assert.equal(called('lyria-dark-station'), 'Lyria 3 Pro · 4 Dark station'); assert.equal(called(STOP), 'No music'); assert.equal(called(null), 'No music');
}
// a player that only notes what it is told; `broken`: files that do not arrive
function match(tune) {
  const heard = [], broken = new Set(); let on = null, told = 0;
  const p = { loud: null, get playing() { return on; }, volume(x) { this.loud = x; }, stop() { on = null; heard.push('-'); }, play(id) { on = id; heard.push(id); if (!broken.has(id)) return Promise.resolve(); on = null; return Promise.reject(new Error('404')); } };
  const m = { sound: true, p, heard, broken, get told() { return told; } }; m.song = matchMusic({ tune, player: () => (m.sound ? p : null), changed: () => told++ });
  m.step = (joined = true, loud = UNDER_FIRE) => { for (let i = 0; i < 3; i++) m.song.step(joined, loud); return on; }; return m;
}
{ // from match to match
  const m = match(), { song } = m; assert.equal(m.step(), null, 'nothing before the match');
  song.join(false); const first = song.tune; assert(track(first)); assert.equal(m.step(false), null, 'not on a page that only watches'); assert.equal(m.step(), first); assert.deepEqual(m.heard, [first], 'asked for once');
  song.join(true); assert.equal(song.tune, first, 'the connection dropped and the match goes on');
  song.end(); assert.equal(m.step(), null, 'the match is over');
  let before = first; for (let i = 0; i < 200; i++) { song.start(); assert(track(song.tune) && song.tune !== before); assert.equal(m.step(), song.tune); before = song.tune; if (i % 2) song.end(); }
  for (const pick of [ids[7], STOP]) { song.pick(pick); assert.equal(song.tune, pick); assert.equal(m.step(), pick === STOP ? null : pick); song.join(true); assert.equal(song.tune, pick, 'until the match ends'); song.start(); assert(track(song.tune) && song.tune !== pick, 'and no longer'); m.step(); }
  song.pick(ids[7]); song.join(false); assert.notEqual(song.tune, ids[7], 'the server let us into another match');
}
{ // a page that was opened again in the middle of a match has no track yet; one that goes on from an earlier version keeps its own, or its silence
  const a = match(); a.song.join(true); assert(track(a.song.tune)); const b = match(ids[5]); assert.equal(b.step(), ids[5]); b.song.start(); assert.notEqual(b.song.tune, ids[5]);
  for (const t of [STOP, null]) { const c = match(t); c.song.join(true); assert.equal(c.song.tune, t); assert.equal(c.step(), null); }
}
{ // sound off: silent, and nothing is fetched. Sound on again: where it was
  const m = match(); m.song.start(); assert.equal(m.step(true, 0), null); assert.deepEqual(m.heard, []); const t = m.song.tune; assert.equal(m.step(), t);
  m.step(true, 0); assert.equal(m.p.loud, 0); assert.equal(m.p.playing, t); m.step(); assert.equal(m.p.loud, UNDER_FIRE); assert.deepEqual(m.heard, [t]);
  m.step(true, 0); m.song.pick(t === ids[1] ? ids[2] : ids[1]); assert.equal(m.step(true, 0), null, 'the old one is not heard for a moment when the sound comes back'); assert.equal(m.step(), m.song.tune);
  const late = match(); late.sound = false; late.song.start(); late.step(); late.sound = true; assert.equal(late.step(), late.song.tune, 'the browser allows sound later than the match starts');
  assert(UNDER_FIRE < LOUD);
}
{ // a file that does not arrive is asked for once
  const m = match(), error = console.error; console.error = () => {}; m.broken.add(ids[9]); m.song.pick(ids[9]); m.song.step(true, 1); await new Promise((r) => setTimeout(r)); const told = m.told; m.step(); console.error = error;
  assert.deepEqual(m.heard, [ids[9]]); assert.equal(m.song.tune, null); assert(told >= 2, 'and Settings says so'); m.song.start(); assert(m.step());
}
{ // Settings has the line, and nothing of it is stored
  const page = fs.readFileSync(new URL('./public/index.html', import.meta.url), 'utf8'), at = (id) => page.indexOf(`id="${id}"`);
  assert(at('set-music') > page.indexOf('<h2>Your own settings</h2>') && at('set-music') < at('set-volume'));
  for (const f of ['match-music.js', 'music.js']) assert.doesNotMatch(fs.readFileSync(new URL(`./public/${f}`, import.meta.url), 'utf8'), /localStorage|setItem/);
}
console.log('match music: a new random track every match, a pick holds for one, silent when the sound is off');
