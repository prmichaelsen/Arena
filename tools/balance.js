// Which guns are too strong or too weak? Bots fight with one gun each and endless ammo, and this adds up what each gun did.
//   npm run balance                        about 2 minutes; compares itself with the last run that had the same settings
//   npm run balance -- --decks 40          more matches, less luck in the figures
//   npm run balance -- --levels sunder --skills hard --fighters 8 --seconds 90
// It runs the real sim.js and level.js from this folder on a clock of its own, much faster than real time. It never
// touches the running game. Each deck deals every gun once, at random, over as many matches as that takes, so all guns
// get the same time in play. There are no guns or power-ups to pick up; health stays.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as S from '../public/shared.js';
import level from '../level.js';
import * as sim from '../sim.js';

const arg = (k, or) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? or : process.argv[i + 1]; };
const all = S.allLevels(level), guns = Object.keys(level.weapons).filter((k) => level.weapons[k].bots !== false); // `bots: false`: bots cannot use that gun
const left = Object.values(level.weapons).filter((w) => w.bots === false).map((w) => w.name);
const set = {
  levels: arg('levels', 'orbit,foundry,pocket,moonshot').split(','),
  skills: arg('skills', 'normal,brutal').split(','),
  decks: +arg('decks', 6), fighters: +arg('fighters', 5), seconds: +arg('seconds', 60), seed: +arg('seed', 1),
};
for (const id of set.levels) if (!all.some((l) => l.id === id)) throw new Error(`no level ${id}: ${all.map((l) => l.id).join(', ')}`);
for (const s of set.skills) if (!['newbie', 'easy', 'normal', 'hard', 'brutal'].includes(s)) throw new Error(`no skill ${s}`);
if (!(set.decks >= 2 && set.fighters >= 2 && set.fighters <= 10 && set.seconds > 0)) throw new Error('needs at least 2 decks, 2 to 10 fighters and some seconds');

// The same seed gives the same luck, so two runs differ only by what was changed.
let seed = set.seed >>> 0, clock = 1e12;
Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
const realNow = Date.now; Date.now = () => clock;
const shuffle = (a) => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// The level as it is, except that every gun counts as a found one (so a bot has only the one it was dealt),
// no match ends early, and there are no guns or power-ups lying about.
const ENDLESS = 1e9, trial = structuredClone(level);
for (const w of Object.values(trial.weapons)) w.ammo ??= 1;
trial.weapons.none = { name: 'NOTHING', kind: 'beam', reload: 1000, damage: 0 }; // for the moments before a bot is dealt its gun
for (const l of [trial, ...trial.levels]) { l.items = l.items.filter((i) => !i.gun && !i.power); l.rules = { ...l.rules, fragLimit: ENDLESS }; }

const DT = 1 / 60;
function match(id, skill, hands) {
  const st = { level: id, skill, bots: hands.length }, got = new Map();
  let hit = null; // 'hit' goes to the shooter, then at once 'ouch' to whoever was hit
  const send = (to, m) => {
    if (m.t === 'hit') { hit = { by: to, n: m.n }; return; }
    if (m.t !== 'ouch' || !hit) return;
    const v = st.players[to], r = got.get(hit.by), fell = v.p[1] < S.bounds.min[1] - 12;
    if (r && !fell) r.damage += hit.n + Math.min(0, v.hp); // only what they had left: a sniper shot is not 1000
    hit = null;
  };
  const cast = (m) => {
    if (m.t !== 'kill') return;
    if (got.has(m.who)) got.get(m.who).deaths++;
    if (m.by !== m.who && got.has(m.by)) { got.get(m.by).kills++; if (m.w === 'VOID') got.get(m.by).falls++; }
  };
  const game = sim.create(st, trial, { send, cast });
  const step = () => { clock += DT * 1000; game.tick(DT, clock); };
  for (let i = 0; i < 1200 && Object.keys(st.players).length < hands.length; i++) step(); // they arrive one by one
  const bots = Object.values(st.players);
  if (bots.length !== hands.length) throw new Error(`${id}: ${bots.length} bots came, not ${hands.length}`);
  bots.forEach((b, i) => { b.gun = hands[i]; b.dead = true; b.respawn = 0; got.set(b.id, { gun: b.gun, damage: 0, kills: 0, falls: 0, deaths: 0 }); });
  st.rockets = [];
  for (let i = 0; i < set.seconds / DT; i++) {
    for (const b of bots) {
      if (b.dead) continue;
      b.ammo = { [b.gun]: ENDLESS };
      // With other guns to turn to, a bot does not fire one that cannot reach or whose cone needs its bar back. Here it waits.
      const w = S.WEAPONS[b.gun], foe = st.players[b.ai.foe];
      let wait = foe && Math.hypot(...foe.p.map((x, k) => x - b.p[k])) >= (w.range ?? 200);
      if (w.kind === 'cone') { const { left } = S.charge(w, b.bars?.[b.gun], clock); b.resting = left < 1.5 || (b.resting && left < w.burst * 0.6); wait ||= b.resting; }
      if (wait) b.ai.shoot = Math.max(b.ai.shoot || 0, clock + 2 * DT * 1000);
    }
    step();
  }
  return [...got.values()];
}

