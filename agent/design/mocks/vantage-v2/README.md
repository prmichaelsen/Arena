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
  Vantage, 374 credits, block.py, pack.py, collision from a model, notes
  after the first playtest, pits too dark, floor like the bridges, lag,
  triangles, floating pillar, kerb, ribs, bake.py, baked picture, far
  version, first-view jerk, initTexture.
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
  - "Why did Vantage V2 lag, and what was done about it?"
  - "What did the originator change on Vantage V2 after playing it?"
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
  without jumping. Lounge floors are a little warmer in colour.
- **The edge** has round corners. 68 claws come out over it and curl in
  under it, and the hull narrows to a point 150 m down. The top of a claw can
  be stood on.
- **Cover** stands where Vantage's does. Two boxes stacked on each other are
  one tall piece.
- **Bots** have routes over every lounge, rise and hill. On Vantage they
  have none onto the hills.

## After the first playtest

Before and now: [the pits](notes-pits.jpg), [the tops of the bridges](notes-tops.jpg).
The pictures further up are of the first version.

The originator played it on 2026-12-31 and had four notes. "Looks pretty
slick", but:

- **"The pits are too dark to see in."** Their floors and walls were nearly
  black. The walls are now pale panels, and every edge has a line of light in
  the colour of the place. No lights were added, so it costs nothing to draw.
- **"The texture of the floor should match the texture of the bridges."** The
  floor changed: it now has the material of the bridge tops, so a ramp runs into
  it without a seam. The bridges stayed, as he liked them, and a paler floor also
  helps in the pits.
- **"Too many polygons ... lose some on the underside, get some on the top
  side."** See the table under "What it costs to draw". The tops gained a raised
  kerb with a line of light in it, a groove, a raised plate to walk on and joints
  across. None of it is higher than 8 cm, and nothing of it stops anybody.
- **"A floating pillar."** The pier at (95, -50) and its twin at (-95, 50) stand
  in sunken courts and ended 3 m above the floor. `foot` in `PIECES` now says how
  deep a pier goes. On Vantage itself eight posts of the corner nests stood beside
  their platform; they were moved onto it. `test-vantage2.js` checks on both
  levels that whatever stands somewhere has something under it.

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
4. `pack.py` turns and stretches the model to its exact size, makes the near and
   the far version, and finds the light: a thin line wherever white shell
   meets dark graphite, found in space so that it runs on across the seams of
   the texture. It also cuts the boxes for the legs out of the model.
5. `bake.py` paints a picture of their own for the versions with few triangles.
   Meshy's picture is in many small patches, and their seams kept a block of cover
   at 2,500 triangles. Without the seams it needs 420.
6. `slim.py` leaves the pictures nobody reads out of the raw files.

Eleven pictures at 4 credits and eleven models at 30: 374 Meshy credits.
Nothing had to be built twice.

## What it costs to draw

| triangles in the whole level, all of it near | first version | now     |
|----------------------------------------------|--------------:|--------:|
| tops of bridges and platforms                |        30,000 |  57,000 |
| what is under them                           |       472,000 | 140,000 |
| 212 blocks of cover and 68 claws             |       547,000 | 150,000 |
| floor, pits, hull                            |        52,000 |  59,000 |
| all                                          |     1,101,000 | 406,000 |

From the eyes of someone at 24 places at 1440x900, a frame has 221,000 triangles
where it had 352,000, and at worst 427,000 instead of 621,000, in 245 draws
instead of 216. Drawn on a box without a graphics card it took 291 ms against 319.

The pickups are left as they are. The guns that lie about have about 3,500
triangles each, however far away, on every level.

The models are 4.2 MB, loaded when the level is first chosen. Their pictures are
then sent to the graphics card one after the other. Before, each went when its
piece first came into view, which can be felt as a jerk. Until they are loaded,
or if they do not load, plain blocks stand in their place.

The files are called `v2-<piece>-b.glb`. Browsers keep a model for a day, so a
changed one needs a new name.
