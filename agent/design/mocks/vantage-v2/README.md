<!-- @scry.entry
id: design.arena-vantage-v2~65bdbc3c
kind: design
status: active
weight: 0.7
tags: ["topic:arena", "arena", "arenacraft", "topic:vantage-v2", "vantage-v2", "topic:level", "level", "topic:meshy", "meshy", "topic:half-steps", "half-steps", "topic:vantage-v3", "vantage-v3"]
summary: >
  How ArenaCraft's Vantage (Vantage V3 until 2027-01-01) is built: a layout of cover, pickups and sunken
  courts, with platforms and walkways joined into flowing violet structures
  made on Meshy, half steps in the floor (sunken lounges, wide rises, a stepped
  rim), pits people can run out of, thin rails on the outer sides of the centre
  tower, violet jump pads, an edge that tapers away under the platform, and
  curved alien towers, domes and ships outside the map. Where each shape is set,
  how a model is made and what it cost. It was made from the grey Vantage V2,
  and that from the first Vantage; both were taken out on 2027-01-01. Also: vantage3,
  level-vantage3.js, vantage-layout.js,
  vantage2-plan.js, swoop.js, look swoop, canopy, pier, bridge span, claws,
  conversation pit, 70s living room, space platform taper, vantage2, old Vantage,
  374 credits, block.py, pack.py, collision from a model, walk into the base's wall, vantage-keel.js, notes
  after the first playtest, pits too dark, floor like the bridges, lag,
  triangles, floating pillar, kerb, ribs, bake.py, baked picture, far
  version, first-view jerk, initTexture, purple, Covenant look,
  rail, shots go through, slopes, walk out of a pit, card,
  level thumbnail, picture in the Levels menu, alien.js, lift, jump pad
  column of light, scenery, background, loft, skyline, no rail on the inner side.
rationale: >
  Whoever moves a shape, a pickup or a court of Vantage has to know which of
  four files it is in, and that boxes and picture come from one plan.
applies: >
  changing Vantage, taking a new picture for its card, adding a half step or
  lounge to a floor, building large structures on Meshy, cutting collision boxes
  from a model, bringing back the first Vantage or Vantage V2
seeded_questions:
  - "How do I move a walkway or a lounge on Vantage?"
  - "Where did the first Vantage and Vantage V2 go, and how do I get them back?"
  - "vantage v3 meshy structures collision boxes"
  - "How is the tapered edge of the platform made?"
  - "Why did the level lag, and what was done about it?"
  - "What did the originator change on Vantage V2 after playing it?"
  - "Is Vantage V3 the same level as Vantage?"
  - "vantage v3 rails slopes violet"
  - "What stands in space round Vantage, and how do I change it?"
  - "On which sides do the ramps of Vantage have rails?"
  - "vantage v3 alien scenery purple jump pads"
@scry.entry.end -->

# Vantage

The level in the game called Vantage was Vantage V3 until 2027-01-01, and this
page calls it V3. Its id is still `vantage3`.

![The tower on V2 and on V3](v3-tower.jpg)

Three levels led to it:

- **The first Vantage**, in plain blocks, the first big level.
- **Vantage V2**, grey, asked for on 2026-12-31: the same layout with its
  platforms joined into flowing structures. [The whole map, the first Vantage left and V2
  right](overview.jpg); pairs of [a bridge](bridge.jpg), [a sunken
  lounge](lounge.jpg), [the centre tower](tower.jpg) and [the edge](edge.jpg).
- **Vantage V3**, asked for on the same day: "basically the entire map should
  be re-trimmed with purples. Make that Vantage V3 though."

On 2027-01-01 the originator said: "we can remove Vantage and Vantage V2 now
that Vantage V3 is canon." The same day V3 got the name Vantage. The first two
are gone from `main`; commit 90ecb91 still has
them. `vantage2` is still in the names of files that V3 uses. A
saved room, a choice or a vote that names one of the old two gets V3
(`public/gone-levels.js`).

## How it is built

`layout()` in `vantage-layout.js` is what is left of Vantage: pickups, spawns,
jump pads, cover, sunken courts and bot routes. `vantage3()` in
`level-vantage3.js` puts them together with the shapes of
`public/vantage2-plan.js`. What V2 brought:

- **One structure.** The deck, walkways and platforms are one floor with
  curves where they meet. Stairs are smooth ramps. Canopies, piers, bridge
  spans, the tower and the nests carry it.
- **Half steps** of 0.45 m: 18 sunken lounges and 8 rises, both hills in
  half steps, and two steps down before the edge. People walk over them
  without jumping. Lounge floors are a little warmer in colour.
