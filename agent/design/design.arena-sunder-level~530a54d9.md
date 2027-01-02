<!-- @scry.entry
id: design.arena-sunder-level~530a54d9
kind: design
status: active
weight: 0.8
summary: >
  Layout of Sunder, Arena's large asymmetrical long-range level: areas, heights,
  high walkways, sniper nests, spawns, pickups, bot routes, conveyor belts, its Forerunner look with an
  industrial orange wall and crane, and the five-wake
  build plan with its current position. Also: asymmetric map, snipers nests,
  Halo-style, grav lifts that throw everyone to their landing, orange lift, pink lift, aim, levels menu, level-sunder.js, wake notes,
  conveyor belts, light lanes, sunder-belts.js, belts-test.js, exploding crates, sunder-crates.js,
  industrial look reverted, works: true, works.js, works-steel.jpg, Dam pillars, Meshy crane,
  columns that bend under the map's edge, floating pillars, sunder-columns.js,
  capture points A B C, lettered points on landmarks, Territories, Bomb, Advance, six territories A to F, ACROSS.
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "sunder"]
rationale: >
  Five separate wakes build one level; this carries the layout and the build
  position between them.
applies: >
  building or changing the Sunder level, adding a column to it, resuming the five-wake build
seeded_questions:
  - "Why does Sunder's orange lift stand where it does, and how do its two lifts aim?"
  - "What is the layout of the Sunder level?"
  - "Which wake of the Sunder build is next?"
  - "Where are the conveyor belts on Sunder and how fast are they?"
  - "How do I make a conveyor belt that turns a corner?"
  - "Where do Sunder's exploding crates stand?"
  - "Which parts of Sunder look industrial, and how do I give a box that look?"
  - "Where are capture points A, B and C on Sunder?"
  - "Where are the six territories of Advance on Sunder?"
  - "Why do some of Sunder's columns bend under the map?"
  - "Which pillars on Sunder's orange wall stop shots?"
extras:
  lifecycle: decided
@scry.entry.end -->

# Sunder: a large level with no two places alike

A broken Forerunner site, with an industrial wall and crane in the west (see the last section). It is added to the Levels menu beside Vantage, which
is not changed. Plan drawing: `sunder/plan.png`, drawn by `sunder/plan.py`
(north is up; game x is east, z is south).

![plan](sunder/plan.png)

## Shape

The ground is an irregular outline of about 74,750 m² (Vantage is 75,076 m², three
times Orbit). West is closed by a tall dam wall. The east and south-east edges are
open to space. Ground rectangles (x0, x1, z0, z1), top at y 0:
(-160,-40,-110,90), (-40,80,-140,125), (80,175,-60,110), (-110,-40,90,130).

## Areas

Each has its own shape, height, job and colour.

| Area | Where | Shape and height | Job | Colour |
|---|---|---|---|---|
| Dam | west edge | wall 170 m long, 22 m; ledge along it at 14 | long flank, looks east over everything | red-orange |
| Shelf | north-west | hillside terraces 3, 6, 9 | walkable high ground with soft cover | pale blue |
| Spire | north, right of centre | thin tower, decks 8, 16, 26 | highest and most exposed point | violet |
| Ridge | diagonal across the middle | broken stepped rock 3 to 7, with gaps | breaks ground sight lines, never the high ones | teal |
| Raft | centre, off-middle | small hanging deck at 12 | crossing point, best pickup, no cover above | cyan |
| Yard | south-west | crates and containers 1.3 to 4.5, crane | mid and close fights | green |
| Ziggurat | south-east | wide stepped pyramid to 12 | broad climb from any side | gold |
| Aqueduct | east | broken arches, deck at 12 | narrow run above the open edge | pink |

## High walkways

One loop with a chord, every leg walkable without jumping (legs along x or z, no
rise above 0.8 m between slabs): Dam, Shelf, Spire, Aqueduct, Ziggurat, Crane,
Dam. The chord runs Spire, Raft, Crane. The Stump nest hangs off the Aqueduct.
Exact points are `roads` in `sunder/plan.py`.

