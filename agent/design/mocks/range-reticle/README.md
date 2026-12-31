<!-- @scry.entry
id: design.arena-range-beam-reticle~1d8c32bb
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:range-beam", "range-beam", "topic:reticle", "reticle", "topic:crosshair", "crosshair", "topic:replicate", "replicate"]
summary: >
  The Range Beam's sight in Arena: four arcs of an alien ring at the top,
  right, bottom and left, drawn on Replicate. The game uses "circuit";
  glyph, spine and eye are kept here. Model, prompts, cost, how a picture
  becomes the game's stencil, how to switch, and how it and the Energy
  Laser's rings are drawn behind the gun (behind.js). Also: reach sight, reach.js,
  reach-circuit.png, dashed circle replaced, nano-banana reticle, white
  crosshair, #cross, black outline, gun covers the sight, sightLayer.
rationale: >
  Keeps the looks that were not picked, so that one of them can be put in
  the game without paying for it again.
applies: >
  changing the Range Beam's sight, picking another reticle, drawing a new
  reticle on Replicate, changing the plain crosshair, changing how a sight is
  drawn over or behind the gun
seeded_questions:
  - "Which reticle does the Range Beam use and what were the others?"
  - "How do I put another reticle on the Range Beam?"
  - "How is a sight drawn behind the gun you hold?"
  - "range beam reticle candidates replicate prompt cost"
@scry.entry.end -->

# The Range Beam's sight

![The four candidates, at desktop size on dark and phone size on bright](candidates.png)

From left to right: glyph, circuit, spine, eye. The game uses **circuit**.
It is the only one that still reads as four solid arcs at phone size, where
the glyphs run together, and its etched grooves show from desktop size up.

| look    | where it is                   | what it is                       | cost   |
|---------|-------------------------------|----------------------------------|--------|
| circuit | `assets/reach-circuit.png`    | armour plate with etched grooves | $0.039 |
| glyph   | `reach-glyph.png`, here       | a band of alien writing          | $0.039 |
| spine   | `reach-spine.png`, here       | vertebrae with barbs             | $0.039 |
| eye     | `reach-eye.png`, here         | slit eyes under a blade          | $0.039 |

- **To switch:** copy the picture to `assets/` and change `PICTURE` in
  `public/reach.js`.
- **Model:** `google/nano-banana` on Replicate, one picture each. The prompts
  are in `originals/paint.py`. FLUX 1.1 Pro had drawn whole gun sights with
  full rings and cross lines for the same wish (`../range-crosshair`).
- **From picture to stencil:** the pictures came back with the arcs on the
  diagonals. `originals/cut.py` takes one arc, sets it at the four sides and
  stretches it to the edge, so the outer edge is as wide as the beam.
- **Colour** is given in the game: the gun's green in reach, white with a
  green glow when a player is in the beam, half see-through red when too far.

## Behind the gun

The sight is drawn behind whatever you hold, and in third person behind your
own figure (the originator, 2026-12-31: the reticle "should go behind the
gun"). `public/behind.js` does this for this sight and for the Energy Laser's
rings (`public/lockon.js`). Both used to be page elements, which are always on
top of the game's picture.

After the finished picture it draws your gun once more, only as distances,
and then the sight further off than anything of yours. So the sight does not
glow with the bloom, and its size and place on the screen are as before. The
gun covers it only where the gun itself can be seen: a gun that is stuck in a
wall does not cut a hole in it. The metres are still text on the page. In third
person they take two lines and stand a little to the right, so that they stay
clear of the gun.

## The plain crosshair

It was drawn as white lines 2 px wide between solid black edges of 1 px each
side. Over anything bright only the black showed. The white is now 3 px wide
and the edges are partly see-through.
