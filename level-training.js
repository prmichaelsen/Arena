// @scry.entry
// id: code.arena-level-training~8fafa444
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:tutorial", "tutorial", "topic:level-design", "level-design", "training-level"]
// summary: >
//   The level `training`, on which only ArenaCraft's tutorial is played: twelve closed halls, one for each of the steps 1 to 12, each as large as its
//   step needs, with the level's list `steps` of where each begins. Every hall is laid out around its start, which looks north (-z), so a target 10 m
//   ahead is at z = -10 there. Also: level-training.js, HALLS, step 9's ledges, step 11's covers, pit for missed crates, kerb, hidden level, steps list.
// rationale: >
//   The steps' targets, texts and rounds are built one after the other by others; they all rest on the sizes here.
// applies: >
//   building or changing a step of the tutorial, moving a ledge, a cover or a wall of a tutorial hall, adding a hall
// seeded_questions:
//   - "Where does a step of the ArenaCraft tutorial take place?"
//   - "How large is the hall of a tutorial step?"
//   - "training level steps list"
// @scry.entry.end
// The tutorial's level. Nobody can choose it (`hidden`): a tutorial room opens on it (public/tutorial-room.js). Step 13 is played on Foundry.
// `steps`: [{ id, name, start: [x, y, z, degrees], rounds }], in the order they are played. public/steps.js says what a round is and checks them. A step without
// rounds is not built yet: it is in the list and cannot be started.
// A hall is given in metres from its start, where one looks along -z: `ahead`, `behind`, `left` and `right` are how far its floor goes, `high` its roof.
// `inside` adds what stands in it, `floor` takes the place of a plain floor, and `kerb` is a low lip that stops whoever runs at it, and no jump (public/lips.js):
// it keeps people at the distance that the step is about.
const box = (x0, x1, y0, y1, z0, z1, c, more) => ({ min: [x0, y0, z0], max: [x1, y1, z1], c, ...more });
const CYAN = 0x00e5ff, GREEN = 0x7cff4f, ORANGE = 0xff8a1f, PINK = 0xff2bd6, GOLD = 0xffc23f, FLOOR = 0x2a4a6e;

// the pit at the right end of step 7, where crates that were missed go off. A jump gets out of it
const PIT = { x0: 15, x1: 21, z0: -25, z1: -19, deep: 2.5 };
function pitted([x0, x1, z0, z1]) {
  const p = PIT, f = (a, b, c, d, y = 0) => box(a, b, y - 1, y, c, d, FLOOR, { slim: true }); // `slim`: nobody is carried over the hole to the floor beyond it
  return [f(x0, x1, z0, p.z0), f(x0, x1, p.z1, z1), f(x0, p.x0, p.z0, p.z1), f(p.x1, x1, p.z0, p.z1), f(p.x0 - 1, p.x1 + 1, p.z0 - 1, p.z1 + 1, -p.deep),
    box(p.x0 - 1, p.x0, -p.deep, -1, p.z0 - 1, p.z1 + 1, ORANGE), box(p.x1, p.x1 + 1, -p.deep, -1, p.z0 - 1, p.z1 + 1, ORANGE), box(p.x0, p.x1, -p.deep, -1, p.z0 - 1, p.z0, ORANGE), box(p.x0, p.x1, -p.deep, -1, p.z1, p.z1 + 1, ORANGE)];
}
// a cover 4 m high, which no jump gets onto: a wall, or a stack of plain crates
const wall = (x, z, across, c) => (across ? box(x - 2, x + 2, 0, 4, z - 0.5, z + 0.5, c) : box(x - 0.5, x + 0.5, 0, 4, z - 2, z + 2, c));
const stack = (x, z, across) => [0, 2].flatMap((y) => [-2, 0].map((s) => (across ? box(x + s, x + s + 2, y, y + 2, z - 1, z + 1, GOLD) : box(x - 1, x + 1, y, y + 2, z + s, z + s + 2, GOLD))));

