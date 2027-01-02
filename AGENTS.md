<!-- @scry.entry
id: internal.arena-repo-agent-rules~70a2eb86
kind: internal
status: active
weight: 0.9
summary: >
  Standing rules for anyone, person or agent, who changes this game.
  Whatever is new in the game also goes into the Sandbox level in the same
  change, so that it can be tried there. Also: AGENTS.md, standing rules,
  Sandbox rule, add it to the Sandbox too, new gun, new power-up, new
  vehicle, new pickup, new large text needs an announcer line, what a player must not miss goes in the centre of the lower third (lower-third.js), nests and vein for a firefight, hidden levels, a ledge bots must get off (exits), what looks solid stops people (test-solid.js, drawn-solid.js), walk through a wall, the Bomb's sites equally far and unlike each other (tools/bomb-sites.js), say a place in the game's own axes (Y is height), add a step to the tutorial (rounds, control words), Performance mode leaves out what is only for show, belts, crates, sandbox() in levels.js.
tags: ["topic:arena", "arena", "topic:sandbox", "sandbox", "topic:standing-rules", "standing-rules"]
rationale: >
  The Sandbox is where new things are tried first. Something that is only on
  a level with bots and a fight going on is hard to try.
applies: >
  adding something to the screen that a player must see, adding a gun, a power-up, a vehicle, a pickup or a map feature to Arena,
  reviewing such a change, telling somebody the coordinates of a place on a level
seeded_questions:
  - "What do I have to do when I add something new to Arena?"
  - "Does a new gun or vehicle go in the Sandbox?"
  - "Does a new text on the screen need an announcer line?"
  - "Where on the screen does something go that a player must not miss?"
  - "What does a new effect have to do in Performance mode?"
  - "Where do the Bomb's sites A and B go on a level?"
  - "What has to stop people on a level, and which test checks it?"
  - "arena sandbox standing rule"
  - "In which order do I tell somebody the coordinates of a place?"
@scry.entry.end -->

# Rules for changing Arena

## Everything new goes into the Sandbox too

When you add something to the game (a gun, a power-up, a vehicle, a pickup,
a map feature such as a conveyor belt or an exploding crate), you add it to
the Sandbox in the same change. This holds also when it is meant for one
other level only.

The Sandbox is `sandbox()` in `levels.js`:

- **Guns** picked up from the map, and **vehicles**, appear by themselves.
  They are taken from the lists in `level.js` and `public/vehicles.js`.
- **Power-ups** are a list of names there. Add yours.
- **Anything else** you place by hand, clear of where people start
  (z = 56), the row of guns (z = 44) and the dummies.
- **Its description** (`about`) stays the one word "Sandbox". Do not list
  what you added there.

A new **level** gets a place for each team's flag in `flag-places.js`
(`test-flag.js` checks them), at least three places for the circle of King of the
Hill, in `hill-places.js` (`test-hill.js` checks them), and at least three for
the other match modes, in `mode-places.js`, and which of them are its `zones`, `sites` and `line` for
the team modes. `test-modes.js` checks that there is room and that bots can
get there. The Bomb's two `sites` are as far on foot from where the attackers
start, one as the other, and two different kinds of place, never the same spot
on both sides of the map. `node tools/bomb-sites.js find <level>` lists such pairs,
without `find` it measures the ones there are, and `test-bomb-sites.js` checks them. Then run `node tools/advance-starts.js <level>`, which picks where
people start in Advance there (`test-advance-starts.js` checks it). Run it again
when the ground or the circles of a level change.

A `hidden` level, which nobody can choose, needs none of these. There are two: the tutorial's (`level-training.js`),
and the plain one on which the firefight is tried (`level-firefight-yard.js`).

The second has `trial: 'firefight'` too, which makes it a test level. A server started with `ARENA_TRIALS=on`, as the dev
copy is, offers it in the Levels menu with the mark TEST, and choosing it starts that mode. The vote after a match never offers it. Every other server takes it out
as it reads the levels (`trial-levels.js`), so the public game does not have it: `test-trial-levels.js` starts a server with
the public one's settings and checks that. Set `ARENA_TRIALS=on` for a server of your own on which you want to try it.

A crouch tunnel has a `slot` (`public/slots.js`) with its `high` and its `ends`. They give it smooth walls and a smooth roof, and keep the
third-person camera still in it: `test-low-tunnel-camera.js` checks that, so add the tunnel there. A sloped one needs boxes that lie a little
higher than its roof (`HIGHER` in `ice-climb-tunnel.js`), or whoever jumps in it is thrown out through the ice.

