// @scry.entry
// id: code.arena-team-name-test~c4863997
// kind: code
// status: active
// weight: 0.4
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:teams", "teams", "topic:testing", "testing", "team-name"]
// summary: >
//   Checks the team's name in the corner of ArenaCraft's screen: the right name, mark and colour for each team, nothing without a team, changed only when the
//   team changes, and that the page shows it from joining on. Also: test-team-name.js.
// applies: changing how ArenaCraft says which team you are on
// seeded_questions:
//   - "What checks the team name in the corner?"
// @scry.entry.end
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { MODES, TEAMS, plays } from './public/modes.js';
import { teamCorner } from './public/team-name.js';
import level from './level.js';
import { create } from './sim.js';

let writes = 0; const node = (tag) => { const e = { tag, style: {}, at: {}, kids: [], setAttribute: (k, v) => { e.at[k] = v; }, append: (...x) => e.kids.push(...x), replaceChildren: (...x) => { writes++; e.kids = x; }, get textContent() { return e.kids.map((k) => k.textContent ?? k).join(''); }, set textContent(t) { e.kids = [t]; } }; return e; };
const on = new Set(); globalThis.document = { head: node('head'), body: { classList: { toggle: (c, v) => (v ? on.add(c) : on.delete(c)) } }, createElement: node, createElementNS: (_, t) => node(t), getElementById: () => null };
{
  const el = node('div'), show = teamCorner(el), hex = (c) => `#${c.toString(16).padStart(6, '0')}`; writes = 0; show(undefined); assert.equal(el.textContent, ''); assert(!on.has('teamed'));
  for (const [i, t] of TEAMS.entries()) { show(i); show(i); assert.equal(el.textContent.trim(), t.name.toUpperCase()); assert.equal(el.style.color, hex(t.colour)); assert.equal(el.kids[0].kids[0].kids[0].at.fill, hex(t.colour), 'its mark'); assert(on.has('teamed')); }
  assert.equal(writes, TEAMS.length, 'the page is touched only when the team changes'); show(undefined); assert.equal(el.textContent, ''); assert(!on.has('teamed'), 'the radar and the chat go back');
}
{ // the server gives everybody a team in the team modes, dead or alive, and nobody in the others: that is what the page goes by
  let t = 1e12; Date.now = () => t; const st = { bots: 1 }, game = create(st, level, { send() {}, cast() {} }), { id } = game.join('Ann', 'key-Ann'); game.enter(id, false); const run = (n) => { for (let i = 0; i < n; i++) { t += 1000 / 60; game.tick(1 / 60, t); } };
  for (const mode of Object.keys(MODES).filter((m) => plays(m, level))) { game.message(id, { t: 'mode', id: mode }); run(30); assert.equal(st.mode, mode); const p = st.players[id]; assert.equal([0, 1].includes(p.team), !!MODES[mode].teams, mode); const had = p.team; p.dead = true; run(5); assert.equal(p.team, had, `${mode}, dead`); }
}
{ const read = (f) => fs.readFileSync(new URL(f, import.meta.url), 'utf8'); assert.match(read('public/index.html'), /<div class="hud" id="team"><\/div>/); assert.match(read('public/game.js'), /myTeam\(mine\?\.team\)/); }
console.log('team name ok');
process.exit(0);
