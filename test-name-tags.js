// @scry.entry
// id: code.arena-name-tags-test~bdb73dc5
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:names", "names", "topic:teams", "teams", "topic:testing", "testing", "name-tags", "enemy-names"]
// summary: >
//   Checks the names over heads in ArenaCraft: enemies red and teammates blue on both teams' screens, all red without teams, in every mode and for bots too,
//   repainted when somebody changes sides; practice figures as they were; and the room setting "Enemy names": its two values, that it starts at Always, that
//   a name shows while the crosshair is on them and fades after, and that it is a list in the menu. Also: test-name-tags.js.
// applies: changing who sees a name in which colour, changing when an enemy's name shows, adding a match mode
// seeded_questions:
//   - "What checks the colours of the names over heads?"
//   - "What checks the room setting Enemy names?"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import level from './level.js';
import { create } from './sim.js';
import { MODES, TEAMS, plays } from './public/modes.js';
import { DIALS, normal, says } from './public/dials.js';

const css = (c) => `#${c.toString(16).padStart(6, '0')}`, drawn = []; // every name painted: { text, colour, mark }
globalThis.document = { createElement: () => { const now = {}; const g = { measureText: (t) => ({ width: t.length * 27 }), strokeText() {}, fillText(text) { Object.assign(now, { text, colour: g.fillStyle }); drawn.push(now); }, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, stroke() {}, fill() { now.mark = g.fillStyle; } }; return { now, getContext: () => g }; } };
const { AIMED, FADE, FOE, HOLD, MATE, label, nameTag, nameTags, order } = await import('./public/name-tags.js');

// The page of `mine`, as it is told who is there: names() gives the colour each name was last painted in, by id.
function page(roster, mine, more = {}) {
  const people = new Map(), v = { id: mine, mode: 0, aim: () => [], ...more }, mate = (w) => w?.side !== undefined && w.side === people.get(mine)?.side; // as in game.js
  const tell = (ps) => { for (const w of ps) { const was = people.get(w.id); people.set(w.id, { ...w, mesh: was?.mesh ?? (w.board || w.beast || w.dummy ? { userData: {} } : { userData: { tag: nameTag(w) } }) }); } };
  tell(roster); const tags = nameTags({ people, mate, view: () => v }), tagOf = (id) => people.get(id).mesh.userData.tag;
  const frame = (now = 0) => { for (const w of people.values()) if (w.mesh.userData.tag) w.mesh.userData.tag.visible = true; tags.frame(now); };
  return { v, tell, frame, people, tag: tagOf, paint: (id) => tagOf(id).material.map?.image.now };
}

