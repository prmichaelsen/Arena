// @scry.entry
// id: code.arena-crab-act~6d7ebf87
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arenacraft", "arenacraft", "topic:creature", "creature", "scythe-crab", "animation", "firefight"]
// summary: >
//   Which move ArenaCraft's six-legged scythe crab shows, and when: it walks up to 3 m/s, scuttles to 9 and runs its fast scuttle over that, leans into a bend, strikes with the
//   left scythe and the right one in turn so that the blade crosses as the server bites, leaps, flinches, dies, and lays its tail down under a low roof.
//   Also: crab-act.js, crabAct, step, pose, walk scuttle sprint, strikes take turns, CROSS, RUN, stoop, low_strike, feet do not slide, gait by speed.
// rationale: >
//   The server only says where a crab is, whether its blade is up and how long its leap takes. The originator said which move belongs to what (2027-01-02, 11:35Z).
// applies: >
//   changing how fast the crab has to be to scuttle or sprint, a strike that comes too early or too late, adding a move to the crab, giving another stage moves of its own
// seeded_questions:
//   - "When does the scythe crab walk, scuttle or sprint in ArenaCraft?"
//   - "How is a scythe's strike timed to the bite?"
//   - "crab left right strike in turn"
//   - "Why does the crab's tail go down under a roof?"
// @scry.entry.end
// What one crab does, from what the page sees of it: step() once a frame, pose() only when it is drawn. The moves are in its model's file (creature-clips.js).
const WALK = 1.9, SCUTTLE = 4.8, SPRINT = 7.2; // metres that one round of each move covers
const GAITS = [['walk', 3], ['scuttle', 9], ['sprint', Infinity]], SLACK = 0.5; // up to how many m/s it uses each; it goes back to the slower one that much below
const TAIL = 0.6; // s the tail takes from over its back to behind it: it is 7 m long
const HOLD = 1.5;  // s it stays low after the last of the roof, until its tail is out from under it too
const CHANGE = 0.22, FULL = Math.PI / 2; // s from one gait to another; radians a second that the bend is made for
// It is under a roof when there is one within this many metres over the floor, here or where it will be in so many seconds. Its tail is 5.2 m high, and 6.5 on its way from over its back to behind it
export const ROOM = 6.6, SOON = 0.35;
// Seconds into each strike at which the blade's point crosses the crab's middle, and how long it goes on after that
export const CROSS = { swing: 0.63, arm: 0.75, right: 1.2 }, AFTER = { swing: 0.97, arm: 0.45 };
const LAND = 29 / 30, LEAP = 73 / 30, FALL = 1.3; // in the leap's move: when it is back on its feet, and its end; how long it takes to die
const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }, near = (from, to, by) => (from < to ? Math.min(to, from + by) : Math.max(to, from - by));

