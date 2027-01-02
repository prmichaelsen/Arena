<!-- @scry.entry
id: design.arena-render-techniques~fcae8086
kind: design
status: active
weight: 0.6
extras:
  lifecycle: decided
tags: ["topic:arena", "arena", "topic:graphics", "graphics",
       "topic:rendering", "rendering", "topic:frame-rate", "frame-rate",
       "topic:post-processing", "post-processing", "arenacraft"]
summary: >
  Twelve rendering techniques tried in ArenaCraft on 2027-01-01, and what
  each costs a picture. Eight are kept, each with a switch under Graphics in
  Settings: colour grade, baked noise, shine, baked ambient occlusion, soft
  shadow edges, light through ice and leaves, dust, headlight beams. Four
  are dropped because they cost 7 to 13%: normal maps, a mirrored sky, a
  planar mirror, motion blur. The list is from a reel the originator sent
  (drop 0325, "Say these twelve words"). Also: public/graphics.js,
  Performance mode (public/performance-mode.js, what it turns off and keeps,
  when it comes on by itself), slow tablet, low power device, lag,
  all effects off at once, the G key, compare with and without,
  Glow costs 30%, results table, frame time off and on,
  twelve words, make it look real, procedural noise, normal maps,
  roughness map, ambient occlusion, SSAO, GTAO, HDRI sky, environment map,
  PMREM, soft shadows, planar reflection, Reflector, subsurface
  scattering, particles, volumetric light, god rays, light shafts, motion
  blur, colour grade, color grading, LUT, tone mapping, graphics quality,
  frame time budget, phone performance.
rationale: >
  Captures the techniques from the reel in one place so each one is
  tried, measured and kept or dropped on its own, under one frame-rate
  rule, instead of being added piecemeal.
applies: >
  hearing that ArenaCraft lags on a phone or tablet, changing Performance mode,
  trying a new rendering technique in ArenaCraft, making ArenaCraft look
  more realistic, adding a graphics setting or quality toggle, measuring
  frame time before and after a visual change, deciding whether a visual
  effect is cheap enough for phones
seeded_questions:
  - "What does ArenaCraft's Performance mode turn off and what does it keep?"
  - "Why does ArenaCraft have no normal maps, no mirrors and no motion blur?"
  - "What does the Glow setting cost in ArenaCraft?"
  - "Which rendering techniques were tried in ArenaCraft and which were kept?"
  - "How much frame rate does ambient occlusion cost in ArenaCraft?"
  - "arena twelve words render techniques"
  - "arena graphics settings toggle performance"
@scry.entry.end -->

# ArenaCraft: twelve rendering techniques to try

## Where this comes from

On 2027-01-01 the originator sent 18 screenshots of an Instagram reel
(drop 0325, `agent/drops/0325/` in the reflection repo). The
reel starts from a flat low-poly snow road with rally cars, crosses out
"Make it look real", and says "Say these twelve words". It then adds one
technique per shot until the scene looks like a film, and ends on "Same
road." The originator's words:

> capture all these techniques into a design doc and then have arenacraft
> worker try them out and see if any of them are doable without affecting
> performance

An earlier answer sets the rule for one of them. On question 1701 (level
shadows) the originator answered: "yes on every device if it doesn't mess
with performance, with a toggle to turn it off." This doc applies the
same rule to all twelve: a technique is kept only if it does not lower
frame rate, and each kept one gets a setting to turn it off.

## What ArenaCraft has today

Read from the code on 2027-01-01 (Arena commit c20f7a0):

- three.js 0.188, `WebGLRenderer` with antialias, pixel ratio capped at
  1.5 (`public/game.js`).
- An `EffectComposer` with a render pass, an `UnrealBloomPass` (the Glow
  setting, `arena-glow` in local storage) and an `OutputPass`.
- Linear fog on every level, thick fog (`murk`) on some.
- Shadows drawn once when a level is built, not every frame, on levels
  without fog, slopes or roofs (`public/shade.js`). Players and vehicles
  throw none.
