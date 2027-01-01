<!-- @scry.entry
id: design.arena-ice-piece-cavern~53b9c663
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "ice-level", "blockout", "cavern"]
summary: >
  The rough 3D model of the cavern for ArenaCraft's ice level, one of seven pieces.
  It was accepted as shown and is in the game on dev (ice-cavern.js). With its sizes,
  three pictures, an STL and a GLB. Also: big bridge, lower bridge, crow's nest, pit, leap, ice level chunk, blockout.
rationale: >
  Each piece is accepted on its own, and is built as shown here.
applies: >
  accepting, changing or building the cavern of the ice level
seeded_questions:
  - "What does the cavern of the ice level look like?"
  - "ice level cavern sizes STL"
depends_on:
  - "design.arena-ice-level-rough-pieces~2108585b"
extras:
  lifecycle: decided
@scry.entry.end -->

# The cavern

![The cavern, from outside](cavern.jpg)

![The cavern from above, with both crow's nest ledges: one right of the top, one left of the bottom](cavern-above.jpg)

![The cavern, as a player sees it](cavern-inside.jpg)

- 64 by 54 m, with a roof 16 m above the big bridge.
- The big bridge, 10 m wide, and the lower bridge, 8 m wide, 10 m further down
  and at a right angle to it.
- Two crow's nest ledges, 4 by 3.8 m: one 2 m above the big bridge in the north,
  one 4 m below it in the south. From the big bridge either is a running leap
  over 13.5 m. Whether there is a grappling hook as well is question 1680.
- A pane of thin ice towards the north canyon.
- Nothing is under the lower bridge here. Whether a fall kills is question 1679.
- The glacier and the nest meet in the middle. The eggs in the model are not built: the
  creatures are born as live larvae (the originator, 2027-01-01).

The figures in orange are players. The shapes show where things are and how big
they are; ice, snow, light and most of the cover come later.

**Accepted as shown** on 2027-01-01 (question 1709), and built in the game on the
dev copy: pick "Ice level" in the Levels menu. The code is `ice-cavern.js`, and
`test-ice-cavern.js` checks the sizes above.

To turn it, open [all seven pieces](../index.html). Files:
[STL](cavern.stl), [GLB](cavern.glb). Both are in metres.
