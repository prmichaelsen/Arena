<!-- @scry.entry
id: design.arena-ice-piece-east-base~525ca835
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "ice-level", "blockout", "east-base"]
summary: >
  The rough 3D model of the east base for ArenaCraft's ice level, one of seven pieces.
  It was accepted as shown and is in the game on dev (ice-east-base.js). With its sizes, two
  pictures, an STL and a GLB. Also: hall, flag stand, roof, resin arches, no eggs, live larvae, ice level chunk, blockout.
rationale: >
  Each piece is accepted on its own, and is built as shown here.
applies: >
  accepting, changing or building the east base of the ice level
seeded_questions:
  - "What does the east base of the ice level look like?"
  - "ice level east base sizes STL"
depends_on:
  - "design.arena-ice-level-rough-pieces~2108585b"
extras:
  lifecycle: decided
@scry.entry.end -->

# The east base

![The east base, from outside](east-base.jpg)

![The east base, as a player sees it](east-base-inside.jpg)

- A hall in the ice at canyon level, 25 m across and 6.5 m high, with the flag in
  its middle. Nobody can shoot into it from above.
- Three ways in at ground level: the north canyon, the middle approach and the
  south canyon. A ramp 5 m wide climbs to the southern ledge.
- The nest has grown through it: resin arches round the wall. The pictures and the
  model also show eggs. They are not in the game: the creatures are born as live
  larvae (the originator, 2027-01-01).
- It is safer than the west base and sees less.

The figures in orange are players. The shapes show where things are and how big
they are; ice, snow, light and most of the cover come later.

**Accepted as shown** on 2027-01-01 (question 1712), and built in the game on the
dev copy: pick "Ice level" in the Levels menu. The code is `ice-east-base.js`, and
`test-ice.js` checks the sizes above.

To turn it, open [all seven pieces](../index.html). Files:
[STL](east-base.stl), [GLB](east-base.glb). Both are in metres.
