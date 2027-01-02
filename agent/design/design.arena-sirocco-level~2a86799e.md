<!-- @scry.entry
id: design.arena-sirocco-level~2a86799e
kind: design
status: active
weight: 0.8
summary: >
  Sirocco, ArenaCraft's desert level: as large as Sunder, natural sloped
  ground, two sides that match exactly, one buggy and two hover bikes at
  each base, a large human bunker set into the rock behind each, and clear
  air at all times. Has the layout, the bunker's floors and ways in and out,
  why the map is turned and not mirrored, what stands on each side and how
  the sides serve the team modes. Boulders are cover and stay where they are
  when bots stick at one: the bots get changed. Also: bunker, trench, corridors, firing
  slits, gun deck, hatch, crow's nest, sniper, radar dish, crags, rock path,
  baked light, half hexagon front, wings, angled walls, prisms,
  sirocco-bunker.js, public/bunker.js, test-sirocco-bunker.js, sirocco-tunnel.js, bridge and tunnel into each base from the
  gullies, on foot only, land.drawn, Mirror Match, dunes, wadi, the Cut, mesas, gullies,
  side A, side B, sides, magenta base, cyan base, vehicles always on, no
  weather, sirocco-ground.js, level-sirocco.js, test-sirocco.js,
  boulders, boulders as cover, stuck bots, detour.js, shut.
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "sirocco", "desert", "topic:vehicles", "vehicles", "topic:fog", "fog", "topic:teams", "teams", "topic:bunker", "bunker"]
rationale: >
  The ground is worked out from lists of shapes, and both halves come from
  one list. Without this a change to one side breaks the match between the
  two, or somebody adds weather that the originator does not want.
applies: >
  changing the Sirocco level, making a level with a side for each team,
  placing vehicles on a level, adding weather to a level, changing the
  bunkers at Sirocco's bases, building a room inside sloped ground,
  moving or removing a boulder or other cover on Sirocco, bots that stick
  on Sirocco, building a
  tunnel through sloped ground
seeded_questions:
  - "How large is Sirocco, and what is where on it?"
  - "Why is Sirocco turned half round and not mirrored?"
  - "Does Sirocco have any weather?"
  - "Which level has a side for each team?"
  - "sirocco desert level layout vehicles"
  - "What is in the bunkers at Sirocco's bases, and how do you get in and out?"
  - "How is a room built inside rock when the ground is a sheet of heights?"
  - "sirocco bunker base trench crow's nest"
  - "Why does nobody start inside Sirocco's bunkers?"
  - "Why did bots stick at a boulder on Sirocco?"
  - "May a boulder on Sirocco be moved because bots stick at it?"
  - "Where does the tunnel into Sirocco's base come out, and why there?"
  - "How is a wall at an angle made in ArenaCraft, where boxes cannot turn?"
extras:
  lifecycle: decided
@scry.entry.end -->

# Sirocco: a desert with two matched sides

The originator, on a voice call on 2026-12-31: "I want a level that's
basically the same size as Sunder, but with more natural terrain. [...] It's
kind of team-oriented, and there'll be one buggy on each side of the map and
two hover bikes on each side of the map." He left the look to us, to be taken
from the level brainstorm. It is that list's desert, laid out as its Mirror
Match. The name, the layout and the numbers below are ours.

The air is clear at all times. The originator does not want dust storms here:
"Let's just remove those entirely" (2026-12-31). Do not add weather that takes
the view away.

![from above](sirocco/from-above.jpg)

## Size

74,631 m² of ground inside the cliffs, where Sunder has about 74,750. Of it
60,600 m² can be walked on. The rest is steep rock: the sides of the mesas and
gullies, and 20 rock towers. The cliffs all round stop everyone, so nobody
falls off this level. The bunkers lie behind that line, in the rock. The grid
of heights goes on for 42 m past the cliffs in the east and west for them.

## Two sides that match

Side A is the west half, with a magenta base; side B is the east half, with a
cyan one. Whatever is at (x, z) is at (-x, -z) too: the map is one half and the
same half turned half round. It is not mirrored, because every square of the
ground is split along one diagonal (`public/terrain.js`). Turned, the diagonal
stays where it is and both halves are the same to the centimetre. Mirrored, it
would cross the other way, and slopes would differ by up to a few decimetres.
Whoever leaves either base sees the same things on the same hand.

Seen from side A, with x east and z south:

- **The base** is a terrace 3 m up at the west cliffs: a landing pad with a
  roof over each vehicle, and behind it a bunker set into the rock, described
  below. The way straight ahead of each vehicle is clear.
- **The dunes** lie to the north: long ridges of sand, gentle on one side and
  steeper on the other. Everything there can be driven over.
- **The gullies** lie to the south: a plateau 7 m up, cut into three blocks.
  Vehicles drive between them. A ramp leads up each block and two bridges of
  rock join them. A third, open bridge runs from the nearest block to a tunnel
  into the base, described below.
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

