<!-- @scry.entry
id: design.arena-ice-level~ab1392ab
kind: design
status: active
weight: 0.8
summary: >
  The plan for ArenaCraft's ice level, called Ice Caverns in the game
  for now (perhaps Hive Nest later), being built on dev
  only, a piece at a time: two winding ice canyons
  20 m wide, four ice bridges of which two are closed tunnels, a labyrinth
  10 m under the south canyon, thin ice in six places that can be seen through and not
  shot through, a small cave with a firing ledge over the cavern that one can leap to and not from, a cavern with two crossing bridges and two crow's nest
  ledges, all four with thin low lips that keep people from sliding off, and four crouch tunnels that bots crouch through as well, two of which climb from the canyons to the bridges. 230 by
  180 m, two unlike halves. Has the layout, running times from both bases,
  what the game lacks today, match modes, how bots crouch and what the
  test asks of them, frame cost, names and the build plan. The look is half
  glacier, half nest (question 1677), and is built; how is under "The look". All seven rough 3D pieces are accepted. Says which piece is in the game and how the next is added. Also:
  level-ice.js, in the vote between matches, bots crouch,
  secret tunnels, sloped tunnel floor, no steps in a crouch tunnel, tunnel up to a bridge, climbing crouch tunnel, third person in a tunnel, ice level, Ice
  Caverns, rename, Ice Caves, Hive Nest, Crevasse, asymmetric map, labyrinth, thin
  ice, translucent wall, pane, crouch tunnel, grappling hook, pit, crow's
  nest, nests for the creature, no eggs, live larvae, rough STL chunks, blockout, lip, rail, wedge, wider bridges, cavern fog, blue pit, haze, cave,
  firing ledge, perch, meltwater, window taken out, window back along the passage, sheet of thin ice, slanted pane, outside the map,
  bots on the bridges, Overdrive on the lower bridge, power-up, guns, pickups, where the guns lie, Energy Laser on the crest, bots leave a nest, exits, endless ice, blizzard, map edge, 10 damage a second, Return to map, glare, white bridge, too bright, balance, share of wins, bots stand still, steep foot of a wall, wayOut.
tags: ["topic:arena", "arena", "topic:level-design", "level-design", "ice-level", "ice", "topic:teams", "teams"]
rationale: >
  The originator wants to see and accept the plan, the look and each rough
  piece before that piece is built in the game.
applies: >
  building the ice level or a rough model of it, answering what it will look
  like, adding a wall that can be seen through, making a level with two
  different halves fair, putting tunnels under a level, teaching bots to
  crouch, building a tunnel that is crouched through, moving the firing ledge
  or a bridge in the cavern,
  changing the blizzard or the ice outside the map, the level being too bright
seeded_questions:
  - "What is planned for the ice level, and is it built?"
  - "How big is the ice level compared with Sunder and Sirocco?"
  - "How does thin ice stop shots but not sight?"
  - "How do players get onto the crow's nest ledges?"
  - "How do bots get off a crow's nest ledge, and why did they jump off the big bridge?"
  - "How are two unlike halves kept fair?"
  - "Is Ice Caverns fair to both sides?"
  - "Why did bots stand at the foot of a wall on the ice level?"
  - "Do bots go through the crouch tunnels?"
  - "Why must a crouch tunnel that climbs have a smooth floor?"
  - "Which pieces of the ice level are in the game?"
  - "How do I add a piece to the ice level?"
  - "ice level layout canyons cavern labyrinth"
  - "bots crouch secret tunnels"
  - "Why do people not catch on the walls of a slanted tunnel?"
  - "Is crouch tunnel 2 of the ice level built?"
  - "ice level build plan wakes chunks"
  - "Why did people run over the hole in the canyon's floor?"
  - "Are there eggs in the nest on the ice level?"
  - "How is the ice level's look made, and what does a frame of it cost?"
  - "How wide are the bridges in the ice level's cavern?"
  - "What keeps people from falling off the ice bridges?"
  - "Why can nobody jump from the firing ledge to a bridge?"
  - "Where did the window onto the ice bridges go?"
  - "Which wall of the passage to the firing ledge is thin ice?"
  - "Which guns lie on Ice Caverns, and where?"
  - "What is the ice level called in the game?"
  - "Does Ice Caverns come up in the vote between matches?"
  - "What is outside the ice level, and where does the blizzard begin?"
extras:
  lifecycle: decided
@scry.entry.end -->

# The ice level: a plan

The level is called Ice Caverns in the game (see "Names"). All of the layout is in the game, on dev only (see "What is in the game"). The
originator, on a voice call on
2026-12-31, asked for "an ice level that has a lot of almost like ice
canyons, like, that are maybe 20, 25 meters wide and kind of winding, and then
some ice bridges over them, like ice tunnels, a spot where you go underneath
the map and there's a labyrinth of tunnels", with thin ice to see through, "a
big bridge over a cavern, and then below that there's another bridge
perpendicular over that same cavern", crow's nest ledges, no grav lifts there,
and small tunnels to crouch through. On 2027-01-01 he added: "bots should be
able to crouch and go through the secret tunnels." He wants it about Sunder's
size "maybe a little smaller", and "it's gonna be asymmetric". The layout and
the numbers below are ours.

![plan](ice-level/plan.png)

The same as text, north at the top. One letter is 3.3 m wide and 6.9 m high:

