# Arena

A browser arena shooter that can be changed while people are playing it.
Three.js in the browser, a Node server, and bots to fill empty places.

![A fight on Sunder with rockets and the railgun](docs/fight.webp)

| | |
|---|---|
| ![Orbit: a railgun headshot](docs/orbit.jpg) Orbit | ![Sunder: a rocket in flight](docs/sunder.jpg) Sunder |
| ![Foundry: a shotgun fight under the roof](docs/foundry.jpg) Foundry | ![Vantage: a ramp up the centre tower](docs/vantage-v3.jpg) Vantage |
| ![Moonshot: the gravity gun among floating islands](docs/moonshot.jpg) Moonshot | ![Sunder: under the ringed planet](docs/sunder-ringed-planet.jpg) The ringed planet |
| ![Mirewood: along the fallen giant in the fog](docs/mirewood.jpg) Mirewood | ![Sirocco: from above](docs/sirocco.jpg) Sirocco |
| ![Sirocco: the cyan base](docs/sirocco-base.jpg) Sirocco's cyan base | |

    npm install
    npm start          # http://127.0.0.1:3000, this machine only
    npm test           # physics, multiplayer, bots live updates and recording (about 2 minutes)
    npm run balance    # bots with one gun each and endless ammo: which guns are too strong or weak, and what moved since the last run
    npm run powers     # bots on Sunder and Vantage: how they use the jetpack and speed, and how often they fall

`HOST=0.0.0.0` opens it to the network, `PORT` changes the port, `FILL` sets how many fighters bots top up to when the menu's number of bots is Automatic.
`/?watch` is the big screen view; Esc there goes back to the game's menu.

## Rooms

Opening the page puts you in a public room. A public room fills to 24 people before another is opened.
"Make a private room" gives a code of 4 letters, never one in use, and its link, `/r/<code>`: everyone who opens the link, or types the code under "Join a room", plays together, apart from the public game.
Going into a private room or back out of it, also with the browser's Back and Forward, does not load the page again, so full screen stays on
(`keep.enter(code)` in `public/main.js`; `public/rooms.js` says what an address looks like and what goes along).
Whoever is let into a private room, a firefight or a tutorial is out of the public game at once, and nothing of it is heard any more. Each browser tab is a player of its own: a paused
public game in another tab of the same browser is left too (`public/other-tabs.js`), and a tab in the background makes no sound (`public/way-out.js`).
`/?watch` shows the busiest public room; `/r/<code>?watch` (or `/?watch=<code>`) shows that room.

Each room has its own bots, scores, level and bot settings. A room with nobody in it is removed after 2 minutes, and its link makes it again.
`MAX_ROOMS` (default 20, two kept for the public game) limits how many run at once; past it, people are told the arena is full.

## The public copy

https://arena.us.org runs on its own small DigitalOcean server behind Cloudflare. It is a copy of `main` and does not change until you redeploy:

    ./deploy/redeploy.sh   # puts origin/main on the public server

It needs SSH access to the server, as an `arena-public` entry in `~/.ssh/config` (or set `ARENA_SSH=root@address`). The match and everyone's places carry over. A release that does not answer `/health` is rolled back.

- The game runs as the `arena` systemd service, which restarts after a crash or a reboot. Logs: `journalctl -u arena`.
- Caddy serves HTTPS and shows `deploy/offline.html` while the game is down. `deploy/offline-worker.js` is a Cloudflare Worker that does the same when the whole server is unreachable.
- To cap the bill, the game stops for the rest of the month after 900 GB of outgoing traffic (`deploy/guard.sh`).

## Test levels

Off unless you turn it on, and never on the public copy. `ARENA_TRIALS=on npm start` also offers the levels that are only there to try something (`trial-levels.js`), marked TEST in the Levels menu. There is one, the Firefight test yard, and choosing it starts the Firefight mode.

## Recording matches

Off unless you turn it on, and off on the public copy. `ARENA_RECORD` names the folder to record into:

    ARENA_RECORD=.record npm start

It then keeps, for every room with a person playing in it:

