// @scry.entry
// id: code.arena-room-dials~0215f099
// kind: code
// status: active
// weight: 0.65
// tags: ["topic:arena", "arena", "topic:room-settings", "room-settings", "topic:dials", "dials", "player-speed", "player-size", "jump-height", "rocket-blast"]
// summary: >
//   The numbers the host of an ArenaCraft room sets for everyone in it, bots included: player speed, player size, jump height, Land Assist, Vehicle Assist, whether marks show where a hit and nearby gunfire came from, whether you see your map coordinates, the radar, the compass bar, when the names over enemies show, whether crouching stops people at edges, whether people land on leaves and whether your own flag must be home to score in Capture the Flag (Room settings), and
//   the rocket launcher's blast radius and splash damage and whether the Railgun goes through players and how often it bounces (Advanced room
//   settings, Guns), each with its range, step and normal value. tuned() puts them into the
//   level that server and page play on. Also: dials.js, DIALS, half speed, bigger players, higher jump, more splash damage, room settings, advanced room
//   settings, rules.size, railgun pierce, railgun bounces, ricochet switch, hit area, belts slow with the run, self damage of a rocket jump (rocket-jump.js halves it for who aims down), hitmarks, damage direction, sideshots, gunfire marks, coords, map coordinates, compass bar, radar, motion tracker, enemynames, enemy names, Only when aimed at, leaflanding, rules.leafLanding, crouchedge, rules.crouchEdge, flaghome, own flag must be home to score, capture the flag, landassist, rules.landAssist, vehicleassist, steering help, st.dials, sim.js setDials, dial-menu.js.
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
//   - "Where is the setting for scoring while your own flag is away?"
//   - "Where is the setting for when enemy names show?"
//   - "Where is the setting that lets the Railgun go through players and bounce?"
// @scry.entry.end

// `normal` is what the levels are made for, and the rocket's two are those of level.js. `more`: under Advanced room settings, below a
// heading for its `group`. `words` instead of a unit name the values from `min` up; a dial with two of them is a tick box, and one with `pick`, however many it has, a list to pick from. The menu (dial-menu.js) is made from this list.
export const DIALS = {
  speed: { name: 'Player speed', min: 50, max: 150, step: 5, normal: 100, unit: '%' },
  size: { name: 'Player size', min: 75, max: 150, step: 5, normal: 100, unit: '%', about: 'Bigger players are easier to hit.' },
  jump: { name: 'Jump height', min: 50, max: 200, step: 10, normal: 100, unit: '%' },
  landassist: { name: 'Land Assist', min: 0, max: 1, step: 1, normal: 1, words: ['off', 'on'], about: 'A jump that is a little short of a crate or a ledge still lands on it.' }, // land-assist.js
  vehicleassist: { name: 'Vehicle Assist', min: 0, max: 10, step: 1, normal: 2, words: ['off', '1', '2', '3', '4', '5', '6', '7', '8', '9', '10'], about: 'Steers whoever drives a buggy or a hover bike past corners and walls. 10 nearly drives by itself.' }, // vehicle-assist.js
  crouchedge: { name: 'Crouch stops you at edges', min: 0, max: 1, step: 1, normal: 0, words: ['off', 'on'], about: 'While you crouch you cannot walk off a drop of more than 1 m. Jump or stand up to get down.' }, // crouch-edge.js
  hitmarks: { name: 'Show where hits come from', min: 0, max: 1, step: 1, normal: 1, words: ['off', 'on'], about: 'A thin red mark near the edge of the screen points to where the shot came from.' },
  sideshots: { name: 'Show which side gunfire comes from', min: 0, max: 1, step: 1, normal: 1, words: ['off', 'on'], about: 'A faint pale mark at the left or right of the screen when somebody near you fires on that side.' }, // side-shots.js
  radar: { name: 'Radar', min: 0, max: 2, step: 1, normal: 0, words: ['Off', 'Motion', 'Firing'], pick: true, about: 'A small blue disc at the top right. Motion shows whoever near you moves faster than crouching. Firing shows whoever near you fires.' }, // radar.js
  enemynames: { name: 'Enemy names', min: 0, max: 1, step: 1, normal: 0, words: ['Always', 'Only when aimed at'], pick: true, about: 'When the red name over an enemy’s head shows. Teammates’ names, in blue, always show.' }, // name-tags.js
  leaflanding: { name: 'Leaf Landing', min: 0, max: 1, step: 1, normal: 0, words: ['off', 'on'], about: 'On Mirewood you can jump up through the leaves and land on them. Shots pass through.' }, // leaf-landing.js
  compass: { name: 'Compass bar', min: 0, max: 1, step: 1, normal: 1, words: ['off', 'on'], about: 'North, east, south and west at the top of the screen, and where the flags or the hill are, also behind you. The scores stand at its ends.' }, // compass.js
  coords: { name: 'Show map coordinates', min: 0, max: 1, step: 1, normal: 0, words: ['off', 'on'], about: 'Where you stand, in metres, at the top of the screen. X grows to the east, Y is how high your feet are, and Z grows to the south.' }, // map-position.js
  flaghome: { name: 'Own flag must be home to score', min: 0, max: 1, step: 1, normal: 1, words: ['off', 'on'], about: 'In Capture the Flag you score only while your own flag is on its stand. Off, you score whenever you bring the enemy’s flag home.' }, // mode-flag.js
  blast: { name: 'Rocket blast radius', min: 2, max: 8, step: 0.5, normal: 4, unit: ' m', more: true, group: 'Guns' },
  splash: { name: 'Rocket splash damage', min: 50, max: 200, step: 10, normal: 100, unit: '%', more: true, group: 'Guns', about: 'Your own rockets never hurt you more than usual up close, so a rocket jump stays cheap.' },
  pierce: { name: 'Railgun goes through players', min: 0, max: 1, step: 1, normal: 0, words: ['off', 'on'], more: true, group: 'Guns', about: 'One shot hits everyone in line.' },
  bounces: { name: 'Railgun bounces', min: 0, max: 2, step: 1, normal: 0, words: ['off', 'once', 'twice'], more: true, group: 'Guns', about: 'Off walls, floors and vehicles. Your own shot never hurts you.' },
};
export const normal = () => Object.fromEntries(Object.entries(DIALS).map(([k, d]) => [k, d.normal]));
export const fits = (k, v) => Object.hasOwn(DIALS, k) && Number.isFinite(v) && v >= DIALS[k].min && v <= DIALS[k].max && Number.isInteger((v - DIALS[k].min) / DIALS[k].step);
export const says = (k, v) => (DIALS[k].words ? DIALS[k].words[v - DIALS[k].min] : `${v}${DIALS[k].unit}`);
// What is kept of `set`: every dial, those missing or out of range at `from`.
export const clean = (set, from = normal()) => Object.fromEntries(Object.keys(DIALS).map((k) => [k, fits(k, set?.[k]) ? set[k] : from[k]]));

