// The low wall along the front of the pink tower's top on Sunder, with real guns: whoever stands right up against it shoots down
// over it, every shot from in front that is aimed below its top stops at it, and nobody goes through it, however fast. test-sunder.js
// has the lift rides over it and the cover behind it. The game runs here without a server.
import assert from 'node:assert/strict';
process.env.FILL = '0'; // no bots
const S = await import('./public/shared.js'), sim = await import('./sim.js'), { default: level } = await import('./level.js'), { HEAD, headOf, lean, tuck } = await import('./public/head.js');
let now = 1e12; Date.now = () => now;
const l = S.allLevels(level).find((x) => x.id === 'sunder'); S.setLevel(l);
const wall = l.boxes.find((b) => b.min[0] === 100 && b.min[1] === 26 && b.max[0] < 101), corner = l.boxes.find((b) => b.min[0] === wall.max[0] && b.min[1] === 26 && b.max[2] === wall.max[2] && b.max[1] === wall.max[1]);
const thick = (b, i) => +(b.max[i] - b.min[i]).toFixed(3);
assert.equal(thick(wall, 0), 0.15); assert.equal(thick(corner, 2), 0.15); assert.equal(thick(wall, 1), 1.12); assert.equal(thick(corner, 1), 1.12);
assert(l.boxes.every((b) => b === wall || b === corner || b.max[0] <= 100.15 || b.min[0] >= 101 || b.max[1] <= 26 || b.min[1] >= 27.12 || b.max[2] <= wall.min[2] || b.min[2] >= wall.max[2]), 'nothing unseen stands behind it');

