// @scry.entry
// id: code.arena-creature-kinds~8ae47086
// kind: code
// status: active
// weight: 0.6
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "firefight", "life-stages"]
// summary: >
//   The list of the creature's stages in ArenaCraft, what the numbers in a stage's file mean, and the check that refuses a file with a missing or senseless one:
//   health, speed, sprint, bite, strike on the move, leap, share of a push, body, size to a shot, head, model and what it grows into. Also: creature-larva.js, creature-small.js,
//   creature-sprinter.js, creature-crab.js, add a stage, pupa, hit box, headshot, checkKinds, checkPens.
// rationale: >
//   The server and the page have to agree on a creature's size, so both read it here.
// applies: >
//   adding a stage of the creature, changing its health speed or size, placing a pen on a level
// seeded_questions:
//   - "How do I add a stage of the creature to ArenaCraft?"
//   - "Where are the scythe crab's health and size?"
//   - "creature stage file numbers check"
// @scry.entry.end
// A stage of the creature is a file of numbers, creature-<stage>.js, and one line here. The server and the page read the same ones.
//   hp; run: m/s when it is out for somebody or on its way to feed; stroll: m/s when it has nothing to do (under 1.9 the grip of the ground holds it where it is); push: the share of a push that moves it, 0 to 1.
//   sprint: { run: m/s, from: metres, near: metres, lasts: ms, rest: ms }, for a stage that is faster at times: at somebody it sees who is more than `from` away, body to body,
//     until it is `near` him, does not see him any more or has sprinted for `lasts`, and again after `rest` at the earliest. Without it a stage never sprints.
//   bite: { damage, every: ms, raise: ms its blade is up before it strikes, reach: metres }, or null. In it, coming: { from: metres, over: m/s }, for a stage that strikes without
//     stopping: when it goes straight at somebody faster than `over`, its blade goes up `from` metres from him and it runs on until the blade comes down. Without it a stage stops to bite.
//   leap: { far: metres, every: ms }, or null.
//   blind: true for one that does not see: it notices who is within 9 m, also behind a wall (creature-mind.js). roof: the lowest roof it goes under, where that is more than its height.
//   stoop: its height under a low roof, with its tail bent down, where that is less.
//   body: what walls, roofs and gaps stop: half its width, and its height. shot: what a shot meets: the same two, and its head, a ball of radius r
//     `up` metres over the floor and `fore` metres ahead of its middle. Legs, scythes and the tail stick out of that box.
//   feeds: how many metres a minute one that feeds moves the vein of a firefight on (mode-firefight.js); 0 for a stage that does not feed.
//   grows: { into: another stage, after: seconds }, or null. model: a file in assets/, its scale, and the parts it is drawn without (by the start of their names).
//     A model with a skin over bones has its moves in the file; `moves` then says which of creature-look.js's ACTS shows them (crab: crab-act.js).
// run 0, bite null, leap null and grows null are all allowed, for a stage that lies still.
import larva from './creature-larva.js';
import small from './creature-small.js';
import sprinter from './creature-sprinter.js';
import crab from './creature-crab.js';

export const KINDS = { larva, small, sprinter, crab };