- **Recordings** (`rec/`): everyone's position, aim and health 30 times a second, and every shot, kill and pickup. About 6 MB an hour with ten fighters. They are deleted after 3 days, and the oldest go sooner if recordings and levels together would pass 1 GB. Each says which level (`levels/` has it as it was) and which version of the code it was played on. `read()` in `record/read.js` gives them back frame by frame.
- **The match log** (`log/<day>.log`): plain text, a line with the time for each kill, match start, win, level change, join and leave. Kept for 30 days. Counting the kills since the last `start` or `scores` line gives the scoreboard.

Where was someone standing, and what were they aiming at?

    node tools/where.js                      # now, everyone who is playing
    node tools/where.js 10:08:48 Ann         # a time today, in UTC
    node tools/where.js -30 Ann              # 30 seconds ago
    node tools/where.js 2026-12-31T10:08:48Z

It prints the level, the spot, the nearest named area (a level's `areas`) and pickup, and what the aim meets, with a line for each of the 5 seconds either side. x is east and z is south.

Players' names are in all of these. Chat, players' join keys, screens, key presses and sounds are not. The folder is not in git, and the web server gives nothing of it without the key (below). Nothing is recorded while everyone is paused. Old files are deleted while the server is running with recording on, so if you turn it off for good, delete the folder.
A disk that is full or fails costs the recording and not the game.

### Watching a recorded match

With `ARENA_REPLAY=on` as well, `/replay` lists the recordings and plays them: play, pause, move to any moment, a quarter to four times the speed, and a camera that finds the action by itself, follows a fighter, or is flown. `/replay#play=all&bare` plays them all, over and over, with nobody at the controls, and `await replay.step(1000 / 30)` in that page draws one picture after another, for a video.

Recordings have the names and movements of whoever played, so everything about a match needs a key: the server makes it the first time, in `replay.key` beside the recordings. Open `/replay#key=<key>` once in a browser and it remembers.

A replay is drawn by the version of the game that the match was played on. A recording names its commit and the fingerprint of the files the server ran, and has the level as it was. The page gets that commit's own files from the repository, but only if they still give the same fingerprint. Otherwise, for example because somebody played on a change that was never committed, the page says so and shows nothing. So the folder has to be a git checkout.

| File | What it does |
|---|---|
| `replay/door.js`, `worker.js` | takes requests for `/replay` to a thread of its own, so that unpacking costs the game nothing |
| `replay/library.js` | the list, the pieces, the levels, and the key |
| `replay/builds.js` | the game as it was at a commit, and whether that is the one that was played |
| `replay/page/player.js` | gives a game what the players were sent, at the right moments |
| `replay/page/stage.js`, `clock.js` | runs that version of the game, on the time of the match |
| `replay/page/camera.js` | the three cameras, and whom to go with |
| `record/decode.js` | a piece of a recording, back as it was sent |

Whatever the game sends to everyone (`cast`) is in a replay without further work. If you change how the page is started or given messages (`start(keep)`, `message`, `frame`, `leave`, `dispose` in `public/game.js`, and `keep.view`), change `replay/page/stage.js` with it. The test is `replay/test.js`.

## Changing it live

Save a file and everyone playing gets it within a second or so, where they stand.
Whatever you add also goes into the Sandbox, in the same change: see [AGENTS.md](AGENTS.md).

| File | What it holds | What players notice |
|---|---|---|
| `level.js` | map, jump pads, health and gun pickups, spawns, guns, speed, gravity, sky | "Arena updated" |
| `levels.js` | the other levels in the menu; each can have its own gravity and speed | "Arena updated", if they are on it |
| `level-vantage3.js`, `vantage-layout.js` | Vantage: how its boxes are made, and what lies where on it. Its shapes are in `public/vantage2-plan.js` | code change, so pages reload the code |
| `public/gone-levels.js` | levels that were taken out, and which one a room, choice or vote that names one gets | code change |
| `level-sunder.js` | Sunder, the large asymmetrical level: areas, walkways, sniper nests, cover | code change, so pages reload the code |
| `sunder-scenery.js` | Sunder's landmarks; show only, nothing blocks | with `level-sunder.js` |
| `public/works.js` | the industrial look of Sunder's orange wall, for a box with `works: true` | "Game updated" |
| `public/crane-plan.js`, `public/crane.js` | the tower crane: where it stops people and shots, where they climb it and where its parts go; how it is drawn. Where one stands is a level's `cranes` | code change |
| `public/ladder.js`, `public/climb-pose.js`, `public/braces.js`, `public/cut-model.js` | ladders (a level's `ladders`): how people climb, and how that looks and sounds; crossed bars that stop shots (a level's `braces`); openings cut into a loaded model | code change |
| `public/belts.js` | how conveyor belts look. Where they run and how fast is a level's `belts` (Sunder's are in `sunder-belts.js`); how they carry people is in `shared.js` | "Game updated" |
| `level-canyon.js` | Gulch, the canyon: its ground is worked out from the lines of the canyon, and handed out as a grid of heights | code change |
| `public/terrain.js` | sloped ground: heights, slopes and ray tests, for a level with a `ground` grid. Slopes up to 1.15 m a metre can be walked | "Game updated" |
| `public/vehicles.js` | the vehicles: what each is, its gun and how it drives. Where they stand is a level's `vehicles`; bots drive round its `track` | "Game updated" |
| `public/tumble.js` | how a blast turns and tips a vehicle, and how it comes back level. The test is `test-vehicle-tumble.js` | "Game updated" |
| `cars.js` | the vehicles' rules: seats, damage, wrecks, running people over, coming back | code change |
| `public/safe-start.js`, `screen.js`, `local.js` | starting so that it never ends in a menu that does nothing: an effect that throws or whose shader does not work is turned off (`guarded` and `piece` in `graphics.js`), a start that fails is tried once more without effects and saved settings (`keep.plain`), and without 3D the menu shows the levels, says why, and tries again every 3 s. Settings are read and kept with `local`, never with `localStorage`, which can throw. The test is `test-safe-start.js` | "Game updated"; for `safe-start.js`, on loading the page |
| `public/graphics.js`, `worn.js`, `contact.js`, `film.js`, `soft.js`, `dust.js`, `headlights.js` | the effects under Graphics in Settings, each with a switch: stains on floors and walls, the shade round whatever stands on a floor, the colours of the whole picture, soft shadow edges, dust and headlight beams of vehicles. `agent/design/design.arena-render-techniques~fcae8086.md` has what each costs; the test is `test-graphics.js` | "Game updated" |
| `public/garage.js` | how the vehicles look and sound | "Game updated" |
| `public/bike-gun.js`, `public/bolts.js` | the hover bike's gun and its magenta shots | "Game updated" |
| `public/land.js` | how sloped ground, boulders, the stream and the evening sky look. Colours are the level's `land` | "Game updated" |
| `level-sirocco.js`, `sirocco-ground.js` | Sirocco, the desert with two matched sides: what stands where, and the shape of its ground. Everything is listed once, for the west side, and put down twice | code change |
| `sirocco-bunker.js`, `public/bunker.js` | The bunkers in the rock at both ends of Sirocco: the hole, the building and the bots' ways through it; and how boxes with `mil` look and are lit | code change |
| `sirocco-tunnel.js` | The bridge from the gullies and the tunnel through the rock into each of Sirocco's bunkers, for people on foot | code change |
| `level-ice.js`, `ice-plan.js`, `ice-ground.js`, `ice-east-base.js`, `ice-west-base.js`, `ice-canyon.js`, `ice-bridge-3.js`, `ice-cavern.js`, `ice-labyrinth-entrance.js`, `ice-crouch-tunnel.js`, `ice-items.js`, `public/ice-roof.js`, `public/ice-arch.js`, `public/ice-pieces.js`, `public/ice.js` | Ice Caverns, the ice level, which is still being built a piece at a time: its list of pieces, the plan, the ground, one file for each piece, its guns, its roofs, bridges and blocks, and how it looks | code change |
| `level-forest.js` | Mirewood, the foggy forest: ground, trails, landmarks, trees, bogs | code change, so pages reload the code |
| `forest-wall.js`, `public/forest-bank.js`, `public/death-bog.js` | the edge of Mirewood: old stones of different heights that people get onto by rocket jump, trees nobody gets over, and a bog outside that kills (`deathBog` in a level; the Sandbox has a pool of it). Their looks: `public/forest-edge.js`, `public/bog-look.js` | code change, so pages reload the code |
| `public/forest.js`, `forest-art.js`, `fog.js` | how a forest is drawn, its pictures and shapes, and thick fog | "Game updated" |
| `paths.js` | bot routes on a level that lists `ways`; pits they stay out of (`low`) | code change |
| `sim.js` | hits, health, scores, bots | "Game updated" |
| `modes.js`, `mode-hill.js`, `mode-relic.js`, `mode-titan.js`, `mode-outbreak.js`, `mode-territories.js`, `mode-bomb.js`, `mode-advance.js`, `mode-flag.js`, `public/objective.js`, `public/hill-blink.js`, `public/survivors.js`, `public/outbreak-voice.js`, `public/outbreak-countdown.js`, `public/territory-voice.js`, `public/flag.js`, `public/flag-voice.js`, `public/bomb.js` | the match modes with something to play for: points and time, one file of rules each, and the circles, marks and texts on the screen. `mode-places.js` says where on each level, `hill-places.js` for King of the Hill, whose bots are in `bot-hold.js`, and `flag-places.js` for Capture the Flag. `bot-dash.js` is for the infected bots of Outbreak, and `node tools/outbreak-bots.js` measures them. The tests are `test-modes.js`, `test-outbreak.js`, `test-outbreak-voice.js`, `test-outbreak-countdown.js`, `test-hill.js`, `test-hill-blink.js`, `test-survivors.js`, `test-team-modes.js`, `test-territory-voice.js`, `test-bomb.js` and `test-flag.js` | "Game updated" |
| `public/modes.js`, `teams.js`, `public/teams.js` | the match modes and the two teams: their names and colours; who is on which side and what teammates cannot do to each other; score line and scoreboard. The tests are `test-teams.js` | "Game updated" |
| `public/score-panel.js` | the scoreboard: opens in the first picture after TAB or the controller's SCORES is pressed and closes in the first after it is let go; its numbers are written again every 100 ms while it is open. Test: `test-score-panel.js` |
| `public/kits.js`, `bot-kit.js` | the Weapons setting, which goes with any mode: Shotty Snipers and Instagib; how bots play with them. The test is `test-kits.js`, and `node tools/kit-bots.js` measures the bots | "Game updated" |
| `public/dials.js`, `public/dial-menu.js` | the numbers the host sets under Room settings and Advanced room settings: player speed, size and jump height, the rocket's blast and the Railgun's extras, each with its range and normal value; and their sliders. They hold for everyone and every bot at once, without a new match, and a new room starts at normal. Walls never notice the size, only shots and eyes do. The test is `test-dials.js` | "Game updated" |
| `public/map-position.js` | the line at the top of the screen with your place on the map in metres, when the host has turned on **Show map coordinates** (off at first). X runs east, Y is the height of your feet and Z runs south, as in the level files, so a place read out goes into one as `[X, Y, Z]`. The test is `test-map-position.js` | "Game updated" |
| `public/compass.js` | the compass bar at the top of the screen: the whole circle, with the objectives of the match on it and the scores at its ends. Large ticks are north-east and the like. The host turns it off with **Compass bar** (on at first). The tests are `test-compass.js` | "Game updated" |
| `public/team-name.js` | your team's name in the top left corner, in its colour, for the whole of a team match. It moves the radar and the chat down to make room. The test is `test-team-name.js` | "Game updated" |
| `public/name-tags.js` | the names over heads: red for an enemy, blue for a teammate, all red in a match without teams. With the room setting **Enemy names** on "Only when aimed at" (at first "Always") an enemy's name shows only while your crosshair is on them. The test is `test-name-tags.js` | "Game updated" |
| `public/leaf-landing.js`, `public/forest-plan.js` | the room setting Leaf Landing: on Mirewood people jump up through bunches of leaves and land on them; and where the trees and their leaves are, for the page that draws them and the rules alike (`test-leaf-landing.js`) |
| `public/leaf-assist.js`, `bot-leaves.js` | Land Assist for those leaves: who comes in a little beside or under a bunch, on the way to it, lands on it; and how bots get down again (`test-leaf-assist.js`) |
| `public/rocket-jump.js` | what your own rocket costs you: half if you aimed down as you fired. The test is `test-rocket-jump.js` | "Game updated" |
| `public/land-assist.js` | Land Assist, a room setting: a jump a little short of a crate or a ledge still lands on it. A level's `helpTo` is the height above which it helps nobody, for walls that should keep people in |
| `public/crouch-edge.js` | Crouch stops you at edges, a room setting, off at first: whoever crouches cannot walk off a drop of more than 1 m. Jumps, pushes and dashes still take people off, and bots never get it (`test-crouch-edge.js`) |
| `crates.js`, `public/crates.js`, `public/crate-model.js` | exploding crates: how close kills (`KILL`), damage, reach and return; how they look; their model. Where they stand is a level's `crates` (Sunder's: `sunder-crates.js`) | "Game updated" |
| `public/explosion.js` | how a crate goes off: a film of fire and smoke (`assets/blast.jpg`), sparks, a ring on the ground and a short light | "Game updated" |
| `bot-jet.js` | how bots fly with the jetpack | "Game updated" |
| `public/game.js`, `index.html`, `shared.js` | graphics, sound, controls, movement | "Game updated" |
| `server.js` | connections and the swapping itself | up to a second of others standing still |
| `record/` | the match recorder. Only a restart of the server picks a change up | nothing |
| `public/shapes.js` | how the map's boxes are drawn, and the gates and spires around the arena. Picture only; collision is still the boxes in `level.js` | "Game updated" |
| `public/guide.js` | the Guide in the menu: every gun and power-up, with figures worked out from the level's numbers. A new gun appears by itself, told by its `how`; a new power-up needs a line in `POWER_TEXT` | "Game updated" |
| `public/pad.js` | game controllers: layouts, dead zone, and the button setup in Settings | "Game updated" |
| `public/menu-pad.js` | how a controller moves through the menu: the outline, and what select does there | "Game updated" |
| `public/copy-link.js` | Copy link in a private room, which waits for a click or a key when a controller pressed it | "Game updated" |
| `public/third.js` | the third-person camera (Camera in Settings, or V): where it stands, how it keeps out of walls, and which way to shoot so that the shot lands under the crosshair | "Game updated" |
| `public/soldier.js` | how the fighter model moves, aims and holds its gun | "Game updated" |
| `public/dummy.js`, `public/ragdoll.js` | how a practice dummy looks, and how its limbs, body and head flop when it is knocked about. Each browser works that out for itself; `test-ragdoll.js` checks it. Where they stand is a level's `dummies`; how they fly is in `sim.js` | "Game updated" |
| `public/creature-larva.js`, `-small.js`, `-sprinter.js`, `-crab.js` | one stage of the creature each: health, speed, bite, leap, sizes, model. `public/creature-kinds.js` lists them, says what each number means and refuses senseless ones | "Game updated" |
| `creatures.js`, `creature-yard.js` | the creatures in a match, and the Sandbox's two yards: one of each stage walks about in the first, and in the second, behind a red bar to jump over, they attack. How they are drawn is in `public/creature-look.js`, how their legs move in `public/creature-gait.js`, and the model is made by `agent/design/creatures/coarse.mjs` | "Game updated" |
| `creature-mind.js`, `creature-paths.js`, `creature-solid.js`, `creature-give-up.js` | what a creature does in a match: hunters, feeders, bites, leaps, edges; whom it leaves alone because it cannot get to them; the ways it fits through for its size; and that none ends a step in a wall, a roof or the ground. `node test-creature-hunt.js say` prints how long 24 of them take across Sunder and Gulch | "Game updated" |
| `sim.js`, `wanderers` | the Sandbox figures that walk about, one holding each gun and one wearing each power-up. A new gun or power-up gets one by itself; where they walk is a level's `wanderers` | "Game updated" |
| `public/guns.js` | gun models: size, where the hand goes, bright strips, which empty and refill with your own reload | "Game updated" |
| `public/worn-strips.js` | where the strips lie on a gun seen from outside, where that differs from first person | "Game updated" |
| `public/own-arms.js`, `public/grips.js` | your own hands on the gun in first person, in your team's colour. A new gun needs a grip: `agent/design/mocks/own-arms/README.md` says how; `test-own-arms.js` fails without one | "Game updated" |
| `public/way-arrows.js` | where the mark of an objective goes that is out of view, and its arrow: round the edge of the screen, to the side to turn to, with a U-turn at the bottom for what is behind you. It keeps marks off the crosshair, the score, the health and a phone's buttons | "Game updated" |
| `facing.js` | which way people and bots look when they start: at the middle, or at the circle in Advance. A start belongs where that view is open; where there is no such place near, a fourth number turns it: `[x, y, z, degrees]`. `test-spawn-views.js` names any that looks at a wall or out of the level | "Game updated" |
| `rail-bounce.js` | the path of a Railgun shot that goes through people or bounces off surfaces, which is off unless a room turns it on; the test is `test-rail-bounce.js` | "Game updated" |
| `public/rainbow.js` | the Energy Laser: the glow and rising sound while it charges, and its beam | "Game updated" |
| `public/bend.js`, `lockon.js` | a shot that bends towards someone near the crosshair: whom it follows and the curve (the server uses it too), and the three rings that show it. Ring sizes and pulls are `lock` on `weapons.laser` in `level.js` | "Game updated" |
| `public/on-back.js` | the jetpack and the Seismic Pulse's machine on a fighter's back, which move with the chest; the test is `test-on-back.js` | "Game updated" |
| `public/plume.js` | the jetpack's jet of plasma and its light on the floor | "Game updated" |
| `public/rocket.js` | the rocket in flight, with its flame and smoke | "Game updated" |
| `public/dash.js`, `public/launcher.js` | how the dash beam looks at work: its blades of light, its jets, the light it leaves behind. How a dash moves is in `shared.js`, and whom it hits is in `sim.js` | "Game updated" |
| `assets/` | fighter and gun models and surface pictures (`soldier.glb`, `gun-*.glb`, `rocket.glb`, `deck`, `panel`, `glow`, `nebula`) | nothing until `game.js` asks for a new name, as browsers keep them for a day |
| `public/volume-groups.js` | the sliders for the announcer, the effects and the music in Settings. A new sound is connected to `mix.out.effects`; `test-volume-groups.js` fails for one that goes past its group | "Game updated" |
| `tools/tts.sh`, `tools/tts.py` | records an announcer line into `assets/voice/`, through reflect's key and spend guard. A new level or bot needs its line recorded and listed in `LINES` in `public/announcer.js` | the next line recorded |
| `tools/balance.js` | the weapon balance run. It plays the real rules on its own clock and never touches the running game; reports go to `.balance/`. New guns are included by themselves | nothing |
| `public/main.js` | the page's own swapper | nothing until they refresh |