When bots get stuck on a level, change the bots (`sim.js`, `paths.js`, `detour.js`), not the level. Cover, props and
terrain are not moved or removed for them, unless the originator says so.
Who is wedged at the steep foot of a wall gets out by trying the game's own movement in 16 directions (`wayOut` in `detour.js`);
`test-steep-foot.js` checks that, and that bots run onto a gun beside a drop.

A ledge that is reached by a leap and has no way off needs a line in the level's `exits` (`bot-ledge-exit.js`), or bots stay there or
die jumping off. `test-bridge-bots.js` tries each.

A level with `nests` and a `vein` (`public/firefight.js`) has the match mode Firefight as well. `test-firefight.js` checks
that each stage of the creature gets from its nest to the vein, and `node tools/firefight-bots.js <level>` plays whole
matches on it. A new stage needs `feeds`, and a wave it comes in. The page draws the vein along the line and a ring with
leaves at each nest (`public/firefight-vein.js`); both lie on the floor below the places the level gives. The Sandbox has
one of each to look at (`showVein`), and no firefight.

Nobody may start a life looking at a wall, or out of the level. Everybody looks at the
middle of the level, or at the circle in Advance. Put a start where that view is open, or
move it to the left or the right until it is. Only where no such place is near, as on a
ledge between two cliffs, give it a direction: a fourth number, `[x, y, z, degrees]`, that
leads into the level. Nothing turns anybody by a rule. A wall with a window or a firing slit
in it is a wall too, however far one sees through it. `test-spawn-views.js` checks it.

What is drawn outside a level's boxes stops nobody, so whatever looks solid needs boxes as far out as it is drawn,
to within 0.4 m: a model, a shape of a level's scenery, a rock that bulges. Give those boxes `bare: true`, so that they
are not drawn. `test-solid.js` is red when people can walk or jump into something, and `node tools/drawn-solid.js <level>`
lists the places. Plants, thin boughs, light and water are left out by name. Keep ledges out of such boxes that people could climb by.
A wide floor with no other floor below it, as over sloped ground, is drawn with a deep hull underneath: where people can
reach that, give it `hullSolids()` from `public/hull-plan.js`, as Mirewood's shrine and Gulch's bridges have.

Not everybody in `st.players` plays. Dummies, flyers, wanderers and practice boards (`board`) are part of the level, and a
creature (`beast`, see `creatures.js`) is neither a person nor a bot. In `sim.js` use `human(p)` for a
person in a browser and `person(p)` for whoever fights, people and bots, not `!p.bot`. On the page leave out
`w.beast` and `w.board` where you leave out `w.dummy`.

A step of the tutorial is data: its `rounds` in `level-training.js`, in the format that `public/steps.js` describes. Code is needed
only for a new way to pass a round (`public/course.js`) or a new kind of target (`step-targets.js`). Its texts say `{fire}` or `{jump}`
and never a key's name: `public/control-words.js` has the words for keys, controllers and touch, and a new control gets its words
there. `test-course.js` plays the steps to the end. Ask `lessons.on` (the level
has steps) for what must not show in a hall, as the score.

Something new that is only for show (a glow, smoke, a shader with more in it, a lamp) is
left out or drawn plainer in Performance mode, for slow phones and tablets: ask `mode.on` from
`public/performance-mode.js` while the level is built. What people aim at, stand on, hide behind
or are warned by is always drawn.

A large text about something that happens in a match is also said by the
announcer: record a line and list it in `public/announcer.js`, or put the text
into `SILENT` there with the reason. `test-announcer.js` checks it.

What a player must not miss while they play (what they carry, a bar that fills while they do something, a
countdown) goes in the centre of the lower third of the screen: give `cardOf()` in `public/lower-third.js`
another case. It keeps off the crosshair, the health and a phone's buttons by itself.

Add a check to the tests that the Sandbox has it. `test.js` does this for
guns and `test-vehicles.js` for vehicles.

## Say a place in the game's own axes

X runs east, Y is the height and Z runs south: in the level files, in the match log and
on the screen, with **Show map coordinates** on. So when you tell a person where
something is, the file's `[12, 2, -30]` is "X 12, Y 2, Z -30", and a place somebody
reads out goes into a level file as it is. On dev.arena.us.org the screen had Y and Z
the other way round on 2 January 2027 from 10:06Z to 11:10Z: a place said before then has the
height as Z.
