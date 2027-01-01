// The dev copy's setting for the sound of your own Dash Beam: where it shows, what it plays, and its files. `node test-dash-sound.js`
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { DASHES, PRESENT, dashFile, dashSound, onTrial } from './public/dash-sound.js';

assert(DASHES[0].id === PRESENT && DASHES.length >= 7 && DASHES.length <= 10 && new Set(DASHES.flatMap((s) => [s.id, s.name])).size === 2 * DASHES.length);
for (const { id } of DASHES.slice(1)) { // each is a dash long, starts at once and is as loud as the others, give or take
  const b = fs.readFileSync(new URL(`.${dashFile(id)}`, import.meta.url)), x = new Int16Array(b.buffer.slice(b.byteOffset + 44, b.byteOffset + 44 + ((b.length - 44) & ~1))), long = x.length / b.readUInt32LE(24);
  assert.equal(b.toString('latin1', 0, 4), 'RIFF'); assert(long >= 0.3 && long <= 0.501, `${id} lasts ${long} s`);
  const top = x.reduce((m, v) => Math.max(m, Math.abs(v)), 0), first = x.findIndex((v) => Math.abs(v) > top * 0.03);
  assert(top > 8000 && top < 32767, `${id} peaks at ${top}`); assert(first / x.length < 0.1, `${id} starts late`); assert(Math.abs(x[0]) < 50 && Math.abs(x.at(-1)) < 50, `${id} clicks`);
}
for (const host of ['dev.arena.us.org', 'localhost', '127.0.0.1']) assert(onTrial(host), host);
for (const host of ['arena.us.org', 'www.arena.us.org', 'dev.arena.us.org.example.com', '']) assert(!onTrial(host), host);

// just enough of a page: one row of Settings, and what is put after it
function page(saved = {}) {
  const rows = [], el = (tag) => ({ tag, kids: [], append(...k) { this.kids.push(...k); for (const c of k) if (c.tag) c.up = this; }, closest() { return this.up; }, remove() { rows.splice(rows.indexOf(this), 1); } });
  const doc = { createElement: el, getElementById: (id) => rows.flatMap((r) => r.kids).find((k) => k.id === id) ?? null };
  const beside = { ownerDocument: doc, after: (r) => rows.unshift(r) }, here = new Set(), log = [];
  const use = (host, get = async (id) => { here.add(id); }) => dashSound({ beside, host, kept: { getItem: (k) => saved[k] ?? null, setItem: (k, v) => { saved[k] = v; } },
    get: (id, url) => { log.push(url); return get(id); }, clip: (id) => here.has(id), hear: () => log.push('heard') });
  return { rows, log, saved, use, select: () => doc.getElementById('set-dash-sound') };
}
{ // not on the public game: no row, no file, the present sound, whatever is saved
  const p = page({ 'arena-dash-sound': 'void' }), s = p.use('arena.us.org'); await s.load();
  assert.equal(p.rows.length, 0); assert.equal(s.play(), false); assert.deepEqual(p.log, []);
}
{ // on dev: the present sound until another is picked; that one is heard at once, kept, and the only file fetched
  const p = page(), s = p.use('dev.arena.us.org'); await s.load();
  assert.equal(p.rows.length, 1); assert.deepEqual(p.select().kids.map((o) => o.value), DASHES.map((d) => d.id)); assert.equal(p.select().value, PRESENT); assert.equal(s.play(), false); assert.deepEqual(p.log, []);
  p.select().value = 'glass'; await p.select().onchange(); assert.equal(s.play(), true); assert.deepEqual(p.log, [dashFile('glass'), 'heard']); assert.equal(p.saved['arena-dash-sound'], 'glass');
  const again = p.use('dev.arena.us.org'); assert.equal(p.rows.length, 1, 'one row after the code was swapped'); assert.equal(p.select().value, 'glass'); await again.load(); assert.equal(again.play(), true);
  p.select().value = PRESENT; await p.select().onchange(); assert.equal(again.play(), false, 'back to the present sound');
}
{ // a file that does not come, and a saved name that is no longer there: the present sound
  const p = page({ 'arena-dash-sound': 'comet' }), s = p.use('dev.arena.us.org', async () => { throw new Error(404); }), error = console.error; console.error = () => {};
  await s.load(); assert.equal(s.play(), false); await s.load(); console.error = error; assert.equal(p.log.length, 2, 'asked for again the next time');
  assert.equal(page({ 'arena-dash-sound': 'gone' }).use('localhost').play(), false);
}
console.log('dash beam sounds ok');