- **The edge** has round corners. 68 claws come out over it and curl in
  under it, and the hull narrows to a point 150 m down. The top of a claw can
  be stood on.
- **Cover** stands where the layout has it. Two boxes stacked on each other are
  one tall piece.
- **Bots** have routes over every lounge, rise and hill.

## After the first playtest

Before and now: [the pits](notes-pits.jpg), [the tops of the bridges](notes-tops.jpg).
The pairs with Vantage further up are of the first version.

The originator played V2 on 2026-12-31 and had four notes. "Looks pretty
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
  deep a pier goes. `test-vantage3-build.js` checks that whatever
  stands somewhere has something under it.

## What stops people

Boxes stop people and shots, not the models. `vantage2-solid.js` has those of each
piece, written by `originals/solid.py`: cut from the model, and by hand for the
bases. Until 2027-01-02 the bases' walls were half as thick as they are drawn and
people could stand inside them. What spreads out over people's heads, where a jump
gets them, is in `solid.py` as well, and the undersides of the bridges are in
`vantage-keel.js`. `test-solid.js` compares all of it with the picture.

## What V3 changed

- **Paint.** `T` in `public/swoop.js`: dark aubergine to walk on, violet
  shells that shine blue where they turn away, black undersides. The violets
  lean to blue, and the lights along the edges are violet all over, so that
  magenta and cyan belong to the players only. [Both teams on it](v3-teams.jpg)
- **The top of the centre tower.** There are 10 m of floor where a ramp arrives (V2: 6), and
  6 m of deck in front of its foot (V2: 1.5). `deck` and `uppers` in
  `public/vantage2-plan.js`. The cover up there moved out to the new edge.
- **Thin rails** on the outer sides only, since 2027-01-01: the side of each
  ramp away from the tower, and the edges of the top from which one falls
  outwards. There are none between a ramp and the top beside it, and none on the
  two 4 m edges of the top that face the middle (`railing` in the plan). They
  stop people who walk, and a jump clears them. Shots, looks and rockets go through: a box
  marked `rail` is skipped by `rayWorld` in `public/shared.js`. Anything
  lower than 1 m would not stop anybody, as people walk up onto it.
- **Pits you can run out of.** The walls of the courts and pits are slopes of
  63 degrees (`slopes` in the plan), which people run up without a jump.
  [Before and now](v3-pits.jpg). Four walls stay upright, the ones behind the
  bases with only 5 m of floor above them: whoever ran up there would be out
  in space.
- **The wide circles of the match modes** stand behind the trenches, as the
  sloping sides leave too little flat floor in them.
- **The flags** of Capture the Flag stand in opposite corners since 2027-01-02, on
  the platforms 8 m up under the nests: magenta's at 106, -104, cyan's at -106, 104
  (the originator's word, who found the trench too near the middle).

- **Violet jump pads** (`lift` in `public/alien.js`): a dark plate with a violet rim
  under a short column of light, so that they are found on a violet floor.
- **What stands in space round it** (`public/alien.js`), since 2027-01-01, in place
  of the silver gates and spires of the other levels: a tower with a heavy head beyond each
  corner, a dome of three shells between two horns east and west, and a ship
  north and south. The originator asked for "something that looks a little more
  Covenant-like". [From the walkways](v3-sky.jpg)

Each of those structures is drawn in code, not on Meshy: smooth skins round a bent line,
whose seams, windows and lines of light are painted by one shader. All eight are
6,400 triangles. The rails that went, a plainer underside of the hull and
simpler pads make up for them. `test-alien.js` checks that they stay 18 m
away from the map.

`test-vantage3.js` runs into every rail and up every wall, and has bots go up
the ramps. `test-vantage3-build.js` checks the rest of the level.

Its card in the Levels menu is a picture out of the game, as
[all cards are](../level-cards/README.md). It does not
follow the level by itself: when it looks different, take a new picture
from (-46, 24, 40) towards (4, 12, -2), field of view 52, at 1560x576, cut out
1000x369 from (330, 60), make it 780x288 and give the file a new number, since browsers keep it for a day.

## Where to change what

| what                                          | where                      |
|-----------------------------------------------|----------------------------|
| walkways, platforms, ramps, lounges, claws    | `public/vantage2-plan.js`  |
| which Meshy piece stands where, and its size  | `PIECES` in the same file  |
| cover, courts, pickups, spawns, jump pads, routes | `vantage-layout.js`    |
| the boxes people and shots meet               | `level-vantage3.js`        |
| the boxes of a Meshy piece                    | `vantage2-solid.js`, written by `originals/solid.py` |
| the look: rims, floor, hull, lights, colours  | `public/swoop.js`          |
| the jump pads, and what stands in space round it | `public/alien.js`          |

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