// What is done in a step: its `rounds` (public/steps.js says what one is made of), measured from its start like the hall. {words in braces}: public/control-words.js.
const facing = (x, z) => Math.atan2(x, z), lit = (x, y, z, w, h, yaw) => ({ at: [x, y, z], yaw, w, h, lit: true, back: 400 }); // `facing`: the yaw of a board there that looks at the start
const around = (...all) => all.map(([side, far]) => { const a = side * Math.PI / 180, x = Math.sin(a) * far, z = -Math.cos(a) * far; return [x, 0, z, facing(x, z)]; }); // [degrees to the right, metres away]
const LOOK = [
  { text: '{Look}. Put the crosshair on each green board.', boards: [lit(-8, 0, -11, 2.5, 2.5, facing(-8, -11)), lit(8, 0, -11, 2.5, 2.5, facing(8, -11)), lit(0, 4.5, -23.8, 3, 2.5, Math.PI)], pass: { look: 400 } },
  { text: '{Move} to mark 1, then to mark 2.', pass: { go: [[-5, 0, -12], [7, 0, -14]], near: 2 } },
  { text: 'Look at the green board. Do not turn: {left}, to mark 3.', hint: 'You turned. Step away from the mark, look at the green board, and {left}.', boards: [lit(0, 1, -23.8, 5, 3, Math.PI)], pass: { go: [[-7, 0, -14]], near: 2, face: [0, 45] } },
];
// a block 2 m high across the hall; at its far end a wall that only the jump pad gets one over; and beyond that a wall with a tunnel 1.3 m high through it
const JUMP = [
  { text: '{Jump} to get onto the block.', pass: { go: [[0, 2, -12]], near: 4 } },
  { text: 'Walk onto the jump pad. It throws you over the wall.', pass: { go: [[0, 0, -28]], near: 4, past: true, show: [0, 2, -17] } },
  { text: '{Crouch} and go through the low tunnel.', pass: { go: [[0, 0, -39.5]], near: 2.5, past: true } },
];
const HIT = [
  { text: 'Put the crosshair on the board and {fire}.', gun: 'rail', targets: { w: 3, h: 3, places: around([0, 10], [-25, 10], [30, 10], [-45, 10], [50, 10]) }, pass: { hit: 5 } },
  { text: 'These go down again after 5 seconds. {Fire} when you are on them.', gun: 'rail', targets: { w: 2, h: 2, stay: 5000, places: around([20, 10], [-35, 12], [5, 15], [-55, 11], [45, 13]) }, pass: { hit: 5 } },
  { text: 'Aim for the head: a hit there does double damage.', gun: 'rail', targets: { w: 1, h: 1.8, shape: 'soldier', stay: 4000, touch: { w: 1.5, h: 2.7 }, places: around([-15, 15], [30, 16], [0, 20], [-45, 18], [50, 17]) }, pass: { hit: 5 } },
];

const HALLS = [
  { id: 'look', name: 'Look and move', c: CYAN, left: 12, right: 12, ahead: 24, behind: 4, high: 8, rounds: LOOK },
  { id: 'jump', name: 'Jump and crouch', c: CYAN, left: 10, right: 10, ahead: 42, behind: 4, high: 12, rounds: JUMP, pads: [{ from: [0, 2, -17], to: [0, 0, -28], clear: 7 }],
    inside: [box(-10, 10, 0, 2, -23, -8, GOLD), box(-10, 10, 2, 7, -23, -22, CYAN), box(-10, -3, 0, 12, -36, -32, GOLD), box(3, 10, 0, 12, -36, -32, GOLD), box(-3, 3, 1.3, 12, -36, -32, GOLD)] },
  { id: 'hit', name: 'Hit what stands', c: CYAN, left: 21, right: 21, ahead: 24, behind: 4, high: 8, rounds: HIT }, // boards up to 20 m away and 60 degrees to the side
  // the drills: a board slides along a rail across the hall, 10 m ahead and 12 m long, 15 m and 12 m, 15 m and 20 m
  { id: 'strafe', name: 'Strafe only', c: GREEN, left: 12, right: 12, ahead: 15, behind: 4, high: 8, kerb: [[-12, -3], [12, -3]] },
  { id: 'cursor', name: 'Cursor only', c: GREEN, left: 12, right: 12, ahead: 20, behind: 4, high: 8 },
  { id: 'both', name: 'Strafe and aim', c: GREEN, left: 14, right: 14, ahead: 20, behind: 4, high: 8, kerb: [[-6, 4], [-6, -3], [6, -3], [6, 4]] }, // 12 m to strafe in, less than the board's way
  // crates fly at the start from 40 m ahead, and from left to right 22 m ahead, 36 m wide and up to 16 m high
  { id: 'crates', name: 'Flying crates', c: ORANGE, left: 22, right: 22, ahead: 46, behind: 12, high: 24, floor: pitted },
  { id: 'guns', name: 'Guns', c: ORANGE, left: 10, right: 10, ahead: 35, behind: 4, high: 8 },
  // a ledge 4.5 m up on the left and one 8 m up on the right, 12 m wide and 10 m deep. The 26 m between them are too far to jump from one to the other
  { id: 'rocket', name: 'Rocket jump', c: ORANGE, left: 25, right: 25, ahead: 20, behind: 12, high: 30, inside: [box(-25, -13, 0, 4.5, -20, -10, GOLD), box(13, 25, 0, 8, -20, -10, GOLD)] },
  // the turret's steps. It stands 20 m ahead; 28 m to the right of the middle of the way; 45 m ahead
  { id: 'dodge', name: 'Dodge', c: PINK, left: 12, right: 12, ahead: 26, behind: 5, high: 8, kerb: [[-12, -5], [12, -5]] },
  { id: 'cover', name: 'Cover', c: PINK, left: 4, right: 32, ahead: 64, behind: 4, high: 10, inside: [wall(2, -9, false, PINK), ...stack(2, -23), wall(2, -37, false, PINK), ...stack(2, -51)] },
  { id: 'advance', name: 'Advance', c: PINK, left: 10, right: 10, ahead: 55, behind: 4, high: 10, inside: [wall(-5, -9, true, PINK), ...stack(5, -18, true), wall(-5, -27, true, PINK), ...stack(5, -35, true)] },
];
const ROWS = [['look', 'jump', 'hit', 'strafe', 'cursor', 'both'], ['guns', 'dodge', 'advance', 'rocket', 'crates'], ['cover']], GAP = 6; // how the halls lie beside each other. Nobody sees another one

