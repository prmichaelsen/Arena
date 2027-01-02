// @scry.entry
// id: code.arena-ragdoll~79e630a9
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:practice-dummy", "practice-dummy", "topic:ragdoll", "ragdoll", "crash-test-dummy"]
// summary: >
//   The loose body of ArenaCraft's crash-test dummies: 16 points held together by rods, which a knock throws about, the floor stops and a
//   spring stands up again. It is worked out in each browser while a dummy is knocked about and costs nothing while it stands. POINTS says how
//   heavy, how thick and how wild each joint is. Also: ragdoll.js, ragdoll physics, flail, limp, limbs flop, jolt, step, still, Verlet, joint limits, KEEP,
//   RODS, get up again, practice dummy, Sandbox.
// rationale: >
//   The originator wanted the dummies' limbs to move in ridiculous directions when a weapon throws them. Only the picture needs that, so the server
//   and the hit box know nothing of it.
// applies: >
//   changing how wildly a dummy's limbs fly, changing how soon it gets up, giving another figure a loose body
// seeded_questions:
//   - "How do the crash-test dummies' limbs flail?"
//   - "Is the ragdoll the same for every player?"
//   - "arena ragdoll dummy joints physics"
// @scry.entry.end
// The loose body of a practice dummy: points held together by rods, thrown about by every knock. Numbers only, so that it
// can be tested without a picture (test-ragdoll.js); dummy.js draws it. Each page works its own out: where the dummy is
// comes from sim.js and is the same for everybody, how its limbs lie is not, and nothing but the picture depends on it.
// Metres from the dummy's feet, in its own directions: x to its right, y up, it faces -z.
const MID = 0.9; // the middle of a standing dummy, which it turns about in the air

// name: x, y, z as it stands, how easily it is thrown (1 a hand, less is heavier), its radius, how far a knock leaves it behind, how wildly it flies
const POINTS = {
  waist: [0, 0.98, 0, 0.35, 0.17, 0, 0.1], neck: [0, 1.33, 0, 0.35, 0.12, 0, 0.2], nape: [0, 1.45, 0, 0.7, 0.08, 0.1, 0.3], head: [0, 1.61, 0, 0.7, 0.18, 0.3, 0.6],
  shoulderL: [-0.3, 1.27, 0, 0.4, 0.1, 0, 0.1], shoulderR: [0.3, 1.27, 0, 0.4, 0.1, 0, 0.1], elbowL: [-0.36, 1, 0, 0.9, 0.08, 0.2, 0.5], elbowR: [0.36, 1, 0, 0.9, 0.08, 0.2, 0.5],
  handL: [-0.4, 0.73, 0, 1, 0.08, 0.5, 1], handR: [0.4, 0.73, 0, 1, 0.08, 0.5, 1],
  hipL: [-0.15, 0.78, 0, 0.35, 0.14, 0, 0.1], hipR: [0.15, 0.78, 0, 0.35, 0.14, 0, 0.1], kneeL: [-0.15, 0.45, 0, 0.7, 0.1, 0.15, 0.5], kneeR: [0.15, 0.45, 0, 0.7, 0.1, 0.15, 0.5],
  footL: [-0.15, 0.1, 0, 0.8, 0.1, 0.35, 0.9], footR: [0.15, 0.1, 0, 0.8, 0.1, 0.35, 0.9],
};
export const NAMES = Object.keys(POINTS), AT = Object.fromEntries(NAMES.map((n, i) => [n, i]));
export const REST = NAMES.map((n) => POINTS[n].slice(0, 3));
const LIGHT = NAMES.map((n) => POINTS[n][3]), THICK = NAMES.map((n) => POINTS[n][4]), LAG = NAMES.map((n) => POINTS[n][5]), WILD = NAMES.map((n) => POINTS[n][6]);
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
// The rods: the chest and the hips are one stiff piece each, which meet at the waist.
export const RODS = [
  ['waist', 'neck'], ['waist', 'shoulderL'], ['waist', 'shoulderR'], ['neck', 'shoulderL'], ['neck', 'shoulderR'], ['shoulderL', 'shoulderR'],
  ['waist', 'hipL'], ['waist', 'hipR'], ['hipL', 'hipR'], ['neck', 'nape'], ['nape', 'head'],
  ...['L', 'R'].flatMap((s) => [[`shoulder${s}`, `elbow${s}`], [`elbow${s}`, `hand${s}`], [`hip${s}`, `knee${s}`], [`knee${s}`, `foot${s}`]]),
].map(([a, b]) => [AT[a], AT[b], apart(POINTS[a], POINTS[b])]);
// How near two points may come, and how far apart: what keeps a limb out of the body, and the body from winding up like a spring.
const KEEP = [
  ['head', 'waist', 0.4, 9], ['neck', 'hipL', 0.34, 9], ['neck', 'hipR', 0.34, 9], ['shoulderL', 'hipL', 0.24, 0.63], ['shoulderR', 'hipR', 0.24, 0.63], ['kneeL', 'kneeR', 0.2, 9], ['footL', 'footR', 0.2, 9], ['handL', 'handR', 0.14, 9],
  ...['L', 'R'].flatMap((s) => [['head', `shoulder${s}`, 0.26, 9], ['head', `hand${s}`, 0.24, 9], ['head', `elbow${s}`, 0.22, 9], [`shoulder${s}`, `hand${s}`, 0.15, 9], ['waist', `hand${s}`, 0.26, 9], ['neck', `hand${s}`, 0.24, 9], ['waist', `elbow${s}`, 0.24, 9],
    [`hip${s}`, `foot${s}`, 0.24, 9], ['waist', `foot${s}`, 0.3, 9], ['waist', `knee${s}`, 0.26, 9], ['neck', `knee${s}`, 0.3, 9]]),
].map(([a, b, least, most]) => [AT[a], AT[b], least, most]);

