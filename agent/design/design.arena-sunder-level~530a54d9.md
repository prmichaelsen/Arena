<!-- @scry.entry
id: design.arena-sunder-level~530a54d9
kind: design
status: active
weight: 0.8
summary: >
  Layout of Sunder, Arena's large asymmetrical long-range level: areas, heights,
  high walkways, sniper nests, spawns, pickups, bot routes, and the five-wake
  build plan with its current position. Also: asymmetric map, snipers nests,
  Halo-style, levels menu, level-sunder.js, wake notes.
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "sunder"]
rationale: >
  Five separate wakes build one level; this carries the layout and the build
  position between them.
applies: >
  building or changing the Sunder level, resuming the five-wake build
seeded_questions:
  - "What is the layout of the Sunder level?"
  - "Which wake of the Sunder build is next?"
extras:
  lifecycle: decided
@scry.entry.end -->

# Sunder: a large level with no two places alike

A broken Forerunner site. It is added to the Levels menu beside Vantage, which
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
| N5 Stump, broken tower, east | 14 | walkway from the Aqueduct; pad from the ground | Spire, Shrine |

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

## Position

| Wake | Work | State |
|---|---|---|
| 1 | read code, layout, plan drawing | done |
| 2 | block out ground, areas, walkways, nests in the copy; check reach | next |
| 3 | cover, crates, pads, pickups, spawns, bot waypoints | |
| 4 | landmarks and colour per area; pictures at player height and from above | |
| 5 | long bot matches, fixes, `npm test`, go live, commit, final report with pictures | |
