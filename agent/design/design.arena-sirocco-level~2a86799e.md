<!-- @scry.entry
id: design.arena-sirocco-level~2a86799e
kind: design
status: active
weight: 0.8
summary: >
  Sirocco, ArenaCraft's desert level: as large as Sunder, natural sloped
  ground, two sides that match exactly, one buggy and two hover bikes at
  each base, and gusts of sand that drop sight to 15 m for a few seconds.
  Has the layout, why the map is turned and not mirrored, what stands on
  each side, how the sides serve the team modes, and how gusts work. Also:
  Sandstorm, Mirror Match, dunes, wadi, the Cut, mesas, gullies, side A,
  side B, sides, magenta base, cyan base, vehicles always on, gust.js,
  storm.js, sirocco-ground.js, level-sirocco.js, test-sirocco.js.
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "sirocco", "desert", "topic:vehicles", "vehicles", "topic:fog", "fog", "topic:teams", "teams"]
rationale: >
  The ground is worked out from lists of shapes, and both halves come from
  one list. Without this a change to one side breaks the match between the
  two, or a gust shows bots what people cannot see.
applies: >
  changing the Sirocco level, giving another level gusts of sand, making a
  level with a side for each team, placing vehicles on a level
seeded_questions:
  - "How large is Sirocco, and what is where on it?"
  - "Why is Sirocco turned half round and not mirrored?"
  - "How do the gusts of sand work, and how often do they come?"
  - "Which level has a side for each team?"
  - "sirocco desert level layout vehicles"
extras:
  lifecycle: decided
@scry.entry.end -->

# Sirocco: a desert with two matched sides

The originator, on a voice call on 2026-12-31: "I want a level that's
basically the same size as Sunder, but with more natural terrain. [...] It's
kind of team-oriented, and there'll be one buggy on each side of the map and
two hover bikes on each side of the map." He left the look to us, to be taken
from the level brainstorm. It is that list's Sandstorm, laid out as its Mirror
Match. The name, the layout and the numbers below are ours.

![from above](sirocco/from-above.jpg)

## Size

74,631 m² of ground inside the cliffs, where Sunder has about 74,750. Of it
63,900 m² can be walked on. The rest is steep rock: the sides of the mesas and
gullies, and 20 rock towers. The cliffs all round stop everyone, so nobody
falls off this level.

## Two sides that match

Side A is the west half, with a magenta base; side B is the east half, with a
cyan one. Whatever is at (x, z) is at (-x, -z) too: the map is one half and the
same half turned half round. It is not mirrored, because every square of the
ground is split along one diagonal (`public/terrain.js`). Turned, the diagonal
stays where it is and both halves are the same to the centimetre. Mirrored, it
would cross the other way, and slopes would differ by up to a few decimetres.
Whoever leaves either base sees the same things on the same hand.

Seen from side A, with x east and z south:

- **The base** is a terrace 3 m up at the west cliffs: a landing pad, a bunker
  behind it whose roof can be jumped onto, walls, and a roof over each vehicle.
  The way straight ahead of each vehicle is clear.
- **The dunes** lie to the north: long ridges of sand, gentle on one side and
  steeper on the other. Everything there can be driven over.
- **The gullies** lie to the south: a plateau 7 m up, cut into three blocks.
  Vehicles drive between them. A ramp leads up each block and two bridges of
  rock join them.
- **The Cut**, in the middle, runs between two mesas 11 m up. A bridge of rock
  joins their tops. Each side has one mesa close by, with an easy ramp, and
  the other further off.
- **The wadi**, a dry river bed, runs from the north edge through the Cut to
  the south edge. It is the line between the two halves.

![the Cut](sirocco/middle-3440x1440.jpg)

## Vehicles

One buggy and two hover bikes stand at each base, two and four in all. They
are the Sandbox's own. They are there whatever the host's Vehicles setting
says (`vehiclesAlways`), because they are what the level is for; on Gulch the
setting still decides. A wrecked one is back in its place after 20 s, and one
left somewhere after 30 s. Those times are the same on every level (`cars.js`).

Bots drive a loop through the dunes, the far gullies and past both bases.

![side A's base](sirocco/baseA.jpg)

## Guns and health

| what | how many | where, for side A |
|---|---|---|
| Energy Laser | 1 | middle of the bridge over the Cut; back after 90 s |
| Sniper | 2 | on each mesa; back after 90 s |
| Assault rifle | 4 | base, and west of the Cut |
| Shotgun | 4 | base, and south of the gullies |
| Grenades | 4 | a gully block, and the mesa by the bridge |
| Gravity gun, Plasma gun | 2 each | the dunes |
| Range Beam, Seismic Pulse | 2 each | in the gullies, and up on a block |
| Health +100 | 5 | under the bridge, up on a gully block, and the far dunes |
| Health +50 | 16 | base, and spread out |

There are no power-ups here, because those lie only where the originator has asked
for them. A jetpack would also carry people onto the towers and the cliffs.
Four jump pads a side lead out of the base, up onto both mesas and up onto a
gully block.

## Sides, for the team modes

A level may have `sides: [{ name, base, spawns }]`, one for each team, magenta
first. In a team mode people start on their own side, unless an enemy stands
near all of its places. Bomb and Advance choose where people start by their own
rules, and those still go first. On their own, people start on both sides.
`spawn()` in `sim.js` does it.

## Gusts of sand

A level's `fog` may have `gust: { every, rise, hold, fall, far, sight }`
(`public/gust.js`). On Sirocco a gust comes every 90 s. The sand takes 6 s to
come up, is thick for 12 s and settles in 7 s.

- **People** see 15 m at its thickest, and no sky.
- **Bots** see 13 m then, and always a little less far than people do.
- **Everyone is in the same gust.** It runs on the server's clock alone, so
  nothing is sent for it.
- **The view from above**, before joining and on the big screen, only gets a
  haze, or it would show nothing.
- `public/storm.js` draws it, with grains, billows and a curtain before the
  sky, and makes the sound of the wind.

In the Sandbox a box named Sandstorm brings one when it is shot, for whoever
shoots it alone.

![a gust at the base](sirocco/storm.jpg)

## Changing it

- The shape of the ground is in `sirocco-ground.js`, as lists for side A;
  `both` adds side B. What stands on it is in `level-sirocco.js`, where `B`,
  `item`, `gun`, `hp`, `park` and `way` put everything down twice.
- `test-sirocco.js` checks the size, that both sides match, that every place
  can be reached and left on foot, that each of the six vehicles can be got
  into and driven off, the sides, the gusts, and eight minutes of bots.
- Boulders are strewn by fixed dice and keep off every way listed in `ways`.
