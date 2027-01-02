// @scry.entry
// id: code.arena-auto-fire-test~0b609b6c
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:testing", "testing", "topic:touch", "touch", "topic:auto-fire", "auto-fire"]
// summary: >
//   Checks ArenaCraft's auto fire for touch screens: it pulls the trigger of the rail, the shotgun and the assault rifle with the crosshair on an enemy, after its wait,
//   and never of another gun or of the rail in Instagib. It stays silent at somebody behind a wall or a vehicle, beyond the sight of Mirewood's fog, in the blizzard, or
//   behind leaves, and at teammates, paused people, practice boards and whoever sits in the same vehicle. Also checks the question at the first match. Also:
//   test-auto-fire.js, auto-fire.js, leaf-screen.js, fire-choice.js, hidden enemy.
// applies: >
//   changing auto-fire.js, leaf-screen.js or fire-choice.js, adding a gun, changing a level's fog or blizzard
// seeded_questions:
//   - "What checks that auto fire does not shoot hidden enemies?"
//   - "test-auto-fire.js"
// @scry.entry.end
// `node test-auto-fire.js`, about six seconds.
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as A from './public/auto-fire.js';
import { fireChoice, WAYS } from './public/fire-choice.js';
import { leafScreen } from './public/leaf-screen.js';
import { KITS, outfit } from './public/kits.js';
import { create } from './sim.js';
import level from './level.js';
const brush = new Proxy({}, { get: () => () => {}, set: () => true });
globalThis.document = { createElement: () => ({ getContext: () => brush }) };
const S = await import('./public/shared.js'), { grow } = await import('./public/forest.js'), VH = await import('./public/vehicles.js');
const levels = S.allLevels(level), on = (id) => { const l = levels.find((x) => x.id === id); S.setLevel(l); return l; }, V = (p) => new THREE.Vector3(...p);

// ---------- which guns ----------
on('sandbox'); const has = Object.keys(S.WEAPONS).filter((k) => A.covers(k, S.WEAPONS[k]));
assert.deepEqual(has.sort(), ['rail', 'rifle', 'shotgun']); // whoever adds a gun decides here whether it fires by itself
assert(!A.covers('rail', outfit(level, 'insta').weapons.rail), 'a rail that kills in one shot fires by itself'); assert(KITS.insta);
assert(!A.covers('claws', undefined));

// ---------- who is an enemy ----------
const who = { me: 1, mate: (w) => w.side === 0, aboard: (id) => id === 7 };
assert(A.enemy(2, { side: 1 }, who) && A.enemy(2, {}, who)); assert(A.enemy(2, { dummy: true }, who) && A.enemy(2, { beast: 'crab' }, who));
assert(!A.enemy(1, {}, who), 'at oneself'); assert(!A.enemy(2, { side: 0 }, who), 'at a teammate'); assert(!A.enemy(7, {}, who), 'at somebody in the same vehicle');
for (const w of [{ dead: true }, { paused: true }, { board: { h: 2 } }]) assert(!A.enemy(2, w, who), `at somebody who is ${Object.keys(w)[0]}`);

{ // the Sandbox's practice boards while they stand: nothing is fired at them, and nobody behind one is fired at
  const st = { bots: 0 }, sim = create(st, levels.find((l) => l.id === 'sandbox'), { cast() {}, send() {} }), { id } = sim.join('a', 'a'); let now = Date.now(), stood = 0;
  for (let i = 0; i < 300; i++) { sim.tick(1 / 60, now += 17); for (const p of Object.values(st.players)) if (p.board && !p.dead) { stood++; assert(!A.enemy(p.id, p, { ...who, me: id }), 'at a practice board'); } }
  assert(stood > 300, `${stood} looks at a board that stood`);
}