## Sniper nests

| Nest | Height | Ways up | Shot at from |
|---|---|---|---|
| N1 Gatehouse, dam north end | 22 | stairs from the dam ledge; pad from the ground | Spire, Shelf |
| N2 Spire crown | 26 | stairs from the 16 deck; pad from the 8 deck | Gatehouse, Shrine, Crane |
| N3 Shrine on the Ziggurat | 17 | stairs on its west side; stairs on its north side | Spire, Stump |
| N4 Crane cab, Yard | 18 | stairs from the walkway; pad from the ground | Gatehouse, Shrine |
| N5 Pink tower (was the Stump), east | 26 (deck at 14) | walkway from the Aqueduct or ground pad to the deck, then the spiral; grav lift from mid map | Spire, Shrine |

Cover in a nest is low (1.05 to 1.3 m) on one or two sides only, never all round.

## Pickups and spawns

- Large health: Spire 16 deck, Raft, Dam ledge middle, under the Aqueduct.
- Small health: about one per area, at ground level.
- Gravity gun: Raft and the Shelf top. Grenades: Ziggurat top and the Yard.
  Shotgun: Yard, Spire foot, under the Dam ledge.
- About 18 spawns, at least two per area, none on the Raft or in a nest.
  `fill: 10`, as Vantage.

## Bots

Bots walk straight at a goal they can see (`think` in `sim.js`) and have no
paths. With long walls and high routes, expect them to stick or stay low. Planned
in wake 3: the level gives a list of waypoints with links, and `sim.js` follows
them when the goal is out of sight. Levels without waypoints behave as now.

## Build notes

- New file `level-sunder.js` exporting the level; `levels.js` changes only by an
  import and one list entry, so others' edits to it are left alone. Add the file
  to the copy list in `test.js`.
- Build in a copy, `/root/workplace/arena-sunder` (copy of the live folder without
  `.hot` and `node_modules`, which is linked), on port 3920. The live folder has
  others' uncommitted changes. Before going live, take the live files again and
  add only these changes.
- Walkable slabs are at most 1.1 high and at least 2 wide (`shapes.js` draws them
  as platforms). At most 2000 boxes. Do not overlap two slabs at the same top
  height over a large area, as they flicker.
- Tests to add: every walkway leg walked both ways; every nest reached by both
  ways; a long shot across; no area mirrors another is shown by the plan.

- Added by the originator during wake 2: other requests are putting a sniper
  weapon in one of Vantage's nests and adding touch controls. Do not revert
  them, take fresh live `levels.js`,
  `level.js`, `sim.js` and `public/game.js` just before going live.
  `/root/workplace/arena-sunder-base` is the live folder as copied in wake 2,
  for telling this build's changes from others'.
- 2026-12-31, superseding the earlier ban on a sniper here: the originator
  asked for snipers in two places only, the top of the Gatehouse (22) and the
  top of the Spire crown (26). Both are in `level-sunder.js`, `wait: 90000` as
  on Vantage. Bots leave the gun alone.

## As built (after wake 2)

Top view of the built level: `sunder/blockout.png` (brighter is higher).

![block-out](sunder/blockout.png)

- The Dam wall is 26 m, not 22, so that its top cannot be walked from the
  Gatehouse. The ledge is x -154 to -146.
- The crown is reached by a stair on the east of the 16 deck with a landing;
  the Shrine's north stair runs along the Ziggurat's top deck.
- `level-sunder.js` exports `sunder(rules)`. Its `ways` lists are walkable
  routes and pads carry their target in `to`.
- `test-sunder.js` walks every route both ways, throws every pad, checks spawns
  and pickups, and checks the sight lines on all five nests (86 to 222 m).
  `npm test` runs it first.

## Position

