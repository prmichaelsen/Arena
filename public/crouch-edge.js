// @scry.entry
// id: code.arena-crouch-edge~50794432
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:movement", "movement", "topic:room-settings", "room-settings", "crouch", "ledge", "sneak"]
// summary: >
//   ArenaCraft's room setting Crouch stops you at edges, off at first: whoever crouches and walks cannot walk off a drop of more than STEP (1 m), and stops at the edge
//   or slides along it. Slopes, stairs and lower steps pass. Jumps, pushes, dashes, jump pads and vehicles move people as ever, and bots never get it.
//   Also: crouch-edge.js, keepOn(), bank(), crouchedge dial, rules.crouchEdge, input.edges, e.pushed, PUSHED, sneak, edge guard, Minecraft sneak,
//   walk off a ledge, fall off while crouching, gap, belt's end.
// rationale: >
//   People who crouch at a ledge to look or shoot over it walked off it by accident, and the originator asked for a setting against that.
// applies: >
//   changing how people walk, crouch or fall, a crouched player who stops where there is no edge or falls off one, asking whether bots stop at edges,
//   adding something that throws people
// seeded_questions:
//   - "How does Crouch stops you at edges work in ArenaCraft?"
//   - "How deep must a drop be before crouching stops you?"
//   - "Why do bots walk off ledges when they crouch?"
//   - "arena sneak edge guard crouch ledge"
// @scry.entry.end
// move() in shared.js calls this, only in a room that has the setting, and only for input that has `edges`, as the page's own player has: bots crouch
// nowhere but in low tunnels, and their ways are worked out without it.
// What counts as an edge is what move() itself takes for one: where it finds no floor within STEP below the feet, it lets people fall.
export const PUSHED = 0.5; // s on the ground after a push (a blast, a hit, a vehicle) in which it holds nobody: by then the push has worn off

const MORE = 0.05; // m: a ledge made 1 m high is still a step: feet stand a hair over the floor, so move() takes that one for a drop

// Steep ground at p that is at most `step` high and no cliff: how high it is there, or null. People walk down that as down a step.
export function bank(p, step, ground) {
  if (!ground?.over(p[0], p[2])) return null;
  const top = ground.height(p[0], p[2]); if (top > p[1]) return null; // never uphill
  let [x, , z] = p;
  for (let i = 0; i < 20 && ground.height(x, z) >= p[1] - step; i++) { // downhill from there
    if (!ground.steep(x, z)) return top;
    const [sx, sz] = ground.slope(x, z), rise = Math.hypot(sx, sz); x -= sx / rise * 0.1; z -= sz / rise * 0.1;
  }
  return null;
}

// The end of a small step that took the body e from `was` to where there is no floor: back onto the floor, moved along the edge if it can be.
// `floor(p)`: how high the floor is at p, or null. `free(p)`: whether the body fits there. Returns how high the floor is where the body is now, or null.
export function keepOn(e, was, step, ground, floor, free) {
  const under = (p) => floor(p) ?? floor([p[0], p[1] - MORE, p[2]]) ?? bank(p, step + MORE, ground), here = under(e.p); if (here !== null) return here;
  const stood = floor(was) ?? bank(was, step + 0.3, ground); if (stood === null) return null; // nothing under `was`: on its way over a gap when crouch went down
  const first = Math.abs(e.p[0] - was[0]) >= Math.abs(e.p[2] - was[2]) ? 0 : 2;
  for (const a of [first, 2 - first]) { // along one side of the map only, the one it goes along faster first
    const q = [...was]; q[a] = e.p[a]; if (q[a] === was[a]) continue;
    if (ground?.over(q[0], q[2]) && !ground.steep(q[0], q[2])) q[1] = Math.max(q[1], ground.height(q[0], q[2]) + 1e-4);
    const top = q[1] <= was[1] + step && free(q) ? under(q) : null; if (top !== null) { e.p = q; e.v[2 - a] = 0; return top; }
  }
  e.p = [...was]; e.v[0] = e.v[2] = 0; return stood;
}