```
###########++++++++++++++++++++++++++++++++++++++T+###################
#########+++###########...####++###########...###TT###################
########++###########........#++#########........TT###################
######+++##########...........++#######..........TT###################
####+++##########.............++.###.............TT..#################
##+++##########.........###...++...........###...TT....###############
##++##................#######.++.........########TT.........##########
##++#...............##########++.......##########TT...c..........#####
##++#..........#..###########+++#ooo#############T+##c............####
##++#......######..########+++o##   ||   ########++#c#######.......###
##++#......######..#####+++##       ||    n #####++c######---...EEE.##
##++.......######...###++###        ||        ###++####-------.EEEEE.#
###++.....########..---++--===================--c++-#------###..EEEE##
###WWWW..---------..---++--===================---++-..--######....++##
##WWWWWW-------########++###        ||        ###++##..#######.....++#
###.WWW..###############++c##  n    ||      #####++###..####.......++#
###......#################++#####   ||   #######++#####..##.......#++#
####......#############...##+T#############...##++######.........##++#
####........#########.......#T##########.......+++######........##+++#
######.......#####...........T.#######.........+++#####........###++##
#######........#.............T...###...........+++..#........####+++##
#########..............###...T............###..+++.........####+++####
##########...........########T..........#######+++.......####+++######
############......###########T#.......#########+++.....####+++########
#############################T####.############+++#######+++##########
#############################T++++++++++++++++++++++++++++############
```

`W` `E` bases, `.` canyons and clefts, `-` roofed approaches, `=` big bridge,
`|` lower bridge, `n` crow's nest ledges, `+` ways on top of the ice, `T`
tunnel bridges, `c` crouch tunnels, `o` the cave
and the firing ledge, `#` solid ice. The labyrinth lies under
the south canyon and shows only on the picture.

## Size

|                    | this level             | Sunder               | Sirocco            |
|--------------------|------------------------|----------------------|--------------------|
| length by width    | 230 by 180 m           | 250 by 200 m         | not a rectangle    |
| seen from above    | 41,400 m²              | 43,000 m² of ground  | 74,600 m² of ground |
| floor to run on    | about 23,700 m²        | 43,000 m², and its decks | 60,600 m²      |
| lowest to highest  | 22 m, and the drop     | 26 m                 | 23 m               |
| longest clear view | about 115 m, before cover is put in | 174 m   | not measured       |

The outline is a little smaller than Sunder's. The floor is about half of
Sunder's, because much of the block is solid ice. We expect people to meet
more often than on Sunder, and would let bots fill it up to 8 fighters, not 10.

## Heights

```
  +12 m   on top of the ice, the four bridges over the canyons
   +6 m   west base
   +2 m   north nest
    0 m   canyon floors, roofed approaches, big bridge, east base
   -4 m   south nest
  -10 m   lower bridge, labyrinth
          nothing below
```

## The seven things asked for

**1. Winding canyons.** Two canyons, 20 m wide with walls 12 m high, run from
base to base. They swing from side to side by more than their own width, so
nobody can look along more than one stretch: the longest view is about 115 m,
and blocks of fallen ice break that up. A narrow cleft joins each to the
middle: the west cleft to the north canyon, the east cleft to the south one.

**2. Ice bridges and tunnel bridges.** Four bridges cross the canyons 12 m up.
Bridges 1 and 4 are open arches, 8 m wide. Bridges 2 and 3 are closed tunnels
of ice, 6 m wide, with thin ice in their sides. Ledges on top of the ice, 7 m
wide, join them. The west base has the stair to the northern ledge, and the
east base the stair to the southern one. Ridges of ice between the two ledges
keep people from shooting across the whole level up there.

**3. The labyrinth under the map.** Tunnels 4 m wide and 3.5 m high lie 10 m
below the south canyon, on about 90 by 40 m. There are no dead ends. In the
middle is a chamber 12 m wide. Ways in: a ramp from the south canyon on the
west side, another on the east side, the south end of the lower bridge, and a
hole in the canyon floor that leads down only. The lower bridge's north end has
a stair up into the north canyon.

**4. Thin ice.** Panes 0.5 m thick, in five places (`b` to `f` on the
picture): twice in the floor of the south canyon with the labyrinth under it,
in the sides of both tunnel bridges, and in one wall of the labyrinth. The next
section says how they work. Another, `a`, was a window from the north canyon
into the cavern. The originator had it replaced by a cave and a ledge on
2027-01-02, and later that day had the wall between that passage and the cavern
made of thin ice (see "The cave and the firing ledge").

**5. The cavern.** An oval 64 by 54 m with a roof 16 m above the big bridge.
The big bridge is 12 m wide and crosses it from west to east. The lower bridge
is 9.6 m wide, 10 m further down, and crosses from north to south. In the
north, where the way up turns off to the east, the corner beside the lower bridge is
filled up with a wedge of ice, so that one runs straight across it. In the south,
where the labyrinth begins, there is none.

**6. Crow's nest ledges.** Two ledges of 5.2 by 5 m, each room for two or three
people, one on the north wall and one on the south wall. There is no grav lift
or jump pad in the cavern.

**7. Crouch tunnels.** Four, 1.2 m wide and 1.3 m high: two between places on one way,
and since 2027-01-02 two that climb (see "The two climbing tunnels"). A straight tunnel
of that size, 20 m long, was tried with the game's own movement: someone
crouched gets through, and someone standing cannot get in. Bots use both
tunnels too (see "Bots").

Tunnel 1 also goes down 10 m, and its floor has to be a smooth slope. With
steps, even of 13 cm, someone crouched gets down it and not up again: to climb a
step the game lifts a body by a metre, and the roof is in the way. On a slope
they got through both ways. It is level up to the walls of the two rooms it joins.

| tunnel | joins                                                   | through it | the way round |
|--------|---------------------------------------------------------|------------|---------------|
| 1      | west end of the big bridge and the labyrinth            | 4.2 s      | 9.2 s         |
| 2      | east end of the big bridge and the north canyon         | 5.0 s      | 6.5 s         |

### The two climbing tunnels

They are in the game, on dev: `ice-climb-tunnel.js`. The originator, 2027-01-02: "either the
tunnel gets you to, uh, a height advantage or the tunnel lets you get between objectives
quicker." He named where each begins and that it goes up to the nearest bridge (question
1917). Places are X, Y, Z.