// ---------- what the crosshair is on ----------
const man = (p, more) => ({ id: 2, p, h: S.stature({}), ...more }), aim = (a, p, up = 1.1) => { const o = [a[0], a[1] + S.EYE, a[2]], v = [p[0] - o[0], p[1] + up - o[1], p[2] - o[2]], l = Math.hypot(...v); return { o, d: v.map((x) => x / l), far: l }; };
const ask = (a, p, more = {}, foe = {}) => A.onEnemy(S, { ...aim(a, p), foes: [man(p, foe)], ...more });
{ // on flat ground, in the Sandbox
  const wall = { ...level, levels: undefined, boxes: [{ min: [-60, -1, -60], max: [60, 0, 60], c: 0 }, { min: [-2, 0, -11], max: [2, 4, -10], c: 0 }], pads: [], items: [], spawns: [[0, 0, 0]] }; S.setLevel(wall);
  const a = [10, 0, 0], b = [10, 0, -20]; assert.equal(ask(a, b), 2); assert.equal(ask([0, 0, 0], [0, 0, -20]), null, 'through a wall'); assert.equal(ask([0, 0, 0], [0, 0, -8]), 2, 'in front of the wall');
  const beside = (off) => A.onEnemy(S, { ...aim(a, [b[0] + off, 0, b[2]]), foes: [man(b)] }); assert.equal(beside(0.3), 2); assert.equal(beside(S.WIDE + 0.15), null, 'just beside them'); // a hand-fired shot would hit there
  assert.equal(ask(a, b, { most: 12 }), null, 'a shotgun fires at somebody 20 m off'); assert.equal(A.onEnemy(S, { ...aim(a, b), foes: [] }), null);
  const car = { kind: 'buggy', p: [10, 0, -10], yaw: 0 }, metal = (o, d) => VH.rayCar(o, d, car), low = aim(a, b, 0.3); assert(metal(low.o, low.d) < 15);
  assert.equal(A.onEnemy(S, { ...low, foes: [man(b)] }), 2); assert.equal(A.onEnemy(S, { ...low, foes: [man(b)], metal }), null, 'through an empty vehicle'); assert.equal(A.onEnemy(S, { ...low, foes: [man([10, 1, -10], { hull: metal })], metal }), 2, 'not at an enemy in the vehicle it meets');
  const two = [man(b, { id: 3 }), man([10, 0, -10], { id: 4 })]; assert.equal(A.onEnemy(S, { ...aim(a, b), foes: two }), 4, 'not the nearer one');
}

// ---------- fog ----------
{
  const l = on('mirewood'); assert(Number.isFinite(S.SIGHT)); let near = 0, past = 0, shut = 0;
  for (const s of l.spawns) for (let k = 0; k < 72; k++) for (const r of [S.SIGHT - 2, S.SIGHT + 1, S.SIGHT + 8]) {
    const x = s[0] + Math.sin(k / 11.46) * r, z = s[2] + Math.cos(k / 11.46) * r; if (Math.max(Math.abs(x), Math.abs(z)) > S.wood.edge) continue;
    const a = s.slice(0, 3), b = [x, S.ground.height(x, z), z], { o, d, far } = aim(a, b), clear = S.rayWorld(o, d) > far + 1, got = ask(a, b, { fog: l.fog });
    if (!clear) { if (S.rayWorld(o, d) < far - 1) { assert.equal(got, null, 'through a trunk or a hill'); shut++; } } else if (far > S.SIGHT + 0.6) { assert.equal(got, null, `at somebody ${far.toFixed(1)} m off in the fog`); past++; } else if (far < S.SIGHT - 1) { assert.equal(got, 2); near++; }
  }
  assert(near > 20 && past > 20 && shut > 20, `too few places tried: ${near}, ${past}, ${shut}`);
  assert(Math.abs(A.sightTo({ SIGHT: Infinity }, [0, 0, 0], l.fog) - S.SIGHT) < 1, 'the share of the fog that people are seen through is not what Mirewood\'s bots have');
}
// ---------- the blizzard: somebody in it is out of sight, from outside too, and so is everybody further off than it lets me see when I am in it ----------
for (const id of levels.filter((l) => l.storm && !l.storm.inward).map((l) => l.id)) {
  const l = on(id), s = S.storm, deep = [0, 0, s.min[1] - s.deep - 5], home = [0, 0, 0], thickAt = (p) => A.sightTo(S, p, l.fog);
  assert(thickAt(home) > 200, `${id}: no sight in clear air`); assert(thickAt(deep) < s.blind, `${id}: sees ${thickAt(deep)} m into the blizzard`); assert(thickAt([0, 0, s.min[1] - s.from - 1]) < thickAt(home), 'at its edge');
  assert(A.sightTo(S, home, { near: 0, far: s.blind }) < s.blind, 'from inside it');
}
// ---------- leaves ----------
{
  const world = new THREE.Group(), card = (alphaTest) => { const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshBasicMaterial({ alphaTest, side: THREE.DoubleSide }), 1); m.setMatrixAt(0, new THREE.Matrix4().makeTranslation(0, 1, -5)); return m; };
  const plain = card(0); world.add(plain); assert.equal(leafScreen(world)(V([0, 1, 0]), V([0, 1, -10])), false); world.add(card(0.4)); const hides = leafScreen(world);
  assert.equal(hides(V([0, 1, 0]), V([0, 1, -10])), true); assert.equal(hides(V([0, 1, -10]), V([0, 1, 0])), true, 'from the other side'); assert.equal(hides(V([0, 1, 0]), V([0, 1, -4])), false, 'leaves behind them'); assert.equal(hides(V([3, 1, 0]), V([3, 1, -10])), false, 'leaves beside them');
  const wood = new THREE.Group(); on('mirewood'); grow(S, S.wood, wood, { value: 0 }); const bush = wood.children.find((m) => m.name === 'bush'), at = new THREE.Matrix4(), screen = leafScreen(wood); let hid = 0, n = 0;
  for (let i = 0; i < bush.count; i++) { // somebody crouching right behind it, seen from 8 m before it
    bush.getMatrixAt(i, at); const c = new THREE.Vector3().setFromMatrixPosition(at), b = [c.x, c.y, c.z - 1.3], { o, d, far } = aim([c.x, S.ground.height(c.x, c.z + 8), c.z + 8], b, 0.5); if (S.rayWorld(o, d) < far) continue;
    n++; const got = A.onEnemy(S, { o, d, foes: [man(b, { h: S.stature({ low: true }) })], leaves: (to) => screen(V(o), V(to)) }); hid += got === null;
  }
  assert(n > 5 && hid / n > 0.9, `${hid} of ${n} people behind a bush stay hidden`);
}

