<!-- @scry.entry
id: design.arena-ice-piece-tunnel-bridge~d0664f1e
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "ice-level", "blockout", "tunnel-bridge"]
summary: >
  The rough 3D model of tunnel bridge 3 for ArenaCraft's ice level, one of seven pieces.
  It was accepted as shown and is in the game on dev (ice-bridge-3.js). With its sizes, two
  pictures, an STL and a GLB. Also: tunnel bridge, thin ice, pane, resin, no eggs, ice level chunk, blockout.
rationale: >
  Each piece is accepted on its own, and is built as shown here.
applies: >
  accepting, changing or building tunnel bridge 3 of the ice level
seeded_questions:
  - "What does tunnel bridge 3 of the ice level look like?"
  - "ice level tunnel bridge 3 sizes STL"
depends_on:
  - "design.arena-ice-level-rough-pieces~2108585b"
extras:
  lifecycle: decided
@scry.entry.end -->

# Tunnel bridge 3

![Tunnel bridge 3, from outside](tunnel-bridge.jpg)

![Tunnel bridge 3, as a player sees it](tunnel-bridge-inside.jpg)

- A closed tunnel over the north canyon, 6 m wide and 3.5 m high inside, with its
  floor 12 m above the canyon's.
- Four panes of thin ice in either side, 6 m long and 2.1 m high. You see who is
  inside, and cannot hit them.
- East half of the level: resin arches hold the bridge, and veins tie it to the
  walls. The model also shows eggs by its ends. They are not built: the creatures are
  born as live larvae (the originator, 2027-01-01).

The figures in orange are players. The shapes show where things are and how big
they are; ice, snow, light and most of the cover come later.

**Accepted as shown** on 2027-01-01 (question 1707), and built in the game on the
dev copy: pick "Ice level" in the Levels menu. The code is `ice-bridge-3.js`, and
`test-ice-bridge-3.js` checks the sizes above.

To turn it, open [all seven pieces](../index.html). Files:
[STL](tunnel-bridge.stl), [GLB](tunnel-bridge.glb). Both are in metres.
