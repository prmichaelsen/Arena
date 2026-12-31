<!-- @scry.entry
id: design.arena-bomb-model~b34506b7
kind: design
status: active
weight: 0.4
summary: >
  How the bomb of ArenaCraft's Bomb mode was made on Meshy: four orange tanks
  in a steel cradle, exactly as large as the plain case it replaced, with a
  band and a dome of light that the game draws and makes blink. 30 credits.
  Also: bomb-model.js, bombModel, bomb-1.glb, lamp, blink, light cells, beacon
  dome, test-bomb-model.js, paint.py, model.py, pack.py, match.py, frame time.
tags: ["topic:arena", "arena", "topic:meshy", "meshy", "topic:bomb-mode", "bomb-mode", "bomb"]
rationale: >
  Without this somebody who changes the bomb does not know which parts are the
  model and which are drawn by the game, or that its lights sit on the glass of
  this one model.
applies: >
  changing how the bomb looks, moving its lights, showing the bomb somewhere
  else in the game, making another prop on Meshy
seeded_questions:
  - "How was the bomb of the Bomb mode made?"
  - "Where do the bomb's lights come from?"
  - "arena bomb model meshy bomb-1.glb"
@scry.entry.end -->

# The bomb

![the plain case and the new bomb, lamp bright and dark](before-after.jpg)

`bombModel()` in `public/bomb-model.js` gives the bomb as a group that stands
on 0. It is 0.74 m wide, 0.6 m tall and 0.54 m deep, as the plain case was.
`test-bomb-model.js` holds it to that.

- **The model** is `assets/bomb-1.glb`: 8,000 triangles, one picture of 1024
  pixels, 387 kB. The dark glass on it never shines.
- **The lights** are made in the code: 44 cells on the glass band and ribs on
  the dome. Set the colour of `userData.lamp` to make them blink.
- **The file is loaded** as soon as the match mode is Bomb (`loadBomb()`).
- **Without the file** a plain box with the same lights stands there.
- **A new model** needs a new file name and new numbers in `GLASS` and `DOME`,
  which say where its glass is.

## How it was made

The scripts and raw files are in `originals/`.

`raw.glb` holds only the mesh and its colour picture; Meshy's other pictures were
left out.

1. `paint.py core twin keg` drew three ideas with Nano Banana on Replicate.
   `twin` was taken: the orange tanks can be told for a bomb from afar.
2. `paint.py band` gave it a band of glass all round, so that its light shows
   from every side. `paint.py sheet` drew it straight from the side and the end.
   The view from above has four handles in place of two and was not used.
3. `model.py` built it on Meshy from those three pictures, the three-quarter
   one first. It came out right the first time.
4. `pack.py` stretches it to the size of the old case (up to 12% between the
   axes) and thins it. At 4,500 triangles the picture on it tore; at 8,000 it
   does not.
5. `match.py` compares old and new in a Bomb match in the running game.

Cost: 30 Meshy credits, and 0.20 dollars on Replicate for five pictures.

## What it costs to draw

In a Bomb match with bots on Orbit at 1440x900, at twelve places 1.6 to 9 m from the
bomb: frozen moments, each drawn with the old case and with the new bomb in
turn. The box has no graphics card, so only the ratio says anything.

| a frame, mean | old case | new bomb |
|---------------|---------:|---------:|
| time          |   407 ms |   398 ms |
| draws         |      335 |      334 |
| triangles     |   97,300 | 105,700  |

The difference in time is noise.