// ---------- the trigger ----------
const held = (gun, w, ms, foe = () => 2, step = 16) => { const t = A.trigger(), shots = []; let ready = 0; for (let now = 1000; now < 1000 + ms; now += step) if (t.pull(now, gun, foe(now - 1000), now >= ready)) { t.fired(w); ready = now + w.reload; shots.push(now - 1000); } return shots; };
on('sandbox'); const { rail, rifle, shotgun } = S.WEAPONS;
for (const [k, w] of Object.entries({ rail, rifle, shotgun })) { const first = held(k, w, 2000)[0]; assert(first >= A.GUNS[k] && first < A.GUNS[k] + 40, `${k}: first shot after ${first} ms`); assert.deepEqual(held(k, w, 3000, () => null), [], `${k}: fires at nobody`); }
{ const s = held('rail', rail, 10000); for (let i = 1; i < s.length; i++) assert(s[i] - s[i - 1] >= rail.reload + A.GUNS.rail, `two rail shots ${s[i] - s[i - 1]} ms apart`); assert(s.length >= 7); }
{ const s = held('rifle', rifle, 2000); assert(s[5] - s[4] < rifle.reload + 20, 'the rifle does not keep firing'); }
assert.deepEqual(held('rail', rail, 3000, (t) => (t % 280 < 200 ? 2 : null)).length > 0, true, 'a slip of 80 ms starts the wait again'); assert.deepEqual(held('rail', rail, 3000, (t) => (t % 400 < 200 ? 2 : null)), [], 'fires though it was never on them for long');
assert.deepEqual(held('rail', rail, 3000, (t) => (t % 400 < 200 ? 2 : 3)), [], 'the wait goes on from one enemy to another');
assert(held('rail', rail, 3000, () => 2, 200)[0] >= A.GUNS.rail * 2, 'one long frame counts as a long look');

// ---------- the question ----------
{
  const kept = new Map(), store = { getItem: (k) => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }, node = () => ({ dataset: {}, children: [], setAttribute() {}, append(...x) { this.children.push(...x); }, remove() { body.children = body.children.filter((c) => c !== this); } });
  const body = node(), doc = { body, createElement: node }, find = (el, way) => (el.dataset?.way === way ? el : el.children?.map((c) => find(c, way)).find(Boolean)); let started = 0;
  for (const way of Object.keys(WAYS)) {
    kept.clear(); const c = fireChoice(store); assert(c.unasked && c.way === 'hand', 'fires by itself before anybody chose that'); c.ask(() => started++, doc); c.ask(() => started++, doc); assert(c.open && body.children.length === 1); assert.equal(started, 0);
    find(body, way).onclick(); assert.equal(started, 1); started = 0; assert(!c.open && !c.unasked && c.way === way && !body.children.length); const next = fireChoice(store); assert(!next.unasked && next.way === way, 'asked again at the next visit');
  }
  kept.clear(); const c = fireChoice(store); c.set('auto'); assert(!fireChoice(store).unasked && fireChoice(store).way === 'auto', 'chosen in Settings'); kept.set('arena-fire', 'toString'); assert(fireChoice(store).unasked);
}
console.log('auto fire ok');
