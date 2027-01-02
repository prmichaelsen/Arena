<!-- @scry.entry
id: design.arena-canyon-vehicles~9562b371
kind: design
status: active
weight: 0.8
summary: >
  Gulch, the canyon level: its layout, how sloped ground works in the
  browser and on the server, the vehicle ideas that were weighed, and the
  rules of the two that were built, the buggy and the hover bike. Both
  stand in the Sandbox. Gulch has hover bikes only, and only while the host
  has the Vehicles setting on; it is off by default (question 1578).
  Also how the ramps and the paths to the snipers are shaped. Also:
  Vehicles setting, vehicles off by default, driving, canyon-ground.js,
  ramps, crag paths, the ruin in the Bowl, dais, walk onto the ruin without a
  jump, vehicles in the Sandbox, where are the vehicles,
  canyon, terrain, height map, ground grid, public/terrain.js,
  public/land.js, level-canyon.js, vehicles.js, cars.js, garage.js, buggy,
  hover bike, ramming, wreck, passenger seat, RIDE button, E key, bots drive,
  buggy railgun, BUGGY RAIL, six barrels, volley, buggy-gun.js, buggy-body.js, PLASMA BOLTS (named Bike Bolts until
  2026-12-31), the hover bike's gun, alien pods, magenta darts, bike-gun.js, bike-body.js, hover bike body model,
  bolts.js, plasma-pod-1.glb, vehicle guns, where bots shoot from a vehicle,
  bots fire backwards, bot-drive.js, a blast spins and tips a vehicle (tumble.js, rotation, two wheels, question 1887),
  a boosting hover bike rides up the mesas' sides and over low boulders (bike-climb.js, ramp up, stopped dead at a slope),
  the hover bike's jets (bike-jets.js, plasma, turbine, exhaust, boost seen from outside),
  vehicle health (buggy 640, hover bike 320, doubled, hits to wreck).
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "canyon", "gulch", "topic:vehicles", "vehicles", "topic:terrain", "terrain"]
rationale: >
  The ground, the level and the vehicles touch the physics, the rules and
  the page. Without this a later change breaks one of the three, or adds a
  vehicle that was already weighed and turned down.
applies: >
  changing Gulch, making a level with sloped ground, adding or tuning a
  vehicle, changing what an explosion does to a vehicle, changing the buggy's or the hover bike's gun or its shots,
  changing how bots drive or shoot from a vehicle, changing what a hover bike gets over, changing the
  hover bike's jets, changing move() or
  rayWorld() in shared.js
seeded_questions:
  - "How much health do the buggy and the hover bike have, and how many hits wreck them?"
  - "How are Gulch's ramps and sniper paths shaped, and what may stand near them?"
  - "Can the ruin in the middle of Gulch be walked onto from every side?"
  - "How does sloped ground work in Arena?"
  - "What vehicles does Arena have and how are they driven?"
  - "What does an explosion do to a vehicle?"
  - "Which vehicle ideas were turned down?"
  - "Which levels have vehicles?"
  - "gulch canyon level layout"
  - "How much damage does the buggy's volley do, and how often does it fire?"
  - "buggy railgun cooldown one second between volleys"
  - "What does the hover bike's gun look like, and where is its model made?"
  - "plasma bolts bike bolts rename"
  - "Can a bot on a hover bike shoot behind it?"
  - "What can a boosted hover bike ride up or over on Gulch?"
  - "How can I see from outside that a hover bike boosts?"
extras:
  lifecycle: decided
@scry.entry.end -->

# Gulch: a canyon with sloped ground and vehicles

The request was a level in a canyon with "actual terrain", vehicle ideas,
and some of those vehicles on the map. Both vehicles that were built stand in
the Sandbox, one of each. For Gulch the originator chose, on 2026-12-31
(question 1578): "hover bike only, vehicle toggle, default off".

## The level

282 by 192 m, in `level-canyon.js`. x runs east and z runs south.

- **The Wash** is a wide dry river bed, 26 m across, along the west, south
  and east. A thin stream runs down it. It is only a picture: it does not
  slow anyone.
- **The Narrows** run along the north, 16 m across. With the Wash they make
  one loop, which is what a vehicle drives round.