- Materials are mostly `MeshLambertMaterial` and `MeshPhongMaterial`.
  No normal, roughness or ambient occlusion maps.
- Particles already exist for several effects (`THREE.Points` and
  sprites in rocket, trail, swarm and other files).

## The twelve techniques

The reel's caption for each is quoted. "Try" is a suggestion; the track
picks the way it thinks cheapest.

| #  | Technique             | Reel caption                  | ArenaCraft today               | Cheap way to try                                                          | Expected cost                      |
|----|-----------------------|-------------------------------|--------------------------------|---------------------------------------------------------------------------|------------------------------------|
| 1  | Procedural noise      | white paper becomes snow      | flat colours, some textures    | noise baked into textures at load, or a small noise term in the shader    | near zero if baked                 |
| 2  | Normal maps           | tire tracks, pressed in       | none                           | tiling normal maps on floors and walls; needs Phong or Standard materials | low: one texture lookup            |
| 3  | Roughness map         | ice shines, rubber doesn't    | Lambert and Phong only         | Phong shininess per surface, or `MeshStandardMaterial` on a few surfaces  | low to medium: Standard costs more |
| 4  | Ambient occlusion     | shade under the trees         | none                           | bake AO into vertex colours or lightmaps at build, like the shadows       | zero if baked; SSAO/GTAO is high   |
| 5  | HDRI sky              | the evening comes in          | flat sky colour and fog        | an HDRI or generated sky as background and PMREM environment map          | low: once at load                  |
| 6  | Soft shadows          | the forest on the road        | static shadows, hard-ish edge  | softer static shadow edge; still drawn once per level                     | zero per frame if kept static      |
| 7  | Planar reflection     | the lake is a mirror          | no water or mirrors            | `Reflector` on one water or ice surface, at low resolution                | high: draws the scene again        |
| 8  | Subsurface scattering | the snow glows                | none                           | fake it: a wrap-lighting term or rim tint on snow and ice materials       | low if faked                       |
| 9  | Particles             | snow off every wheel          | particles for guns and effects | kicked-up dust, snow or sparks from vehicles and landings, pooled         | low to medium by count             |
| 10 | Volumetric light      | headlights get a beam         | none                           | additive cone meshes for lamps and beams, or a cheap god-ray pass         | low as meshes; high as a pass      |
| 11 | Motion blur           | now it feels fast             | none                           | a velocity-free blur at high speed only (vehicles, dash), as a pass       | medium; may hurt aim               |
| 12 | Colour grade          | a game becomes a film         | bloom and output pass only     | tone mapping plus a LUT or a few colour uniforms in the output pass       | near zero                          |

## How each is tried