// Throws a readable reason if a stage's file would break the game.
export function checkKinds(kinds = KINDS) {
  for (const [id, k] of Object.entries(kinds)) {
    const need = (ok, why) => { if (!ok) throw new Error(`creature ${id}: ${why}`); }, within = (x, lo, hi) => Number.isFinite(x) && x >= lo && x <= hi;
    need(/^[\w-]{1,20}$/.test(id) && k && typeof k === 'object', 'needs a plain name and a file of numbers');
    need(k.name && typeof k.name === 'string', 'needs a name');
    need(within(k.hp, 1, 10000), 'hp must be 1 to 10000');
    need(within(k.run, 0, 40), 'run must be 0 to 40 m/s'); need(within(k.stroll, 0, k.run), 'stroll must be 0 to its run');
    need(within(k.push, 0, 1), 'push must be 0 to 1');
    const { bite: b, leap: l, body, shot: s, grows: g, model: m, sprint: f } = k;
    need(f === undefined || (f && within(f.run, k.run, 40) && within(f.near, 0, 45) && within(f.from, f.near, 45) && within(f.lasts, 100, 60000) && within(f.rest, 0, 60000)), 'sprint must be left out, or have a run no slower than its own, a near and a from no smaller than that, up to 45 m, and a lasts of at least 100 ms and a rest');
    need(b === null || (b && within(b.damage, 1, 1000) && within(b.every, 100, 60000) && within(b.raise, 0, b.every) && within(b.reach, 0.1, 20)), 'bite must be null, or have a damage, an every of at least 100 ms, a raise no longer than that, and a reach up to 20 m');
    need(!b || b.coming === undefined || (b.coming && within(b.coming.from, b.reach, 20) && within(b.coming.over, 0, k.run)), 'bite.coming must be left out, or have a from no shorter than its reach and an over no faster than its run');
    need(l === null || (l && within(l.far, 1, 60) && within(l.every, 100, 60000)), 'leap must be null, or go 1 to 60 m at most every 100 ms');
    need(within(body?.half, 0.1, 5) && within(body.tall, 0.2, 12), 'body needs a half of 0.1 to 5 m and a tall of 0.2 to 12 m');
    need(k.blind === undefined || typeof k.blind === 'boolean', 'blind must be true or left out'); need(k.roof === undefined || within(k.roof, body.tall, 12), 'roof must be at least its height'); need(k.stoop === undefined || within(k.stoop, s?.tall, body.tall), 'stoop must be between what a shot meets and its height');
    need(within(s?.half, 0.1, 10) && within(s.tall, 0.2, 20), 'shot needs a half of 0.1 to 10 m and a tall of 0.2 to 20 m');
    need(within(s.head?.r, 0.05, s.tall) && within(s.head.up, 0, s.tall) && within(s.head.fore, -10, 10), 'shot needs a head { up, fore, r } no higher than itself');
    need(within(k.feeds, 0, 200), 'feeds must be 0 to 200 metres a minute');
    need(g === null || (g && g.into !== id && Object.hasOwn(kinds, g.into) && within(g.after, 1, 3600)), 'grows must be null, or name another stage and the seconds until then');
    need(typeof m?.file === 'string' && /^[\w-]+$/.test(m.file) && within(m.scale, 0.01, 20) && (m.without === undefined || (Array.isArray(m.without) && m.without.every((x) => typeof x === 'string' && x))) && (m.moves === undefined || m.moves === 'crab'), 'model needs a file in assets and a scale, `without` is a list of names, and `moves` is crab or left out');
  }
}
// Where the middle of its head is, standing at `at` and facing `yaw`.
export const headAt = (k, at, yaw) => [at[0] - Math.sin(yaw) * k.shot.head.fore, at[1] + k.shot.head.up, at[2] - Math.cos(yaw) * k.shot.head.fore];

// A level's `pens`: [{ min, max, kinds: ['larva', ...] }], marked places where one of each walks about and hurts nobody (creatures.js). min[1] is the floor.
// hunts: { min, max }, a larger place round it in which they go for whoever comes in.
export function checkPens(l, kinds = KINDS) {
  if (l.pens === undefined) return;
  const need = (ok, why) => { if (!ok) throw new Error(`level: ${why}`); }, vec = (a) => Array.isArray(a) && a.length === 3 && a.every(Number.isFinite);
  need(Array.isArray(l.pens) && l.pens.length <= 8, 'pens must be at most 8');
  l.pens.forEach((p, i) => {
    need(vec(p?.min) && vec(p.max) && [0, 2].every((a) => p.max[a] - p.min[a] >= 6), `pen ${i} needs a min and a max at least 6 m apart`);
    need(p.hunts === undefined || (vec(p.hunts?.min) && vec(p.hunts.max) && p.hunts.min[1] === p.min[1] && [0, 2].every((a) => p.hunts.min[a] <= p.min[a] && p.hunts.max[a] >= p.max[a])), `pen ${i}: what they hunt in must lie round it, on the same floor`);
    need(Array.isArray(p.kinds) && p.kinds.length && p.kinds.length <= 24 && p.kinds.every((k) => Object.hasOwn(kinds, k)), `pen ${i} needs 1 to 24 stages that exist`);
    const wide = Math.max(...p.kinds.map((k) => kinds[k].body.half)), high = Math.max(...p.kinds.map((k) => kinds[k].body.tall)), y = p.min[1];
    need(!l.boxes.some((b) => b.min[1] < y + high && b.max[1] > y + 0.05 && [0, 2].every((a) => p.min[a] - wide < b.max[a] && p.max[a] + wide > b.min[a])), `pen ${i}: something stands in their way`);
    need([p.min, p.max].every((a) => [p.min, p.max].every((c) => l.boxes.some((b) => Math.abs(b.max[1] - y) < 0.1 && a[0] >= b.min[0] && a[0] <= b.max[0] && c[2] >= b.min[2] && c[2] <= b.max[2]))), `pen ${i}: a corner has no floor`);
  });
}
