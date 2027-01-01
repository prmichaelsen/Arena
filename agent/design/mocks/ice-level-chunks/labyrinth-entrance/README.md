<!-- @scry.entry
id: design.arena-ice-piece-labyrinth-entrance~459f7edc
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "ice-level", "blockout", "labyrinth-entrance"]
summary: >
  The rough 3D model of the way into the labyrinth for ArenaCraft's ice level, one of seven pieces.
  It was accepted as shown and is in the game on dev (ice-labyrinth-entrance.js). With its sizes, two
  pictures, an STL and a GLB. Also: labyrinth, ramp, junction, floor pane, shaft, ice level chunk, blockout.
rationale: >
  Each piece is accepted on its own, and is built as shown here.
applies: >
  accepting, changing or building the way into the labyrinth of the ice level
seeded_questions:
  - "What does the way into the labyrinth of the ice level look like?"
  - "ice level way into the labyrinth sizes STL"
depends_on:
  - "design.arena-ice-level-rough-pieces~2108585b"
extras:
  lifecycle: decided
@scry.entry.end -->

# The way into the labyrinth

![The way into the labyrinth, from outside](labyrinth-entrance.jpg)

![The way into the labyrinth, as a player sees it](labyrinth-entrance-inside.jpg)

- A ramp 5 m wide from the floor of the south canyon, 10 m down.
- The first junctions of the labyrinth: tunnels 4 m wide and 3.5 m high.
- A pane of thin ice in the canyon floor, 4 by 6 m, over a shaft into the tunnel
  below it, and one in a wall between two tunnels.
- West half of the level: bare glacier.

The figures in orange are players. The shapes show where things are and how big
they are; ice, snow, light and most of the cover come later.

**Accepted as shown** on 2027-01-01 (question 1708), and built in the game on the
dev copy: pick "Ice level" in the Levels menu. The code is
`ice-labyrinth-entrance.js`, and `test-ice-labyrinth.js` checks the sizes above.

To turn it, open [all seven pieces](../index.html). Files:
[STL](labyrinth-entrance.stl), [GLB](labyrinth-entrance.glb). Both are in metres.
