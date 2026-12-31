<!-- @scry.entry
id: design.arena-exploding-crate-model~6cf46152
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:exploding-crate", "exploding-crate", "topic:model", "model", "topic:meshy", "meshy", "topic:replicate", "replicate", "crate-model", "sunder"]
summary: >
  The sci-fi model of ArenaCraft's exploding crates: three looks (Chevron,
  Shard, Cradle) drawn with Nano Banana on Replicate and built on Meshy.
  The levels use Chevron; all three stand in the Sandbox. How a look is
  made, fitted to the crate's hit box and drawn cheaply, how to switch, and
  what it cost. Also: crate-model.js, crate-chevron.glb, Forerunner style,
  instanced mesh, far cube, baked sides, level of detail, frame time,
  flame mark, orange crate, monolith, vault, plate.
rationale: >
  Keeps the looks that were not picked and the steps that made them, so that
  another one can be used or built without starting over or paying twice.
applies: >
  changing how the exploding crates look, picking another crate look,
  building a model that is drawn many times over in a level, making a cheap
  version of a model for far away
seeded_questions:
  - "Which look do the exploding crates use, and what were the others?"
  - "How do I put another model on the exploding crates?"
  - "How are Meshy models drawn many times without slowing a level down?"
  - "exploding crate candidates chevron shard cradle"
@scry.entry.end -->

# The exploding crate's model

![Old crate, Chevron, Shard and Cradle on Sunder, from 3, 7 and 16 m](looks.jpg)

From left to right: the old crate, **Chevron**, Shard, Cradle.

The levels use **Chevron**. It has the most slanted plates and the fewest
bolts, so it comes closest to the Forerunner shapes that were asked for. It is
also the most orange of the three, and its two V-shaped lights still show from
16 m. Shard is mostly grey from a distance, like a cover crate. Cradle has a
ring of eight sides and round corners, which look like any sci-fi crate.

- **To switch:** change `LOOK` in `public/crate-model.js`.
- **In the Sandbox** all three stand to the left of the start. Take them out
  of `shows` in `levels.js` once one has been chosen.

## How a look is made

The scripts and raw files are in `originals/`.

1. `paint.py` draws the crate with `google/nano-banana` on Replicate. It is
   given `mark.png`, the side of the old crate, so that the flame and the
   orange stay.
2. `model.py` has Meshy build the model from one picture, 14,000 triangles.
3. `pack.py` stretches it to the crate's exact cube (Chevron was 12% too
   tall), thins it to 5,000 triangles with `fit.mjs`, brings its orange to the
   old crate's and makes a second picture of what shines.
4. `match.py` compares old and new in the running game.

## Drawing 25 of them

Each file holds two meshes. `near` is the model. `far` is a plain cube with
the model's own front and top painted on it, 12 triangles, for a crate that
fills less than 8% of the screen's height: about 12 m away, further through a
scope. Thinning the model itself for that did not work: under about 1,000
triangles the picture on it tears.

Crates out of view are not drawn. The old crates always were, 156 triangles
each. Both kinds are instanced, so it is two draws at most, as before. Until
the file has loaded, or if it does not, the old boxes are drawn.

Measured on Sunder with five bots at 1440x900: frozen moments, each drawn with
the old crates and with Chevron in turn. The box has no graphics card, so the
times are software drawing and only their ratio says anything.

| a frame, mean | 13 places 4 m from a crate, old | new     | 12 starts, old | new     |
|---------------|--------------------------------:|--------:|---------------:|--------:|
| time          |                          454 ms |  450 ms |         442 ms |  443 ms |
| draws         |                             379 |     379 |            554 |     553 |
| triangles     |                         176,000 | 184,000 |        209,000 | 205,000 |

## What it cost

| for                                | how many | cost        |
|------------------------------------|---------:|-------------|
| pictures, Replicate                |        9 | 0.35 USD    |
| models, Meshy                      |        3 | 90 credits  |

Pictures not built: `plate`, `plate-2`, `cradle`, `vault`, `monolith`,
`monolith-2`. The monoliths have the most Forerunner-like metal, but there is
more silver than orange on them, and their cut-off corners leave part of the
hit box empty.
