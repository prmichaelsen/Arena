<!-- @scry.entry
id: design.arena-mirewood-level~8dd7b2da
kind: design
status: active
weight: 0.8
summary: >
  Mirewood, Arena's foggy, overgrown forest level: its landmarks and
  trails, how thick fog works (how far players and bots see), how bogs
  slow people, what is solid and what is only for show, and how the
  plants are drawn cheaply, and the wooden walkways 18 m up in the trees
  with their four ways up of two trick jumps each, hexagon platforms
  and low floor lips up there, the solid hull under the shrine, and the room setting
  Leaf Landing, which lets people jump up through the leaves and stand on
  them, with Land Assist at their edges. Also: leaf-assist.js,
  bot-leaves.js, leaf landing, leaf bunches, one-way platforms, crouch on
  leaves, leaf-landing.js, forest-plan.js, treetops, top
  canopy, treetops.js, tree walkways,
  tree platforms, trick jump, shelf fungus, tree-walks.js, hex-deck.js, hexagon platform
  7.6 m, slats, floor lip 0.3 m instead of rails, forest level, edge wall,
  old stones 3 to 7 m high, various heights, invisible barrier, forest-bank.js,
  rocket jump onto the wall, dense forest at the edge, death bog, forest-wall.js,
  forest-edge.js, map boundary,
  King of the Hill circle 6.25 m, fog, bog, swamp, wading,
  level-forest.js, public/forest.js, public/fog.js, forest-art.js,
  test-forest.js, fog sight distance, wood, bogs, SIGHT, veil.
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "mirewood", "forest", "fog", "bogs", "topic:leaf-landing", "leaf-landing"]
rationale: >
  Fog and bogs change rules that the browser, the server and the bots
  share, so the reasons have to be in one place.
applies: >
  changing the Mirewood level, giving another level thick fog or water
  that slows people, adding an effect with a shader of its own, moving a
  tree walkway or a way up to one, changing the height of the hills,
  changing the trees or their treetops, changing where people can stand in
  the trees, changing the wall at the edge or what lies outside it
