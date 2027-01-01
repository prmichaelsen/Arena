<!-- @scry.entry
id: design.arena-ice-piece-west-base~306b9d70
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "ice-level", "blockout", "west-base"]
summary: >
  The rough 3D model of the west base for ArenaCraft's ice level, one of seven pieces.
  It was accepted as shown and is in the game on dev (ice-west-base.js). With its sizes, two
  pictures, an STL and a GLB. Also: flag stand, shelf, open sky, ramps, ice level chunk, blockout.
rationale: >
  Each piece is accepted on its own, and is built as shown here.
applies: >
  accepting, changing or building the west base of the ice level
seeded_questions:
  - "What does the west base of the ice level look like?"
  - "ice level west base sizes STL"
depends_on:
  - "design.arena-ice-level-rough-pieces~2108585b"
extras:
  lifecycle: decided
@scry.entry.end -->

# The west base

![The west base, from outside](west-base.jpg)

![The west base, as a player sees it](west-base-inside.jpg)

- A shelf 6 m up under the open sky, 19 m across, with the flag in its middle.
- Ramps down into the north canyon, the middle approach (roofed) and the south
  canyon, and a way up to the northern ledge.
- Two low walls where the view is widest, and two blocks of ice.
- Bare glacier. It sees far, and has little cover overhead.

The figures in orange are players. The shapes show where things are and how big
they are; ice, snow, light and most of the cover come later.

**Accepted as shown** on 2027-01-01 (question 1711), and built in the game on the
dev copy: pick "Ice level" in the Levels menu. The code is `ice-west-base.js`, and
`test-ice-west-base.js` checks the sizes above.

To turn it, open [all seven pieces](../index.html). Files:
[STL](west-base.stl), [GLB](west-base.glb). Both are in metres.
