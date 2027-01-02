<!-- @scry.entry
id: design.arena-sunder-crane~ed8a9a8a
kind: design
status: active
weight: 0.6
summary: >
  The tower crane on Sunder and in the Sandbox: seven kinds of parts made on
  Meshy and put together in the game (nine mast sections, ten arm sections, turntable with
  peak, cab, counterweight, hook, container), what stops people and shots, how it is
  drawn near and far, what it cost, and how people climb it: a hollow mast with a ladder,
  into a cab with two open windows. Also: ladder, climb, hollow mast, open cab, perch,
  bots stay off, ladder.js, braces.js, cut-model.js, test-crane-climb.js, crane.glb, crane-plan.js, crane.js,
  test-crane.js, craneBoxes, PARTS, kit of parts, Meshy text-to-image, lattice mast, jib,
  far version in plain colours, 272 credits.
tags: ["topic:arena", "arena", "topic:crane", "crane", "topic:meshy", "meshy", "sunder"]
rationale: >
  The crane is drawn from one file and stopped by another; without this someone
  moves the picture and not the boxes, or builds the parts again at full cost.
applies: >
  moving, changing or adding a crane, changing its ladder or its cab, judging the cab as a
  perch, making another large model out of
  parts, asking what the crane cost
seeded_questions:
  - "How is Sunder's crane made and drawn?"
  - "How do I put a crane on another level?"
  - "What stops shots at the crane?"
  - "How do people climb Sunder's crane?"
  - "Do bots climb the crane?"
  - "arena crane.glb pack.py Meshy parts"
depends_on:
  - "design.arena-sunder-level~530a54d9"
extras:
  lifecycle: decided
@scry.entry.end -->

# The crane

The originator, 2026-12-31: "maybe we should put the crane through Meshy,
because the crane looks pretty lame right now", then "do it".

![the head of the crane, before and after](sunder/works/crane-head.jpg)

## Parts, not one model

The crane was built both ways from Meshy pictures. As one model its shape is good,
but one picture of 2048 pixels has to cover 45 m of steel, and its feet and arms
are not where the level's boxes are. As parts, every section of 3 to 5 m has its
own picture of 1024 pixels, and each part is scaled to the box it stands for. The
game uses the parts:

| part   | how many | what it is                                          |
|--------|----------|-----------------------------------------------------|
| mast   | 9        | a section of the mast, with a ladder inside         |
| jib    | 10       | a section of an arm, seven to the east, three west  |
| top    | 1        | gear ring, turntable and the peak with its pulleys  |
| cab    | 1        | the operator's cab                                  |
| weight | 1        | three concrete slabs in a cradle, and a winch       |
| hook   | 1        | the pulley block with its hook                      |
| load   | 1        | the orange container                                |

`public/crane-plan.js` holds where each part goes and the boxes that stop people
and shots, so change them together there. The cables, the trolley and the red lamp
are drawn by code. Solid are the mast, the arms, the turntable, the cab, the
counterweight, the hook and the container. The peak and the cables are only drawn.
The mast and the cab are hollow (next section).

To put one on another level: add `craneBoxes([x, y, z], colour)` to its boxes and
`cranes: [[x, y, z]]`, `ladders: [craneLadder([x, y, z])]` and
`braces: [craneBraces([x, y, z])]` to what it returns. The place is the middle of the mast's
foot, and the jib points east.

## Climbing it

The originator, 2 January 2027, on the ladder that was only drawn: "Yes, have it built on
dev" (question 1834).

- **The way in** is at the foot, which has bars on the south side only. Walk at the
  ladder and keep going: 27 m up in 4.5 s, and over the edge into the cab. The opposite
  key climbs down in 3 s, no key hangs still, jump lets go. `public/ladder.js` has the
  rules, for any level's `ladders`; the crane's is the only one there is.
- **The cab** is open to the mast. Its upper front window (east, along the jib) and its
  upper south window have no glass. Everything else of it stops shots. The
  sills are 0.9 m over the floor, so the top of a crouched head still shows.
- **Shots** pass between the mast's bars and stop at them (`public/braces.js`), so a
  climber can be hit all the way. A hit that throws people harder than 4 m/s knocks
  them off for half a second.
- **Bots** stay off the ladder. They shoot at whoever is on it or in the cab.
- **The model's file is the same.** `HOLES` in `crane-plan.js` says what the page cuts
  out of the lowest and the highest mast section and the cab (`public/cut-model.js`).
  The inside of the cab is the back of Meshy's own shell.

How good a perch it is, worked out over the 492 places bots walk to: the cab sees 50% of them
from its two windows together, the Spire's crown 55%, the Gatehouse's nest 45% and the deck with
the Overdrive 62%. Somebody on the ladder is seen from 25 to 50% of them.

## Drawing

`assets/crane.glb` (3.2 MB, loaded only on a level with a crane) holds each part
twice: near, with its picture, and far, with about a seventh of the triangles in
plain colours. A part is drawn far when it covers little of the screen, which is
beyond about 50 m for a mast section, and not at all out of view. All near it
would be 137,000 triangles, all far 21,000; standing anywhere, part of it is each.
Until the file is there, and if it does not come, plain yellow blocks stand in.

## Making it again

In `agent/design/mocks/crane/originals/`:

1. `paint.py` makes the pictures with Meshy's text-to-image, 4 credits each.
2. `model.py` builds the models from them, 30 credits each.
3. `pack.py` with `fit.mjs` makes `assets/crane.glb`.

It cost 272 credits: eight pictures and eight models, the whole crane included.
The raw models (12 MB each) are not in the repo. Their task numbers are in the
`-raw.json` files.