|                       | tunnel 3                                 | tunnel 4                              |
|-----------------------|------------------------------------------|---------------------------------------|
| lower mouth           | 4.2, 0, 48.1: north wall, south canyon   | 4, 0, -61.1: north wall, north canyon |
| upper mouth           | -13.5, 12, 36.6: in front of bridge 2's north end | -8.8, 12, -78: beside bridge 1's north end |
| length, slope         | 21 m, 32 degrees                         | 21 m, 32 degrees                      |
| through it, crouched  | 2.7 s either way                         | 2.7 s either way                      |
| canyon bend to bridge | 4.6 s, before 22.6 s                     | 4.6 s, before 18.7 s                  |

- **Tunnel 3 climbs over the labyrinth,** where the ground is 10 m down. Its floor is a smooth
  slope of its own, a `slot` with a `bed` (`public/slots.js`), not ground and not steps.
- **Each opens in a wall,** so there is no new ledge, and no leap that was not there before.
- **The boxes of a sloped roof lie higher than the roof people touch.** In tunnel 1 they did not, and
  whoever jumped in there was put out on top of the ice. That is repaired.
- **In third person the camera stays in the tunnel's smooth outline** (`within()` in
  `public/third.js`): behind you while you look along it, close to your head while you look across.
  Before, it jumped by up to 2.7 m from one picture to the next. `test-low-tunnel-camera.js`
  checks all four, and the Sandbox's two.

## What has to be added to the game

| needed for            | today                                                  | what the plan adds |
|-----------------------|--------------------------------------------------------|--------------------|
| crouch tunnels        | Crouching works: 1 m tall, at half speed. Nobody stands up under a low roof | nothing for people. Tunnel 1 gets sloped ground for a floor, not steps |
| crow's nest ledges    | No grappling hook. A running jump carries 22 m on the level and rises 3.1 m | nothing, if they are reached by a leap |
| thin ice: shots       | Every box stops shots and bots' eyes                    | a box that is drawn see-through (built) |
| thin ice: blasts      | Blasts reach through any wall                           | a blast does not reach through a pane (built) |
| rooms under ground    | Sirocco's bunkers have them: dug out of the ground, closed with boxes, with their light worked out | the same, over a larger area |
| bots in crouch tunnels | Bots never crouch, and their routes need full height   | routes that say where the roof is low, and bots that crouch there. In the game, on dev: `crawl.js` |
| a drop that kills     | Falling 12 m below the lowest floor does                | nothing |

Player size and jump height are settings of a room now. Size does not matter to
the crouch tunnels: walls and roofs stop everyone as if they had the normal size.
Jump height matters to the nests: at half of it nobody rises the 2 m to the north
nest.

### Thin ice

It is in the game, on dev: a box marked `pane`, drawn by `public/thin-ice.js`. A sheet
that lies aslant is a row of thin boxes marked `sheet` as well, drawn in one piece.
`test-thin-ice.js` fires every gun at somebody behind one. The Sandbox has a pane with a
dummy behind it, on the left past the row of guns.

- **Shots stop.** A pane is an ordinary box to the game, so bullets, beams and
  rockets end there. Aim assist does not pull through it either.
- **A bouncing Railgun shot comes back.** A host can turn on that the
  Railgun's shot bounces off surfaces; it is off unless they do. A pane
  counts as a surface, so the shot does not go through there either.
- **Blasts stop too.** Today a rocket that bursts on one side of a thin wall
  hurts whoever stands behind it. He said "you can't actually hit them", so a
  blast, and the gravity gun's pull, must not pass a pane. That is a new rule
  for panes only. Each gun gets a test that fires at somebody through one.
- **People see through it.** The pane is drawn light blue with frost on it, and
  whoever is behind it shows as a dim figure. There is no real blur, because that
  would need the scene drawn twice.
- **Bots do not see through it.** They would otherwise turn to face people they
  cannot hit.
- The Sandbox gets a pane and a crouch tunnel as well, as the repo's rules ask.

### Lips along the edges

