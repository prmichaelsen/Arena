// The vote between matches: what is offered, who may vote, what wins, and that the match which won is played. `node test-next-vote.js`.
// Drives sim.js directly, without a server.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as S from './public/shared.js';
import { MODES, plays } from './public/modes.js';
import { KITS } from './public/kits.js';
import { LAST, OPTIONS, SHOW, VOTE, options, suits } from './next-vote.js';
import { step, tally } from './public/vote.js';
import level from './level.js';
import { create } from './sim.js';

let now = 1e12; Date.now = () => now;
const levels = S.allLevels(level), DT = 1 / 60, key = (o) => `${o.mode} ${o.level}`, team = (m) => !!MODES[m].teams;
const played = ({ st }) => [st.mode, st.level, ...(st.kit === 'normal' ? [] : [st.kit])];

{ // what is offered, after every mode on every level, many times
  const seen = new Set();
  for (const mode of Object.keys(MODES)) for (const l of levels) for (let i = 0; i < 40; i++) {
    const last = { mode, level: l.id }, all = options(last, levels), why = `after ${key(last)}: ${all.map(key)}`;
    assert.equal(all.length, OPTIONS); assert.equal(OPTIONS, 8); assert.equal(new Set(all.map(key)).size, 8, `twice the same, ${why}`);
    assert.deepEqual(all.at(-1), last, 'the match just played is the last one'); assert(all.every((o) => team(o.mode) === team(mode)), why);
    for (const o of all.slice(0, -1)) { assert(suits(o.mode, levels.find((x) => x.id === o.level)), why); assert.notEqual(o.level, 'sandbox'); seen.add(key(o)); }
    for (const k of ['shotty', 'insta']) assert.equal(all.slice(0, -1).filter((o) => o.kit === k).length, 1, 'one of the others has each set of weapons');
    for (const k of ['mode', 'level']) for (const o of all) assert(all.filter((x) => x[k] === o[k]).length <= 2, `more than two of ${o[k]}, ${why}`);
  }
  const every = Object.keys(MODES).flatMap((mode) => levels.filter((l) => l.id !== 'sandbox' && !l.unfinished && !l.hidden && plays(mode, l)).map((l) => ({ mode, level: l.id })));
  assert.equal(seen.size, every.length, 'every mode comes up on every level that has what it needs, but the Sandbox and one that is still being built');
  { const ice = levels.find((l) => l.id === 'ice'); for (const mode of Object.keys(MODES)) assert.equal(seen.has(`${mode} ice`), plays(mode, ice), `Ice Caverns with ${mode}`); assert(seen.has('flag ice')); assert(!/being built/i.test(ice.about)); }
  assert(!suits('flag', { id: 'new' }) && !suits('hill', { id: 'new' }) && !suits('bomb', { id: 'new' }) && suits('teams', { id: 'new' }), 'a level without places for a mode is not offered with it');
  assert.equal(options({ mode: 'teams', level: 'orbit' }, levels.filter((l) => l.id === 'orbit')).length, 5, 'with one level, as many as there are');
}
function arena(st) {
  const log = [], game = create(st, level, { send: (to, m) => log.push({ to, ...m }), cast: (m) => log.push(m) });
  const join = (name) => { const { id } = game.join(name, `key-${name}`); game.enter(id, false); return st.players[id]; };
  const run = (ms) => { for (let i = 0; i < ms / 1000 / DT; i++) { now += DT * 1000; game.tick(DT, now); } };
  const win = () => { log.length = 0; if (MODES[st.mode].teams) { st.score = [999, 0]; st.m ? st.m.ends = now : 0; } st.m ? st.m.ends = now : 0; };
  return { st, game, log, join, run, win, vt: () => log.findLast((m) => m.t === 's').vt, said: (t) => log.filter((m) => m.t === t), vote: (p, i) => game.message(p.id, { t: 'vote', i }) };
}
{ // the most votes win, on another level and in another mode; only people count
  const a = arena({ mode: 'hill', bots: 3 }), ann = a.join('Ann'), bob = a.join('Bob'), cat = a.join('Cat'); a.run(3000);
  a.vote(ann, 0); assert.equal(a.st.vote, undefined, 'no vote while a match is on');
  a.win(); a.run(100); assert.equal(a.said('over').length, 1); assert.equal(a.vt(), undefined, 'first the result');
  a.vote(ann, 0); a.run(SHOW); const { o, left, by } = a.vt(); assert.equal(o.length, 8); assert(left <= VOTE && left > VOTE - 300); assert.deepEqual(by, [], 'a vote before it opens does not count');
  assert.deepEqual(o.at(-1), ['hill', 'orbit']); assert(o.every(([m]) => !team(m)));
  const bots = Object.values(a.st.players).filter((p) => p.bot); assert.equal(bots.length, 3); for (const b of bots) a.vote(b, 1);
  for (const i of [-1, 8, 1.5, '1', null]) a.vote(ann, i); a.run(50); assert.deepEqual(a.vt().by, [], 'neither bots nor nonsense count');
  const to = o.findIndex(([m, l]) => m !== 'hill' && l !== 'orbit'), other = (to + 1) % 7;
  a.vote(ann, to); a.vote(bob, other); a.run(50); assert.deepEqual(a.vt().by, [[ann.id, to], [bob.id, other]], 'everyone sees who votes for what'); assert.deepEqual(a.vt().o, o, 'and the same eight');
  // the menu does not decide it while others vote
  a.run(1000); a.game.message(ann.id, { t: 'choose', id: 'pocket' }); a.game.message(ann.id, { t: 'mode', id: 'titan' }); assert.equal(a.st.level, 'orbit'); assert.equal(a.st.mode, 'hill'); assert.equal(a.said('voting').length, 2);
  a.vote(bob, to); a.run(100); assert(a.vt().left > LAST && !a.vt().last, 'Cat has not voted yet'); a.vote(cat, other); a.run(50); assert(a.vt().left <= LAST && a.vt().last, 'all have voted: the last countdown');
  a.run(LAST); assert.deepEqual(played(a), o[to]); assert.equal(a.st.overUntil, 0); assert.equal(a.st.vote, null); assert.equal(a.vt(), undefined);
  assert.deepEqual(a.said('voted'), [{ t: 'voted', mode: o[to][0], name: levels.find((l) => l.id === o[to][1]).name, ...(o[to][2] ? { kit: o[to][2] } : {}), n: 2, tied: false }]); assert.equal(a.said('start').length, 1); assert.equal(a.said('level').length, 1);
  assert.equal(a.game.level.mode, o[to][0]); assert([ann, bob, cat].every((p) => !p.dead && p.frags === 0));
}
{ // a tie is drawn by lot between those who tie; nobody votes: the same again
  const won = new Set();
  for (let i = 0; i < 30; i++) { const a = arena({ mode: 'flag', bots: 0 }), ann = a.join('Ann'), bob = a.join('Bob'); a.run(50); a.win(); a.run(SHOW + 50); const { o } = a.vt(); assert(o.every(([m]) => team(m))); a.vote(ann, 2); a.vote(bob, 5); a.run(LAST + 50); const k = o.findIndex(([m, l]) => m === a.st.mode && l === a.st.level); assert(k === 2 || k === 5); won.add(k); assert(a.said('voted')[0].tied); }
  assert.equal(won.size, 2);
  const a = arena({ mode: 'relic', level: 'foundry', bots: 0 }); a.join('Ann'); a.join('Bob'); a.run(50); a.win(); a.run(SHOW + VOTE - 100); assert(a.vt()); a.run(300);
  assert.deepEqual([a.st.mode, a.st.level], ['relic', 'foundry']); assert.equal(a.said('voted')[0].n, 0); assert.equal(a.said('level').length, 0); assert.equal(a.said('start').length, 1);
}
{ // whoever has left or lost the connection does not count, and nobody waits for whoever has paused
  const a = arena({ mode: 'relic', bots: 0 }), ann = a.join('Ann'), bob = a.join('Bob'), cat = a.join('Cat'); a.run(50); a.win(); a.run(SHOW + 50); const { o } = a.vt();
  a.vote(bob, 1); a.game.away(bob.id); a.game.message(cat.id, { t: 'pause', on: true }); a.vote(ann, 3); a.run(50); assert.deepEqual(a.vt().by, [[ann.id, 3]]); a.run(LAST); assert.deepEqual(played(a), o[3]);
}
{ // the last countdown: 5 s from when all have voted, also among bots, and the votes as they stand at its end are the ones that count
  assert.deepEqual([VOTE, LAST], [30000, 5000]);
  const a = arena({ mode: 'hill', bots: 3 }), ann = a.join('Ann'); a.run(50); a.win(); a.run(SHOW + 4000); const { o } = a.vt(); assert(a.vt().left > VOTE - 4200 && !a.vt().last, 'nobody has voted');
  a.vote(ann, 2); a.run(50); assert(a.vt().last && a.vt().left <= LAST && a.vt().left > LAST - 100, 'one person among bots has the countdown too');
  a.run(2000); a.vote(ann, 4); a.run(50); assert.deepEqual(a.vt().by, [[ann.id, 4]]); assert(a.vt().last && a.vt().left < LAST - 2000, 'another vote does not start it again');
  const dan = a.join('Dan'); a.run(50); assert(a.vt().last && a.vt().left < LAST - 2000, 'nor does somebody new, who can vote in it'); a.vote(dan, 4);
  a.run(2700); assert(a.vt(), 'open to the end'); a.vote(ann, 6); a.vote(dan, 6); a.run(300); assert.deepEqual(played(a), o[6], 'changed in the last half second'); assert.equal(a.said('voted')[0].n, 2);
}
{ // it never goes past the 30 s: who votes late leaves a shorter countdown
  const a = arena({ mode: 'relic', bots: 0 }), ann = a.join('Ann'), bob = a.join('Bob'); a.run(50); a.win(); a.run(SHOW + 50); a.vote(ann, 1); a.run(VOTE - 4050); const { o, left } = a.vt(); assert(left < 4100 && !a.vt().last, 'few seconds alone are not the last countdown');
  const until = a.st.overUntil; a.vote(bob, 1); a.run(50); assert(a.vt().last); assert.equal(a.st.overUntil, until); a.vote(bob, 3); a.vote(ann, 3); a.run(3800); assert(a.vt()); a.run(300); assert.deepEqual(played(a), o[3]);
}
{ // it also starts when the one they wait for leaves, or pauses; not while nobody has voted
  for (const go of [(a, p) => a.game.away(p.id), (a, p) => a.game.message(p.id, { t: 'pause', on: true })]) {
    const a = arena({ mode: 'relic', bots: 0 }), ann = a.join('Ann'), bob = a.join('Bob'); a.run(50); a.win(); a.run(SHOW + 50); a.vote(ann, 3); a.run(1000); assert(!a.vt().last); go(a, bob); a.run(50); assert(a.vt().last && a.vt().left <= LAST);
    const b = arena({ mode: 'relic', bots: 0 }), cat = b.join('Cat'); b.run(50); b.win(); b.run(SHOW + 50); b.game.message(cat.id, { t: 'pause', on: true }); b.run(1000); assert(!b.vt().last && b.vt().left > LAST);
  }
}
{ // alone, the menu still decides at once; with only bots there is no vote; a swap of the code keeps the vote
  const a = arena({ mode: 'relic', bots: 0 }), ann = a.join('Ann'); a.run(50); a.win(); a.run(SHOW + 50); assert(a.vt()); a.game.message(ann.id, { t: 'choose', id: 'pocket' }); assert.equal(a.st.level, 'pocket'); assert.equal(a.st.overUntil, 0); assert.equal(a.st.vote, null);
  const b = arena({ mode: 'hill', bots: 4 }); b.run(4000); b.win(); b.run(9200); assert.equal(b.said('start').length, 1); assert(b.said('s').every((m) => !m.vt)); assert.equal(b.st.level, 'orbit');
  const c = arena({ mode: 'titan', bots: 0 }), cat = c.join('Cat'); c.run(50); c.win(); c.run(SHOW + 50); c.vote(cat, 4); const { o } = c.vt(), d = arena(JSON.parse(JSON.stringify(c.st))); d.run(50); assert.deepEqual(d.vt().o, o); assert.deepEqual(d.vt().by, [[cat.id, 4]]); d.run(LAST); assert.deepEqual(played(d), o[4]);
}
{ // the Sandbox, where new things are tried, has the vote too, and can be played again
  const a = arena({ level: 'sandbox', mode: 'deathmatch' }), ann = a.join('Ann'), bob = a.join('Bob'); a.run(50); ann.frags = level.rules.fragLimit - 1;
  Object.assign(ann, { p: [-20, 0.01, 30], hist: [], ready: 0 }); Object.assign(bob, { p: [-20, 0.01, 20], hist: [], hp: 1 }); a.game.message(ann.id, { t: 'fire', w: 'rail', d: S.dir(0, -0.05) }); assert.equal(a.said('over').length, 1);
  a.run(SHOW + 50); assert.deepEqual(a.vt().o.at(-1), ['deathmatch', 'sandbox']); a.vote(ann, 7); a.vote(bob, 7); a.run(LAST + 50); assert.equal(a.st.level, 'sandbox'); assert.equal(ann.frags, 0);
}
{ // the weapons go with the match: they stay when it is played again, and the one that wins brings its own
  for (const [from, to] of [['insta', 'shotty'], ['shotty', undefined], ['normal', 'insta'], ['insta', 'insta']]) {
    const a = arena({ mode: 'relic', kit: from, bots: 0 }), ann = a.join('Ann'); a.run(50); a.win(); a.run(SHOW + 50); const { o } = a.vt(); assert.equal(o.at(-1)[2], from === 'normal' ? undefined : from);
    const i = o.findIndex((x) => x[2] === to); a.vote(ann, i); a.run(LAST + 50); assert.deepEqual(played(a), o[i]); assert.deepEqual(Object.keys(S.WEAPONS), KITS[to ?? 'normal'].guns ?? Object.keys(level.weapons)); assert.equal(a.said('voted')[0].kit, to); assert.equal(a.said('start').length, 1);
  }
  const a = arena({ mode: 'relic', kit: 'insta', bots: 0 }), ann = a.join('Ann'); a.join('Bob'); a.run(50); a.win(); a.run(SHOW + 50); a.game.message(ann.id, { t: 'kit', id: 'normal' }); assert.equal(a.st.kit, 'insta'); assert.equal(a.said('voting').length, 1); a.vote(ann, 7); a.run(VOTE); assert.deepEqual(played(a), ['relic', 'orbit', 'insta']); assert.equal(a.said('level').length, 0, 'the same level with the same weapons is not sent again');
}
{ // the page: counts, my own, those ahead, and moving from card to card in rows of four and of two
  const vt = { o: Array(8).fill(['hill', 'orbit']), by: [[1, 2], [5, 2], [6, 7]] };
  assert.deepEqual(tally(vt, 5), { n: [0, 0, 2, 0, 0, 0, 0, 1], mine: 2, ahead: [false, false, true, false, false, false, false, false] }); assert.equal(tally(vt, 9).mine, -1); assert(!tally({ ...vt, by: [] }, 1).ahead.includes(true));
  assert.deepEqual([step(-1, 'down', 8, 4), step(0, 'right', 8, 4), step(3, 'right', 8, 4), step(4, 'left', 8, 4), step(1, 'down', 8, 4), step(5, 'down', 8, 4), step(5, 'up', 8, 2), step(6, 'left', 8, 2)], [0, 1, 3, 4, 5, 5, 3, 6]);
}
{ // the page flashes the last countdown slowly enough to be read: no more than twice a second
  const css = fs.readFileSync(new URL('./public/vote.js', import.meta.url), 'utf8'), [, s] = /animation: votelast ([\d.]+)s step-end infinite/.exec(css); assert(1 / s <= 2); assert(/prefers-reduced-motion: reduce\) \{ #vote\.last header \{ animation: none/.test(css));
}
console.log('next vote ok');
