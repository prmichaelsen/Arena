// @scry.entry
// id: code.arena-room-dials~0215f099
// kind: code
// status: active
// weight: 0.65
// tags: ["topic:arena", "arena", "topic:room-settings", "room-settings", "topic:dials", "dials", "player-speed", "player-size", "jump-height", "rocket-blast"]
// summary: >
//   The numbers the host of an ArenaCraft room sets for everyone in it, bots included: player speed, player size and jump height (Room settings), and
//   the rocket launcher's blast radius and splash damage (Advanced room settings), each with its range, step and normal value. tuned() puts them into the
//   level that server and page play on. Also: dials.js, DIALS, half speed, bigger players, higher jump, more splash damage, room settings, advanced room
//   settings, rules.size, hit area, belts slow with the run, self damage of a rocket jump, st.dials, sim.js setDials, dial-menu.js.
// rationale: >
//   Both sides read speed, jump, size and guns from the level, so a changed level is enough for the movement, the bots, the hits, the drawing and the
//   guide, and nobody in a room can have a value of their own.
// applies: >
//   adding a room setting that is a number, changing the range or the normal value of player speed, size, jump or the rocket's blast, asking why a
//   belt runs slower in a slow room or why a rocket jump costs the same at double splash damage
// seeded_questions:
//   - "How do I add another room setting to ArenaCraft?"
//   - "What is the range of player speed in ArenaCraft's room settings?"
//   - "Why do Sunder's belts slow down at half speed?"
//   - "arena room settings player size jump rocket blast radius"
// @scry.entry.end

// `normal` is what the levels are made for, and the rocket's two are those of level.js. `more`: under Advanced room settings. The menu (dial-menu.js) is made from this list.
export const DIALS = {
  speed: { name: 'Player speed', min: 50, max: 150, step: 5, normal: 100, unit: '%' },
  size: { name: 'Player size', min: 75, max: 150, step: 5, normal: 100, unit: '%', about: 'Bigger players are easier to hit.' },
  jump: { name: 'Jump height', min: 50, max: 200, step: 10, normal: 100, unit: '%' },
  blast: { name: 'Rocket blast radius', min: 2, max: 8, step: 0.5, normal: 4, unit: ' m', more: true },
  splash: { name: 'Rocket splash damage', min: 50, max: 200, step: 10, normal: 100, unit: '%', more: true, about: 'Your own rockets never hurt you more than usual up close, so a rocket jump stays cheap.' },
};
export const normal = () => Object.fromEntries(Object.entries(DIALS).map(([k, d]) => [k, d.normal]));
export const fits = (k, v) => Object.hasOwn(DIALS, k) && Number.isFinite(v) && v >= DIALS[k].min && v <= DIALS[k].max && Number.isInteger((v - DIALS[k].min) / DIALS[k].step);
export const says = (k, v) => `${v}${DIALS[k].unit}`;
// What is kept of `set`: every dial, those missing or out of range at `from`.
export const clean = (set, from = normal()) => Object.fromEntries(Object.keys(DIALS).map((k) => [k, fits(k, set?.[k]) ? set[k] : from[k]]));

// A level as it is played with the dials set so. With all of them at normal it is the level itself.
export function tuned(level, d) {
  if (Object.entries(DIALS).every(([k, x]) => d[k] === x.normal)) return level;
  const run = d.speed / 100, hurt = d.splash / 100, { rocket } = level.weapons;
  return { ...level,
    rules: { ...level.rules, speed: level.rules.speed * run, jump: level.rules.jump * Math.sqrt(d.jump / 100), size: d.size / 100 }, // the height of a jump goes with the square of its speed
    // whoever fires it takes no more of a stronger one than of the normal one, or a rocket jump would kill
    weapons: rocket ? { ...level.weapons, rocket: { ...rocket, radius: d.blast, damage: rocket.damage * hurt, self: (rocket.self ?? 0.4) / Math.max(1, hurt) } } : level.weapons,
    // a belt may go twice as fast as people run and no faster (checkLevel), or nobody could turn off it, so in a slow room belts are slower too
    ...(level.belts ? { belts: level.belts.map((b) => ({ ...b, v: b.v.map((x) => x * Math.min(1, run)) })) } : {}) };
}
// What the dials may have changed of a level, for a page that has the rest of it: a level is up to 400 KB. GUNS: those that a dial changes.
const GUNS = ['rocket'];
export const changes = ({ rules, weapons, belts }) => ({ rules, guns: Object.fromEntries(GUNS.filter((k) => weapons[k]).map((k) => [k, weapons[k]])), ...(belts ? { belts: belts.map((b) => b.v) } : {}) });
export const withChanges = (level, { rules, guns, belts }) => ({ ...level, rules, weapons: { ...level.weapons, ...guns }, ...(belts ? { belts: level.belts.map((b, i) => ({ ...b, v: belts[i] })) } : {}) });