## The bunkers

The originator, on a voice call on 2026-12-31: "right now they're just like
little pitiful depots. Like, there's this whole rock edifice, right? Let's
expand that backwards a little bit, and put like a big old human bunker base
type thing, with like corridors and like a metal trench to get in and then a
thing where you can escape on the top and a sniper-crows nest." The layout and
the numbers are ours.

![side A's base](sirocco/baseA.jpg)

The rock behind each base goes 40 m further back than it did. The front
is half a hexagon: "rather than being so square, [...] picture a kind of a half
hexagon shape for the front of the human bases" (the originator, 2026-12-31,
23:27Z). Seen from above, with the front at the bottom, and from the side, with
the front on the right:

```
  rock |   rooms      hall      rooms   | rock
       |                                |
        \   bay                  bay   /
          \                          /
            \____________________/          20 m wide in the middle,
                     door                   48 m from rock to rock
   --- trench, along the front and up both sides of the pad ---
```

```
                          mast
                        +-------+
                        | nest  |  21 m
   rock   stairs up ... +-------+
  ______________________|       |
  top of the rock  14 m |  hatch stairs come up here
                        |_______________
                        | gun deck      |  8.5 m
        +---------------+---------------+
        | upper floor  3.75 m   slits   |=   pad 3.25 m
        +-------------------------------+  _____________
        | lower floor -0.75 m    door   \_|  trench, -0.75 m
```

| part | what it is |
|---|---|
| Trench | Steel walls and a tread plate floor, 4 m wide and 4 m deep. It comes up in front on either side of the pad, and runs along the foot of the bunker. Stairs lead down into it from the back of the pad |
| Lower floor | The door, a corridor straight in, a wider one across the back, a room on either side with crates; stairs up at both ends of the back corridor |
| Upper floor | A gallery behind the front, which widens into a bay behind each wing; six firing slits, two straight ahead and two on each wing; a hall, and a command room with consoles on either side |
| Way out on top | Stairs from the hall through 6 m of rock to a hatch that is always open. From there: the crow's nest, stairs down to the gun deck, or a path cut through the rock behind that comes out in the dunes 70 m to the north |
| Gun deck | The roof over the gallery, with a parapet and three blocks for cover |
| Crow's nest | A roofed platform 21 m up, on the front edge of the rock. Its walls hide someone who crouches. A sniper rifle lies in it |

