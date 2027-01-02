<!-- @scry.entry
id: design.arena-gun-remakes~d4062da3
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "arenacraft", "topic:guns", "guns",
       "topic:meshy", "meshy", "topic:models", "gun-models"]
summary: >
  How the seven older guns (gravity, rail, rocket, shotgun, grenade,
  rifle, sniper) were remade on Meshy with the same design and more
  detail: renders of the old model, sharpened by Meshy's picture step,
  built into a model, then fitted to the old one's place, size and
  brightness, with a coarser mesh for guns seen from 7 m or more. Also:
  gun-gravity-2.glb, meshy.py, pack.py, far.mjs, match.py, LOD, level of
  detail, frame time, before and after pictures, retexture, remodel, glow,
  bloom, vivid, lift, strips do not glow, purple gravity gun, strips that
  float beside a gun in third person (worn-strips.js).
rationale: >
  The next model that needs more detail can follow the same steps, and a
  change to a gun has to know that its strips and grip were kept.
applies: >
  remaking a model of the game with more detail, changing how a gun
  looks, adding a coarser mesh for far away, comparing two models in the
  running game
seeded_questions:
  - "How were the older guns remade?"
  - "How do I give a gun a new model without moving its muzzle?"
  - "Why does a gun file hold two meshes?"
  - "gun remakes meshy pipeline"
  - "Why does a gun's strip not glow?"
  - "Why did a gun's strips float beside it in third person?"
@scry.entry.end -->

# The seven older guns, remade

Gravity gun, railgun, rocket launcher, shotgun, grenade launcher, assault
rifle and sniper came from an early batch: 4,000 to 5,000 triangles and a
soft picture. Each now has 14,000 triangles and a sharper picture, with
the same design. Hand, muzzle, size and light strips are where they were.

Since 2027-01-02 the strips of the sniper, the assault rifle and the
gravity gun have places of their own wherever the whole gun is seen: in a
soldier's hands, in third person and on the map (`public/worn-strips.js`).
The middle of these models is not at z = 0, so strips mirrored there stood
up to 5 cm off the sniper's right side. First person keeps the old places.
`test-worn-strips.js` measures the strips of every gun against its model;
run it after giving a gun a new model.

Pictures: [in your hands](mocks/gun-remakes/in-hand.jpg),
[whole guns](mocks/gun-remakes/whole.jpg),
[on the map](mocks/gun-remakes/on-the-map.jpg); old on the left, new on
the right.

## Steps

The scripts are in `mocks/gun-remakes/originals/`. What Meshy was given and
gave back is in `mocks/<gun>-gun/originals/`.

1. `views.py` draws the old gun from the left, right, top and front.
2. `meshy.py paint <gun>` has Meshy redraw the left and right views in one
   picture with crisper detail and the same outline. 4 credits.
3. `meshy.py build <gun>` builds the model from that picture and the old
   top and front views. 30 credits.
4. `pack.py <gun>` scales the model to the old one's size, brings the
   picture to the old brightness and tint, and writes
   `assets/gun-<gun>-2.glb` (`-3` for the gravity gun). It also prints how
   far the surface is from each light strip.
5. `far.mjs <file>` adds a second mesh of 3,500 triangles over the same
   points. `holder()` in `public/guns.js` draws it from `FAR` metres (7).
6. `match.py` compares old and new inside the running game.

## What it costs to draw

| gun              | triangles before | after  | seen from 7 m | file before | after  |
|------------------|------------------|--------|---------------|-------------|--------|
| gravity gun      | 3,958            | 14,000 | 3,500         | 330 KB      | 610 KB |
| railgun          | 3,990            | 14,000 | 3,500         | 306 KB      | 614 KB |
| rocket launcher  | 4,012            | 14,000 | 3,500         | 285 KB      | 534 KB |
| shotgun          | 4,058            | 14,000 | 3,500         | 333 KB      | 588 KB |
| grenade launcher | 4,001            | 14,000 | 3,500         | 276 KB      | 559 KB |
| assault rifle    | 4,007            | 14,000 | 3,500         | 304 KB      | 581 KB |
| sniper rifle     | 5,000            | 14,000 | 3,500         | 242 KB      | 458 KB |

Measured on Sunder with nine bots, 24 frozen moments, each drawn with the
old and the new guns in turn at 1440x900. The box has no graphics card, so
the times are software drawing and only their ratio says anything.

| a frame, mean  | old guns | new guns |
|----------------|----------|----------|
| time           | 483 ms   | 476 ms   |
| draws          | 539      | 539      |
| triangles      | 210,000  | 215,000  |

The difference in time is within the noise. Without the coarser mesh the
new guns drew 30 to 62% more triangles in the eleven moments measured.

## Differences from the old look

- The grips of the shotgun, the grenade launcher and the rocket launcher
  are dark, where they had the colour of the body.
- The gravity gun's brass ring and orange cables are purple, and its back
  cap is a violet lens (the originator, 2026-12-31: "more purpley, not have
  that weird, like, tan bit"). Its file is `gun-gravity-3.glb`.

## Glow

The bloom goes by how bright a colour is to the eye, so the orange, violet
and red strips had no glow, while yellow, green, cyan and white had. `lift`
on a gun in `public/guns.js` takes the strongest part of its colour past 1
(`vivid()`). The strip looks the same, and the high-pass of the bloom in
`public/game.js` lets it through. The ring a gun lies on uses the same
colour. [Five of the guns on dev](mocks/gun-remakes/glow.jpg),
[the gravity gun from every side](mocks/gun-remakes/gravity-purple.jpg).
Rocket launcher 1.6, gravity gun 1.5, sniper 1.48.

The old files stay in `assets/`: the scripts compare against them, and a
page opened before the change still asks for them.
