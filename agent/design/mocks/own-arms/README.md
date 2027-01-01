<!-- @scry.entry
id: design.arena-own-arms~ff1684a6
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:first-person", "first-person", "topic:teams", "teams", "topic:meshy", "meshy", "topic:3d-model", "3d-model"]
summary: >
  Your own hands and forearms in first person in ArenaCraft: armoured plates
  in your team's colour, folded to a grip of its own on each of the twelve
  guns. One open hand from Meshy, bent at its joints by a solver that lays
  palm and fingers on the gun. 42 credits. Says how to add a grip for a new
  gun. Also: own-arms.js, grips.js, own-arm-1.glb, hold.json, solve.py,
  rig.py, view model, viewmodel hands, which team am I on, team colour arms,
  gauntlet, dash-fist-3.glb, grip pose, fore-grip, trigger finger, left hand
  mirrored, neutral arms in deathmatch.
rationale: >
  A new gun without a grip has no hands on it and fails test-own-arms.js, and
  the numbers in grips.js cannot be written by hand.
applies: >
  adding a gun, changing a gun's model or the place of its grip, changing the
  arms' colour or model, changing where the gun is held in your own view
seeded_questions:
  - "How do I give a new gun its hands in first person?"
  - "How does a player see which team they are on from their own arms?"
  - "Why are the arms white in a deathmatch?"
  - "first person arms grip pose solver arena"
@scry.entry.end -->

# Your own hands

![every gun in team Cyan](every-gun-cyan.jpg)

In first person you see your hands and forearms on the gun you hold. Their
plates have your team's colour, so that you can tell which side you are on
without looking for it. The joints and the inside of the glove are black.

| match                   | colour of the plates                              |
|-------------------------|---------------------------------------------------|
| team modes              | `TEAMS[team].colour`: magenta or cyan             |
| everyone for themselves | a neutral light grey, as no side is meant by it   |
| Outbreak, infected      | no such arms: the claws come with an arm          |

Nothing about the guns changed: size, place on the screen, sights, where shots
land and how others see you. The one exception is the Dash Beam in your own
view. Its model had a black gauntlet of its own; it now has a bar behind the
head, and the same hand as on every other gun holds it.

## How it works

- `assets/own-arm-1.glb` is one right arm with an open hand, 8,028 triangles.
  Each point knows which finger it is on and how much of each joint's turn it
  follows (`_RIG`).
- `public/grips.js` has, for each gun, where each hand is, how the wrist bends
  and how far each finger closes. `solve.py` writes it.
- `public/own-arms.js` folds the arm with those numbers, once for each gun, and
  hangs both arms on the gun as one mesh. A left hand is a right hand for the
  gun seen in a mirror.

The Seismic Pulse and the Dash Beam are held in one hand.

## A new gun, or a changed one

1. Add its model, length and grip to `G` in `originals/guns.py`, as `MODELS` in
   `public/guns.js` has them.
2. Say where to begin in `originals/hold.json`. Everything is in metres with
   the gun's grip at 0,0,0, x right, y up, z back to you. For the right hand:
   the two ends of the pistol grip, half its width and depth, the trigger. For
   the left, in the mirrored gun: the middle of the underside of the fore-grip.
3. `uv run --with numpy --with scipy --with pillow python solve.py <gun>`. It
   prints how deep a finger or the palm is in the gun; up to 2 mm cannot be
   seen.
4. Raise `VERSION` in `own-arms.js`, as open pages keep the arms they folded.
5. Look at it: `see.py <out.jpg> <gun>` draws it from four sides in three
   seconds without a browser, `shoot.py <folder> -g <gun>` in the game. Then
   `node test-own-arms.js`.

When the solver ends in a bad place, move the start: `yaw` turns the hand round
the grip, `roll` tips the left palm, `palm` says how far to the side and to the
back it lies, `cut` leaves out a part of the gun.

## What it costs to draw

One more draw call and 16,056 more triangles (half of that for the two guns
held in one hand). `shoot.py --time 24 -l sunder` drew the same moment with and
without the arms, in turn, at 24 places on Sunder with ten fighters. The box
has no graphics card, so these times are only good for comparing:

| a frame            | without the arms | with them |
|--------------------|------------------|-----------|
| median of 24       | 528 ms           | 531 ms    |
| mean of 24         | 519 ms           | 525 ms    |
| triangles, median  | 312,000          | 328,000   |

Moment by moment the arms cost 1.0% at the median. In 15 of the 24 they were
slower and in 9 faster, so this is about as large as the spread of the
measurement. A real graphics card was not measured.

## How it was made

1. `paint.py`: the back of the hand, drawn from the Dash Beam's gauntlet, then
   the palm and the thumb's side from that picture. 12 credits.
2. `model.py`: the model from those three. 30 credits. It needed no repair.
3. `rig.py` has the joints, read off flat pictures of the model. `pack.py`
   makes it lighter and the forearm 1.9 times as long, and puts a dark sleeve
   behind it for screens that show more below.
4. `head.py` takes the old gauntlet off the Dash Beam.
5. `solve.py` closes the hands.