// A level as it is played with the dials set so. With all of them at normal it is the level itself.
export function tuned(level, d) {
  if (Object.entries(DIALS).every(([k, x]) => d[k] === x.normal)) return level;
  const run = d.speed / 100, hurt = d.splash / 100, { rocket, rail } = level.weapons, guns = { ...level.weapons };
  // whoever fires it takes no more of a stronger one than of the normal one. What a rocket jump costs is half of that (rocket-jump.js)
  if (rocket) guns.rocket = { ...rocket, radius: d.blast, damage: rocket.damage * hurt, self: (rocket.self ?? 0.4) / Math.max(1, hurt) };
  if (rail && (d.pierce || d.bounces)) guns.rail = { ...rail, pierce: !!d.pierce, bounces: d.bounces, reach: 500 }; // metres in all (rail-bounce.js)
  return { ...level,
    rules: { ...level.rules, speed: level.rules.speed * run, jump: level.rules.jump * Math.sqrt(d.jump / 100), size: d.size / 100, ...(d.landassist === 0 ? { landAssist: false } : {}), ...(d.leaflanding ? { leafLanding: true } : {}), ...(d.crouchedge ? { crouchEdge: true } : {}) }, // the height of a jump goes with the square of its speed
    weapons: guns,
    // a belt may go twice as fast as people run and no faster (checkLevel), or nobody could turn off it, so in a slow room belts are slower too
    ...(level.belts ? { belts: level.belts.map((b) => ({ ...b, v: b.v.map((x) => x * Math.min(1, run)) })) } : {}) };
}
// What the dials may have changed of a level, for a page that has the rest of it: a level is up to 400 KB. GUNS: those that a dial changes.
const GUNS = ['rocket', 'rail'];
export const changes = ({ rules, weapons, belts }) => ({ rules, guns: Object.fromEntries(GUNS.filter((k) => weapons[k]).map((k) => [k, weapons[k]])), ...(belts ? { belts: belts.map((b) => b.v) } : {}) });
export const withChanges = (level, { rules, guns, belts }) => ({ ...level, rules, weapons: { ...level.weapons, ...guns }, ...(belts ? { belts: level.belts.map((b, i) => ({ ...b, v: belts[i] })) } : {}) });