| Wake | Work | State |
|---|---|---|
| 1 | read code, layout, plan drawing | done |
| 2 | block out ground, areas, walkways, nests in the copy; check reach | done |
| 3 | cover, crates, bot waypoints; review pads, pickups, spawns | done |
| 4 | landmarks and colour per area; pictures at player height and from above | done |
| 5 | long bot matches, fixes, `npm test`, go live, commit, final report with pictures | done |

## Notes for wake 3

- Work in `/root/workplace/arena-sunder`. Run `node test-sunder.js` after edits.
- Cover still to add: Yard crates and containers (1.3 to 4.5) and the crane's
  mast and jib; crates and low walls across the open ground, above all the
  south middle and the north middle; some cover on the walkways.
- Pickups and 18 spawns are in place as listed above; move them if cover
  lands on them (the test reports it).
- Bot waypoints: build the graph from `ways` (merge points within 3 m, then
  check it is one connected piece) and from `pads`. `sim.js` should follow it
  only when the goal is out of sight. Ground waypoints are still needed.
- Bots already pass the test on Sunder without waypoints (5 kills, none fell,
  in 15 s).
- Other wakes run tests too, so port 3911 may be taken; run a temporary copy
  of `test.js` with another port. The machine was heavily loaded, and 3D
  screenshots in software timed out; the top view renders fine.

## Notes for wake 5

- `server.js` treats only `level.js` and `levels.js` as level files, so saving
  `level-sunder.js` counts as a code change and players' pages reload the code.

## As built (after wake 3)

![cover](sunder/cover.png)

- 174 pieces of cover, 1.3 to 4.5 high (Vantage has 72 on the same area),
  scattered by a fixed seed and kept off routes, spawns, pickups and pads; the
  crane's mast and jib; blocks on one side of the walkways. 504 boxes in all
  (Vantage 535).
- Bot routes are in `paths.js` (514 points, from `ways`, pads, spawns, pickups
  and a ground grid). `sim.js` follows them on a level that has `ways`.
- `npm test` passed on the copy (port changed to 3923, 3911 was taken).
  `node botmatch.mjs 120` with 10 bots: 62 kills, none fell, none stood still
  for 8 s, 1.35 ms a tick.

## Notes for wake 4

- Work in `/root/workplace/arena-sunder`. `python3 topview.py` writes
  `/tmp/sunder-top.svg`; screenshot it with playwright.