- `.hot/status.json` says whether the last save went live or was refused, and why. Check it after every edit.
- A file that does not parse, or a level that fails `checkLevel`, is refused. A version that crashes within seconds is rolled back.
- Name no file in `public/` or `assets/` after ads or tracking (`beacon.js`, `stats.js`, `banner.png`): ad blockers refuse such names, and the page lacks the whole game when one file is missing. `test-arrive.js` knows the common words. A page whose files did not arrive asks for them once more under plain names (`public/arrive.js`, `plain-names.js`), then loads itself again and says which are missing.
- If a change needs several files, save them together (within 0.2 s), for example by moving finished copies into place.
- `sim.js` must keep everything that matters in `st`, as plain data, and `game.js` must return it from `stop()`. Anything else is lost on a swap.
- The human who has been in the game longest is the host. Only the host changes the match mode, the weapons, bot difficulty, number of bots, projectile assist (0 to 10, off at 0: a bigger hitbox for people's shots, never for bots') and Vehicles (hover bikes on Gulch, off at the start), for everyone.
- Chat goes to everyone in the arena and the big screen. It is not stored, and there is no word filter. `talk` in `sim.js` holds the limits.
- A paused player (Esc, which also resumes, or switching window) vanishes from the arena and others' scoreboards until they resume, in the same place with the same health.
- A dropped player vanishes at once. Their place is kept for 10 seconds in case they reconnect.

A railgun or shotgun shot that meets the head does twice the damage; a gun's `crit` in `level.js` changes that. Bots' own headshots do not count, and rockets and grenades have none.

Players' own computers report their position, so a determined cheater could teleport. Hits, health and scores are decided by the server.