export function crabAct() {
  const s = { t: Math.random() * 4, walk: Math.random(), run: Math.random(), gait: 0, w: [1, 0, 0], go: 0, pace: 0, turn: 0, low: 0, roof: 0, laid: 0, side: 1, strike: null, leap: null, flinch: null, up: false, hit: 0 };
  return {
    state: s, falls: FALL,
    // ahead: metres it has gone the way it looks since the last time; spun: radians it has turned to its left; up: its blade is raised; raise: s from there to the bite;
    // leap: s its leap takes, while it is in the air; low: there is a roof over it that is lower than its tail; hit: 0 to 1, how red a hit makes it now
    step({ ahead = 0, spun = 0, up = false, raise = 0.5, leap = 0, low = false, hit = 0 }, dt) {
      if (!(dt > 0)) return; s.t += dt; const soft = 1 - Math.exp(-10 * dt);
      const way = leap ? 0 : Math.abs(ahead) > Math.abs(spun) * 1.2 ? ahead : Math.abs(spun) * 1.2; // turning on the spot takes steps too
      if (!leap) s.pace += (Math.abs(way) / dt - s.pace) * soft; /* it comes down as fast as it went up */ s.turn += (Math.max(-1, Math.min(1, spun / dt / FULL)) - s.turn) * soft; s.go = near(s.go, ease(s.pace / 1.2), dt / 0.15); s.roof = low ? HOLD : s.roof - dt; low = s.roof > 0; s.low = near(s.low, +low, dt / 0.2); s.laid = near(s.laid, +(low || (!leap && s.go * (s.w[1] + s.w[2]) > 0.5)), dt / TAIL);
      while (s.pace > GAITS[s.gait][1]) s.gait++; while (s.gait && s.pace < GAITS[s.gait - 1][1] - SLACK) s.gait--;
      const was = s.w[0] + s.w[1] + s.w[2]; for (let i = 0; i < 3; i++) s.w[i] = near(s.w[i] / was, +(i === s.gait), dt / CHANGE);
      const most = 2.4 * dt; s.walk += Math.max(-most, Math.min(most, way / WALK)); s.run += Math.max(-most, Math.min(most, way / (s.w[2] > 0 ? SCUTTLE + (SPRINT - SCUTTLE) * s.w[2] / (s.w[1] + s.w[2]) : SCUTTLE))); // the scuttle and the sprint keep the same step, so that one goes over into the other
      if (up && !s.up) { s.side = 1 - s.side; s.strike = { to: -raise, raise }; } else if (s.strike && (s.strike.to += dt) > AFTER.swing) s.strike = null; s.up = up;
      if (leap && !s.leap?.air) s.leap = { air: true, t: 0, on: 0 };
      if (s.leap) { const l = s.leap; if (leap) l.t = Math.min(LAND - 0.02, l.t + dt * LAND / leap); else { if (l.air) { l.air = false; l.t = Math.max(l.t, LAND - 0.1); l.down = 0; } l.t += dt * (l.t < LAND ? 1.5 : 1); l.down += dt; } l.on = l.air ? near(l.on, 1, dt / 0.14) : Math.min(l.on, 1 - ease((l.down - 0.12) / 0.25) * Math.max(s.go, +!!s.strike)); if (l.t > LEAP || l.on <= 0) s.leap = null; }
      if (hit > s.hit + 0.1 && !(s.flinch < 0.3)) s.flinch = 0; else if (s.flinch !== null && (s.flinch += dt) > 0.5) s.flinch = null; s.hit = hit;
    },
    // body: clipBody() of its model. dead: s since it was killed, or undefined
    pose(body, dead) {
      const m = body.crab ??= { upper: body.only('arm', 'head', 'jaw'), loose: body.only('arm', 'head', 'jaw', 'tail'), tail: body.only('tail'), fore: body.only('body', 'chest', 'rump', 'leg', 'arm', 'head', 'jaw'), firm: body.only('body', 'chest', 'rump', 'leg') }; let sum = 0;
      const put = (name, t, w, mask) => { if (w > 0.001) { sum += w; body.mix(name, t, w / sum, mask); } }, { go, low } = s, bend = Math.abs(s.turn), fast = s.run * 0.6, runs = go * (s.w[1] + s.w[2]), round = s.turn > 0 ? 'bend' : 'bend_right';
      body.start(); put('stand', s.t, 1 - go, m.fore); put('walk', s.walk, go * s.w[0], m.fore); put('scuttle', s.run * 0.8, go * s.w[1], m.fore); put('sprint', fast, go * s.w[2] * (1 - bend), m.fore); put(round, fast, go * s.w[2] * bend, m.fore);
      // the tail for itself: over its back while it stands or walks, and behind it while it runs or is under a low roof
      const laid = ease(s.laid), up = 1 - laid; sum = 0; put('stand', s.t, up * (1 - go) + 1e-3, m.tail); put('walk', s.walk, up * go, m.tail); put('stoop', s.t, laid * (1 - runs), m.tail); put('scuttle', s.run * 0.8, laid * go * s.w[1], m.tail); put('sprint', fast, laid * go * s.w[2] * (1 - bend), m.tail); put(round, fast, laid * go * s.w[2] * bend, m.tail);
      let busy = 0;
      if (s.strike) {
        const { to, raise } = s.strike, still = (1 - ease((s.pace - 0.8) / 1.7)) * (1 - low), on = ease((to + raise) / 0.12), arm = on * ease((AFTER.arm - to) / (still < 1 && go > 0.5 ? 0.12 : 0.25)), at = CROSS.arm + to + CROSS.right * s.side; busy = on * ease((AFTER.swing - to) / 0.3);
        body.mix(s.side ? 'swing_right' : 'swing', CROSS.swing + to, busy * still, m.fore); body.mix(s.side ? 'swing_right' : 'swing', CROSS.swing + to, busy * still * up, m.tail); // where it stands all of it strikes; on the way only its scythes and its head do, and the legs keep their step
        if (to < AFTER.arm) { body.mix('scuttle_strike', at, arm * (1 - still), m.upper); body.mix('low_strike', at, arm * low, m.upper); }
      }
      if (s.leap) body.mix('leap_strike', s.leap.t, ease(s.leap.on), m.fore);
      if (s.flinch !== null && dead === undefined) { const w = 1 - 0.7 * busy - 0.5 * low; body.lay('hit', s.flinch, w, m.loose); body.lay('hit', s.flinch, w * (1 - go), m.firm); }
      if (dead !== undefined) { // a tail that lies behind it has less far to fall, and does not curl up first
        body.mix('die', dead, ease(dead / 0.15), m.fore); body.mix('die', dead + 0.5 * laid, ease(dead / (0.15 + 0.35 * laid)), m.tail); }
    },
  };
}