- Do: a landmark per area that reads from far off, colour per area (boxes
  already carry each area's colour), pictures at player height and from above.

## Notes for wake 5 (added after wake 3)

- `sunder-shared.patch` in the copy holds the changes to shared files
  (`sim.js`, `levels.js`, `test.js`, `hot-test.js`, `package.json`) against the
  live files of 2026-12-31 03:26Z. Apply it to the then-current files; new files
  are `level-sunder.js`, `paths.js`, `test-sunder.js`.
- Making the route graph takes about 250 ms once per level load, a visible
  hitch for bots' first tick; measure it live or build it in pieces.
- Bots are above 5 m only 12% of the time; consider sending them up more.

## As built (after wake 4)

![from the Gatehouse](sunder/look-nest.png)
![over the Yard](sunder/look-yard.png)
![Ziggurat](sunder/look-zig.png)
![Aqueduct](sunder/look-arch.png)

- Each area has its own landmark: fins on the Dam, a standing ring behind the
  Shelf, a needle with two halos on the Spire, broken rock hanging over the
  Ridge, a keel and beam on the Raft, a load on the Yard's crane, a floating
  stone over the Ziggurat, arches under the Aqueduct and a broken crown round
  the Stump. Areas also have a tinted ground patch and a ground sign.
- They are show only, in `sunder-scenery.js` (about 2000 faces, 220 kB sent
  with the level). The level's `scenery` reaches `shapes.js` through two small
  changes in `public/shared.js` and `public/game.js`.
- `test-sunder.js`, `test.js` and `hot-test.js` passed on spare ports.

## Notes for wake 5 (added after wake 4)

- `sunder-shared.patch` now also covers `public/shapes.js`, `public/shared.js`
  and `public/game.js`. It dry-ran cleanly on the live files at 03:36Z.
  New files to copy: `level-sunder.js`, `sunder-scenery.js`, `paths.js`,
  `test-sunder.js`.
- Other work may have changed the live guns by then: check that no new gun is
  forced onto Sunder against the originator's wishes, and rerun the tests.
- Screenshots: `agent/design/sunder/shot.mjs` (run from `/tmp/pw`), `PORT '[[name,x,y,z,lx,ly,lz]]'`.

## As built (after wake 5: live)

Live in the Levels menu since 2026-12-31 03:58Z. Pictures with the live code:

![from the Gatehouse](sunder/live-nest.png)
![from above](sunder/live-over.png)

Balance, two 300 s bot matches before going live:

- 295 kills, 2 falls into the void. Rail 129, rocket 105, shotgun 32,
  grenades 19, gravity gun 8.
- No hotspot: the busiest 16 m cell had 2.4% of kills and 2.4% of deaths.
  5.1% of deaths came within 4 s of spawning.
- Bots were above 5 m 15% of the time and made 6% of kills from there.
  Kill range: median 14 m, 95th percentile 54 m, so bots mostly fight close.
  Sending them high more often changed little and was not kept.
- Nests see 47 to 71% of the walkable ground (6 m grid), most of it beyond
  60 m; the Shrine sees the most. No layout change was made.
- The bot route graph takes 0.2 to 0.4 s, once per level load.
- Live server with Sunder and nine bots: 62 ticks a second, 8% of one core.

## Wider walkways and stairs (2026-12-31)

The originator asked for this on Sunder: wider stairs, a larger platform where
they meet the deck above, and the skinny platforms twice as wide.

- Walkways are 10 m wide (`W` in `level-sunder.js`), from 5. Stairs are 6 to 8 m,
  from 4 or 5, with landings added at the top where the deck was tight.
- The Aqueduct stair moved 7 m west and the Crane cab deck grew 4 m south to make room.
- Low cover on the walkways moved out to the new edges. Scattered ground cover
  can differ a little, since it avoids the stairs.

## Pink tower and grav lift (2026-12-31)

The originator asked for the pink tower to spiral up to the height of the
purple tower (26 m), and for a grav lift in the middle of the map that throws
a player straight to it. Built: a 26 m square deck at 14, four 6 m wide flights
round the outside (14, 17, 20, 23, 26), a 14 by 16 top deck. The lift is a pad
at x 8, z -8 to [155, 26, -21], 2.66 s in the air, marked by four pink rings
along the start of the throw. The top deck is 16 wide and has a wall on its
east edge so that a rider who holds a key in flight, or slides on landing,
stays on it. Any platform added later must stay out of the throw: it passes
about (146..152, 27..29, -21) on the way down and peaks at 30 m near the middle
of the flight. Pictures: `sunder/shots/`.

## Smaller Sunder (2026-12-31)

The originator found Sunder too big and chose "about a quarter shorter each
way, roughly 250 by 200 metres" (question 5). The ground went from 335 by
270 m to 250 by 200 m. This section replaces the sizes and positions above.

- Each area keeps its own shape and moves as one piece. The offsets are `AT`
  in `sunder-scenery.js`; `at('name')` in `level-sunder.js` says which area the
  following lines belong to. Widths of walkways (10 m), stairs and landings are
  unchanged, and so are all heights.
- What shrank is the open ground and the walkways between areas. The Dam wall
  is shorter too, and the Ridge moves as two halves.
- Fewer cover crates, to match the smaller ground.
- `test-sunder.js` checks the 250 by 200 m size and the nest sight lines
  (78 to 174 m).

## Upper level (2026-12-31)

The originator asked for "another level of platforms that's even higher than
that one". It is a second network of 10 m walkways at 23 m, above the lower
ones at 9 to 16 m, which stay. Its points are the `P` table in
`level-sunder.js` (the "upper level" block); edit a point there.

- It joins the Gatehouse (22), the Spire crown (26), the pink tower (26, from
  the east), the Shrine (17) and the crane cab (18), so every nest is a way up.
  Two pads from the ground lead to the middle: (20, 2) and (-44, -20).
- One loop round the north and west, a crossing at z = 20, and a southern run
  to the cab.
- Keep clear: the grav lift's flight (no crossing near z = -6 between x = 30
  and x = 60), the air between the middle and the Dam ledge, and the sight
  lines from the tower to the Shrine. A walkway down x = 98 blocked those
  completely, which is why the east leg is at x = 74 and the tower is joined
  from outside the ground's east edge.
