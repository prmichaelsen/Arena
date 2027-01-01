<!-- @scry.entry
id: design.arena-buggy-volley-gun~7d2e53b9
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "topic:buggy", "buggy", "topic:railgun", "railgun", "topic:meshy", "meshy"]
summary: >
  How the model of ArenaCraft's buggy gun was made: six railgun barrels in
  one open frame, three across and two down, 0.75 m and 0.45 m apart, that
  fire together. Drawn as a plain block, redrawn and built on Meshy, then
  stretched so that its barrels stand where the beams leave. 38 credits, and
  72 for the narrower one before it. Also: BUGGY RAIL, buggyrail, volley, 2x3
  grid, wide launcher, barrels further apart, buggy-gun.js,
  buggy-volley-2.glb, pack.py, block.py, launcher, six beams,
  three-quarter view first, light lines show reload.
rationale: >
  Says which picture made Meshy build the grid, and what the packing step
  repairs, so that the gun can be rebuilt without paying for the same mistake.
applies: >
  changing how the buggy's gun looks, moving its barrels, building a model on
  Meshy whose parts must stand in an exact grid
seeded_questions:
  - "How was the buggy's six-barrelled gun made?"
  - "Why did Meshy build one column of barrels instead of three?"
  - "buggy volley launcher model grid"
depends_on:
  - "design.arena-canyon-vehicles~9562b371"
@scry.entry.end -->

# The buggy's gun: six railguns in one frame

![the launcher on the buggy](launcher.jpg)

![a volley, seen from beside the buggy](volley.jpg)

What it does in the game is in the
[vehicles' design](../../design.arena-canyon-vehicles~9562b371.md). The numbers
are `GUNS.buggyrail` in `public/vehicles.js`, and the drawing is in
`public/buggy-gun.js`.

**Three across and two down,** because the buggy is wide and low. The driver
looks forward from just above the gun, and with three rows it would cover the
crosshair.

**0.75 m apart across and 0.45 m up and down** since 2027-01-01, where it was
0.25 m and 0.3 m. The barrels are as thick as before; the frame and the housing
are wider. The whole is 1.84 m wide, 0.72 m high and 2.1 m long, on a buggy
2.57 m wide.

## How the model was made

The scripts and raw files are in `originals/`.

1. `block.py` draws the plain shape in four exact views.
2. `paint.py` has Meshy redraw it in the style of the narrower launcher
   (`narrow.jpg`), first in the four views (`sheet`), then from the front left
   and above (`quarter`).
3. `model.py` builds it, 20,000 triangles.
4. `pack.py` stretches it so that the barrels stand as in `grid`, and thins it
   to 7,000 triangles.

Things to know next time:

- **Put the three-quarter picture first.** Given the exact views only, Meshy
  built the narrow launcher with one column of barrels.
- **Show Meshy the last model's picture for the style.** Both pictures and the
  model then came out right the first time, with all six barrels.
- **The page draws the thin light lines,** as they are lost in the texture. They
  go out with a volley and come back while the gun reloads.

`test-buggy-gun.js` checks that each barrel is where its beam leaves.

| for                                 | credits |
|-------------------------------------|--------:|
| two pictures                        |       8 |
| the model                           |      30 |
| the narrow one: pictures, two models |     72 |
