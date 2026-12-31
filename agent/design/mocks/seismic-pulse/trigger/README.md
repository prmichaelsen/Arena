<!-- @scry.entry
id: design.arena-seismic-pulse-trigger~e1dd9943
kind: design
status: active
weight: 0.5
tags: ["topic:arena", "arena", "arenacraft", "topic:seismic-pulse", "seismic-pulse", "topic:meshy", "meshy", "topic:guns", "guns"]
summary: >
  The Seismic Pulse's hand-held trigger as a Meshy model in the style of the
  Drum worn on the back: how it is made, what Meshy made and what the
  scripts add, where it is lit, and what it cost. Also: pulse-gun.js,
  TRIGGER, pulse-trigger-2.glb, hose, cable, ribbed hose along a curve,
  guard bar, trigger blade, button rings, light map tile, first-person view,
  multi-image-to-3d, 34 credits, block.py, make.py, mend.py, shapes.mjs,
  pack.py.
rationale: >
  A change to the trigger has to keep its place, its size and the hose that
  runs back to the machine, and the next small model can be made the same way.
applies: >
  changing the Seismic Pulse's trigger, making a hand-held model on Meshy,
  laying a ribbed hose along a curve, adding a light map to a Meshy model
seeded_questions:
  - "How was the Seismic Pulse's trigger made?"
  - "Which file holds the Seismic Pulse's first-person model?"
  - "seismic pulse trigger meshy hose"
@scry.entry.end -->

# The Seismic Pulse's trigger

In your own hands the Seismic Pulse is a grip with a button on top and a
hose that runs back to the machine you wear. It was made of plain cylinders
and boxes. It is now a Meshy model in the machine's style, at the same place
and size. The machine, the Drum, is unchanged.

Pictures: [before and after](before-after.jpg).

## Steps

1. `block.py` draws the old trigger flat from the left, the right, the back
   and above, with a short straight piece of hose: `block.png`.
2. `make.py paint` has Meshy's picture step redraw that sheet with the Drum's
   picture as the style: `paint.jpg`. 4 credits.
3. `mend.py` repairs the right side, where a second hose had appeared:
   `views.jpg`.
4. `make.py build views` builds the model from the four views: `views-raw.glb`,
   14,000 triangles. 30 credits.
5. `node shapes.mjs`, then `python3 pack.py`, write
   `assets/pulse-trigger-2.glb`.
6. `gun-remakes/originals/far.mjs` adds the 3,500 triangles drawn from 7 m.

34 Meshy credits in all, and no Replicate.

## What the scripts add to Meshy's model

- **Size.** Meshy made it a fifth too thin, so it is widened by 1.22.
- **Guard bar and trigger blade.** Meshy left both out. They are cut along
  their outlines in Meshy's picture, given a bevel and coloured from it.
- **Hose.** Meshy's straight piece is rolled out into a tile of five ribs and
  laid along the old cable's curve, 127 ribs over one metre. The first 45 cm
  have true ribs. Beyond that they are only in the picture.
- **Light.** Meshy gave the button and the side bars back dark red. They have
  a tile of their own in the light map, away from the metal, as the smaller
  sizes of a picture blend what lies side by side.

`public/pulse-gun.js` draws the bars and two rings on the button again in the
gun's colour. They go dark when you fire and fill up again.

`test-pulse-gun.js` holds the trigger to its place and size, and the hose to
its end at the machine. Give the model a new file name and a new `as` when it
changes, as browsers keep the old file for a day.