function hall(h, x, z, launch) { // around a start at (x, z)
  const put = ([a, y, b, ...more]) => [a + x, y, b + z, ...more], round = (r) => ({ ...r, ...(r.boards ? { boards: r.boards.map((b) => ({ ...b, at: put(b.at) })) } : {}), ...(r.targets ? { targets: { ...r.targets, places: r.targets.places.map(put) } } : {}), pass: { ...r.pass, ...(r.pass.go ? { go: r.pass.go.map(put) } : {}), ...(r.pass.show ? { show: put(r.pass.show) } : {}) } });
  const at = (b) => ({ ...b, min: [b.min[0] + x, b.min[1], b.min[2] + z], max: [b.max[0] + x, b.max[1], b.max[2] + z] }), [x0, x1, z0, z1] = [-h.left, h.right, -h.ahead, h.behind], c = h.c, top = h.high;
  const floor = h.floor?.([x0 - 1, x1 + 1, z0 - 1, z1 + 1]) ?? [box(x0 - 1, x1 + 1, -1, 0, z0 - 1, z1 + 1, FLOOR)];
  return {
    boxes: [...floor, box(x0 - 1, x0, 0, top, z0 - 1, z1 + 1, c), box(x1, x1 + 1, 0, top, z0 - 1, z1 + 1, c), box(x0, x1, 0, top, z0 - 1, z0, c), box(x0, x1, 0, top, z1, z1 + 1, c), box(x0 - 1, x1 + 1, top, top + 1, z0 - 1, z1 + 1, c, { roof: true }), ...(h.inside ?? [])].map(at),
    lips: h.kerb ? [{ y: 0, pts: h.kerb.map(([a, b]) => [a + x, b + z]) }] : [],
    start: [x, 0, z, 0], rounds: h.rounds?.map(round), pads: (h.pads ?? []).map((p) => launch(put(p.from), put(p.to), p.clear)),
  };
}

export function training(launch) {
  const made = new Map(), size = (ids, f) => ids.map((id) => f(HALLS.find((h) => h.id === id))), sum = (a) => a.reduce((p, q) => p + q, 0);
  let z = 60;
  for (const ids of ROWS) {
    z -= Math.max(...size(ids, (h) => h.behind)); let x = -(sum(size(ids, (h) => h.left + h.right)) + GAP * (ids.length - 1)) / 2;
    for (const h of size(ids, (o) => o)) { made.set(h.id, hall(h, x + h.left, z, launch)); x += h.left + h.right + GAP; }
    z -= Math.max(...size(ids, (h) => h.ahead)) + GAP;
  }
  const all = HALLS.map((h) => made.get(h.id));
  return { id: 'training', name: 'Tutorial', about: 'A hall for each step of the tutorial.', hidden: true, noBots: true, sky: 0x060d1c,
    boxes: all.flatMap((h) => h.boxes), lips: all.flatMap((h) => h.lips), pads: all.flatMap((h) => h.pads), items: [],
    steps: HALLS.map(({ id, name }, i) => ({ id, name, start: all[i].start, ...(all[i].rounds ? { rounds: all[i].rounds } : {}) })), spawns: [all[0].start] };
}
