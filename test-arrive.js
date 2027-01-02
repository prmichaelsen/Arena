// The page gets its files. No file has a name that ad and tracker blockers refuse; when one does not arrive all the same, the
// page asks again under other addresses and plain names; and what an address /v/<n>/... gives never changes, also not while
// files are being edited. `node test-arrive.js`, about a minute, as the server checks every file of two new versions.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { arrive, missing } from './public/arrive.js';
import { named, plain, written } from './plain-names.js';

const here = import.meta.dirname, pub = fs.readdirSync(path.join(here, 'public'));

// ---------- names ----------
// Words that the public lists (EasyPrivacy, EasyList) refuse as a file's name. On 2027-01-02 beacon.js kept the whole game from
// whoever had such a blocker. They hold thousands more, which the second try below is for.
const REFUSED = /(^|[-_.])(ads?|advert\w*|adblock\w*|affiliates?|analytics?|banners?|beacons?|clicks?|counter|fingerprint\w*|impressions?|log(ger|ging)?|metrics?|pixels?|popups?|popunder|sponsors?|stats?|statistics|telemetry|track(er|ers|ing)?|visitors?)(?=[-_.]|$)/i;
assert(REFUSED.test('beacon.js') && REFUSED.test('page-stats.js') && !REFUSED.test('shade.js') && !REFUSED.test('trail.js'));
const assets = fs.readdirSync(path.join(here, 'assets'), { recursive: true }).map((f) => path.basename(f));
assert.deepEqual([...pub, ...assets].filter((f) => REFUSED.test(f)), [], 'an ad or tracker blocker would refuse these names: choose others');

const modules = pub.filter((f) => f.endsWith('.js'));
for (const f of modules) { assert.equal(named(plain(f)), f); assert(/^f[0-9a-f]+\.js$/.test(plain(f))); assert.equal(named(f), f, `${f} looks like a plain name`); }
assert.equal(written("import { a } from './a-b.js'; export * from \"./c.js\"; import './d.js'; await import('./e.js'); import * as T from 'three'; say('./f.js');"),
  `import { a } from './${plain('a-b.js')}'; export * from "./${plain('c.js')}"; import './${plain('d.js')}'; await import('./${plain('e.js')}'); import * as T from 'three'; say('./f.js');`);
assert(fs.readFileSync(path.join(here, 'public/arrive.js'), 'utf8').includes(`'${plain('game.js')}'`), 'arrive.js asks for game.js by its plain name');
console.log('names ok');