The originator played the cavern on 2027-01-02 and found it hard to stay on the
ledges after a leap, and easy to fall off the bridges. Both bridges are 1.2 times as
wide since then, the nests 1.3 times as long and as wide, and every edge has a thin
lip of ice, 30 cm high and 14 cm thick (`public/lips.js`, a level's `lips`).

- **It holds who runs or slides,** at any angle, and no one who jumps. Nowhere is a gap
  left for a drop: a jump goes over it. A dash goes over it too.
- **It is a rule of the game, not a box.** A box as low as that stops nobody, because
  the game lifts whoever runs at it by up to a metre. Shots pass.
- **It works from the inside only,** so who leaps in from outside is not held back.
- **Who runs into it and jumps within 0.2 s keeps the run-up.** Otherwise a jump a
  moment too late would fall short of the nests.
- In 1,350 leaps to the nests with the key held all the time, 1,044 land and 1,024 stay
  on. On the same ledges without lips 574 stay (`test-lips.js`).
- The Sandbox has one along the edge of the orange deck.

### The cave and the firing ledge

It is in the game, on dev: `ice-perch.js`. The originator, on 2027-01-02, about the
window: "instead have a tiny little cave there, a little depression that you can walk
into, and then when you walk to the right ... you can actually walk out onto a little
ledge, where you are able to fire, but it's too far to actually jump to the bridge ...
But the other direction, the high bridge can jump and land there."

- **The cave** is 3.8 m wide and lies where the window was. A passage 2.8 m wide and
  3.5 m high leads from it to the right, through the ice, to an open ledge of 4.4 by 5 m
  in the cavern's north-west wall. From the canyon to the ledge it takes 3.2 s.
- **The passage's wall towards the cavern is one sheet of thin ice,** 16.5 m long, 3.5 m high
  and 40 cm thick, without posts. It begins where the passage leaves the cave, at
  (-0.8, -28.9), and ends on the ledge, at (-16.1, -22.9). The originator, 2027-01-02:
  "the wall that faces the ice cavern, um, bridges should be a transparent sheet of ice."
  It follows the rules under "Thin ice": people see through it both ways, and shots, blasts,
  people and bots' eyes end at it. There is no sill outside it, as somebody who landed
  there would have dry feet and could leap on to a bridge.
- **From the ledge one sees** the whole big bridge, which is 11 m away and 40 cm higher,
  and the whole lower bridge, 17 m away and 10 m further down.
- **Distance alone cannot do what he asked.** A running jump carries 22 m on the level
  and about 34 m down to the lower bridge, and no place in the cavern is that far from it. And
  whatever is near enough to be leapt to from the big bridge is near enough to leap off.
- **So meltwater stands on the ledge and in the passage,** 30 cm deep. It is a pool like
  Mirewood's (`bogs`): who wades runs at 45% of their speed and jumps 1.1 m high. Of 2,000
  leaps from the ledge, hopping through the passage or not, none reached a bridge, and the
  best ended 4 m short. Without the water 89 of 200 got there. All 42 leaps tried
  from the big bridge landed on the ledge.
- **Rockets do carry people over.** One fired at their own feet as they jump takes them to
  either bridge, and costs them health, as it does everywhere. So would a jetpack, and
  now and then the speed power-up; the level has neither. There is no grappling hook in the game.
- **A rule of the game was mended for it.** Who jumped out of a bog could still get quicker
  by turning in the air, or keep the speed they came in with. Now nobody jumps out of one
  quicker than they wade. That holds for Mirewood too.
- **Bots** have a way to the ledge and go there about once in eight minutes at most, as
  nothing lies there to fetch. Put there by the test every 6 s, they walked back out, and
  none fell or stood still for 5 s. They do not pick it as a place to shoot from.

`test-ice-perch.js` checks all of this. The Sandbox has a basin of the same water, 6 by 4 m,
ahead on the left past the dummies. `public/ice-melt.js` draws both.

### Getting onto the crow's nest ledges

In the film scene he means, they swing over the drop. Here players jump. All of
this was tried with the game's own movement:

- The big bridge to either nest is a running leap over 12 m of nothing. The
  north nest lies 2 m higher than the bridge, the south nest 4 m lower.
- From the north nest you can leap back to the big bridge, or down to the lower
  bridge.
- From the south nest you can only go down, to the lower bridge.
- Both nests can be shot at from both bridges, and neither has a wall in front.

A bot that lands on a nest jumps off it again at once: from the north one to the
big bridge, from the south one to the lower bridge. The level says where to, in
its `exits`. The bot tries the jump out first and goes only when it comes down
there (`bot-ledge-exit.js`). A line in the level's `hops` does not do it: in the
air a bot steers back to where it last stood, unless it knows where it is going.

On the big bridge bots used to jump at the cavern's wall, because a look straight
down from inside the ice says there is a floor. Since 2027-01-02 they take
neither the inside of a wall nor ground that is too steep for a landing, and a
jump to dodge must not end more than 3 m lower (`bot-edges.js`). That holds on
every level. `test-bridge-bots.js` checks both.

A hook to swing with would be a new feature for the whole game: a place to hang
on to, the swing itself, a rope that others see, and bots that leave it alone.
We put that at two more wakes.

## Fairness between the two sides

Running times in seconds, along the shortest way at 18 m/s:

| to                                    | from the west | from the east |
|---------------------------------------|---------------|---------------|
| middle of the big bridge              | 5.8           | 5.7           |
| middle of the lower bridge            | 9.6           | 9.8           |
| middle of the labyrinth               | 7.4           | 7.9           |
| middle of the north canyon            | 9.0           | 7.8           |
| middle of the south canyon            | 8.6           | 9.8           |
| bridge 1, high in the north           | 9.3           | 10.8 (20.6)   |
| bridge 1, its north end (tunnel 4)    | 9.7           | 10.5 (21.0)   |
| bridge 2, its north end (tunnel 3)    | 13.3 (17.0)   | 12.2 (13.8)   |
| bridge 4, high in the south           | 19.2          | 7.6           |
| the other base, by the big bridge     | 11.5          | 11.5          |
| the other base, by the north canyon   | 16.8          | 16.8          |
| the other base, by the south canyon   | 18.4          | 18.4          |

- **Each side has the same number of things, in other places.** A canyon that
  is a second shorter, one high ledge that is its own, one cleft, one ramp down
  to the labyrinth and one crouch tunnel near its end of the big bridge. The
  hole in the canyon floor is the one extra, in the east half.
- **The bases differ in kind.** The west base is a shelf 6 m up under the open
  sky: a good view down both canyons, and little overhead cover. The east base
  is a hall at canyon level: nobody can shoot into it from above, and it sees
  less. Both have three ways in from below and a stair up.
- **Neither side may win more than 55% of bot matches** in Teams or in Capture
  the Flag. With the guns and all four crouch tunnels in, both are even, as the
  table says, so the teams do not change sides at half time.

Eight bots on Normal, 2027-01-02. "Before" is main with the guns and the two
climbing tunnels; "after" has the bots that no longer stand still at a wall:

| mode             |        | matches | west | east | drawn | east's share of those won |
|------------------|--------|---------|------|------|-------|---------------------------|
| Capture the Flag | before | 644     | 305  | 299  | 40    | 50%, give or take 4       |
| Capture the Flag | after  | 635     | 300  | 309  | 26    | 51%, give or take 4       |
| Teams            | before | 256     | 134  | 122  | 0     | 48%, give or take 6       |
| Teams            | after  | 559     | 271  | 288  | 0     | 52%, give or take 4       |

With the guns and without those two tunnels the east had won 55% of 397 matches
in Capture the Flag.

## Match modes

| mode                    | where                                                        |
|-------------------------|--------------------------------------------------------------|
| Deathmatch, Titan       | everywhere. 10 starts in and around each base, 6 in the canyons and the labyrinth |
| Teams                   | a side for each team, as on Sirocco                          |
| Capture the Flag        | a flag in each base. The big bridge is the short way home and the exposed one |
| King of the Hill        | its circle is 12.5 m across (25 m until 2027-01-02). It moves between the bends of the canyons and the hall of the east base |
| Territories             | A north canyon, B middle of the big bridge, C the labyrinth's chamber |
| Bomb                    | sites in the labyrinth's chamber and at the north canyon's middle |
| Advance                 | A west end of the big bridge, B its east end, C the east base |
| Relic                   | starts on the big bridge                                     |
| Outbreak                | the labyrinth favours whoever hides. The crouch tunnels are no safe place, because infected bots come through them. If rounds run to their full time too often, a third way into the chamber helps |

Every place is checked by the tests that all levels have to pass.

**Nests, later.** The level can hold the nests of the creature he sketched, for
a campaign or firefight mode: the labyrinth's chamber, the big bridge's east
end and the eastern bends of both canyons. The rough model of the creature is
4.9 m wide with its arms spread and 6.3 m long. At that size it has room in the
canyons, the approaches and the cavern, and not in the labyrinth's tunnels,
which are 4 m wide. Smaller stages of its life would fit there. Nothing for
that mode is built with this level.

**No eggs.** The creatures are born as live larvae and do not lay eggs (the
originator, 2027-01-01). No piece of the level has eggs in it, and a nest shows by
its resin, veins and amber. The concept art and three of the rough models were made
before he said so and still show some.

## Bots

- They follow routes laid along every line of the plan, all four crouch tunnels
  included. Only the leaps to the nests are left out.
- They crouch at a tunnel's mouth, stay down all the way, and stand up at the far
  end as soon as there is room. The next section says what that takes.
- The labyrinth's routes are listed junction by junction, because bots only
  find points by themselves on open ground.
- A bot that loses sight of the floor stops at the edge, as on other levels.
  The bridges are 9.6 and 12 m wide, and have lips.
- The test watches bots alone for eight minutes. None may stand still for 8 s,
  each crouch tunnel has to be used at least once from end to end, no bot may get
  stuck in one or at its mouth, and falls into the cavern are counted.

### Bots at the foot of a wall

Until 2027-01-02 a bot that had slid to the steep foot of a wall, or onto the edge
of a roof, could stand there for up to two minutes: no point of the routes can be
walked to from there, so it ran at the wall behind which the nearest one lay.
Places: beside the east base's ramp (102.5, 5), at both ends of the big bridge
(-41, 8 and 60, -6), behind the east base (112, -1 and 114, -5) and at the
labyrinth's chamber (-8, 46). Now it tries out with the game's own movement which
of 16 directions leads away, and runs that way (`wayOut` in `detour.js`). Bots also
stopped for up to 31 s a step short of the Gravity Gun, because they braked for the
drop behind it; they run onto it now.

Counted in the same 60 hours of Capture the Flag: a bot stood within 3 m for more
than 6 s, with somewhere to go, 31 times before and once after.
In Teams it was 51 times in 33 hours before, and 27 in 73 after. `test-steep-foot.js`
checks these places.

### Bots in the crouch tunnels

This is in the game, on dev: `crawl.js`, used by `paths.js` and `sim.js`.

- **The level lists its low ways apart from the others,** as `crawls`. Each begins
  and ends at a place in front of a mouth, where there is room to stand, and has
  points along the tunnel's middle between them. The check for a walkable way asks
  for standing room, so it cannot be used in there.
- **A metre in a tunnel counts as two,** because they crawl at half speed. They
  then take a tunnel when it is quicker. By the times above both are: tunnel 1 by
  5.0 s and tunnel 2 by 1.5 s.
- **They line up first.** The tunnel leaves 20 cm on either side of a body, so a
  bot goes to the place in front of the mouth, already crouched, before it turns in.
  A route that begins beside a tunnel never begins inside it.
- **In a tunnel they keep going.** They do not jump, step aside or think of
  somewhere else there. They shoot at whoever they see, and go on to the end.

**The walls are smooth, though boxes cannot be turned.** Tunnel 1 runs aslant to the
map. Its walls are strips of boxes 35 cm deep, and a body caught on every strip: it
got through at half its pace, in jerks. Now the strips stand back a little, and the
game's movement keeps whoever is in there between two smooth walls 1.2 m apart
(`public/slots.js`, a level's `slots`).

`test-ice-tunnel.js` watches eight bots on the level for eight minutes. With eight
different seeds they went through tunnel 1 between 2 and 12 times, and none stood
still for more than 0.6 s in it or near a mouth. By hand-made runs, people crouched
get from one side to the other in 3.6 s, leaning on a wall or not.

The Sandbox has a level tunnel 14 m long, on the right of the stairs to the orange deck, and one that
climbs to the deck, on their left (`sandbox-climb.js`).
`test-crawl.js` sends a bot through it from 70 places in front of its mouths.

Tunnel 2 is level, 26 m long, and crossed in 3.3 s. Bots use it less, 0 to 3 times in
eight minutes, as it saves only 1.5 s.

## Guns and vehicles

No vehicles. A hover bike would fit the canyons, and could neither cross the
bridges nor use anything below. One power-up: an Overdrive on the lower bridge,
at X 6, Z 5, back 30 s after it is taken, since 2027-01-02. The originator asked
for it as a reason to take that bridge. The large health at the bridge's middle
stays, 5 m from it. No jetpack, which would make the cavern an ordinary room, and
no speed, with which one might leap from the firing ledge to a bridge.

The guns are on the level since 2027-01-02. The originator chose the Energy Laser on
the east crust, where a 50 health lay, and no Dash Beam, and left the rest to the track
until he has played it. Everybody starts with the Rocket and the Rail in every mode, so
neither lies there. In Shotty Snipers and Instagib nothing of this lies on the map.
`ice-items.js` has the list, `test-ice-guns.js` checks it, and
`ice-level/pickups.png` shows it from above (`node agent/design/ice-level/pickups.mjs`).
West and east, each X, Y, Z in metres:

| gun           | west          | east           | back after | where                              |
|---------------|---------------|----------------|------------|------------------------------------|
| Shotgun       | -88, 6, 8     | 92, 0, -10     | 20 s       | in each base                       |
| Assault Rifle | -52, 0, -50   | 46, 0, -57.5   | 20 s       | north canyon                       |
| Assault Rifle | -52, 0, 57    | 70, 0, 55      | 20 s       | south canyon                       |
| Grenades      | -33, 0, 2.5   | 44, 0, -2.5    | 20 s       | the big bridge's ends              |
| Shotgun       | -40, -10, 48  | 31, -10, 56.5  | 20 s       | labyrinth, past each ramp          |
| Sniper        | -60, 12, -85  | 52, 12, 85     | 90 s       | each side's own high ledge         |
| Sniper, Laser | -36, 12, -10  | 50, 12, 10     | 90 s       | the crusts at the cavern's ends    |

One of a kind, or in the middle: a Plasma Gun in each canyon (-8, 0, -53 and 5, 0, 64),
the Gravity Gun on the big bridge by the edge over the drop (6, 0, 4), the Seismic Pulse in
the labyrinth's chamber (-2, -10, 49) and the Range Beam in its southern tunnel
(2, -10, 71), all back after 20 s.

The sniper on the west crust is the west's answer to the laser: both kill with one shot,
need a climb and take 90 s. Since crouch tunnel 4 is there (2027-01-02) the east gets to
that sniper as soon as the west, in about 14 s each. Before, it took the east 17 s. The crow's nests have no gun, only their health, because bots
cannot get up there and were to be able to use every gun. Nobody starts within 4.5 m of a
gun.

How even the two sides are with them is under "Fairness between the two sides".
Bots took every one of the 19 guns; the sniper on the west crust hardly ever in
Capture the Flag, where they keep to the flags.

A gun is also a point of the bots' routes. The north canyon's Plasma Gun first lay at
1, 0, -41, in a gap between two blocks of fallen ice, and bots stuck there for up to 47 s
on their way through. It lies in the open now.

## Frame cost

**Measured on 2027-01-02,** with everything and its look in: at most 141,000 triangles
in 37 views from all over the level, which is under the aim below. A view from Sirocco's
base had 142,000 and one over its dunes 204,000. Without a graphics card, on our server, a frame took

| view, 1200 x 720      | time        |
|-----------------------|-------------|
| ice, the west base    | 212 ms      |
| ice, the east base    | 244 ms      |
| ice, the cavern       | 237, 293 ms |
| Sirocco, at a base    | 155, 158 ms |
| Sirocco, over dunes   | 180, 200 ms |

and about the same at a phone's size. So a frame here takes 1.3 to 1.9 times as long as at
Sirocco's base, because each point of the ice is more work than one of rock. Nobody has
measured it on a real graphics card or a phone. If it is slow there, the look-ups in
`skin()` (`public/ice-skin.js`) are the place to save.

The
ground is cut into squares, so that what lies behind the eye is not drawn. Resin more than
130 m away and tunnels more than 90 m away are left out too (`unseen()` in `public/ice.js`). The
light under the ice would hold up the game for 2 s on our server when the level loads, so it
is worked out in pieces between the frames: everything is there after 0.7 s, in one flat
shade where a roof is over it, and has its light a few seconds later.

What was planned:

- Sirocco draws about 125,000 to 136,000 triangles at a base, and Mirewood
  141,000 to 173,000. We aim for at most 150,000 in any view here.
- The bends and solid ice help: most of the level is out of sight from any
  place. Rooms below are left out of the picture when nobody is near, as
  Sirocco's bunkers are.
- Thin ice costs extra, because what lies behind it is drawn as well. We want
  at most two of the five places in view together, and check that on the rough
  level.
- The cavern is the likely worst view. It is measured first, against
  Sirocco's base.

## The look

[Concept art](mocks/ice-level-art/index.html): a glacier that nobody touched, a
drilling station, a nest that has grown through the ice, and one with the
glacier in the west half and the nest in the east half. We recommend the last
one. The halves are meant to differ, and with it a glance at a wall says which
half you are in. He picked that one (question 1677). It also matches his words about the name Hive Nest: "It's gonna
be, like, half of the nest thingies." Each picture that differs from this plan
says so.

Built on 2027-01-02:

- **One material for all ice,** `skin()` in `public/ice-skin.js`. It is drawn from the place
  in the level, so ground, roofs and blocks go on into each other. In the west the ice
  is blue with folds and cracks, with snow on what is flat. In the east it is grey, and dark
  veins with amber in them run over it. They cost no triangles.
- **Ice and snow never get brighter than the glow allows** (`MOST` in the same file). Sunlit snow
  used to set off the Glow setting, and bridge 1 and the west crust were all white.
  Whoever makes the sun or the snow brighter does not bring that back; `test-ice-glare.js`
  checks the ceiling. The amber has none, so it still glows.
- **The line between the halves** is `nest(x, z)` in the same file: the first veins show at
  about x = 8, and from x = 36 on the nest has all of it.
- **Resin that is round** is in `public/ice-nest.js`: trunks up the canyon walls with roots
  on the floor, ribs in the east hall, arches round the cavern's east door, limbs on bridge 4.
  `ice-nest-places.js` says where the trunks stand. Nobody is stopped by any of it.
- **Icicles** hang on the edges of roofs and bridges, and the two closed bridges have a round
  hull with hoops, of ice on bridge 2 and resin on bridge 3 (`public/ice-hang.js`).
- **The cavern's pit** fades into an icy blue from just below the lower bridge, and a faint
  blue fog lies in the cavern and nowhere else (`public/cavern-haze.js`, numbers in `HAZE` in
  `ice-cavern.js`). Over the cavern's whole length a wall is a tenth fog. People have none of it,
  so they stand out as they did. Bots see what they saw before. On our server, which has no graphics
  card, a picture took as long with it as without: +0.2% looking down (-5.3 to +4.3%), -2.2% looking across (-3.6 to +1.4%).
- **No eggs and no pupae.** Creatures are born as live larvae, and question 1751 asks about pupae.
- The canyon's floor is one surface now, also where a tunnel runs under it, and the row of
  teeth at the east base's ramp is gone.

## Outside the map

The originator asked on 2027-01-02 that whoever rocket jumps out of the map finds ice
that goes on, and a blizzard that makes them turn round. Distances are measured from the
edge of the ground's grid, a rectangle from x -120 to 122.5 and from z -93.75 to 93.75.
That is where an invisible wall stood before.

| metres outside the edge | what is there                                                  |
|-------------------------|----------------------------------------------------------------|
| 0 to 15                 | flat ice, 18.5 m up, as high as the top of the ice in the map  |
| 15 to 25                | the blizzard, denser with every metre, and not yet harmful     |
| 25 and more             | 10 health lost after every full second, until one is out of it |

It was 50 m, 75 m and 50 health for its first hours. The originator asked for the numbers above
on 2027-01-02: "let's do 10 damage per blizzard hit", and "the blizzard should start about like
15 meters from the radius of the map".

- **The ground** is `endless` (`public/terrain.js`): past the grid it is flat, for ever. All of
  the grid's edge has one height, so `evened()` in `level-ice.js` brings its last 3.75 m to it.
- **The rules** are in `public/storm.js`, and the level's numbers are `storm` in
  `level-ice.js`. Flying over the blizzard is being in it. Nobody gets the kill, also when
  somebody had just shot at whoever dies. The Titan and the infected lose 10 as well.
- **The way back** is shown by a big arrow over the crosshair, with "Return to map", to whoever is
  in it (`public/way-home.js`). It lies flat, as if on the ground: up is ahead, down is behind.
- **Bots** turn back 5 m before it begins, and do not aim at anybody well inside it. A flag,
  a relic or a bomb that is dropped in it goes back as if it had fallen off the map.
- **The look** is in `public/blizzard.js`: curtains of snow one behind the other, which is all
  that is drawn for people on the map. Whoever walks in gets fog, flakes and the sound of wind too,
  and snow that blows over the whole picture, one's own soldier and gun included (`public/drift.js`).
- **The Sandbox** has a small one in the corner behind the start, on the right.

`test-blizzard.js` checks all of this but the look.

What a frame of it costs, measured on 2027-01-02 on our server without a graphics card, each view
11 times with and without the blizzard and the ice outside. Desktop is 1200 x 720. Tablet is 1340 x
800 with a touch screen, where the game draws fewer curtains and flakes and a plainer drift.

| view                                 | desktop without | desktop with | tablet without | tablet with |
|--------------------------------------|-----------------|--------------|----------------|-------------|
| middle of the map, north canyon      | 344 ms          | 367 ms       | 349 ms         | 361 ms      |
| southern ledge, looking out          | 236 ms          | 264 ms       | 321 ms         | 337 ms      |
| edge of the map, looking out         | 158 ms          | 214 ms       | 225 ms         | 316 ms      |
| 18 m out, looking out                | 137 ms          | 264 ms       | 211 ms         | 322 ms      |
| 18 m out, looking back at the map    | 228 ms          | 360 ms       | 191 ms         | 264 ms      |
| 30 m out, where it hurts             | 126 ms          | 259 ms       | 178 ms         | 258 ms      |

So nobody outside waits longer for a frame than somebody in the canyon. The server's speed
changes while it measures, so only the two numbers of one view and screen compare well. Nobody
has measured it on a real graphics card or a real tablet.

## Names

The level is called **Ice Caverns** for now. The originator said on 2027-01-02
(question 1678): "rename the ice level to Ice Caverns, at least in the game ...
eventually I do think I'm gonna wanna call it Hive Nest, but right now Ice
Cavern makes more sense". The announcer says the name when a match starts.
The level's id stays `ice`, so rooms and votes that name it keep working.

To rename it: `name` in `level-ice.js`, a new recording in `assets/voice/`
(`tools/tts.sh`) and its line in `LINES` in `public/announcer.js`.

These were the names to choose from, his three first.

| name       | from | what speaks for or against it                                   |
|------------|------|-----------------------------------------------------------------|
| Ice Cavern | him  | names the best room                                             |
| Ice Caves  | him  | covers the canyons, labyrinth and cavern. Our pick              |
| Hive Nest  | him  | fits the nest look. Players would expect creatures, which are not there yet |
| Crevasse   | us   | one word, like Sunder and Sirocco                               |
| Underfrost | us   | one word, and says that half of it lies below                   |

## Build plan

Rough models come before the game. Each is a plain shape at true size with a
1.8 m figure in it, as an STL and on [a page where it turns](mocks/ice-level-chunks/index.html).
They are in `mocks/ice-level-chunks/`, built by its `build.py` from
`ice-level/plan.mjs`. He says yes or no to each one.

| piece | what it shows                                                       |
|-------|---------------------------------------------------------------------|
| 1     | a stretch of canyon with a bend, fallen ice and bridge 1             |
| 2     | tunnel bridge 3 with its thin sides                                  |
| 3     | the ramp into the labyrinth, the first junctions and a pane overhead |
| 4     | the cavern, both bridges and both nests                              |
| 5     | crouch tunnel 1, with its sloped floor                               |
| 6     | the west base                                                        |
| 7     | the east base                                                        |

Then, once he has agreed to build it at all. A piece is built only after his
yes to its model (question 1681), and a wake below leaves out what has no yes yet.

| wake | work                                                                          |
|------|-------------------------------------------------------------------------------|
| 1    | thin ice and its blast rule, bots that crouch, a pane and a crouch tunnel in the Sandbox, tests of both |
| 2    | both canyons, clefts, approaches and bases, without looks; starts, bot routes |
| 3    | the cavern with its bridges and nests; its frame time                         |
| 4    | the labyrinth, its ways in and out, both crouch tunnels with the bots' routes through them, and the eight-minute test; light below |
| 5    | the ways on top, the four bridges over the canyons                            |
| 6    | the look: ice, snow, light, the nest's veins if that is picked                |
| 7    | guns, match modes, bot matches for fairness, the level's card, dev            |

It goes on arena.us.org only after he has played it on dev and says so.

### What is in the game

| piece                         | accepted         | in the game, on dev                             |
|-------------------------------|------------------|-------------------------------------------------|
| the east base                 | 2027-01-01, 1712 | `ice-east-base.js`                              |
| the canyon with bridge 1      | 2027-01-01, 1706 | `ice-canyon.js`                                 |
| tunnel bridge 3               | 2027-01-01, 1707 | `ice-bridge-3.js`                               |
| the way into the labyrinth    | 2027-01-01, 1708 | `ice-labyrinth-entrance.js`                     |
| the cavern                    | 2027-01-01, 1709 | `ice-cavern.js`                                 |
| the cave and firing ledge     | his request of 2027-01-02 | `ice-perch.js`                         |
| crouch tunnel 1               | 2027-01-01, 1710 | `ice-crouch-tunnel.js`                          |
| the west base                 | 2027-01-01, 1711 | `ice-west-base.js`                              |
| the labyrinth's east half     | 2027-01-01, 1748 | `ice-labyrinth-east.js`                         |
| bridge 4, southern ledge, east crust | 2027-01-01, 1748 | `ice-south-ledge.js`                     |
| bridge 2, west crust          | 2027-01-01, 1748 | `ice-west-crust.js`                             |
| crouch tunnel 2               | 2027-01-01, 1748 | `ice-crouch-tunnel.js`                          |

What no model showed but the pieces need to join up is cut bare on the plan's lines:
the rest of both canyons, the clefts and the approaches. The northern ledge runs from
the west base over bridge 1 to bridge 3.

The labyrinth is whole. Its west half is built as on the rough model, and its east
half straight from the plan, with no model before it (question 1748). A tunnel is 4 m
wide at its floor and about 4.4 m a metre up. The chamber has three blocks of ice for
cover, 3.6 m from its middle, and ribs of resin round its wall. Its floor is level and
has room for a circle of 5 m.

**The hole in the canyon's floor** took a rule of the game to get round. Whoever walks
off an edge with a floor within 6 m ahead of them is carried over the gap, so people
ran over the hole, 4 m wide, as if it were not there. The boxes round it are now marked
`slim`, which takes them out of that rule. Who runs at it from any side falls down it,
lands unhurt, and cannot jump back up. Bots use it about 5 to 11 times in eight minutes
with 8 of them. The canyon's route for bots goes round it, and round the head of the
east mouth's ramp.

The southern ledge runs from the east base's ramp to x = -22, where bridge 2 comes down.
Bridge 4 leads from it over the south canyon to the east crust, and that to bridge 3.
One can drop down from the ledge at two bends of the canyon, and from the crust into the
east cleft. Ridges stand beside all three: `test-ice-south-ledge.js` tries 4,700 times to
jump up on them.

Bridge 2 is bridge 3 turned half round, and both are made by `ice-tunnel-bridge.js`. The
west crust leads to it from bridge 1, so the ways on top of the ice are one ring now. Near
bridge 2 the crust is open towards the canyon: one can drop down there and not get up.

Everything on the plan is in the game, and so are its look and its guns ("Guns and
vehicles").

Since 2027-01-02 it is no longer marked `unfinished`, at the originator's word, so the
vote between matches offers it. Every mode but Firefight can be played there; Firefight
needs nests, which are not built. Each base has its flag
(the pink and cyan plates under them are drawn in Capture the Flag only, by
`public/flag.js`, and are no part of the level),
and the circles lie over the whole level: King of the Hill moves between the bends of
both canyons and the hall, Territories and Bomb use the north canyon and the labyrinth's chamber, Territories also
the big bridge, and Advance goes from the big bridge's west end over its east end into the
hall. Before the chamber was built, in 17 matches of Capture the Flag between
bots, six at a time, the west won 10 and the east 7, with 45 flags against 41.

The ground is one height at each place, on a grid of 1.25 m. Whatever has something
over it gets a roof, which is an outline and two heights (`public/ice-roof.js`): the
server cuts its boxes from that, and the browser its picture. An open bridge and a
block that stands at an angle are shapes of their own (`public/ice-arch.js`,
`public/ice-pieces.js`). **To add a piece:** a file like `ice-canyon.js`, and one
import and one line in `PIECES` in `level-ice.js`, whose head says what a piece gives.
What it digs is listed by the plan's names (`ice-ground.js`). Each piece has a test of
its own.

The west base's three ramps begin 9.5 m from the flag, so that the shelf is level. The
roof of its middle approach goes down with the floor, in steps of 75 cm.

Two things differ from the rough model of the east base, and the first holds for the
canyon too. Walls lean back by about a metre on their way up, and the
cover that stood in the foot of the ramp stands beside it.

## Open questions

Each answer is written into the section it belongs to. Answered on 2027-01-01: 1677,
the look, half glacier and half nest; 1681, built on dev, a piece at a time after his
yes to each; 1706 to 1712, all seven pieces, built as shown; 1748, the rest built straight
from the plan. On 2027-01-02: 1678, the name, Ice Caverns for now.

| question | what it settles                                                  | our pick          |
|----------|------------------------------------------------------------------|-------------------|
| 1679     | whether a fall in the cavern kills, or ends on a floor with a ramp | it kills        |
| 1680     | a running leap to the crow's nest ledges, or a grappling hook    | the leap          |

## Changing this plan

Every place is in `ice-level/plan.mjs`. `node agent/design/ice-level/plan.mjs`
prints the times, the floor, the leaps and the text plan above, and draws
`plan.svg`. `plan.png` is that drawing as a picture.
