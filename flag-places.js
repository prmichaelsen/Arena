// @scry.entry
// id: code.arena-flag-places~86dcb406
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:capture-the-flag", "capture-the-flag", "topic:levels", "levels"]
// summary: >
//   Where both flags of Capture the Flag stand on every ArenaCraft level, magenta's first. On Sunder they stand 14 m up: magenta's on the deck of the pink tower, cyan's on the Dam's ledge at the orange side. On Vantage they stand in opposite corners, on the platforms 8 m up under the nests: magenta's north-east, cyan's south-west. Also: CTF bases, flag spots, flag stands, matched halves, turned, mirrored, Sunder, Gulch, Mirewood, Sandbox.
// applies: >
//   adding a level, moving a flag
// seeded_questions:
//   - "Where are the flags on Vantage?"
//   - "Which team has the pink tower on Sunder in Capture the Flag?"
//   - "How do I give a new level its two flags?"
//   - "ctf flag spots level"
// @scry.entry.end
// Where the two flags of Capture the Flag stand on each level: magenta's first, then cyan's. Heights are looked up.
// On a level whose two halves match, the second is the first one turned or mirrored, so neither team has it easier. Sunder, Gulch,
// Mirewood and the Sandbox have no such halves: there they stand at two ends. test-flag.js checks room, belts and that bots get there.
import * as S from './public/shared.js';
import { places } from './mode-places.js';

const turned = ([x, y, z]) => [-x, y, -z], both = (p) => [p, turned(p)];
const FLAGS = {
  orbit: both([-38, 0, 3]),
  foundry: both([-28, 0, -14]),
  moonshot: [[-36, 0, 27], [36, 0, 27]],
  pocket: both([-14, 0, 14]),
  vantage3: both([106, 8, -104]), // on the platform in a corner, under its sniper nest: magenta's north-east, cyan's south-west, at the originator's word. He said -108, 104, which is 1 m from the platform's edge
  sirocco: both([-161.3, -0.75, 0]), // inside each bunker, where the corridors of its lower floor cross, at the originator's word
  sunder: [[108, 14, -11], [-110, 14, -9]], // magenta's on the wide deck of the pink tower in the east, cyan's on the ledge along the Dam in the west, the orange side, at the originator's word
  gulch: [[-58, 11, 37], [18, 11, -46]], // on the two unfinished bridges, at the end toward the middle, at the originator's word
  mirewood: [[-45, 0, -24], [54, 0, 12]],
  ice: [[-98, 6.5, 10], [101, 0.5, -10]], // magenta's in the west base, cyan's in the east base
  sandbox: [[-30, 0, -20], [30, 0, -20]],
};
export const hasFlags = (id) => Object.hasOwn(FLAGS, id);
// for the level in play (S.setLevel): [{ p }, { p }]. A level without a pair uses two of its other places that are far apart
export function flags(id) {
  const far = (all) => { const [a] = all; return [a, all.reduce((x, y) => (Math.hypot(y[0] - a[0], y[2] - a[2]) > Math.hypot(x[0] - a[0], x[2] - a[2]) ? y : x))]; };
  return (FLAGS[id] ?? far(places(id).map((z) => z.p))).map(([x, y, z]) => ({ p: [x, Math.round((y + 1.5 - S.rayWorld([x, y + 1.5, z], [0, -1, 0])) * 100) / 100, z] }));
}