- **Measure first.** Before any change, record frame time on the desktop
  and on a phone-sized run (the track's existing frame-time checks), on
  at least two levels, one open and one busy.
- **One technique at a time, on dev only.** Each goes on
  dev.arena.us.org behind its own setting, so it can be compared on and
  off. Nothing goes on arena.us.org without the originator's yes.
- **The rule.** A technique passes when frame time with it on stays
  within measurement noise of frame time with it off, on the phone-sized
  run too. One that costs frame rate is dropped, or kept only as an
  off-by-default option if the track thinks it worth asking about.
- **Every kept technique gets a setting** to turn it off, as the
  originator asked for shadows. Settings may be grouped under one
  graphics section.
- **Gameplay comes first.** A technique must not hide players (shadows
  already follow this) or make aiming harder. Motion blur and volumetric
  light are the likeliest to conflict.

## Results

Tried on 2027-01-01 by arenacraft-worker. Eight techniques are kept and
four dropped. Each kept one has its own switch under **Graphics** in
Settings, next to Glow and Shadows, and all are on unless turned off.
**All effects below**, above them, turns the eight off and on together, and
so does the G key while you play. Each switch keeps what it says while they
are off. In the menu that one clears the way to the level for two and a
half seconds, so that the two can be compared with tap after tap.
Nothing was spent on generated pictures.

Read the numbers with this in mind: the box they come from has no graphics
card, so the processor drew every picture. That shows how much work a
technique adds. It does not show the frame rate of a real phone or
computer, and nobody has measured one.

A technique is switched on for every other picture of one frozen scene, and
each picture is compared with its neighbour. The change is the middle one
of 30 to 90 such pairs, and the range after it holds the true middle 95
times in 100. The times in milliseconds are middles of their own. They
drift with what else the box is doing, so the percentage is not simply
their difference. Switching nothing at all gave -2.1 to +0.6%, with ranges
from -3.3 to +3.8%. That is the noise. "Desktop" is 1440 x 900,
"phone" 844 x 390 drawn at 1.5 times.

Before any change, one picture took 360 ms on Sunder with 8 bots (the busy
level) and 260 ms on Sirocco (the open one) at desktop size, and 217 and
139 ms at phone size.

| #  | Technique             | Kept | Setting                      | Desktop, ms off / on       | Phone, ms off / on         |
|----|-----------------------|------|------------------------------|----------------------------|----------------------------|
| 1  | Procedural noise      | yes  | Worn surfaces                | Sunder 330 / 340, -0.2%    | Sunder 216 / 219, -0.3%    |
| 2  | Normal maps           | no   |                              | Orbit 334 / 361, **+10.1%** |                           |
| 3  | Roughness map         | yes  | Shiny metal                  | Sunder 343 / 352, -0.1%    | Sunder 212 / 214, -1.2%    |
| 4  | Ambient occlusion     | yes  | Shade round things           | Sunder 343 / 347, +1.6%    | Sunder 211 / 215, +1.8%    |
| 5  | HDRI sky              | no   |                              | Orbit 337 / 384, **+13.4%** |                           |
| 6  | Soft shadows          | yes  | Soft shadow edges            | Sunder 333 / 347, +1.3%    | Sunder 233 / 235, +0.6%    |
| 7  | Planar reflection     | no   |                              | Orbit 340 / 366, **+7.0%** |                            |
| 8  | Subsurface scattering | yes  | Light through ice and leaves | Ice 235 / 231, -1.6%       | Ice 146 / 147, +0.7%       |
| 9  | Particles             | yes  | Dust from vehicles           | Sirocco 248 / 255, +2.4%   | Sirocco 136 / 137, -0.5%   |
| 10 | Volumetric light      | yes  | Headlight beams              | Sirocco 241 / 239, -0.2%   | Sirocco 142 / 144, -0.2%   |
| 11 | Motion blur           | no   |                              | Orbit 317 / 349, **+7.3%** |                            |
| 12 | Colour grade          | yes  | Film colours                 | Sunder 345 / 340, -0.6%    | Sunder 212 / 210, 0.0%     |

The ranges, and other levels:

| Technique          | Measured on                          | Change and range                                       |
|--------------------|--------------------------------------|--------------------------------------------------------|
| Worn surfaces      | Sunder, Orbit                        | -0.6 to +3.0%, ranges -7.9 to +4.4%                    |
| Shiny metal        | Sunder, Orbit                        | -1.2 to +1.3%, ranges -2.7 to +4.2%                    |
| Shade round things | Sunder, Orbit                        | -0.4 to +1.9%, ranges -3.6 to +5.4%                    |
| Soft shadow edges  | Sunder, Orbit                        | +0.2 to +2.2%, ranges -1.6 to +5.4%                    |
| Light through      | Ice level, Mirewood                  | -1.6 to +0.7%, ranges -5.1 to +3.9%                    |
| Dust               | Sirocco, three buggies close by      | -0.5 to +2.4%, ranges -2.4 to +4.6%                    |
| Headlight beams    | Sirocco, all six vehicles lit        | -0.2%, ranges -2.9 to +2.3%                            |
| Film colours       | Sunder, Sirocco, Orbit               | -1.6 to +1.6%, ranges -4.0 to +8.2%                    |

**All of them at once** (without dust and beams, which need a vehicle near):

| Level            | Desktop                  | Phone                    |
|------------------|--------------------------|--------------------------|
| Sunder, 8 bots   | +0.1% (-1.5 to +1.6%)    | +2.2% (-0.1 to +4.7%)    |
| Orbit            | -0.1% (-2.4 to +2.0%)    | +0.5% (-3.0 to +3.3%)    |
| Sirocco          | -0.6% (-2.9 to +1.5%)    | -5.1% (-7.0 to +1.2%)    |

Soft shadow edges, shade round things and dust came out between 1 and 2%
slower in most runs, which the noise nearly always covers. If they do
cost something, it is about that much, and film colours, which take a shorter
way to the screen's colours than three.js does, pay for part of it. On
Sunder at phone size, the heaviest case, all together are at the edge of
the noise: count on 2%.

For comparison, the two settings the game already had: **Glow costs 29% on
the desktop size and 33% on the phone size**, and Shadows 6 to 7% (five
pairs only, ranges -2 to +16%). Who needs frames turns Glow off first.

### What each kept one does, and how it stays cheap

- **Worn surfaces.** Stains and grit are painted into the floor and wall
  pictures once, when a level is first drawn (`worn.js`). The graphics card
  then reads that picture in place of the clean one.
  [Off and on](mocks/render-techniques/worn.jpg).
- **Shiny metal.** The light parts of the floor and wall pictures shine in
  the sun and the grooves do not. There is no roughness map to read: the
  picture that is read anyway says what shines. It is subtle.
  [Off and on](mocks/render-techniques/shine.jpg).
- **Shade round things.** A soft dark rim on the floor round every crate,
  pillar and wall, worked out from the level's boxes when it is built and
  drawn in one go (`contact.js`). Sloped ground has had baked shade since
  before. [Off and on](mocks/render-techniques/shade-round-things.jpg).
- **Soft shadow edges.** The shadow picture is blurred once, when the level
  is drawn (`soft.js`). It applies to the levels that have shadows.
  [Off and on](mocks/render-techniques/soft-shadow-edges.jpg).
- **Light through ice and leaves.** Ice and snow take in light and give it
  back bluer where the sun does not reach, and leaves are brighter against
  the light. Only the ice level and Mirewood have such things.
  [Ice](mocks/render-techniques/light-through-ice.jpg),
  [leaves](mocks/render-techniques/light-through-leaves.jpg).
- **Dust from vehicles.** Wheels and hover bikes throw up thin clouds in the
  colour of the ground: 240 specks for everybody (120 on a phone), one draw
  (`dust.js`). [Off and on](mocks/render-techniques/dust.jpg).
- **Headlight beams.** Two pale cones in front of a vehicle somebody drives.
  They fade for whoever looks into them, so they do not hide a driver
  (`headlights.js`). [Off and on](mocks/render-techniques/headlight-beams.jpg).
- **Film colours.** More contrast in the light parts, richer colours, warm
  lights and slightly blue shadows, in the step that turns the picture into
  the screen's colours anyway (`film.js`). Dark parts are not made darker.
  [Off and on](mocks/render-techniques/film.jpg).

Several at once: [Orbit](mocks/render-techniques/all-orbit.jpg),
[Sunder](mocks/render-techniques/all-sunder.jpg).

### Why the other four are not in the game

- **Normal maps** cost 10%, and hardly showed: the floor and wall pictures
  already have light and shade painted on every rivet.
- **HDRI sky.** Floors that mirror the sky cost 13%, and the sky here is
  mostly black. The part of it that costs nothing, light from above in the
  colour of the sky, the game already had.
- **Planar reflection** cost 7% for the second drawing of the level alone,
  at a quarter of the size, before the mirror itself is drawn.
- **Motion blur** at speed cost 7% while it blurs. It also smears the edges
  of the picture, where somebody may be coming from.

They were tried in the code and taken out again. The commit "Twelve
rendering techniques, as tried" has all of them.

### Adding one

Put it in a file of its own, give it a line in `TECHNIQUES` in
`public/graphics.js`, and measure it with the track's `gfx-cost.py`
(`code.arena-graphics-cost-check~118799f6`).

## Performance mode: one switch for slow devices

Added on 2027-01-02, after the originator played the ice level on a cheap
tablet: "turns off as many frills as possible, for users who are playing on
low power or low strength devices". It is the first switch under Graphics in
Settings, and `public/performance-mode.js` holds it. Each part reads
`mode.on` while a level is built, so a change starts the page's copy of the
game again in place (`keep.restart` in `main.js`), and the player keeps
their place.

| What                  | In Performance mode                                                                  |
|-----------------------|--------------------------------------------------------------------------------------|
| points of the picture | at most 600,000, and never fewer than 0.6 to a point of the page each way            |
| picture in memory     | 4 bytes a point in place of 8, as nothing has to be brighter than white without glow |
| smooth edges          | not asked for; takes effect when the page is next loaded                             |
| glow, shadows         | off                                                                                  |
| the eight techniques  | off; their switches keep what they say                                               |
| flashes of light      | shots and blasts light nothing up. Four lamps were worked out for every point, lit or not |
| ice, snow, nest       | the picture of the veins is read once a point, not up to nine times; no relief, no glints |
| rock and sand         | one noise a point, not five                                                          |
| lit floors and walls  | the light in the lines stands still, and nothing shines                              |
| cavern fog            | off; the deadly pit still fades into its blue                                        |
| blizzard              | the form phones have: three curtains, not five, and 1,500 flakes, not 5,000          |
| sky                   | no nebula, no planet, and only the brighter stars                                    |
| sparks, rocket smoke  | a third                                                                              |
| pictures on slopes    | read once, not up to eight times (anisotropy 1)                                      |
| icicles               | left out                                                                             |

**What it saves.** Milliseconds a picture, mode off and on, measured on
2027-01-02 on a server with no graphics card, the two drawn in turns:

| Place                  | Desktop 1440x900 | Tablet 1280x800 | Phone 844x390 |
|------------------------|------------------|-----------------|---------------|
| ice, canyon            | 538 / 131        | 1034 / 103      | 418 / 87      |
| ice, cavern            | 596 / 119        | 1190 / 132      | 515 / 98      |
| ice, nest              | 395 / 82         | 840 / 84        | 309 / 54      |
| ice, at the blizzard   | 289 / 55         | 641 / 58        | 137 / 23      |
| Sirocco, a base        | 428 / 113        | 698 / 107       | 266 / 69      |
| Sirocco, over the dunes| 299 / 84         | 542 / 81        | 192 / 55      |

The tablet's screen has 1.5 points to one of the page's, each way, and the
phone's 3. A real device has a graphics card, so its times are far shorter and
may fall by another share. Nobody has timed a cheap tablet yet. Pictures, off
above and on below: [the canyon](mocks/render-techniques/performance-mode-ice-canyon.jpg),
[four soldiers in the cavern](mocks/render-techniques/performance-mode-people-cavern.jpg).

What is kept, because people aim at it, stand on it or are warned by it:
soldiers, shots and beams, pickups, marks, vehicles, every solid thing,
plants that somebody can hide behind, the fog of Mirewood, how far one sees,
and the blizzard's edge with everything that happens inside it.

It comes on by itself, and says so once, on a touch device that reports
2 GB of memory or less, or four processors or fewer, and on any device
that takes more than 36 ms a picture for two spells of four seconds in the
first 45 seconds on a level. A phone that saves its battery draws 30
pictures a second, 33 ms each, which the mode could not change. Once a
player has turned it off it never comes back by itself. A browser run by a
script (`navigator.webdriver`) is left alone, so that browser checks see
the whole game.

Something new that is only for show asks `mode.on` and stays away.
