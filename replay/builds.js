// The game as it was at a commit: its page files and pictures, straight from the repository. A recording names the commit it
// was played on and the fingerprint the server made of the files it ran (`code`, in load() of server.js). Only when the
// commit's own files give the same fingerprint is a match drawn with them, so a replay is never shown on a build it was not played on.
import { execFile, spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const hash = (x) => createHash('sha1').update(x).digest('hex');
const LEVELS = /^levels?\.js$/, NOT_GAME = ['server.js', 'test.js', 'hot-test.js', 'rooms-test.js']; // as in server.js
export const isGame = (f) => (/^[^/]+\.js$/.test(f) ? !NOT_GAME.includes(f) && !LEVELS.test(f) : /^public\/[^/]+\.(js|html|css)$/.test(f));
// files: [[name, content]], in any order
export const fingerprint = (files) => {
  const sorted = files.filter(([f]) => isGame(f)).sort(([a], [b]) => (a.startsWith('public/') - b.startsWith('public/')) || (a < b ? -1 : 1));
  return hash(sorted.map(([f, b]) => f + hash(b)).join());
};

export function builds(root) {
  const run = promisify(execFile), git = (...args) => run('git', ['-C', root, ...args], { maxBuffer: 64e6 }).then((r) => r.stdout);
  // one `git cat-file --batch` answers all questions, in order
  let cat = null, wait = [], got = Buffer.alloc(0);
  function read() {
    for (;;) {
      const end = got.indexOf(10); if (end < 0 || !wait.length) return;
      const head = got.subarray(0, end).toString(), size = / (missing|ambiguous)$/.test(head) ? -1 : +head.split(' ').at(-1);
      if (size < 0) { got = got.subarray(end + 1); wait.shift()(null); continue; }
      if (got.length < end + 2 + size) return;
      wait.shift()(Buffer.from(got.subarray(end + 1, end + 1 + size))); got = got.subarray(end + 2 + size);
    }
  }
  function blob(name) {
    if (/[\n\r]/.test(name)) return Promise.resolve(null);
    if (!cat) {
      const mine = cat = spawn('git', ['-C', root, 'cat-file', '--batch'], { stdio: ['pipe', 'pipe', 'ignore'] });
      const gone = () => { if (cat !== mine) return; cat = null; got = Buffer.alloc(0); for (const f of wait.splice(0)) f(null); };
      let parts = [], due = false; // large files come in many parts
      mine.stdout.on('data', (d) => { parts.push(d); if (!due) { due = true; setImmediate(() => { due = false; got = Buffer.concat([got, ...parts]); parts = []; read(); }); } });
      mine.on('error', gone); mine.on('exit', gone); mine.stdin.on('error', gone);
    }
    return new Promise((done) => { wait.push(done); cat.stdin.write(`${name}\n`); });
  }

  const known = new Map(); // commit + fingerprint -> { ok, why }
  async function check(commit, code) {
    if (!/^[0-9a-f]{40}$/.test(commit || '')) return { ok: false, why: 'it does not say which version of the game it was played on' };
    const names = await git('ls-tree', '-r', '--name-only', commit).then((t) => t.split('\n'), () => null);
    if (!names) return { ok: false, why: `version ${commit.slice(0, 7)} of the game is not in the repository here` };
    const files = await Promise.all(names.filter(isGame).map(async (f) => [f, await blob(`${commit}:${f}`)]));
    if (files.some(([, b]) => !b) || fingerprint(files) !== code) return { ok: false, why: `the game it was played on was not quite version ${commit.slice(0, 7)}, and what differed was not kept` };
    const wants = JSON.parse(await blob(`${commit}:package.json`)).dependencies?.three, has = JSON.parse(fs.readFileSync(path.join(root, 'node_modules/three/package.json'))).version;
    if (wants !== has) return { ok: false, why: `it was drawn with three.js ${wants}, and there is only ${has} here` };
    return { ok: true };
  }
  return {
    // can the match be drawn with the files it was played on?
    check(commit, code) { const k = `${commit} ${code}`; if (!known.has(k)) known.set(k, check(commit, code).catch((e) => ({ ok: false, why: `version ${commit.slice(0, 7)} of the game cannot be read (${e.message.slice(0, 80)})` }))); return known.get(k); },
    ready: async (commit) => { for (const [k, v] of known) if (k.startsWith(`${commit} `) && (await v).ok) return true; return false; },
    // one of its page files, or something in assets/, with what it asks of assets/ sent here as well
    async file(commit, name) {
      if (!/^([\w-][\w.-]*\/)*[\w-][\w. -]*$/.test(name)) return null;
      const data = await blob(name.startsWith('assets/') ? `${commit}:${name}` : `${commit}:public/${name === 'beam-then.js' ? 'beacon.js' : name}`); // see below
      if (!data || !/\.(js|html|css)$/.test(name)) return data;
      let text = data.toString().replace(/(["'`(])\/assets\//g, `$1/replay/build/${commit}/assets/`);
      // Before 2 January 2027 the game did not ask a replay where its camera is. Recordings of then are gone after three days, and this line can go too.
      if (name === 'game.js' && !text.includes('keep.view')) text = text.replace(/if \(watching \|\| !joined\) \{(?=\s*const a = now \/ 9000)/, 'if (keep.view?.(camera)) {} else if (watching || !joined) {');
      // Until then a file was called beacon.js, which ad blockers refuse, and the replay with it. This can go at the same time.
      text = text.replaceAll("'./beacon.js'", "'./beam-then.js'");
      return Buffer.from(text);
    },
    stop() { cat?.kill(); },
  };
}