// ---------- the page's second try ----------
console.warn = () => {};
let asked = []; const fails = (n) => (url) => { asked.push(url); return asked.length > n ? Promise.resolve({ url }) : Promise.reject(new TypeError(`Failed to fetch dynamically imported module: ${url}`)); };
await arrive(7, fails(0)); assert.deepEqual(asked, ['/v/7/game.js'], 'one that arrives is asked for once');
asked = []; assert.equal((await arrive(7, fails(1))).url, `/v/7-1/${plain('game.js')}`, 'past a failed file without loading the page again');
asked = []; await assert.rejects(arrive(7, fails(2)), /v\/7-1\//);
asked = []; assert.equal((await arrive(7, fails(1))).url, `/v/7-2/${plain('game.js')}`, 'an address that failed is not used again');
console.log('second try ok');

// ---------- the server ----------
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'arena-arrive-')), PORT = +(process.env.TEST_PORT ?? 3917), HOT = path.join(dir, '.hot');
for (const f of [...fs.readdirSync(here).filter((f) => f.endsWith('.js')), 'package.json', 'public']) fs.cpSync(path.join(here, f), path.join(dir, f), { recursive: true });
fs.symlinkSync(path.join(here, 'node_modules'), path.join(dir, 'node_modules'));
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), ask = (url) => fetch(`http://127.0.0.1:${PORT}${url}`);
const until = async (f, what) => { const end = Date.now() + 120000; while (Date.now() < end) { try { const x = await f(); if (x) return x; } catch { /* not up yet */ } await wait(50); } throw new Error(`timed out: ${what}`); };
const version = async () => (await (await ask('/boot')).json()).v, status = () => JSON.parse(fs.readFileSync(path.join(HOT, 'status.json'), 'utf8'));
const put = (f, more) => fs.appendFileSync(path.join(dir, f), more);
const copies = () => fs.readdirSync(HOT).filter((d) => /^\d+$/.test(d));
const srv = spawn(process.execPath, ['server.js'], { cwd: dir, env: { ...process.env, PORT, HOST: '127.0.0.1', FILL: 0, ARENA_TTS: '/dev/null/none', ARENA_RECORD: '' }, stdio: 'ignore' });
try {
  const v = await until(version, 'server up');

  // everything the game imports, under plain names
  const seen = new Map();
  const walk = async (url) => {
    if (seen.has(url)) return; seen.set(url, null); const r = await ask(url), text = await r.text(); assert.equal(r.status, 200, `${url} is not there`); assert.match(r.headers.get('content-type'), /javascript/); seen.set(url, text);
    await Promise.all([...text.matchAll(/\b(?:from|import)\s*\(?\s*['"](\.\/[^'"]+)['"]/g)].map(([, f]) => walk(new URL(f, `http://x${url}`).pathname)));
  };
  await walk(`/v/${v}-1/${plain('game.js')}`); assert(seen.size > 90, `only ${seen.size} files`);
  for (const [url, text] of seen) { const f = url.split('/').at(-1); assert(f !== named(f), `${url} goes by its own name`); assert.equal(text, written(fs.readFileSync(path.join(dir, 'public', named(f)), 'utf8'))); }
  for (const bad of [`/v/${v}-1/${plain('../../state.js')}`, `/v/${v}-1/nothing.js`, `/v/${v}.part/game.js`]) assert.equal((await ask(bad)).status, 404, bad);
  console.log(`plain names: ${seen.size} files ok`);

  // which files are missing, when some are refused by name as a blocker does, or not there
  assert.deepEqual(await missing(v, (url) => (url.startsWith('/three/') ? Promise.resolve(new Response('')) : ask(url))), []);
  const two = ['level-beam.js', 'shared.js']; assert.deepEqual(await missing(v, (url) => (two.some((f) => url.endsWith(`/${f}`)) ? Promise.reject(new TypeError('Failed to fetch')) : ask(url))), two);
  console.log('missing files named ok');

  // what an address gives stays the same through changes, and no version mixes two states of the files
  const first = new Map(await Promise.all(pub.map(async (f) => [f, await (await ask(`/v/${v}/${f}`)).text()])));
  const marks = (d) => ['public/shared.js', 'public/game.js'].map((f) => (fs.readFileSync(path.join(HOT, d, f), 'utf8').match(/\/\/ half-of-two/g) || []).length);
  const halves = []; let looking = true; const look = (async () => { while (looking) { for (const d of copies()) try { const [a, b] = marks(d); if (a !== b) halves.push(d); } catch { halves.push(`${d} is not whole`); } await wait(20); } })();
  put('public/shared.js', '\n// half-of-two\n'); await wait(60); put('public/game.js', '\n// half-of-two\n'); // two files of one merge, one after the other
  await until(() => fs.readdirSync(HOT).some((d) => d.endsWith('.part')), 'a new version is being written');
  // further merges, one after the other until that version is live: the server reads the files again at that moment, in the middle of one
  const pair = async () => { put('public/shared.js', '\n// half-of-two\n'); await wait(60); put('public/game.js', '\n// half-of-two\n'); };
  await pair(); await wait(400); let pairs = 2; // one that is complete, for which it will read again
  let live = false; until(async () => (await version()) !== v, 'the first change live').catch(() => {}).then(() => { live = true; });
  while (!live) { await pair(); pairs++; await wait(5); } // does not wait for the server's answer, which comes only when it is done
  const v2 = await until(async () => { const now = await version(); return now !== v && marks(String(now))[1] === pairs && now; }, 'both changes live'); looking = false; await look;
  assert.deepEqual([...new Set(halves)], [], 'a version with half of a change in it');
  for (const [f, was] of first) assert((await (await ask(`/v/${v}/${f}`)).text()) === was, `/v/${v}/${f} changed or is gone`);
  assert(!fs.readdirSync(HOT).some((d) => d.endsWith('.part')), 'nothing half written is left');
  console.log('one address, one content ok');

  // the copies a page may still be fetching stay, older ones go
  for (let i = 0; i < 12; i++) { const was = status().version; put('levels.js', `\n// ${i}\n`); await until(() => status().version !== was, 'level updated'); assert(status().ok, status().text); }
  assert.equal(await version(), v2); assert.equal((await ask(`/v/${v2}/game.js`)).status, 200); assert(copies().length <= 10, `old copies pile up: ${copies().length}`); assert.equal((await ask(`/v/${v}/game.js`)).status, 404);
  console.log('old copies ok');

  // a version that is refused leaves nothing behind
  const had = copies(); put('public/rooms.js', '\nexport function (\n'); await until(() => !status().ok, 'refused'); assert.deepEqual(copies(), had); assert(!fs.readdirSync(HOT).some((d) => d.endsWith('.part')));
  console.log('all arrive ok');
} finally { srv.kill(); await wait(300); fs.rmSync(dir, { recursive: true, force: true }); }
process.exit(0);
