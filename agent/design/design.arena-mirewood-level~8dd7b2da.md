<!-- @scry.entry
id: design.arena-mirewood-level~8dd7b2da
kind: design
status: active
weight: 0.8
summary: >
  Mirewood, Arena's foggy, overgrown forest level: its landmarks and
  trails, how thick fog works (how far players and bots see), how bogs
  slow people, what is solid and what is only for show, and how the
  plants are drawn cheaply. Also: forest level, fog, bog, swamp, wading,
  level-forest.js, public/forest.js, public/fog.js, forest-art.js,
  test-forest.js, fog sight distance, wood, bogs, SIGHT, veil.
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "mirewood", "forest", "fog", "bogs"]
rationale: >
  Fog and bogs change rules that the browser, the server and the bots
  share, so the reasons have to be in one place.
applies: >
  changing the Mirewood level, giving another level thick fog or water
  that slows people, adding an effect with a shader of its own
seeded_questions:
  - "How far can players and bots see in Mirewood?"
  - "How do bogs slow a player?"
  - "Which plants in the forest stop shots?"
  - "How do I give an Arena level fog?"
extras:
  lifecycle: decided
@scry.entry.end -->

# Mirewood: a forest in thick fog

The originator, on a voice call on 2026-12-31: "This one would have, like,
a lot of trees and natural, like, overgrowth and stuff, and there'd be,
like, a heavy fog [...] So you can't really see in the distance. And then
there would also be, like, bogs or, like, water that when you walk
through, it slows you down."

The name, layout, sight distance and amount of slowing are ours.

## Layout

The forest is 132 m square, on sloped ground (`public/terrain.js`), with a
bank at the edge that nobody can climb or be thrown over. x is east, z is
south. In the fog nobody can see from one landmark to the next, so each
has a colour, and the mushrooms that glow beside the trails have the
colour of the nearest one.

| landmark        | middle     | colour | what it is for                             |
|-----------------|------------|--------|--------------------------------------------|
| sunken shrine   | 0, 0       | cyan   | metal floor 4 m up, stairs on two sides    |
| great stump     | -42, -40   | gold   | round top 4.4 m up, roots climb three sides |
| standing stones | 42, -38    | violet | ring of nine, cover all round an open middle |
| broken ruin     | -40, 38    | orange | walls of different heights and no roof     |
| fallen giant    | 14..54, 36 | green  | trunk to walk along over the widest bog    |

A ring trail joins the outer four and spokes run in to the shrine. No tree
stands on a trail. There are 14 pools, and some trails cross their edges,
so the short way is often the wet one. The blue health in the widest bog is
the reason to wade in.

`level-forest.js` places everything with a fixed seed, so the forest is
the same each time. Its test walks every trail both ways.

## Fog

A level may have `fog: { colour, near, far, sight }`, in metres. It is thick
when `far` is under 80; the rest of this section is about thick fog. Here
`far` is 38 and `sight` is 25. Levels without it keep the fog they had.

- **Players** see less the further they look, and nothing from 38 m on.
  Someone 20 m away is a small dim figure and someone 28 m away is all but
  gone.
- **Bots** neither see nor shoot anyone more than 25 m away, so
  they never see a person who cannot see them (`sees` in
  `sim.js`). Aim assist stops at the same distance.
- **Four bots when everyone plays for themselves** (`soloBots` in
  `level-forest.js`), however many people there are, and fewer once
  people and bots together would be more than 8. In the team modes bots
  fill up to 8 fighters. A number set in Settings wins over both.
- **Fog is measured to each point**, not straight ahead of the camera as
  three.js does it. With a 100 degree view the difference would show
  someone at the edge of the screen from 59 m.
- **Lights do not shine through.** Shots, trails, flames and glows fade
  out with the fog (`public/fog.js`). A new effect needs nothing: `veil`
  finds its material and adds the fading. Stars, planet, gates and spires
  are not drawn on a level with fog.
- **The view from above** (before joining, and the big screen) looks
  through a thin mist, with the treetops left out, or it would show only
  fog. Someone who can see the big screen therefore sees everybody.

Pictures: [a player 10, 20, 28 and 34 m away](mocks/mirewood/player-in-fog.jpg),
[the widest bog](mocks/mirewood/bog.jpg), [from above](mocks/mirewood/from-above.jpg).

## Bogs

A level may have `bogs: [{ x, z, r, y }]`, round pools whose water lies at
height `y` over ground that dips below it. `move` in `public/shared.js`
applies them, so the browser and the server agree.

| what someone does             | what happens                                     |
|-------------------------------|--------------------------------------------------|
| runs in the water             | 7.6 m/s instead of 18 (`BOG_SPEED`, 0.45)        |
| jumps in the water            | a low jump, as slow in the air until it lands    |
| crouches in the water         | no slower than wading                            |
| jumps over it from the bank   | full speed until landing in the water            |
| is thrown by a blast or a pad | full speed until landing                         |
| flies with a jetpack          | full speed (there is none on this level)         |
| has the speed power-up        | half as fast again, as on dry ground             |

Wading makes a splash that others hear, and rings on the water. Bots count
a stretch of bog as 2.2 times as long when they choose a way (`paths.js`),
so they go round a big one and cut across a small one.

## Solid, or only for show

Solid, for people and shots: the ground, trunks, dead trunks in the water,
fallen logs, boulders, standing stones, the stump with its roots, the
giant, and the metal ruins. Logs are low enough to run over.

Only for show: ferns, grass, bushes, reeds, lily pads, leaves, boughs,
vines, moss, mushrooms, and the rocks and trees behind the edge. They
can hide a crouching player from other people, but not from bots.

## How it is drawn

The server sends only where the solid things are (`wood`). The browser
draws those and grows everything else itself, from a fixed seed, with
pictures it paints on a canvas; nothing is downloaded. Plants of one kind
are one draw for each 27 m square, and squares beyond the fog are skipped.

## Guns

Fights are close, so the pickups are close-range ones: shotguns, Range
Beam, Seismic Pulse, gravity gun, grenades, assault rifles and a plasma gun.
There is no sniper. The jetpack, Overdrive and speed power-ups are not here,
because the originator has not asked for them on this level.
