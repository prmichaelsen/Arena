<!-- @scry.entry
id: design.arena-vantage-v2~65bdbc3c
kind: design
status: active
weight: 0.7
tags: ["topic:arena", "arena", "arenacraft", "topic:vantage-v2", "vantage-v2", "topic:level", "level", "topic:meshy", "meshy", "topic:half-steps", "half-steps"]
summary: >
  Vantage V2, a second version of ArenaCraft's Vantage level: the same
  layout with its platforms and walkways joined into flowing pearl-white
  structures made on Meshy, half steps in the floor (sunken lounges, wide
  rises, a stepped rim) and an edge that tapers away under the platform.
  How it is built from Vantage, where each shape is set, how a model is
  made and what it cost. Also: vantage2, level-vantage2.js,
  vantage2-plan.js, swoop.js, look swoop, canopy, pier, bridge span, claws,
  conversation pit, 70s living room, space platform taper, swap for
  Vantage, 374 credits, block.py, pack.py, collision from a model.
rationale: >
  Vantage V2 may replace Vantage later. Whoever does that, or moves a shape,
  has to know that V2 takes its pickups, cover and routes from vantage() and
  that boxes and picture come from one plan.
applies: >
  changing Vantage V2, changing Vantage, replacing Vantage with V2, adding a
  half step or lounge to a floor, building large structures on Meshy,
  cutting collision boxes from a model
seeded_questions:
  - "How is Vantage V2 different from Vantage?"
  - "How do I move a walkway or a lounge on Vantage V2?"
  - "What happens to Vantage V2 when Vantage changes?"
  - "vantage v2 meshy structures collision boxes"
  - "How is the tapered edge of the platform made?"
@scry.entry.end -->

# Vantage V2

![The whole map: Vantage left, V2 right](overview.jpg)

Vantage on the left, V2 on the right. More pairs: [a bridge](bridge.jpg),
[a sunken lounge](lounge.jpg), [the centre tower](tower.jpg) and
[the edge](edge.jpg).

The originator asked for it on 2026-12-31 as a level of its own beside
Vantage, which stays as it is. Swapping it in for Vantage is his decision,
to be made after he has played it.

## What is the same

`vantage2()` in `level-vantage2.js` is given what `vantage()` returns and
takes the pickups, spawns, jump pads, cover, sunken courts and bot routes from
it. A change to any of those on Vantage appears on V2 by itself. If Vantage is
ever taken out of the menu, keep the function.

96.7% of the lines of sight between spawns and pickups are as on Vantage
(`test-vantage2.js` measures it).

## What is new

- **One structure.** The deck, walkways and platforms are one floor with
  curves where they meet. Stairs are smooth ramps. Canopies, piers, bridge
  spans, the tower and the nests carry it.
- **Half steps** of 0.45 m: 18 sunken lounges and 8 rises, both hills in
  half steps, and two steps down before the edge. People walk over them
  without jumping. Lounge floors are warm in colour, rises are paler.
- **The edge** has round corners. 68 claws come out over it and curl in
  under it, and the hull narrows to a point 150 m down. The top of a claw can
  be stood on.
- **Cover** stands where Vantage's does. Two boxes stacked on each other are
  one tall piece.
- **Bots** have routes over every lounge, rise and hill. On Vantage they
  have none onto the hills.

## Where to change what

| what                                          | where                      |
|-----------------------------------------------|----------------------------|
| walkways, platforms, ramps, lounges, claws    | `public/vantage2-plan.js`  |
| which Meshy piece stands where, and its size  | `PIECES` in the same file  |
| the boxes people and shots meet               | `level-vantage2.js`        |
| the boxes of a Meshy piece                    | `vantage2-solid.js`, written by `originals/solid.py` |
| the look: rims, floor, hull, lights, colours  | `public/swoop.js`          |

Boxes and picture are cut from the same plan, so what is drawn is what people
stand on. The deck is within 0.2 m, and at the foot of a nest's leg within
0.35 m.

## How the Meshy pieces are made

The scripts and raw files are in `originals/`.

1. `block.py` draws the plain shape of a piece, four views in one picture.
2. `meshy.py paint` has Meshy redraw that picture as a finished design. All
   pieces after the first were given the pier as the style to follow.
3. `meshy.py build` builds the model from the four views.
4. `pack.py` turns and stretches the model to its exact size, makes a coarse
   version for far away, and finds the light: a thin line wherever white shell
   meets dark graphite, found in space so that it runs on across the seams of
   the texture. It also cuts the boxes for the legs out of the model.
5. `slim.py` leaves the pictures nobody reads out of the raw files.

Eleven pictures at 4 credits and eleven models at 30: 374 Meshy credits.
Nothing had to be built twice.

## What it costs to draw

Mean of 18 views at 1440x900, on a box with no graphics card, so only the
ratio of the times says anything.

| a frame   | Vantage | V2      |
|-----------|--------:|--------:|
| draws     |     222 |     243 |
| triangles | 200,000 | 391,000 |
| time      | 1468 ms | 1325 ms |

The models are 6.5 MB, loaded when the level is first chosen. Until then, or
if they do not load, plain blocks stand in their place.
