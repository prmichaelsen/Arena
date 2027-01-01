<!-- @scry.entry
id: design.arena-ice-piece-canyon~7fe94f87
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "ice-level", "blockout", "canyon"]
summary: >
  The rough 3D model of the canyon with bridge 1 for ArenaCraft's ice level, one of seven pieces.
  It was accepted as shown and is in the game on dev (ice-canyon.js). With its sizes, two
  pictures, an STL and a GLB. Also: canyon, bend, fallen ice, arch, ledge, ice level chunk, blockout.
rationale: >
  Each piece is accepted on its own, and is built as shown here.
applies: >
  accepting, changing or building the canyon with bridge 1 of the ice level
seeded_questions:
  - "What does the canyon with bridge 1 of the ice level look like?"
  - "ice level canyon with bridge 1 sizes STL"
depends_on:
  - "design.arena-ice-level-rough-pieces~2108585b"
extras:
  lifecycle: decided
@scry.entry.end -->

# A stretch of canyon with bridge 1

![A stretch of canyon with bridge 1, from outside](canyon.jpg)

![A stretch of canyon with bridge 1, as a player sees it](canyon-inside.jpg)

- The north canyon, 20 m wide, with walls 12 m high, at one of its bends.
- Bridge 1: an open arch, 8 m wide. It joins the ledge on the north side to the
  ice round the cavern.
- Six blocks of fallen ice, 1.8 to 4.4 m high, as cover on the canyon floor.
- West half of the level: bare glacier.

The figures in orange are players. The shapes show where things are and how big
they are; ice, snow, light and most of the cover come later.

**Accepted as shown** on 2027-01-01 (question 1706), and built in the game on the
dev copy: pick "Ice level" in the Levels menu. The code is `ice-canyon.js`, and
`test-ice-canyon.js` checks the sizes above.

To turn it, open [all seven pieces](../index.html). Files:
[STL](canyon.stl), [GLB](canyon.glb). Both are in metres.