seeded_questions:
  - "How far can players and bots see in Mirewood?"
  - "How do bogs slow a player?"
  - "Which plants in the forest stop shots?"
  - "How do I give an Arena level fog?"
  - "How do players get up to the walkways in Mirewood's trees?"
  - "Which trees on Mirewood have a canopy on top?"
  - "mirewood tree walkways height lips fall damage"
  - "How wide are the platforms round Mirewood's trees?"
  - "Can players stand on the leaves in Mirewood?"
  - "leaf landing one-way platforms mirewood"
  - "Does Land Assist work on Mirewood's leaves, and what do bots do there?"
  - "What lies outside Mirewood, and can players get out?"
  - "mirewood edge wall rocket jump death bog"
  - "Was there an invisible wall at the edge of Mirewood?"
  - "Can people walk through the shrine in the middle of Mirewood?"
  - "shrine hull solid hull-plan.js seismic pulse"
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
bank of stones of different heights round it that a rocket jump gets people
onto (see [The edge](#the-edge)). x is east, z is south. In the fog nobody
can see from one landmark to the next, so each
has a colour, and the mushrooms that glow beside the trails have the
colour of the nearest one.

| landmark        | middle     | colour | what it is for                             |
|-----------------|------------|--------|--------------------------------------------|
| sunken shrine   | 0, 0       | cyan   | metal floor 4 m up, stairs on two sides, a solid hull under it |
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

**The shrine's hull.** Under every wide floor with no floor below it the game draws a
ribbed hull that narrows to a needle (`public/hull-plan.js`). The shrine's floor hangs
so low that the hull fills the space under it, and until 2027-01-02 it was only a
picture: people walked through it. The originator wanted it solid (question 1860). Now
`hullSolids()` lays boxes of the same shape, at most 0.3 m off what is drawn. The
outermost half metre of each rib, over people's heads, stays a picture, because a ledge
there would be a way up without the stairs. People go round the shrine or over it. The
Seismic Pulse lay inside the hull and now lies beside the shrine, at 1.2, -10 on the
trail to the north. Two places where people start in Advance moved a few metres, and bots
have a short way out from behind each flight of stairs. `test-shrine-hull.js` checks it,
and `node test-shrine-hull.js list <level>` names what is drawn on a level and not solid.

**King of the Hill.** Its circle is 6.25 m wide to each side, as on most
levels since 2027-01-02. Mirewood had it a day earlier, because the originator found 12.5 m too big here. Its seven
places (`hill-places.js`) are dry, with no jump pad in them, no wall through
them and no tree near the middle. The one in the south-east is south of the
widest bog, because nothing that is dry and wide enough is left beside the
fallen giant.

## The edge

The originator, on a voice call on 2027-01-01: "you should be able to
actually rocket jump, uh, up onto the immediately surrounding walls", "make
the wood, wood forest so dense and so tall that they can't actually jump
over it", "really intense fog that they can't see through", and past that "a
death bog that they, uh, if they fall in, they take, uh, uh, 50 damage every
second till they die."

Seen from the side, from the forest on the left to the outside on the right:

```
                        150 m | | | | | | |
                              | | | | | | |
                              | trees, all |
   a rocket jump              | one solid  |
   rises 12 m                 | | fog | | |
                      __      | | | | | | |
                     |  |__ __| | | | | | |
   forest floor      | stones | | | | | | |  death bog, without end
   ________..----""" | 3-7 m  | | | | | | |~~~~~~~~~~~~~~~~~~~~~~~~~
   metres from the   66       69           82
   middle
```

- **The stones** (`public/forest-bank.js`) are the edge the level was made
  with: 204 of them, 51 on each side, each 3.0 to 7.0 m over the ground at its
  foot and 5.1 m on average, 3 m deep, with ivy on their faces. Until
  2027-01-02 an undrawn box stood in the same place, from the ground up to 40,
  so that nobody got onto them. For a few hours on that day a level wall of
  stone blocks stood there instead. The originator wanted neither: "I swear the
  walls used to be various heights but just had an invisible wall" (question
  1859). So the stones are back where they were, to the centimetre, and only
  the undrawn box is gone. `wallOf()` in `forest-wall.js` makes each of them
  solid, as wide as it is drawn.
- **A rocket jump** gets people onto them all the way round, and costs 14
  health. Even the highest is cleared by more than a metre. With the room
  setting Leaf Landing the leaves are another way up.
- **A jump alone** rises 3.1 m. That is enough for at least ten of the
  stones, and from stone to stone people get on to most of the others. From
  the stones they can jump to two of the four platforms half way up the trees,
  the one in the east and the one in the south, but not to the walkways. The
  heights are the originator's to change.
- **The corners** have a tree each, because the stones leave a gap there that
  somebody could fall into.
- **The trees** behind them are one solid in the rules, 13 m deep and 150 m high.
  Whoever fires rocket after rocket at them, aiming down, climbs them. With 150
  health that gets one to 108 m since 2027-01-02, when a rocket jump began to
  cost half. Before that it was 56 m, as high as the trees then were. The highest
  leaves beside them, for Leaf Landing, hang at 28 m.
- **The fog in them** is drawn by how far past the wall a thing is
  (`hazy()` in `public/forest-edge.js`), so nothing is seen past about 5 m in.
  Sight inside the forest is not touched by it.
- **What it costs.** One drawing in a phone-sized window, before and after, in
  turns, on a box without a graphics card: 3% less in the middle of the map, 5%
  less in front of the wall, 4% more on the wall looking out and 14% more
  looking along it. That was measured with the wall of stone blocks. These
  trees have their light worked out beforehand
  (`lit()`). With the level's own lights the same two views cost 29% and 27% more.
- **The death bog** (`deathBog` in a level, `public/death-bog.js`) is
  everywhere outside. It takes 20 health after every full second, so somebody
  with full health dies after 5 seconds. It was 50 until the originator said on
  2027-01-02: "let's make the death bar do twenty damage per second instead of
  fifty." The rate is a number of its own, apart from the blizzard's. People
  wade through it as slowly as through any bog.
  Nobody gets the kill, in any match mode, and neither a Titan nor the
  infected are tougher against it. A flag, a relic or a bomb dropped there goes
  back. Whoever is in it sees 9 m. The Sandbox has a pool of it behind the
  start, on the left.
- **Bots** have no way that leads onto the stones, and none of them fires at its
  own feet to jump. In 72 matches of three minutes with eight bots, one of
  them was up there five times, for less than a second each time.

`test-forest-edge.js` checks all of this with the game's own movement and
rockets.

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

## Walkways in the trees

The originator, on 2026-12-31: "kind of like wooden walkways between trees
that you have to do a trick jump to get up to [...] You can get up to it
from several areas", with "very thin or very short thin rails so that you
don't fly off". He set the height at 15 to 20 m and two jumps by way of a
platform half way.

`WALK` in `level-forest.js` is a chain of ten great trees from the
north-west to the south, past the shrine. Planks join them at a height of
18, which is 15 to 19 m over the ground. `CLIMBS` are the four ways up. Each
is the same shape, turned (`tree-walks.js`):

| step          | from                    | onto                                | and it throws them to           |
|---------------|-------------------------|-------------------------------------|---------------------------------|
| first jump    | the ground              | a fungus 2 to 3 m up, on a stem     | a platform, 9 m over the ground |
| second jump   | that platform's open side | a fungus 2.2 m higher, across a gap of 5 to 6 m | the walkway              |

```
   walkway 18 m  ====[D]====
                      ^
                      | thrown
        fungus 12 m  (o)|A|  <- - jump - -  [B] platform 10 m
                        |A|                  ^
                        |A|(o) fungus 3.5 m -+ thrown
    ground  ____________|A|_|_____ <- jump ________
```

- **Why a fungus that springs.** A jump rises 3.1 m here (jump 10,
  gravity 16), so two plain jumps end 6 m up. The fungus is a jump pad
  (`shelf: true`) on a solid too high to step onto, so it takes a jump to
  set it off and nobody is thrown by walking past or under it.
- **How hard.** The trunks with fungi are wider than the others and stop
  whoever jumps at them a little from the side. Of people who run, jump and
  never turn on the way, about 80% make the first jump and 85% the second.
  A fungus throws everybody to the same spot, wherever on it they land, but
  who holds a key pulling away from it can miss the platform.
- **Where.** One way up is 11 m from each team's flag. The one in the north
  is 55 and 61 m from the two flags, the one in the south 65 and 78 m.
- **Platforms and lips** have a section of their own, below.
- **A fall does no damage,** as everywhere in the game.
- **Leaves keep away** from a strip 7 m wide on both sides of a walkway
  (`leafless` in `public/walks.js`), so that people on it and on the ground
  can see each other. Only the leaves on top of each trunk are there. Trunks under a walkway end below it. Trunks near one
  end at 22.5 or higher, or their tops would be perches to jump to.
- **Bots** know the ways up and down (`hops`) and use them now and then.
  They see and shoot someone on a walkway, and from it, as far as the fog
  allows: 25 m.
- **A rocket jump** straight under a walkway can also just reach it, for
  about 20 health.
- **After a change to the ground** run `test-tree-walks.js`. The first
  fungus and the platform follow the ground, the walkway stays at 18.

### Hexagon platforms and floor lips

The originator, on 2027-01-01, asked for the platforms round the trees to
be "a little wider and also hexagonal", with slats that "spiral out in a
hexagonal shape" and "one wood slat at the end of each [...] like it's
capping it off"; and for "floor lips that just keep you from walking over
the edge without jumping" in place of the rails.

- **Size.** Every platform, on the walkways and half way up, is a regular
  hexagon 7.6 m from side to side and 8.8 m from corner to corner. The
  squares before were 6.6 m. 7.6 m leaves 2.6 m between the trunk and the
  edge, as wide as a walkway, so nobody has to squeeze past a tree.
- **Slats.** 42 go round the trunk one after the other, each along the next
  side and against the end of the one before it, so they wind outward in seven
  turns. Six more, as long as the sides, cap the edges off. All are about
  0.4 m wide. `slats()` in `public/hex-deck.js` works them out.
- **Solid.** Solid things are boxes that lie square to the map. Ten of them,
  one inside the other, make a hexagon whose slanting edges go in steps of
  0.38 by 0.22 m, at most 0.1 m off the edge that is drawn.
- **Where walkways come in.** They still run due east or due south and are
  2.6 m wide. One to the east or west meets a flat side. One to the north or
  south would meet a corner, so it runs about 1.9 m beside the trunk and
  meets the slanting side there.
- **Lips** are boards 0.3 m high and 0.14 m thick along every edge, where the
  rails were 0.75 m. They are as high as the lips on the ice level's bridges.
  Right behind one you see the ground from 8 m out on; behind a rail it was
  12 m. Whoever walks, runs or slides into one stays on the floor, a jump
  goes over it, and who comes in from outside is let through, as the fungi
  throw people in over them. Shots stop at them. They are `lips` of the level
  (`public/lips.js`) with `board: true`, because a low box would stop nobody:
  the game lifts whoever runs at it over it.
- **Open side.** The platforms half way up have no lip on the side where the
  second jump starts.

`test-hex-deck.js` runs at every metre of every lip and lets people wander
about up there.

## Solid, or only for show

Solid, for people and shots: the ground, trunks, dead trunks in the water,
fallen logs, boulders, standing stones, the stump with its roots, the
giant, and the metal ruins with the hull under the shrine. Logs are low enough to run over.

Only for show: ferns, grass, bushes, reeds, lily pads, leaves, boughs,
vines, moss and mushrooms. They
can hide a crouching player from other people, but not from bots.
With Leaf Landing on, leaves hold people up, from above only.

## Leaf Landing

The originator, on 2027-01-02, about the flat bunches of leaves that stick
out of the branches: "you can jump from underneath those and [...] go
through them. But if you, uh, fall on top of them, you land on them. So then
people could actually like run around in the trees, and you could shoot
through them."

It is a room setting, **Leaf Landing**, and off unless the host ticks it
(`leaflanding` in `public/dials.js`, the rules in `public/leaf-landing.js`).

| what someone does                 | what happens                                       |
|-----------------------------------|----------------------------------------------------|
| comes up under a bunch            | passes through it                                  |
| falls onto a bunch                | lands on it, and can walk, run and jump            |
| walks to where two bunches overlap | steps onto the next, up to 1 m higher or lower    |
| walks or jumps over the edge      | falls: this is the way down                        |
| crouches on a bunch               | stays on it, as on any floor                       |
| shoots, up or down                | every shot, rocket and grenade passes, as without  |
| comes in a little short of a bunch | lands on it, with Land Assist on (below)          |
| is a bot                          | the same, and gets down again after 3 s            |

- **Crouch** dropped people through for the first minutes. The originator
  had not asked for that, and called it a bug on 2027-01-02: "When you
  crouch when you're standing on a leaf, you fall through."
- **Land Assist** works on leaves since 2027-01-02 (question 1808,
  `public/leaf-assist.js`). The originator: "if you land close to a leaf
  bunch and a little below it, like as long as you're coming at an angle
  that's like topwards, then you should still be able to land on it". The
  margins are those of crates: up to 0.5 m under the top and up to 0.3 m
  beside the edge. A crate's side stops whoever falls against it. Leaves
  have no side, so here somebody has to be falling and moving towards the
  middle of the bunch at 2 m/s or more (a run is 18), and not steering away.
  Whoever jumps straight up under a bunch and does not get through falls
  back as before. Who runs and jumps into one from below and ends less than
  0.5 m short of the top gets onto it. Of 3000 jumps from bunch to bunch in
  the test, 1492 end on leaves with it and 1221 without.
- **Bots** fell through leaves until then. Now they land like people
  (`bot-leaves.js`). Their paths know nothing of leaves, so they get there
  only by a fall, a throw or a jetpack. After 3 s they run over the nearest
  edge and fall past the bunches below. Without that one ran about in a
  treetop for 19 s, and snipers made a perch of it.
- **Which leaves.** All that are drawn: about 1,000 bunches at the ends of
  boughs, 3.4 to 13 m over the ground, and about 1,370 in the treetops.
- **The top** of each is a flat oval, tilted as the bunch is drawn (17
  degrees at most), 0.43 of its width from the middle to the edge. Feet are
  0.12 m from the drawn leaves on average.
- **Where they are.** `public/forest-plan.js` works it out from the fixed
  seed, without three.js. The page draws from it and lands people with it.
  The server lands bots with the same file, so it has the same tops. Dashes,
  creatures and the moves bots try out beforehand pass through leaves.
- **Getting up.** A jump rises 3.1 m, so from flat ground nearly every bunch
  is too high: a running jump reaches 14 of them, and from the stones, logs
  and ruins another 65. From those, jumps lead to 97% of all bunches inside
  the map. At a jump height of 150% a running jump reaches 120.
- **The walkways** can then be reached without the fungi, in 5 jumps at
  least. Nothing that a mode needs is up there, and the four ways up work as
  before (`node test-tree-walks.js leaves`).
- **King of the Hill.** Over three of its seven places one bunch hangs so
  low (4.6 to 5.4 m) that someone standing on it is still in the circle.
- **The Sandbox** has it at the three trees of its walkway, 12 m up and
  higher: take the jetpack.

## How it is drawn

The server sends only where the solid things are (`wood`). The browser
draws those and grows everything else itself, from a fixed seed, with
pictures it paints on a canvas; nothing is downloaded. Plants of one kind
are one draw for each 27 m square, and squares beyond the fog are skipped.

## Treetops

The originator, on 2027-01-01: "we need to make sure every tree in mirewood
has a top canopy". `topLeaves` in `public/treetops.js` hangs leaves over the
end of every trunk, and `test-treetops.js` looks at each one. `node
test-treetops.js list` counts the trees by where they stand.

| tree                              | leaves on top                                     |
|-----------------------------------|---------------------------------------------------|
| in the forest                     | one bunch over the end, two lower ones            |
| beside a walkway                  | two bunches, none lower than the end of the trunk |
| right under a walkway             | a flat one below the planks, two lower ones       |
| holds a walkway or platform       | two wide bunches, over its boughs                 |
| dead, in a bog                    | two small, dull bunches                           |

Trees in the forest had four bunches, hung at any height from 10 to 19 m,
and now have the lower two, so that there is about as much to draw as before.
Nothing of it is solid. The view from above leaves all of it out, as before.

## Guns

Fights are close, so the pickups are close-range ones: shotguns, Range
Beam, Seismic Pulse, gravity gun, grenades, assault rifles and a plasma gun.
There is no sniper. The jetpack, Overdrive and speed power-ups are not here,
because the originator has not asked for them on this level.