{ // every mode, with bots, from everybody's screen: whoever can hurt me is red, whoever is on my side is blue
  let t = 1e12; Date.now = () => t; const casts = [], st = { bots: 5 }, game = create(st, level, { send() {}, cast: (m) => casts.push(JSON.parse(JSON.stringify(m))) }), { id } = game.join('Ann', 'key-Ann'); game.enter(id, false);
  const run = (n) => { for (let i = 0; i < n; i++) { t += 1000 / 60; game.tick(1 / 60, t); } }; let both = 0; run(600); // until the bots are in
  for (const mode of Object.keys(MODES).filter((m) => plays(m, level))) {
    game.message(id, { t: 'mode', id: mode }); run(30); assert.equal(st.mode, mode); game.roster(); const { ps } = casts.findLast((m) => m.t === 'who'), all = ps.filter((w) => w.bot || w.id === id); assert(all.length >= 6, `${mode}: ${all.length} fighters`);
    for (const me of all) {
      const p = page(ps, me.id); p.frame();
      for (const w of all) if (w !== me) {
        const mate = MODES[mode].teams ? w.team === me.team : mode === 'outbreak' && w.side === me.side, got = p.paint(w.id); assert.equal(got.text, w.name);
        assert.equal(got.colour, mate ? MATE : FOE, `${mode}: ${w.name} on the screen of ${me.name}`); assert.equal(got.mark, MODES[mode].teams ? css(TEAMS[w.team].colour) : undefined, 'the mark says which team'); if (mate) both |= 1; else if (MODES[mode].teams) both |= 2;
      }
    }
  }
  assert.equal(both, 3);
}
const ps = [{ id: 1, name: 'Ann', c: TEAMS[0].colour, team: 0, side: 0 }, { id: 2, name: 'Bob', c: TEAMS[0].colour, team: 0, side: 0 }, { id: 3, name: 'Cat', c: TEAMS[1].colour, team: 1, side: 1, bot: true }];
{ // the same name on two screens; changing sides; and painted only when that changes
  const ann = page(ps, 1), cat = page(ps, 3); ann.frame(); cat.frame(); assert.deepEqual([ann.paint(2).colour, ann.paint(3).colour, cat.paint(1).colour, cat.paint(2).colour], [MATE, FOE, FOE, FOE]); assert.equal(ann.paint(1), undefined, 'not my own');
  const n = drawn.length; ann.frame(16); ann.frame(32); assert.equal(drawn.length, n, 'painted once');
  ann.tell([{ ...ps[0], team: 1, side: 1 }]); ann.frame(48); assert.deepEqual([ann.paint(2).colour, ann.paint(3).colour], [FOE, MATE], 'I changed sides');
  ann.tell(ps.map((w) => ({ ...w, team: undefined, side: undefined }))); ann.frame(64); assert.deepEqual([ann.paint(2).colour, ann.paint(3).colour], [FOE, FOE], 'a match without teams');
}
{ // whoever only watches is on no side, so names keep the players' colours; so do practice figures
  const big = page(ps, 0, { mode: AIMED }); big.frame(); assert.deepEqual([1, 2, 3].map((i) => big.paint(i).colour), ps.map((w) => css(w.c))); assert(big.tag(3).visible, 'and all show, whatever the setting');
  const box = page([ps[0], { id: 4, name: 'Flyer', c: 0x123456, flyer: 1 }, { id: 5, name: 'Walker', c: 0xabcdef, wander: 'w' }, { id: 6, name: 'Dummy', c: 0, dummy: true }, { id: 7, name: 'crab', c: 0, beast: 'crab', pen: true }], 1, { mode: AIMED }); box.frame();
  assert.deepEqual([4, 5].map((i) => [box.paint(i).colour, box.tag(i).visible]), [['#123456', true], ['#abcdef', true]]);
  drawn.length = 0; label('RAILGUN', '#37e0ff'); assert.deepEqual(drawn, [{ text: 'RAILGUN', colour: '#37e0ff' }], 'the other signs are as they were');
}
{ // "Enemy names": Always, or only while the crosshair is on them
  const d = DIALS.enemynames; assert.deepEqual([d.name, d.words, d.normal, d.pick, !!d.more], ['Enemy names', ['Always', 'Only when aimed at'], 0, true, false]); assert.equal(says('enemynames', AIMED), 'Only when aimed at'); assert.equal(normal().enemynames, 0);
  let on = []; const p = page(ps, 1, { aim: () => on }), see = (now, id = 3) => { p.frame(now); const t = p.tag(id); return t.visible ? t.material.opacity : 0; };
  assert.equal(see(1000), 1, 'Always'); p.v.mode = AIMED; assert.equal(see(1016), 0); assert.equal(see(1016, 2), 1, 'a teammate shows all the time');
  on = [3]; assert.equal(see(2000), 1, 'at once'); assert.equal(see(9000), 1, 'for as long as it is on them'); on = []; assert.equal(see(9000 + HOLD), 1); const half = see(9000 + HOLD + FADE / 2); assert(half > 0.4 && half < 0.6, `fading: ${half}`); assert.equal(see(9000 + HOLD + FADE), 0);
  on = [3]; assert.equal(see(20000), 1); on = []; p.v.mode = 0; assert.equal(see(30000), 1, 'Always again'); p.v.mode = AIMED; assert.equal(see(30016), 0);
}
{ // the ice level's blizzard: before its wall a name is drawn over it (0.5), and whoever is in it, or is looked at from inside it, is given away by nothing
  const { storm } = [level, ...level.levels].find((l) => l.id === 'ice'), at = (x) => ({ x, y: 0, z: (storm.min[1] + storm.max[1]) / 2 }), mid = at((storm.min[0] + storm.max[0]) / 2), deep = at(storm.max[0] + storm.deep);
  assert(order(storm, mid, at(storm.max[0])) > 0.5); assert.equal(order(storm, mid, deep), 0); assert.equal(order(storm, deep, mid), 0); assert.equal(order(null, mid, mid), 0); assert.equal(order({ ...storm, inward: true }, mid, mid), 0);
}
{ // the host sets it and nobody else, it reaches every page, and the map stays as it is
  const casts = [], st = { bots: 0 }, g = create(st, level, { send() {}, cast: (m) => casts.push(m) }), a = g.join('Ann', 'a').id, b = g.join('Bob', 'b').id; g.enter(a, false); g.enter(b, false); const before = g.level.rules.speed;
  assert.equal(st.dials.enemynames, 0); g.message(b, { t: 'dials', set: { enemynames: 1 } }); assert.equal(st.dials.enemynames, 0); g.message(a, { t: 'dials', set: { enemynames: 1 } }); assert.equal(casts.findLast((m) => m.t === 'dials').set.enemynames, 1); assert.equal(g.level.rules.speed, before);
}
{ // a list with two words is a list and no tick box
  const node = (tag) => { const e = { tag, dataset: {}, kids: [], value: 0, append: (...x) => e.kids.push(...x), replaceChildren: (...x) => { e.kids = x; }, setAttribute() {} }; return e; }, parts = { room: node('div'), more: node('div'), reset: node('button') };
  globalThis.document = { createElement: node }; globalThis.Option = function (text, value) { Object.assign(this, { text, value }); }; const { dialMenu } = await import('./public/dial-menu.js'), sent = [];
  const menu = dialMenu({ querySelector: (q) => parts[q.match(/data-dials=(\w+)/)[1]] }, { now: normal(), send: (s) => sent.push(s), ready: () => true }), row = parts.room.kids.flatMap((r) => r.kids).find((e) => e.dataset?.dial === 'enemynames');
  assert.equal(row.tag, 'select'); assert.deepEqual(row.kids.map((o) => o.text), ['Always', 'Only when aimed at']); assert.equal(+row.value, 0); row.value = '1'; row.onchange(); menu.flush(); assert.deepEqual(sent, [{ enemynames: 1 }]); menu.show({ ...normal(), enemynames: 1 }); assert.equal(+row.value, 1);
}
{ const game = fs.readFileSync(new URL('./public/game.js', import.meta.url), 'utf8'); assert.match(game, /drawPeople\(dt\); names\.frame\(now\);/); assert.match(game, /mode: keep\.level\.dials\?\.enemynames/); assert.equal(game.match(/nameTag\(w\)/g).length, 2); }
console.log('name tags ok');
process.exit(0);
