// @scry.entry
// id: code.arena-volume-groups-test~4b236765
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:sound", "sound", "topic:volume", "volume", "topic:settings", "settings"]
// summary: >
//   Checks ArenaCraft's sliders for the announcer, the effects and the music: each changes what is heard of its own group and of no other, also at 0,
//   all start at 100 and are remembered, and the master volume stays as it was saved. Plays the page's own sound modules into a made-up
//   AudioContext and follows the wires, and reads game.js for a sound that goes past its group. Also: test-volume-groups.js, fake AudioContext,
//   sound graph, connected to master.
// applies: >
//   adding a sound to ArenaCraft, changing volume-groups.js, test-volume-groups.js failing with "past its group"
// seeded_questions:
//   - "What checks that every ArenaCraft sound has a volume group?"
//   - "test-volume-groups.js"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { announcer } from './public/announcer.js';
import { creatureSounds } from './public/creature-sounds.js';
import { jetSounds } from './public/jetsound.js';
import { TRACKS, musicPlayer } from './public/music.js';
import { riser } from './public/rainbow.js';
import { GROUPS, mixer, volumeRows } from './public/volume-groups.js';

// ---------- an AudioContext that only remembers what is connected to what ----------
function context() {
  const all = [];
  const param = (value) => ({ value, setValueAtTime() {}, setTargetAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  const node = (kind) => { const n = { kind, to: [], gain: param(1), frequency: param(0), Q: param(0), pan: param(0), playbackRate: param(1), connect(x) { n.to.push(x); return x; }, disconnect() { n.to = []; }, start() { n.on = true; }, stop() {} }; all.push(n); return n; };
  return { all, currentTime: 0, sampleRate: 8, destination: node('destination'), createGain: () => node('gain'), createBiquadFilter: () => node('filter'), createStereoPanner: () => node('pan'), createOscillator: () => node('tone'), createBufferSource: () => node('recording') };
}
// How much of a sound that is connected to `from` comes out at the end.
const through = (from, end) => (from === end ? 1 : from.to.filter((x) => x.to).reduce((sum, x) => sum + through(x, end), 0) * (from.kind === 'gain' ? from.gain.value : 1));
const memory = (had = {}) => ({ had, saved: (k, or) => { const x = parseFloat(had[k]); return Number.isFinite(x) ? x : or; }, store: (k, v) => { had[k] = String(v); } });
function page(had) {
  const m = memory(had), mix = mixer(m), ac = context(), master = ac.createGain(); master.gain.value = m.saved('volume', 100) / 100; master.connect(ac.destination); mix.open(ac, master);
  return { ...m, mix, ac, master, heard: () => GROUPS.map((g) => Math.round(through(mix.out[g], ac.destination) * 1000) / 1000) };
}

{ // what each slider changes
  const p = page({ volume: '80' }); assert.deepEqual(p.heard(), [0.8, 0.8, 0.8], 'a saved volume stays the master, and the three start at 100');
  for (const [i, g] of GROUPS.entries()) for (const x of [0, 35, 100]) {
    p.mix.set(g, x); const want = [0.8, 0.8, 0.8]; want[i] = Math.round(8 * x) / 1000;
    assert.deepEqual(p.heard(), want, `${g} at ${x} changes only ${g}`); assert.equal(p.master.gain.value, 0.8, 'and not the master');
    for (const other of GROUPS) if (other !== g) assert.equal(p.mix.out[other].gain.value, 1);
    assert.equal(p.had[`volume-${g}`], String(x));
  }
  p.mix.set('music', 0); p.mix.set('effects', 45); const after = page(p.had); assert.deepEqual(after.heard(), [0.8, 0.36, 0], 'the same after a reload'); assert.equal(after.had.volume, '80');
  assert.deepEqual(page({ 'volume-music': 'x', 'volume-effects': '900' }).heard(), [1, 1, 1], 'whatever else was stored there');
  const early = mixer(memory()); early.set('music', 20); const ac = context(); early.open(ac, ac.destination); assert.equal(early.out.music.gain.value, 0.2, 'moved before the browser allows sound');
}
{ // where the page's own sounds come out
  const p = page(), { ac, mix } = p, buffer = { duration: 1 }, get = async () => buffer;
  // the sounds' own gains start at 0 and rise, so only the way is looked at, and the groups' gains; what only makes another sound throb has no way out
  const reaches = (n) => (n === ac.destination ? 1 : n.to.reduce((sum, x) => sum + (x.to && (!Object.values(mix.out).includes(x) || x.gain.value) ? reaches(x) : 0), 0));
  const from = async (what, want, play) => {
    const before = ac.all.length; await play(); await new Promise((r) => setTimeout(r)); const made = ac.all.slice(before).filter((n) => n.on && reaches(n) > 0); assert(made.length, `${what} plays`);
    for (const g of GROUPS) { mix.set(g, 0); for (const n of made) assert.equal(reaches(n) > 0, g !== want, `${what} is silent with ${g} at 0: ${g === want}`); mix.set(g, 100); }
  };
  const fetch_ = globalThis.fetch; globalThis.fetch = async () => ({ ok: true, arrayBuffer: async () => 0 }); ac.decodeAudioData = async () => buffer;
  const voice = announcer({ ac: () => ac, sound: () => ({ ac, out: mix.out.announcer, volume: 1 }), after: () => {} }); voice.load([]); await new Promise((r) => setTimeout(r, 20)); globalThis.fetch = fetch_;
  await from('the announcer', 'announcer', () => voice.say('Double kill'));
  await from('the music', 'music', () => musicPlayer(ac, mix.out.music, get).play(TRACKS[0].id));
  const jets = jetSounds(ac, mix.out.effects, get); jets.load('x'); await new Promise((r) => setTimeout(r)); await from('a jetpack', 'effects', () => jets.burn(1, 'x', 1));
  await from('a charging laser', 'effects', () => riser(ac, mix.out.effects));
  await from('a creature', 'effects', () => creatureSounds(() => ({ ac, to: mix.out.effects, noise: buffer }), () => ({ at: [0, 0, 0], right: [1, 0, 0] })).play('nest', null, [3, 0, 0]));
}
{ // nothing goes past its group: only way-out.js, volume-groups.js and the lines that open the master know the way to the loudspeaker
  const dir = new URL('./public/', import.meta.url), read = (f) => fs.readFileSync(new URL(f, dir), 'utf8');
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.js'))) for (const [i, line] of read(f).split('\n').entries()) {
    if (/\.destination\b/.test(line) || /connect\(master\)/.test(line)) assert(f === 'volume-groups.js' || /function openMaster\(\)/.test(line), `public/${f}:${i + 1} plays a sound past its group: connect it to mix.out.effects, .music or .announcer`);
    if (/new Audio\(/.test(line)) assert.fail(`public/${f}:${i + 1} plays a sound past its group`);
  }
  const game = read('game.js'), uses = (g) => game.split(`mix.out.${g}`).length - 1;
  assert.equal(uses('announcer'), 1); assert.equal(uses('music'), 1); assert(/musicPlayer\(ac, mix\.out\.music,/.test(game)); assert(/out: mix\.out\.announcer, volume: volume \/ 100 \* mix\.level\.announcer \/ 100/.test(game), "the browser's own voice, which no gain node reaches, follows both sliders");
}
{ // Settings: under the master and the sound switch, and what a hand or a controller does to them
  const html = fs.readFileSync(new URL('./public/index.html', import.meta.url), 'utf8'), at = ['set-volume', 'set-sound', ...GROUPS.map((g) => `set-volume-${g}`)].map((id) => html.indexOf(`id="${id}"`));
  assert(at.every((x, i) => x > (at[i - 1] ?? 0)), 'in this order');
  const made = {}, $ = (id) => made[id] ??= { value: '', nextElementSibling: {} }, p = page({ 'volume-music': '30' }), tried = []; volumeRows($, p.mix, (g) => tried.push(g));
  assert.deepEqual(GROUPS.map((g) => made[`set-volume-${g}`].nextElementSibling.textContent), [100, 100, 30]);
  const e = made['set-volume-effects']; e.value = '55'; e.oninput(); e.onchange(); assert.deepEqual(p.heard(), [1, 0.55, 0.3]); assert.equal(e.nextElementSibling.textContent, 55); assert.deepEqual(tried, ['effects']);
}
console.log('volume groups: each slider changes its own group only, and every sound has one');
process.exit(0);