![the trench's mouth, the corridor, the command room, the view from the nest](sirocco/bunker.jpg)

- **The trench is the only way in from the front.** Nothing leads straight
  from the pad to the upper floor, so the trench, the path at the back and the
  tunnel from the gullies all get used.
- **No vehicle gets into the trench.** Walls 1.1 m high stand along it, and two
  posts in each mouth let people through and nothing wider. One that fell in
  would be stuck.
- **The slits** are 0.9 m high, too low to climb through.
- **The crags** on both sides, and the rock behind, are too steep to stand on.
  `test-sirocco-bunker.js` jumps at them from the top and the nest, in 32
  directions each, and nobody may end up on the rim of the map.
- **Nobody starts inside the bunker.** Until 2027-01-02 one start a side was
  behind the firing slits, where one looked at a wall 2 m away. It is on the
  landing between the bunker and the pad now, right behind the buggy. The gun
  deck is no place for it either: bots only get down from there by the path
  behind the rock, 200 m round.
- **What moved.** The old bunker, its two steps
  and the two side walls are gone, and the mast stands on the crow's nest. The
  vehicles, the jump pads, the guns and the health of the base are where they
  were. One rock tower north of the pad stands 5 m further on and is a little
  thinner, and the loop that bots drive passes a few metres further out.

### The bridge and the tunnel from the gullies

The originator, on a voice call on 2026-12-31 (23:27Z), about the block with the
+100 health beside the bridge to the Seismic Pulse: "I want a bridge from this
mount that goes towards pink base and then tunnels through the brick there, and
then is another access point into pink base. So it's kinda like it's a direct
route into base, but you're kind of exposed because you have to travel across the
bridge." Where the tunnel comes out was left to us.

```
  x  -178   -173  -168                                      -118
        command room
        +-door-+                                                    z  16
        |landing > drop onto the stairs, to the lower floor             21
        +------+  3.75 m
        | steps|  down 3.25 m, going in                                 24
        |      |                                                        39
        +------+--+= = = = = = = = = = = = = = = = = = = [gully block]  41 to 54
         tunnel  mouth    open bridge, 7 m up, 50 m long     7 m
```

![the bridge on side B, the mouth, the landing, the door into the command room](sirocco/tunnel.jpg)

- **It comes out on the upper floor,** on a landing over the foot of the stairs
  on the south side, for side A. From there a door leads into the command room
  and on to the firing slits and the hatch, and a step off the landing's open
  edge leads down the stairs to the lower floor and the flag. The lower corridor
  and the trench already have a way in from the front; the upper floor had only
  the stairs and the hatch.
- **The bridge has no walls and no roof.** Whoever crosses it is seen from the
  pad, the field and the crow's nest. Vehicles pass under it. Its first three
  stones and the last go down to the ground: under them the slope came so close
  that bots were wedged there for minutes.
- **On foot only.** Posts stand on the third stone, where the ground is already
  4 m below, and again in the tunnel's mouth.
- **The bunker's half-hexagon front is as it was.** The tunnel meets the
  straight side wall behind the wing, 10 m west of the wing's end.
- **The tunnel turns a corner,** so nobody can shoot from the bridge into the
  base.
- **The flag:** from the gully block the trench is as short a way to it, so bots
  in Capture the Flag go by the trench. In a free-for-all they use the bridge.

It is in `sirocco-tunnel.js`. The ground is a sheet of heights, so the tunnel is a
trench in it with a roof. The hillside over it is drawn as it was before:
`land.drawn` gives the picture the old heights, `land.gone` leaves out the squares
the way goes through, and plain boxes just under the picture stop people and
shots. `test-sirocco-tunnel.js` checks all of it, also that no wall inside is
missing from the picture.

### How it is built

The ground is a sheet of heights, so nothing can be hollow in it. `dig` in
`sirocco-bunker.js` lowers it by a hole for the building, `bunker` puts the
building into the hole as boxes, and boxes marked `crag`, which are drawn as
rock, close it again on top.

`public/bunker.js` draws every box that has `mil`, which says what it is made
of. The game's lights cast no shadows, so a room would be as bright as the
desert. This file therefore works out the light on every corner itself: how
much sky it sees, whether the sun reaches it, and the lamps near it. That
takes about half a second and is done in short pieces between the frames.

Boxes cannot lie at an angle. The wings are therefore drawn from `prisms`, blocks
on a four-sided footprint, and what stops people and shots is a row of boxes
0.25 m thin just inside them, without `mil`, so that they are not drawn. Sunder's
crow's nest is made the same way. `slab` and `wall` in `sirocco-bunker.js` put
down both.

The rooms that nobody sees from outside (`ROOMS`) are drawn only when the
camera is within 45 m, and the consoles within 30 m.

The radar dish and the consoles were made on Meshy
(`agent/design/mocks/sirocco-bunker/`). The rest are boxes with Sunder's two
pictures of steel and concrete.

## Guns and health

| what | how many | where, for side A |
|---|---|---|
| Energy Laser | 1 | middle of the bridge over the Cut; back after 90 s |
| Sniper | 4 | on each mesa and in each crow's nest; back after 90 s |
| Assault rifle | 4 | base, and west of the Cut |
| Shotgun | 4 | base, and south of the gullies |
| Grenades | 4 | a gully block, and the mesa by the bridge |
| Gravity gun, Plasma gun | 2 each | the dunes |
| Range Beam, Seismic Pulse | 2 each | in the gullies, and up on a block |
| Health +100 | 5 | under the bridge, up on a gully block, and the far dunes |
| Health +50 | 18 | base, a room of the bunker, and spread out |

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

## Changing it

- The shape of the ground is in `sirocco-ground.js`, as lists for side A;
  `both` adds side B. What stands on it is in `level-sirocco.js`, where `B`,
  `item`, `gun`, `hp`, `park` and `way` put everything down twice.
- The bridge and the tunnel are in `sirocco-tunnel.js`, for side A only.
- The bunkers are in `sirocco-bunker.js`, also for side A only.
  `node tools/bunker-bots.js` plays bots alone and lists how long they were in
  each part of them and how long they stood still there.
- `test-sirocco.js` checks the size, that both sides match, that every place
  can be reached and left on foot, that each of the six vehicles can be got
  into and driven off, the sides, the clear air, that nothing holds up a bot
  that comes running past the boulder or up a slope, and eight minutes of bots.
- Boulders are strewn by fixed dice and keep off every way listed in `ways`.
- **When bots stick, the bots are changed, not the level.** No cover, prop or
  terrain is moved or removed to suit them, unless the originator says so. In
  the gap of 0.5 to 1 m between the mesa's foot and the boulder at 19.6, -9.4,
  bots ran into the boulder's corner (22.8, 0.3, -11.9), turned back and came
  again, for up to 40 s in Capture the Flag. On 2027-01-02 five pairs of
  boulders were moved for that, and the originator had them put back: "The
  boulders were fine where they were. In fact, it was actually a very nice bit
  of cover." Now bots count a way on which they would run into something as
  twice as long (`tight` in `paths.js`), and one that is held up goes round
  what is in its way (`detour.js`). `test-sirocco.js` checks both, and that the
  boulders stand where they did.
- `shut` lists links between route points that bots do not take, because only
  a walker on the exact line gets up that slope.