- The Gatehouse pad now starts at (-92, -66) so that it clears the walkway.
- Pictures: `sunder/upper/`.

## Pink tower: the stairs come out on the right (2026-12-31)

The originator asked for the spiral on the stump (the pink tower) to reach the
top not at the front but on the right side, for someone up there facing the
map: the north side. This replaces the four flights above.

- Three flights now: south 14 to 18, east 18 to 21, north 21 to 26, then a
  landing level with the top deck. The front (west) flight is gone.
- The east flight must stay at 21 or lower: the upper walkway passes over it
  with 2.9 m of headroom.
- The top deck was 18 by 15 m, its front edge 4 m further out than before, at
  local x 148, to catch a grav lift rider who pulls back in flight. (The next
  section moves it out again, to x 142.)

## Pink tower: a low wall along the front of the top (2026-12-31)

The originator asked for a low wall on the front, the side that faces the rest
of the level, so that someone sniping does not fall off, and "if you crouch,
you would be hidden".

- It is 1.12 m high and runs along the whole front, then 6 m round the south
  corner. It was 1.3 m until 2027-01-02, when the originator asked for a lower
  one. A standing player shoots from 1.6 m. What shots meet of a crouched body
  reaches 1.1 m, and anything of 1 m or less would simply be walked over (`STEP`).
- A crouched player's head reaches 1.19 m and would show over it. So within 3 m
  of a wall marked `cover` it stays just below the top, for shots and in the
  drawing (`tuck` in `public/head.js`). Only this wall is marked.
- It hides someone crouched right at it or a step back. From 2 m back a strip of
  a few centimetres shows to people as high up as the deck; with 1.3 m that
  began at 6 m.
- It is 0.15 m thick. At first it was 0.5 m, and the originator found it "too
  thick, it needs to be thinner so it's easier to perch and shoot over". The
  outer face stayed where it was. Someone right up against it can shoot down at
  40 degrees (18 when it was thick, 28 when it was 1.3 m high).
- A crouched player's head leans 0.8 m out in front of their middle, which half
  a metre of wall had hidden. On every level it now stops at whatever is solid
  in front of it, for shots and in the drawing (`public/head.js`). The tip of a
  long gun still shows through.
- The front moved 6 m further out, to local x 142. With the wall on the old
  edge (x 148), a lift rider who pulls back in flight hit it and fell. From
  x 142 on they all pass over it. The lift itself is unchanged.
- The south side of the deck beyond that corner is still open.
- From the rifle itself, 16 m behind the wall, the ground is out of sight. Step
  up to the wall to shoot down.
- The name over a crouched player's head is drawn only when their head can be
  seen (`shown` in `public/game.js`, on every level); it used to float above the
  wall and give them away.
- Bots aim at the head when a low wall hides the chest (`think` in `sim.js`).
- `test-sunder.js` checks the wall, the lift rides and the cover.
  `test-low-wall.js` fires every gun over it and at it, and runs, dashes and
  throws people at it.

## Purple tower: a rail along the back of the top (2026-12-31)

The originator asked for a rail on the back of the purple tower (the Spire), so
that people running up to the top do not immediately fall off. It runs the
length of the crown's north edge, 1.1 m high, and turns the north-west corner
up to the west walkway. The west and east sides stay open to the walkways. The
jump pad from the 8 m deck still clears it.

## Orange corner: a rail round the back (2026-12-31)