const heard = [], st = {}, g = sim.create(st, l, { cast: (m) => heard.push(JSON.parse(JSON.stringify(m))), send() {} });
const person = (name) => { const { id } = g.join(name, `${name}-0123456789abcdef`); g.enter(id, false); return id; };
const put = (id, p, low = false) => Object.assign(st.players[id], { p: [...p], v: [0, 0, 0], yaw: id === me ? Math.PI / 2 : -Math.PI / 2, hp: 100, dead: false, low, hist: [], slow: null });
const run = (ms) => { for (let t = 0; t < ms; t += 16) { now += 16; g.tick(0.016, now); } };
const me = person('Up'), foe = person('Down');
const shoot = (id, at, gun) => {
  const p = st.players[id], o = [p.p[0], p.p[1] + S.eyeUp(p), p.p[2]], w = S.WEAPONS[gun]; run(200); heard.length = 0; p.ready = 0; p.cool = {}; p.bars = {}; if (w.ammo) p.ammo[gun] = 9;
  const d = at.map((x, i) => x - o[i]), n = Math.hypot(...d); g.message(id, { t: 'fire', w: gun, d: d.map((x) => x / n) });
};
const guns = Object.keys(S.WEAPONS).filter((k) => ['beam', 'rocket'].includes(S.WEAPONS[k].kind)); // the others reach only what is near
const x = wall.max[0] + S.HALF + 0.01, DOWN = 38 * Math.PI / 180; // at 1.3 m high it let nobody shoot down more steeply than 28 degrees
const bad = []; let over = 0, stopped = 0;
for (const gun of guns) {
  const w = S.WEAPONS[gun], flies = w.kind === 'rocket';
  for (const z of [-22, -11, -5]) {
    const far = 9, at = [x - far, 27.6 - far * Math.tan(DOWN), z];
    // over it, from standing right behind it
    put(me, [x, 26, z]); put(foe, [at[0], at[1] - 1, at[2]]); shoot(me, at, gun);
    if (flies) { run(1500); const b = heard.find((m) => m.t === 'boom'); if (!b || b.p[0] > wall.min[0] - 1) bad.push(`${gun} fired down over the wall at z ${z} goes off at ${b?.p}`); else over++; }
    else if (st.players[foe].hp === 100) bad.push(`${gun} fired down over the wall at z ${z} hits nothing`); else over++;
    if (w.drop) continue; // a grenade is lobbed, and may come down behind it
    // at it, from in front and level with it, at someone who crouches behind it
    put(foe, [94, 26 - S.EYE + 0.9, z]); put(me, [x, 26, z], true); shoot(foe, [x, 26.6, z], gun);
    if (flies) { const b = (run(1500), heard.find((m) => m.t === 'boom')); if (!b || b.p[0] > wall.min[0]) bad.push(`${gun} fired at the wall at z ${z} goes off at ${b?.p}`); else stopped++; }
    else if (st.players[me].hp < 100) bad.push(`${gun} goes through the wall at z ${z}`); else stopped++;
  }
}
// a crouched head leans out in front of the body: up against the wall it stays on this side, whichever way they look; anywhere else it is where it was
for (let yaw = 0; yaw < 6.3; yaw += 0.1) for (const z of [-22, -11, -5]) if (headOf([x, 26, z], yaw, true)[0] - HEAD < wall.max[0] - 0.02) bad.push(`the head comes ${wall.max[0] + HEAD - headOf([x, 26, z], yaw, true)[0]} m into the wall, looking ${yaw}`);
assert(lean([x, 26, -11], Math.PI / 2) < 0.4 && lean([x + 1, 26, -11], Math.PI / 2) === 1 && lean([x, 26, -11], -Math.PI / 2) === 1);
assert.deepEqual(headOf([110, 26, -11], 0, true).map((v) => +v.toFixed(2)), [110.25, 26.94, -11.58]);
// and it stays below the top of the wall within 3 m of it, whichever way they look; not in a jump, not for somebody bigger, not farther off, and not outside on the ground
for (let yaw = 0; yaw < 6.3; yaw += 0.1) for (const back of [0, 1, 2, 2.4]) for (const z of [-22, -11, -5]) { const top = headOf([x + back, 26, z], yaw, true)[1] + HEAD; if (top > wall.max[1] - 0.01 || top < wall.max[1] - 0.03) bad.push(`${back} m behind the wall a crouched head reaches ${top}`); }
assert(tuck([x, 26, -11]) > 0.05); for (const at of [[x, 26.3, -11], [x + 4, 26, -11], [x - 3, 0, -11]]) assert.equal(tuck(at), 0); assert.equal(tuck([x, 26, -11], 1.5), 0);
assert.equal(headOf([x, 26, -11], 0, false)[1], 27.57); // standing
for (const o of S.allLevels(level)) if (o.id !== 'sunder') assert(!o.boxes.some((b) => b.cover), `${o.id} has a wall that lowers heads`);
// nobody goes through it: running, with a dash from the Dash Beam, or thrown at it by a blast, at the page's pace and at the server's
const idle = { f: 0, s: 0, jump: false, yaw: Math.PI / 2 }, dashes = Object.values(S.WEAPONS).filter((w) => w.kind === 'dash');
for (const dt of [1 / 125, 1 / 60]) for (const z of [-22, -11, -5]) for (const from of [101, 103, 106]) for (const how of ['run', ...dashes, 20, 40]) {
  const e = { p: [from, 26.01, z], v: [0, 0, 0], ground: true, swift: true }; S.move(e, idle, dt);
  if (how.kind) S.dash(e, how, [-1, 0, 0]); else if (how !== 'run') e.v = [-how, 0, 0];
  for (let t = 0; t < 1.5; t += dt) S.move(e, { ...idle, f: how === 'run' ? 1 : 0 }, dt);
  if (e.p[0] < wall.max[0] + S.HALF - 0.01) bad.push(`${how.name ?? how} from x ${from} at z ${z} ends at ${e.p.map((v) => v.toFixed(1))}`);
}
if (bad.length) { console.log(bad.join('\n')); process.exit(1); }
assert(guns.length > 5 && stopped > 12);
console.log(`low wall ok: ${thick(wall, 0)} m thick; ${guns.length} guns, ${over} shots over it from right behind it, ${stopped} stopped by it`);