- **The Bowl** is a round basin 50 m wide in the middle, with a pass to the
  Wash and one to the Narrows. A roofed ruin stands in it. The dirt is banked
  up round the ruin to 0.27 m under its lowest step, so that it can be walked
  onto from any side without a jump (`RUIN` in `canyon-ground.js`,
  `test-canyon-ruin.js`).
- **Two mesas** fill the inside of the loop, 10 m up. Each has a crag with a
  sniper on top, and a low wall or two to fight round.
- **Shelves** run along the outside of the loop at the height of the mesas.
  Two bridges join them to the mesas, one over the Wash and one over the
  Narrows. Grenades lie halfway along each bridge.
- **Ways up:** eight ramps that can be walked and driven, and four jump pads.
  Each crag has a path up to its sniper. Ramps and paths are listed in
  `canyon-ground.js`, and `lay()` there shapes them: an even slope with no
  bumps, flat for 2 m more to each side than its listed half width, because
  the ground's grid of 3 m cuts into the edge. The foot spreads out, so that
  it can be walked onto from the side. Beside the stream it spreads less, or
  it would bury the water. Nothing may stand on a ramp or just in front of
  its foot. `test-canyon-ways.js` walks up all ten without a jump.
- **Humps** on the canyon floor throw a fast vehicle into the air.

Beyond the shelves the walls go on up to about 30 m. The edge of the map
stops everyone, so nobody falls off this level.

![the canyon at player height](gulch/canyon.jpg)

![from above](gulch/from-above.jpg)

## Sloped ground

A level may carry `ground: { x, z, step, w, d, h }`, a grid of heights,
beside its boxes. `public/terrain.js` makes flat triangles of it, two to a
square. Walking, shots, blasts, bots' routes and the picture all use those
same triangles, in the browser and on the server.

- Ground up to 1.15 m of rise per metre can be walked and driven on.
  Steeper ground pushes people off and they slide down it. Only a boosting
  hover bike gets up some of it (see below).
- Walking keeps to the ground over crests, as it does over stairs.
- A level without `ground` runs none of this code.
- `public/land.js` draws it: banded rock where it is steep, sand where it is
  flat. Light and shadow are worked out once for each point when the level
  loads. Boulders are ordinary boxes marked `rock` and drawn as stones.

## Vehicle ideas

| Idea | Decision | Why |
|---|---|---|
| Buggy, two seats and a gun on the roof | built | The loop suits it. Two friends can share it, and one person can use all of it. |
| Hover bike, one seat, boosts and rams | built | It feels different from the buggy: it slides, turns at once and is easy to shoot off. |
| Hover tank, slow, strong cannon | not now | In a free-for-all it would hold the Bowl alone. It needs a weak spot and a gun that answers it. |
| Small flyer | not now | Every wall and shelf here is cover from the ground. From the air there is none, and the jetpack already flies. |
| Mine cart on a rail round the shelves | not now | It would be a moving gun nest with nothing to steer. |
| Grappling winch for the buggy | not now | Good on the ramps, but a new control on a phone. |

## The two vehicles

| | Buggy | Hover bike |
|---|---|---|
| Seats | driver and passenger | driver |
| Top speed (running is 18 m/s) | 31 m/s | 27 m/s, 48 with boost |
| Health (half of this until 2027-01-02) | 640 | 320 |
| Gun, fired by the driver | six railguns at once: instant beams, 18 damage each, a volley every second | Plasma Bolts: 11 damage each, about 11 a second, from a bar of 24 that refills in 4 s |
| Space | handbrake, to slide round a corner | boost, 5.2 s of it, refills in 5 s |
| On Gulch, with Vehicles on | none | 5 |

- **The Vehicles setting** (Settings) is the host's, for everyone in the
  arena, and starts off. Turning it off puts riders down beside their vehicle
  and takes the vehicles away; turning it on puts them back in their places.
  The Sandbox always has its two, whatever the setting says
  (`vehiclesAlways` in `levels.js`), so that they can be tried there.
- **Driving.** The keys or stick say which way to go, seen from the way the
  driver looks, and the vehicle turns itself that way. It is the same input
  as walking, so it works with keys, a controller and touch.
- **The bike's boost** fills from whatever is left as soon as it is let go,
  and works again at once on a part of a tank. Run empty with the button
  still held, it comes back by itself after a second. Until 2027-01-02 it was
  42 m/s for 2.6 s, and stayed off until the button was let go.