The originator asked for a rail on the back corner of the orange sniper spot
(the Gatehouse), so that it is not as easy to fall off. It is 1.1 m high and
runs along the whole west and north edges of the deck, then turns the
north-east corner down to the upper walkway. The south edge (the stair, the
crow's nest) and the walkway itself stay open. Both lifts still land there.

## Shelf: double-sided stairs (2026-12-31)

The originator asked for the "gray ziggurat" (the Shelf, which draws as gray) to
have double-sided staircases on its lower level. Both flights from the first
terrace (3) to the second (6) run along the wall to a landing, so each has a
twin coming up to the same landing from its other end. The two ground stairs
are climbed head-on and the flights to the top terrace are unchanged.

## Crow's nest: a funnel, a steeper climb, taller and longer (2026-12-31)

The originator asked for a wider entrance with walls on the corners that funnel
people in, steeper angles, and a taller and longer nest.

- Mouth: 6.6 m between the tips of two angled corner walls, open above, down to
  a passage 3.8 m wide (it was 2.8). The floor fills in to the deck's edges.
- Climb: 5 m over 14 m, about 20 degrees (it was 2 m over 11, about 10). The
  bunker's floor is at 27 (it was 24), its ceiling 3.9 m high (it was 3), and
  it is 10 m deep (it was 7).
- The window's lower edge is 1.12 m above the floor (it was 1.32), so the
  Shelf can still be seen from the higher nest; crouching still hides you.
- Cost: the high walkway now hides the crane cab from the window, and the Shelf
  sees only the south edge of the Gatehouse deck.
- The south ground pad throws 2 m higher to clear the corner wall. The orange
  lift is unchanged: a higher arc threw some riders off the map. A rider who
  holds hard left all the way now hits the nest and drops to the ground.
- The passage needs a ceiling of at least 3.1 m, or nobody can step up the climb.

## Conveyor belts (2026-12-31)

Two lanes of light run across the map, level with the ground. Whoever stands on
one is carried along at 27 m/s; people run at 18. They replace a slow ring of
four raised belts in the Yard. The originator, after trying the ring: "having a
conveyor belt like stretching across the map", "they actually make you go pretty
fast, so it's kind of a quick way to get across the map", "sink them into the
ground", and "rather than having that orange color, I'd rather have them look
more like sci-fi light panels".

![riding the lane west](sunder/belts/riding.jpg)
![the lane west under the Aqueduct](sunder/belts/lane-west.jpg)
![the lane east below the orange wall](sunder/belts/lane-east.jpg)

| lane         | route                                                                                                       | length | standing on it | running beside it |
|--------------|-------------------------------------------------------------------------------------------------------------|--------|----------------|-------------------|
| west, violet | straight from the open edge, under the Aqueduct, to the foot of the Shelf's stairs                          | 167 m  | 6.4 s          | 9.3 s             |
| east, cyan   | from below the Dam, past the Yard, to the Ziggurat, north along its foot, then out under the Aqueduct       | 255 m  | 9.7 s          | 14.2 s            |

- Routes and speed are in `sunder-belts.js`. `PACE` there is the speed of all
  belts, the Sandbox's too. `checkLevel` takes up to twice running speed.
- Running along with a lane gives 45 m/s. Nobody can run against it. A jump or
  a step off keeps its speed, so a jump from a lane goes far.
- A corner works because each leg starts beside the end of the last. A rider
  slides 4.5 m (speed / 6) before they have turned with it, so legs after a corner are 6 m
  wide. A faster belt needs wider ones; `belts-test.js` fails if someone slides off.
- A belt needs no box of its own: it lies on the ground's box. The strip carries,
  the ground beside it does not. `public/belts.js` draws it 1.5 cm above the ground.
- What stood in the way is gone: scattered cover, and two pillars under walkways,
  at (58, -36) and (40, 20). The health pack from (44, 10) is now at (44, 1), and three pairs or
  groups of exploding crates moved by 1 to 3 m. All other cover is where it was.
- Past the end of the lane east a wall 5.5 m high stands on the map's edge.
  Without it a jump off the end at full speed left the map.
- Bots know the belts: `paths.js` counts a way along a belt as quicker and one
  against it as closed, so they take a lane when it helps. A route point that a
  belt has carried them past counts as reached (`sim.js`); before that they ran
  against the belt for ever. In 10 minutes of ten bots 2 fell off the map (5 with
  the ring), and they stood still for long no more often than before.
- The Sandbox has two lanes as well, far down the range, there and back.

## Exploding crates (2026-12-31)

25 crates that blow up when shot stand on the ground in groups of two and three: fourteen in the Yard, and a group
each in the south middle, the north middle, below the Dam, the middle east and the open edge. `sunder-crates.js`
lists where each group is wanted, and puts it on the nearest ground that is clear of boxes, routes, spawns, pads
and pickups. A wall added later therefore moves a group aside. The rules are in the game's design document.

## The orange wall and the crane look industrial, nothing else does (2026-12-31)

For some hours on 2026-12-31 the whole level looked like a derelict works. The
originator then asked to "completely revert the Sunder texture changes" and to
keep only "the crane and the orange wall, just the orange wall". So everything
described above looks Forerunner again: ground, decks, stairs, pillars, blocks,
the ring, the needle, the floating stones, the crystal, the golden stone, and the
gates and spires round the map. The crow's nest is silver with orange lights, as
it was before. Each picture shows the works on the left and the level now on the
right.

![crane from the Yard](sunder/works/crane-yard.jpg)
![crane from across the map](sunder/works/crane-far.jpg)
![the wall from the ground](sunder/works/wall-ground.jpg)
![the crow's nest from below](sunder/works/nest.jpg)
![the Ziggurat](sunder/works/ziggurat.jpg)

- **The look belongs to single boxes.** A box with `works: true` is drawn by
  `public/works.js` as stained concrete or a riveted column, and a face of the
  scenery whose kind starts with `works-` gets the same materials. Only the wall,
  its four buttresses and its seven pillars have it, with the tanks, the stack,
  the pipes and the lamps on it (`test-crane.js` checks that). The ledge and the
  stairs on the wall are the level's own silver. The pictures are
  `assets/works-steel.jpg` and `works-concrete.jpg`.
- **The wall** has seven pillars, taller than it and unevenly spaced, three tanks
  and a stack on top, and pipes along it. The pillars, the tanks and the stack
  stop people and shots. The pillars stand 1.2 m out over the ledge. The pipes
  are only drawn and stick out 0.7 m, above head height on the ledge or under it.
- **The crane** is made of seven kinds of parts from Meshy. Its design is
  `design.arena-sunder-crane~ed8a9a8a`.
- **What stops people and shots** is as it was with the works look, but for the
  crane: its two arms are 1.5 m thick (1 m before), its turntable is solid, and
  its hook hangs over the container instead of 4.5 m beside it. All of that is
  26 m up or higher.

## The lettered points are landmarks (2026-12-31)

The originator asked for "a little bit more of a cohesion": A is the crane, B
the floating platform with the beam straight up, C the top of the stump. A
letter means the same place in Territories and in Bomb. The places are
`SUNDER` in `mode-places.js`, and `test-sunder-points.js` checks them.

| Point | Where | x, y, z | Quickest ways there |
|---|---|---|---|
| A | foot of the crane, on the side its arm points to; the mast stands in the circle | -55, 0, 33.5 | on foot |
| B | the Raft, right under its beam | -10, 12, -29 | jump pad south-east of it; walkways from the Spire and the Yard |
| C | top deck of the pink tower (the stump) | 112, 26, -10.5 | grav lift from mid map lands in it; the spiral; the upper walkway |

- Territories has these three; it had five circles on the ground before.
- Advance has six of its own, in the next section. Until 2027-01-02 it had these three.
- Bomb has its sites at A and B.
- King of the Hill (`hill-places.js`), Relic (`at` in `mode-places.js`) and
  Capture the Flag (`flag-places.js`) have no letters and keep their places.

## Advance has six territories, from the Yard to the Stump (2027-01-02)

The originator asked for more of them on a map this big: "It should feel like
you're advancing from the yard to the stump, with territories kind of getting
placed throughout the map and fun places to defend. They shouldn't just all be on
the ground." He read the places off his screen and gave the order. They are
`ACROSS` in `mode-places.js`. Each circle is 5 m to each side.

| Letter | Where | x, y, z | What is there |
|---|---|---|---|
| A | foot of the crane, in the Yard | -55, 0, 33.5 | the mast stands in the circle |
| B | top of the Shelf | -50, 9, -66 | its gravity gun lies in the circle |
| C | the Raft | -10, 12, -29 | its gravity gun beside the middle |
| D | the Spire's deck at 16, under the crown | 25, 16, -77 | the sniper rifle 10 m overhead; the pillar that carries the crown stands in the circle |
| E | flat top of the Ziggurat, under the Shrine | 84, 12, 50 | the jetpack 5 m overhead |
| F | top deck of the pink tower (the stump) | 112, 26, -10.5 | the sniper rifle; the grav lift lands in it |

- He read 25, 16, -75 for D. That is the edge of the pillar, so the middle is 2 m
  north of it, where people can stand. The other two are his numbers exactly.
- Someone on the deck over D or E is not in the circle.
- The letters are not those of Territories and Bomb: B there is C here, and C is F.
- Where both sides start for each is in `advance-spots.js`.

## The two lifts throw everyone to their landing (2027-01-02)

The orange lift often threw people somewhere else. It had three faults:

- The Shelf's wall, 3 m high, began 2 m from the pad's middle. Whoever stepped
  on the north half was thrown into it and lost most of their speed.
- The flight came down just over the roof of the crow's nest. Most of those who
  stepped on the south half struck that roof and were thrown off to a side.
- A pad gives everyone the same speed, so whoever stands off its middle lands
  that far off the landing, up to 1.5 m.

What holds since:

- Both lifts have `aim` (the last argument of `pad()` in `level-sunder.js`): the
  throw goes to the landing from wherever on the pad somebody stands. No other
  pad on Sunder has it, at the originator's word.
- The orange pad stands at -10, 0, -38 (it was z -40), rises 11 m over its
  landing (it was 8) and lands at -113, 22, -84 (it was -109, 22, -82).
- Keep clear: 4 m between the orange pad's middle and the Shelf's wall. At 3 m
  some riders hit it again.
- A higher throw is a longer flight, and keys held all the way carry people
  further: with 12 m some who push north leave the map.
- `test-sunder-lifts.js` throws riders from every edge of both pads, running in
  from every side, and checks that the other pads throw as they did.

## No column ends in the air (2027-01-02)

Columns used to stop in the air or stand in space beside the map. Each now
reaches the ground or the map, in `sunder-columns.js`:

| column                                   | middle at X, Z                | was                      | now                       |
|------------------------------------------|-------------------------------|--------------------------|---------------------------|
| broken crown, north of the pink tower    | 117, -28                      | ended 6 m up             | goes down to the ground   |
| broken crown, east of the pink tower     | 133, -22; 132.5, -19; 133, 0  | ended 6 m up, off the map | down, then bent under the map |
| pillars under the upper walkways         | 140, -48; 74, -79             | ended beside the map     | bent under the map        |
| feet of the Shelf's ring                 | -62, -92; -36, -92            | ended beside the map     | bent under the map        |
| middle column of the Spire               | 24, -74                       | a gap from 7 to 8 m up   | closed                    |

- A bend turns 90 degrees just below the ground and ends inside the hull that
  `shapes.js` draws under the map.
- The crown's columns go on along their own slant and are solid down to the
  ground. What is below the ground is only drawn: a box down there would move
  the height at which whoever falls is lost.
- The stones over the Ridge, the golden stone, the Raft and the Spire's needle
  float on purpose.
- `test-sunder-columns.js` fails when a pillar has nothing under its foot.
