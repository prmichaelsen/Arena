<!-- @scry.entry
id: design.arena-hover-bike-body~72b79192
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "arenacraft", "topic:hover-bike", "hover-bike", "topic:vehicles", "vehicles", "topic:meshy", "meshy"]
summary: >
  The hover bike's body as a Meshy model in the style of its guns: how it
  was made from the old body's exact shape, which parts take the rider's
  colour, how far away the coarse version takes over, and what it cost.
  Also: bike-body.js, bike-body-1.glb, beetle, alien bike, violet chitin,
  teal slits, lift discs, engine nozzles, seat, handlebars, fins, 46
  credits, old-body.json, view.py, sheet.py, paint.py, large.py, model.py,
  pack.py, fit.mjs, draw a model without a browser.
rationale: >
  A new body has to keep the old one's size, or the seat, the guns' mounts
  and what shots hit no longer agree with the picture.
applies: >
  changing the hover bike's look, making a vehicle on Meshy, keeping a
  model's size when its look is replaced, looking at a .glb without a
  browser
seeded_questions:
  - "How was the hover bike's body made?"
  - "Why do only some parts of the hover bike take the rider's colour?"
  - "hover bike body meshy model size seat"
  - "How do I look at a .glb without Chrome?"
@scry.entry.end -->

# The hover bike's body

![the old body and the new one](before-after.jpg)

The bike was made of plain grey shapes until 2026-12-31. The originator:
"we changed the guns on the bike, but the bike itself still doesn't look
like it has a mesh." It is now one alien machine with its two gun pods:
overlapping violet plates, dark joints and teal slits.

Nothing about how it drives, where the rider sits, what shots hit or where
the guns stand was changed. `test-bike-body.js` holds the model to the old
body's size within 2 cm and checks the saddle and the fins.

## In the game

- `public/bike-body.js` puts the model on the bike. Until it has loaded, or
  if it does not load, the old plain shapes stand in its place.
- **The rider's colour** is on the rings under the two lift discs and in the
  two engines. The game makes these; they are not in the model. The teal
  slits always shine teal.
- **Two versions:** 7,000 triangles near, and 1,096 in plain colours from
  32 m on.

## Steps

1. `old-body.json` has the old body's triangles. `sheet.py` draws it from four
   sides in one picture, `old-sheet.png`.
2. `paint.py <look> <name>` has Meshy redraw the sheet in the style of the
   guns. Two looks at 4 credits each: `manta.jpg` and `beetle.jpg`. The beetle
   was taken, as its plates match the pods best.
3. `large.py beetle side` and `... top` redraw two of the views large. 4
   credits each.
4. `model.py` builds the model from side, front, rear and top: `raw.glb`,
   24,000 triangles, 30 credits. It came out right the first time.
5. `pack.py` turns it, stretches it to the old size (5% at most) and writes
   `assets/bike-body-1.glb`.

46 Meshy credits in all, of the 200 allowed. `view.py` draws a model without a
browser, which saves waiting for a Chrome slot.