- **A boosting bike gets over more** (2027-01-02, `public/bike-climb.js`).
  Steep ground stops everybody on foot and in a buggy, and until then it
  stopped a bike at 48 m/s dead too: at the sides of the mesas, at the rim
  of one met a little too low, at the steps of the ruin and at low boulders.
  While it boosts it now rides up a bank of up to 12 m from foot to rim, if
  that is nowhere steeper than 3.2 m up per metre along. That takes in the
  mesas and shelves, which are 10 m high. Its speed turns up the slope and
  forward again at the rim, where it rises at 6 m/s at most, so it is not
  thrown into the sky. Let go of the boost on the way up and it slides back.
  It also lifts itself over an edge of up to 1.05 m and a boulder that
  stands up to 1.6 m out of the ground. The edge is measured from what is
  under the bike, so that one in the air does not clear the posts and
  railings that keep vehicles out of a place. Still in the way: the outer walls,
  the cliff under the east crag, boulders of 2 m and more, which are cover,
  the railings of the bridges (1.1 m, or a bike would leave a bridge at every
  touch) and the walls of the stations. It opens no place that a bike could
  not get to before, on Gulch, Sirocco or in the Sandbox.
  `test-bike-climb.js` rides at the places where it used to stop.
- **Plasma Bolts fire every 87 ms** (130 until 2027-01-02). A frame is 17 ms,
  so `again()` in `vehicles.js` takes the part of a frame by which one shot
  was late off the wait for the next. A full bar lasts about 4 s of firing;
  after that the shots come as the bar refills, 6 a second.
- **The buggy's gun** (2026-12-31) is one block of six railguns, three across
  and two down. One press fires all six. The beams run side by side, 0.75 m
  apart across and 0.45 m up and down, and each does 18 damage. Until
  2027-01-01 they were 0.25 m and 0.3 m apart; the originator asked for three
  times the width and one and a half times the height. A volley is now wider
  than someone on foot: it hits people up to 1.2 m to each side of the
  crosshair, with one column (36) or, when they stand between two, with two
  (72), so it takes two or three volleys to kill someone at full health. All
  six (108) hit only a vehicle: a hover bike seen from the side takes three
  volleys and a buggy six. There is no splash. Beside a wall that leans over
  the buggy, a beam whose barrel is in the wall starts just in front of it
  (`beside` in `public/vehicles.js`). A beam in the head counts double, as with
  any gun. The next volley comes 1 s later (2.5 s until 2027-01-02; the
  originator asked for one second), so someone on foot at full health dies
  1 to 2 s after the first volley, a hover bike 2 s and a buggy 5 s after it.
  Overdrive halves the wait, as with any gun. There is no magazine. The light lines on the barrels go out with a volley and come back
  as it reloads. The model is from Meshy
  ([how it was made](mocks/buggy-volley/README.md)); `public/buggy-gun.js`
  draws it, and `grid` in `public/vehicles.js` says where the barrels are.
- **The buggy's body and wheels** (2026-12-31) are models from Meshy, as large
  as the plain shapes before them, with the wheels, seats and gun in the same
  places ([how they were made](mocks/buggy-body/README.md)).
  `public/buggy-body.js` draws them.
- **The hover bike's body** (2026-12-31) is a Meshy model in the style of its
  guns, `public/bike-body.js`. How it was made is in
  [its own page](mocks/hover-bike/README.md). It has the size of the plain one
  it replaced.
- **The hover bike's jets** (2027-01-02, `public/bike-jets.js`): a stream of
  blue plasma out of each rear nozzle, the jetpack's own (`plume.js`) at 1.7
  times its size. They point straight back, as the engines do. With somebody
  on it who gives no thrust they are short and faint; they grow with the
  speed to half strength at 27 m/s, and a boost brings them to full strength,
  about 3 m long. A light on the ground goes with them. Nobody on it, no
  jets. On a phone, and with Dust from vehicles off, the shader does less and
  the light on the ground is left out.