const STEP = 1 / 120, FASTEST = 11, LIE = 0.45, GET_UP = 1.5; // s; m/s within the body; s on the floor before it gets up; s by which it stands, whatever happens
export function ragdoll(luck = Math.random) {
  const p = REST.map((a) => [...a]), v = REST.map(() => [0, 0, 0]), from = REST.map(() => [0, 0, 0]), sway = REST.map(() => [0, 0, 0, 0, 0, 0]);
  let state = 'still', clock = 0, rest = 0, over = 0;
  const any = () => luck() * 2 - 1;
  const steady = () => { for (let k = 0; k < 3; k++) { let m = 0; for (const a of v) m += a[k]; m /= v.length; for (const a of v) a[k] -= m; } }; // limbs fly, the whole goes where sim.js says
  function still() { state = 'still'; over = 0; p.forEach((a, i) => { for (let k = 0; k < 3; k++) { a[k] = REST[i][k]; v[i][k] = 0; } }); }
  // A knock: `dv`, the change of its speed in m/s. `struck`: by a weapon, which also throws it head over heels the way it goes.
  function jolt(dv, struck) {
    const hard = Math.min(30, Math.hypot(...dv)), flat = Math.hypot(dv[0], dv[2]); state = 'loose'; rest = 0;
    p.forEach((a, i) => { for (let k = 0; k < 3; k++) { v[i][k] += -dv[k] * LAG[i] + any() * hard * 0.75 * WILD[i]; sway[i][k] = luck() * 6.3; sway[i][k + 3] = 7 + luck() * 9; } });
    if (struck) {
      const spin = Math.min(14, 2 + hard * 0.7), turn = luck() * 6.3, x = flat > 0.5 ? dv[0] / flat : Math.cos(turn), z = flat > 0.5 ? dv[2] / flat : Math.sin(turn);
      const w = [z * spin, any() * spin * 0.5, -x * spin]; // round the axis across its way, and a little round itself
      p.forEach((a, i) => { const y = a[1] - MID; v[i][0] += w[1] * a[2] - w[2] * y; v[i][1] += w[2] * a[0] - w[0] * a[2]; v[i][2] += w[0] * y - w[1] * a[0]; });
    } else if (dv[1] > 0) for (const a of v) a[1] -= dv[1] * 0.5; // it came down: the body falls on, onto the floor
    if (struck) steady();
  }
  // `air`: nothing under it. `go`: how fast it is going, m/s.
  function step(dt, air, go) {
    if (state === 'still') return;
    for (over = Math.min(over + dt, 0.1); over >= STEP; over -= STEP) if (state !== 'still') tick(air, go);
  }
  function tick(air, go) {
    const fast = Math.hypot(...go); clock += STEP;
    if (state === 'loose') { rest = !air && fast < 1 ? rest + STEP : 0; if (rest > LIE) { state = 'rising'; rest = 0; } }
    else rest += STEP;
    const up = state === 'rising' ? Math.min(1, rest / 0.7) : 0, pull = 260 * up * up, slow = Math.exp(-(0.5 + 16 * up) * STEP), wave = state === 'loose' && air ? Math.min(30, fast) * 2.2 : 0;
    for (let i = 0; i < p.length; i++) {
      const a = p[i], s = v[i];
      for (let k = 0; k < 3; k++) {
        from[i][k] = a[k];
        if (wave) s[k] += Math.sin(clock * sway[i][k + 3] + sway[i][k]) * wave * WILD[i] * STEP; // the wind in its limbs
        s[k] = (s[k] + (REST[i][k] - a[k]) * pull * STEP) * slow;
      }
      if (!air) s[1] -= 16 * (1 - up) * STEP;
      const much = Math.hypot(...s) / FASTEST; if (much > 1) { s[0] /= much; s[1] /= much; s[2] /= much; }
      a[0] += s[0] * STEP; a[1] += s[1] * STEP; a[2] += s[2] * STEP;
    }
    for (let n = 0; n < 10; n++) {
      for (const [a, b, far] of RODS) hold(p[a], p[b], LIGHT[a], LIGHT[b], far, far);
      if (n < 7) for (const [a, b, least, most] of KEEP) hold(p[a], p[b], LIGHT[a], LIGHT[b], least, most);
      if (!air && n < 7) for (let i = 0; i < p.length; i++) if (p[i][1] < THICK[i]) p[i][1] = THICK[i];
    }
    for (let i = 0; i < p.length; i++) {
      for (let k = 0; k < 3; k++) v[i][k] = (p[i][k] - from[i][k]) / STEP;
      if (!air && p[i][1] < THICK[i] + 0.01) { const drag = Math.exp(-9 * STEP); v[i][0] = -go[0] + (v[i][0] + go[0]) * drag; v[i][2] = -go[2] + (v[i][2] + go[2]) * drag; } // the floor holds on to what slides over it
    }
    // the middle of it stays where sim.js has the dummy; on the floor only from side to side, as it lies lower than it stands
    const soft = 1 - Math.exp(-14 * STEP);
    for (let k = 0; k < 3; k++) {
      if (k === 1 && !air) continue;
      let m = 0, w = 0; for (const a of p) m += a[k]; for (const a of v) w += a[k];
      m = (m / p.length - (k === 1 ? MID : 0)) * soft; w = w / v.length * soft;
      for (let i = 0; i < p.length; i++) { p[i][k] -= m; v[i][k] -= w; }
    }
    if (state === 'rising' && (rest > GET_UP || (up === 1 && p.every((a, i) => apart(a, REST[i]) < 0.006 && Math.hypot(...v[i]) < 0.08)))) still();
  }
  return { p, jolt, step, still, get state() { return state; } };
}
// Moves two points along the line between them, the lighter one more, until they are at least `least` and at most `most` apart.
function hold(a, b, la, lb, least, most) {
  const x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2], d = Math.sqrt(x * x + y * y + z * z), to = d < least ? least : d > most ? most : d;
  if (to === d) return;
  if (d < 1e-6) { b[1] += least * 0.5; a[1] -= least * 0.5; return; }
  const k = (d - to) / (d * (la + lb)), ka = k * la, kb = k * lb;
  a[0] += x * ka; a[1] += y * ka; a[2] += z * ka; b[0] -= x * kb; b[1] -= y * kb; b[2] -= z * kb;
}
