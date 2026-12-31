<!-- @scry.entry
id: design.arena-buggy-volley-gun~7d2e53b9
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "topic:buggy", "buggy", "topic:railgun", "railgun", "topic:meshy", "meshy"]
summary: >
  How the model of ArenaCraft's buggy gun was made: six railgun barrels in
  one block, three across and two down, that fire together. Drawn as a plain
  block, redrawn and built on Meshy, then stretched so that its barrels stand
  where the beams leave. 72 credits. Also: BUGGY RAIL, buggyrail, volley, 2x3
  grid, buggy-gun.js, buggy-volley-1.glb, pack.py, block.py, launcher, six
  beams, missing barrel, three-quarter view first, light lines show reload.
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

# The buggy's gun: six railguns in one block

![the launcher on the buggy](launcher.jpg)

![a volley, seen from beside the buggy](volley.jpg)

What it does in the game is in the
[vehicles' design](../../design.arena-canyon-vehicles~9562b371.md). The numbers
are `GUNS.buggyrail` in `public/vehicles.js`, and the drawing is in
`public/buggy-gun.js`.

**Three across and two down,** because the buggy is wide and low. The driver
looks forward from just above the gun, and with three rows it would cover the
crosshair.

## How the model was made

The scripts and raw files are in `originals/`.

1. `block.py` draws the plain shape in four exact views.
2. `paint.py` has Meshy redraw it in the style of the railgun people carry
   (`sheet`), and then from the front left and above (`quarter`). That picture
   had a third row of tubes, which `quarter-2` takes out.
3. `model.py` builds it, 16,000 triangles.
4. `pack.py` stretches it so that the barrels are 0.25 m apart across and
   0.3 m up and down, as in `grid`, and thins it to 7,000 triangles.

What went wrong:

- **Given the exact views only, Meshy built one column of barrels.** With the
  three-quarter picture first, it built all three.
- **The upper middle barrel was missing** between the first clamp and the
  housing. `pack.py` puts a copy of the one beside it there.
- **The thin light lines were lost in the texture.** The page draws them. They go
  out with a volley and come back while the gun reloads.

`test-buggy-gun.js` checks that each barrel is where its beam leaves.

| for                        | credits |
|----------------------------|--------:|
| three pictures             |      12 |
| two models, the first unused |    60 |
