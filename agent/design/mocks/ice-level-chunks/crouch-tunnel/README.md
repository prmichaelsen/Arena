<!-- @scry.entry
id: design.arena-ice-piece-crouch-tunnel~e2e766f7
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "ice-level", "blockout", "crouch-tunnel"]
summary: >
  The rough 3D model of crouch tunnel 1 for ArenaCraft's ice level, one of seven
  pieces. It was accepted as shown and is in the game on dev (ice-crouch-tunnel.js).
  With its sizes, two pictures, an STL and a GLB. Also: secret tunnel, shortcut, slope, bots crouch, ice level chunk, blockout.
rationale: >
  Each piece is accepted on its own, and is built as shown here.
applies: >
  accepting, changing or building crouch tunnel 1 of the ice level
seeded_questions:
  - "What does crouch tunnel 1 of the ice level look like?"
  - "ice level crouch tunnel 1 sizes STL"
depends_on:
  - "design.arena-ice-level-rough-pieces~2108585b"
extras:
  lifecycle: decided
@scry.entry.end -->

# Crouch tunnel 1

![Crouch tunnel 1, from outside](crouch-tunnel.jpg)

![Crouch tunnel 1, as a player sees it](crouch-tunnel-inside.jpg)

- 1.2 m wide and 1.3 m high, from the west end of the big bridge 10 m down to the
  labyrinth. The model is cut open along the tunnel's middle.
- Its floor is a smooth slope. Nobody can climb steps crouched under a roof so
  low.
- Through it takes 4.2 s from the middle of one room to the middle of the other, and the
  way round 9.2 s. Bots use it too.
- The figures in it are crouched, 1 m tall. Those at its ends stand, 1.8 m.

The figures in orange are players. The shapes show where things are and how big
they are; ice, snow, light and most of the cover come later.

**Accepted as shown** on 2027-01-01 (question 1710), and built in the game on the
dev copy: pick "Ice level" in the Levels menu. The code is `ice-crouch-tunnel.js`, and
`test-ice-tunnel.js` checks the sizes above.

To turn it, open [all seven pieces](../index.html). Files:
[STL](crouch-tunnel.stl), [GLB](crouch-tunnel.glb). Both are in metres.
