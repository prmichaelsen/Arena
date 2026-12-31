<!-- @scry.entry
id: design.arena-buggy-body~9952f2e5
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "topic:buggy", "buggy", "topic:meshy", "meshy", "topic:3d-model", "3d-model"]
summary: >
  How the body and the wheels of ArenaCraft's buggy were made on Meshy and
  how they fit the vehicle that is driven and shot at: same size, wheels,
  seats and gun mount as the plain shapes they replace. 84 credits. Also:
  buggy-body.js, buggy-body-1.glb, buggy-wheel-1.glb, studio.py, pack.py,
  thin.mjs, mudguards, roll cage, seats, lamps, light strips in the driver's
  colour, far version, level of detail, vehicle without wheels, wheel model.
rationale: >
  Says which numbers the model has to meet, so that it can be changed or
  rebuilt without touching how the buggy drives, and which order of pictures
  gave a usable vehicle on the first build.
applies: >
  changing how the buggy looks, rebuilding its body or wheels, making a
  vehicle on Meshy, moving the buggy's lights, seats or gun mount
seeded_questions:
  - "How was the buggy's body made?"
  - "Which sizes must the buggy's model keep?"
  - "How do I make a vehicle with separate wheels on Meshy?"
  - "buggy body wheels meshy model fit"
depends_on:
  - "design.arena-canyon-vehicles~9562b371"
@scry.entry.end -->

# The buggy's body and wheels

![before and after](before-after.jpg)

The rules of the buggy are in the
[vehicles' design](../../design.arena-canyon-vehicles~9562b371.md) and its gun
in [the launcher's page](../buggy-volley/README.md). This page is about the
look only. `public/buggy-body.js` draws it.

## What the model has to meet

Nothing about driving, hit boxes, the camera or the gun line was changed for
it. `test-buggy-body.js` checks these against the model's own points:

| what                    | where (metres, forward is -z)               |
|-------------------------|---------------------------------------------|
| outer size              | 2.57 wide, 4.4 long, as the box shots hit   |
| wheels' middles         | 1.02 to each side, 0.56 up, z -1.35 and 1.3 |
| wheels                  | 0.56 radius, 0.46 wide, clear of the body   |
| riders                  | room above both seat cushions               |
| plate for the launcher  | 2.06 up, z 1.22                             |

## The lights

The lamps, the strip on each side, the bar at the back and the ring round each
wheel are orange with nobody in the buggy and take the driver's colour when
somebody drives. They are a mesh of their own (`glow` in the body's file), laid
on the surface by `pack.py`. The rings are made in `buggy-body.js`.

## What it costs to draw

Measured in the Sandbox on 2026-12-31, for one buggy with its launcher:

| buggy                      | triangles | draw calls |
|----------------------------|----------:|-----------:|
| plain shapes, 6 m away     |    26,400 |         21 |
| this model, 6 m away       |    46,600 |         16 |
| plain shapes, 65 m away    |    13,800 |         16 |
| this model, 65 m away      |    15,600 |         13 |

On a box with no graphics card a frame took no longer than before. The wheels
change to few triangles from 22 m on and the body from 45 m.

The files are 1.6 MB together. Until they have loaded, and if they never do,
plain grey shapes of the same size stand in.

## How it was made

The scripts and Meshy's own files are in `originals/`.

1. `studio.py` draws the old buggy from all sides, with the game's own code.
2. `paint.py` has Meshy redraw it: `idea-a` and `idea-b` stayed too close to
   the old boxes, `idea-c` was told to redesign the bodywork and is the one.
3. `paint.py body` takes the wheels and the launcher off that picture, `sheet`
   draws the rest in four flat views, and `wheel` draws one wheel.
4. `model.py` builds the body (45,000 triangles) and the wheel (14,000).
5. `pack.py` scales them so that the hubs lie in the wheels' middles, leans the
   post 5 cm back so that the launcher turns in the middle of its plate, lays on
   the lights, and thins both.

Things to know next time:

- **A picture of the whole vehicle first, then the same one without its
  wheels.** Mudguards, arms and wheels then belong together, and Meshy built
  both parts right the first time.
- **The tyre needs its triangles.** At 2,600 the blocks of the tread crumpled
  and the gaps between the spokes closed. At 5,600 both are fine.

| for                    | credits |
|------------------------|--------:|
| six pictures           |      24 |
| the body and the wheel |      60 |