- **The hover bike's gun, Plasma Bolts** (2026-12-31; it was called Bike
  Bolts), is a pair of alien pods in the style of the Energy Laser, one on
  each front fin. They fire in turn: magenta darts with three hooked blades,
  a flash like the claws round the muzzle, and a splash as wide as the
  damage reaches. Only the look, the colour and the name changed. The model
  is from Meshy (`agent/design/mocks/plasma-bolts`). The pods are in
  `public/bike-gun.js` and the shots in `public/bolts.js`.
- **Getting in and out** is E, the RIDE button on a touch screen, or Square
  on a controller. The hint appears within 2.6 m of a vehicle with a free
  seat, and the controls show for 9 seconds after getting in.
- **Camera.** The driver sees the vehicle from behind. A passenger looks out
  of their own eyes and fires their own guns.
- **Being shot.** Riders can be hit. The body takes hits of its own, and
  halves the splash damage its riders take. Riders of one vehicle cannot hurt
  each other.
- **A blast turns and tips a vehicle** (2027-01-02, question 1887; before,
  it only slid). The blast pushes the nearest point of the body. Beside the
  front or the back, that spins the vehicle; in the middle of a side it
  does not. The side that is hit rises. A rocket beside the front turns the
  buggy by about 50 degrees and the lighter bike by about 100, and tips
  them by 25 to 45. The buggy drops back onto its wheels after about a
  second. The bike swings back level. Neither ever lands on its roof. The
  gravity gun pulls, so it does all this the other way round. While a
  vehicle spins, its driver has less steering and the wheels slide, for half
  a second to a second. The shots of the Plasma Gun and Plasma Bolts are too
  weak to turn one. `public/tumble.js` has the numbers. Shots still hit the
  upright body, also while the vehicle is drawn tipped.
- **Health** was doubled on 2027-01-02, at the originator's word. A buggy
  takes 8 railgun hits, 7 rockets, 80 rifle bullets or 8 shotgun shots from
  close by; a hover bike takes half as many of each, and 4 rockets. One sniper
  shot (1000 damage) still wrecks either. What goes by a vehicle's health uses
  the share that is left: the ten bars the driver sees, the smoke below 40%,
  and bots, who get out below 25%.
- **Wrecks.** At no health it explodes for up to 95 damage. Its riders are
  thrown out beside it and are part of that blast. Whoever destroyed it gets
  the credit. A new one stands in its place 20 s later.
- **Running people over** hurts from 9 m/s in the buggy and 12 on the bike,
  and kills at about 25 and 31. The driver gets the credit.
- **A driver who pauses, leaves or loses the connection** is put down beside
  the vehicle, which rolls to a stop. A passenger stays in.
- **Left behind,** a vehicle goes back to its place after 30 s.
- **Bots** get in when they pass an empty one, two bots at a time at most.
  They drive the loop, shoot, and swerve at people just ahead of them. They
  get out after 25 to 55 s, or when the vehicle is nearly destroyed. They do
  not ride as passengers. The code is in `bot-drive.js`.
- **Where bots shoot from a vehicle.** The bike's pods do not turn, so a bot
  shoots at most 11.5 degrees (`fixed` in `public/vehicles.js`) to either
  side of the bike's nose. To hit somebody beside or behind it, it turns the
  nose to them, as fast as a person's bike turns, and rides on along the loop
  sideways or tail first. Until 2026-12-31 it shot in any direction while it
  flew straight on. The buggy's gun turns on its roof, so from there bots and
  people shoot any way. `tools/driver-aim.js` measures the angle.

The driver's own page moves the vehicle and reports where it is, as people on
foot do. With nobody or a bot at the wheel, the server moves it. Both run
`drive()` in `public/vehicles.js`. The rules are in `cars.js`, and the look
and sound in `public/garage.js`.

![the buggy's six beams, as its driver sees them](gulch/buggy.jpg)

![from the passenger seat](gulch/passenger.jpg)

![the hover bike's pods, in the Sandbox](gulch/plasma-pods.jpg)

![its shots](gulch/plasma-bolts.jpg)

## Adding a vehicle

Add its line to `KINDS` and its gun to `GUNS` in `public/vehicles.js`, its
shapes to `SHAPES` in `public/garage.js`, and list it in a level's
`vehicles: [{ kind, p, yaw }]`. The Sandbox lists every kind by itself, so a
new one appears there. Bots need a `track` in the level to drive.