// ---------- all the matches ----------
const began = realNow(), runs = {}; // skill -> gun -> one row for each deck
for (const skill of set.skills) {
  const rows = runs[skill] = Object.fromEntries(guns.map((g) => [g, []]));
  for (let d = 0; d < set.decks; d++) {
    const sum = Object.fromEntries(guns.map((g) => [g, { damage: 0, kills: 0, falls: 0, deaths: 0, n: 0 }]));
    for (const id of set.levels) {
      const deck = shuffle(guns);
      while (deck.length % set.fighters) deck.push(guns[Math.floor(Math.random() * guns.length)]); // fill the last match
      while (deck.length) for (const r of match(id, skill, deck.splice(0, set.fighters))) {
        const s = sum[r.gun]; s.n++; for (const k of ['damage', 'kills', 'falls', 'deaths']) s[k] += r[k];
      }
    }
    for (const g of guns) { const s = sum[g], min = s.n * set.seconds / 60; rows[g].push({ damage: s.damage / min, kills: s.kills / min, falls: s.falls / min, deaths: s.deaths / min }); }
    process.stderr.write(`${skill}: deck ${d + 1} of ${set.decks}, ${Math.round((realNow() - began) / 1000)} s\n`);
  }
}
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const luck = (a) => { const m = mean(a); return Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1) / a.length) * 2; }; // about 95% sure
const result = { at: new Date(realNow()).toISOString(), set, weapons: level.weapons, skills: {} };
for (const s of set.skills) result.skills[s] = Object.fromEntries(guns.map((g) => {
  const r = runs[s][g], of = (k) => mean(r.map((x) => x[k]));
  return [g, { damage: of('damage'), luck: luck(r.map((x) => x.damage)), kills: of('kills'), falls: of('falls'), deaths: of('deaths') }];
}));

// ---------- the last run like this one, and the report ----------
const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '.balance');
fs.mkdirSync(dir, { recursive: true });
const past = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => JSON.parse(fs.readFileSync(path.join(dir, f))))
  .filter((r) => JSON.stringify(r.set) === JSON.stringify(set)).at(-1);
const middle = (a) => { a = [...a].sort((x, y) => x - y); return (a[(a.length - 1) >> 1] + a[a.length >> 1]) / 2; };
const out = [`# Arena weapon balance, ${result.at.slice(0, 16).replace('T', ' ')} UTC`, '',
  `${set.fighters} bots a match, one gun each, endless ammo, ${set.seconds} s a match, ${set.decks} decks on ${set.levels.join(', ')}. Damage is per minute, with how far luck could move it. "Of the middle" is against the middle gun: STRONG from 150%, WEAK to 67%.`];
for (const s of set.skills) {
  const r = result.skills[s], mid = middle(guns.map((g) => r[g].damage));
  out.push('', `## ${s} bots`, '', `| Gun | Damage a minute | Of the middle | Kills a minute | of them, falls | Deaths a minute |${past ? ' Since last run |' : ''}`, `|---|---|---|---|---|---|${past ? '---|' : ''}`);
  for (const g of [...guns].sort((a, b) => r[b].damage - r[a].damage)) {
    const x = r[g], k = x.damage / mid, was = past?.skills[s][g];
    const moved = !past ? '' : !was ? ' new |' : ` ${Math.abs(x.damage - was.damage) <= Math.hypot(x.luck, was.luck) ? 'within luck' : `${x.damage > was.damage ? '+' : ''}${Math.round((x.damage / was.damage - 1) * 100)}%`} |`;
    out.push(`| ${level.weapons[g].name} | ${Math.round(x.damage)} ± ${Math.round(x.luck)} | ${Math.round(k * 100)}%${k >= 1.5 ? ' STRONG' : k <= 0.67 ? ' WEAK' : ''} | ${x.kills.toFixed(1)} | ${x.falls.toFixed(1)} | ${x.deaths.toFixed(1)} |${moved}`);
  }
}
if (past) {
  const diff = guns.flatMap((g) => { const a = past.weapons[g], b = level.weapons[g]; return !a ? [`${b.name} is new`] : [...new Set([...Object.keys(a), ...Object.keys(b)])].filter((k) => k !== 'how' && a[k] !== b[k]).map((k) => `${b.name} ${k} ${a[k] ?? 'none'} -> ${b[k] ?? 'none'}`); });
  out.push('', `Gun figures changed since ${past.at.slice(0, 16).replace('T', ' ')}: ${diff.join('; ') || 'none'}.`);
}
if (left.length) out.push('', `Left out, because bots do not use it: ${left.join(', ')}.`);
out.push('', 'Bots are not people: they aim at the chest, never at the head, walk towards whoever they see whatever gun they hold, and pause between shots of a gun that is not automatic (long on normal, hardly at all on brutal). So this undersells the sniper and the railgun, and on normal it flatters the automatic guns.');
const name = path.join(dir, result.at.replace(/[:.]/g, '-'));
fs.writeFileSync(`${name}.json`, JSON.stringify(result)); fs.writeFileSync(`${name}.md`, out.join('\n') + '\n');
console.log(out.join('\n')); console.log(`\nSaved as ${path.relative(process.cwd(), name)}.md, in ${Math.round((realNow() - began) / 1000)} s`);
