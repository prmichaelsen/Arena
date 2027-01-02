<!-- @scry.entry
id: design.live-arena-shooter~921334d3
kind: design
status: active
weight: 0.9
summary: >
  Concept and game mechanics of Arena, a Quake-style multiplayer shooter in
  the browser that people change through reflect while it is being played:
  movement, guns, health, scoring, map, bots, big screen view, live updates,
  what is decided and what is open, rooms (private rooms by link,
  matchmaking), exploding crates and the public copy at arena.us.org. Also: fps, three.js, hot reload, rocket
  jump (half self damage when aiming down, selfDown, rocket-jump.js), railgun, live demo, level.js, exploding crate, chain reaction, crates.js, crate-model.js, kill zone (KILL), explosion.js,
  Vantage (id vantage3, named Vantage V3 until 2027-01-01, look swoop, violet, rails that let shots through, which took the place of the first Vantage and Vantage V2; alien.js: towers, domes and ships outside it), what a room on a removed level gets (gone-levels.js), card (a picture for a level in the Levels menu), Energy Laser (named Rainbow Laser until 2026-12-31; hold to charge, bends towards a target, lock rings, reticle, its sight and the Range Beam's behind the gun: behind.js), dash beam, dash weapon, wing beams, dash.js, lighter gravity after a dash (float, floatFor, dash-float.js), mark on the ground where a dash ends and how wide its blades reach (dash-mark.js, ground-line.js), dash-gun.js, launcher.js, black blades that glow white, lightsaber blades, jets, crossbow head, gauntlet,
  projectile assist (bigger hitbox for people's shots, set by the host, in
  place of aim assist), walls stop shots but explosions go through them (splash through walls, question 1589), bots with a power-up, bots fly with the jetpack,
  bot-jet.js, bots leave Vantage's courts and pits (low, test-pits.js), Newbie bot difficulty below Easy, newbie.js, npm run powers,
  health pick-up reach, HEALTH_REACH, Range Beam slows people (slow, slowFor, SLOWED), how long the Range Beam fires (burst, refill, open),
  circles that fill while they are taken (capture progress, point-fill.js, ring.js, level-beam.js), King of the Hill (hill-places.js, bot-hold.js, how wide the circle is, hill 6.25 m, Hill moved, hill-blink.js, ring and icon blink before it moves, The hill is contested, You control the hill, hill plate in the lower third, bots stay in the hill), match modes, Teams,
  same size on both sides (even teams, uneven teams, 4 against 3, paused people are not counted, test-even-teams.js),
  announcer (announcer.js, streaks.js, rampage, dominating, unstoppable, godlike, multi-kill, 5 s between two quick kills (QUICK, chained), sniper triple kill, penta kill, Latin numbers without an end (undeca, viginti), what is not spoken and why, Territory captured, Territory lost, territory-voice.js),
  Outbreak (spoken countdown of the last ten seconds, Survivors win this round, outbreak-countdown.js),
  the break between rounds (round-break.js, Round won, Round lost, respawn, Next round, 3 2 1 Go, nobody is frozen, nothing counts),
  vote between matches (30 s, last countdown of 5 s),
  Weapons setting that goes with any mode (Shotty Snipers, Instagib, which was Railgun Insta-kill, kits.js, weapons modifier), the Railgun goes through people and bounces (rail-bounce.js, ricochet, pierce),
  reload bar in the gun's colour (reloadbar.js), third-person camera (Camera in Settings or the V key, third.js, over the shoulder, what it sees over walls),
  what a picked up gun does (pickup-choice.js, When you pick up a gun, Switch on next press, auto switch), text and one-second bar
  of a picked up gun at the bottom right (pickup-bar.js),
  creatures that hunt, feed, bite and leap (creature-mind.js, creature-paths.js, creature-solid.js, creature-give-up.js, somebody on a ledge holds up no wave, scythe crab on six legs (crab-act.js, creature-clips.js, creature-crab-2.glb, scuttle, strikes left and right in turn), larva, Firefight, Firefight test yard on dev only, trial-levels.js, ARENA_TRIALS; the Sandbox's second yard),
  the assault rifle's crosshair that widens with its spread (rifle-sight.js, reticle, three gaps, accuracy),
  Land Assist (land-assist.js, a jump a little short of a crate or ledge still lands on it, helpTo),
  Vehicle Assist (vehicle-assist.js, 0 to 10, steers the buggy and the hover bike past corners),
  Own flag must be home to score (flaghome in dials.js, a room setting of Capture the Flag, on by default),
  Crouch stops you at edges (crouch-edge.js, sneak, edge guard, people who crouch do not walk off ledges),
  practice dummies of the Sandbox (crash-test dummies, jointed body, ragdoll.js, limbs that flop when one is knocked about), practice boards (boards.js, board.js, board-look.js, pop-up target, moving target on a rail, target practice),
  hit sounds by family of weapon (hit-sounds.js, ballistic, energy, beam, explosive, impact, boop),
  the side of the joystick on a phone or tablet (touch-sides.js, Joystick side, left by default, swap sides),
  separate volume sliders for the announcer, the effects and the music (volume-groups.js, Announcer volume, Effects volume, Music volume).
tags: ["topic:arena", "topic:game-design", "topic:live-updates"]
rationale: >
  Gives anyone changing the game the intent behind it, so live edits keep
  what makes it work.
applies: >
  changing the arena game, adding a gun or level, planning the live demo
seeded_questions:
  - "Which kill streaks and multi-kills does the announcer call?"
  - "How long may it take between two kills of a double or triple kill?"
  - "Which side is the joystick on, and how is it swapped?"
  - "What does Land Assist do, and how far off may a jump be?"
  - "What does Vehicle Assist do at each step of its scale?"
  - "Can crouching keep people from walking off a ledge in Arena?"
  - "Can the music be turned down without the shots and the announcer?"
  - "How do private rooms and matchmaking work in Arena?"
  - "Does a private room take me out of the public game?"
  - "What happened to the levels Vantage V2 and Vantage V3?"
  - "Where is the public copy of Arena hosted?"
  - "How does the arena game work?"
  - "What is the concept of the game project?"
  - "How long is the vote between matches, and when does it close?"
  - "What happens between two rounds of Bomb, Outbreak or Advance?"
  - "Where are the Bomb's sites A and B on each level, and why there?"
  - "What can be changed while people are playing?"
  - "How do bots use the jetpack and speed?"
  - "What do the Sandbox's crash-test dummies do when they are hit?"
  - "How do practice boards work in ArenaCraft?"
  - "How do exploding crates work, and which levels have them?"
  - "How close to an exploding crate do you die?"
  - "How wide is the circle in King of the Hill, and where can it be?"
  - "How do bots hold the hill?"
  - "When does the hill blink?"
  - "What are Shotty Snipers and Instagib, and what stays on the map?"
  - "How often does the Railgun bounce, and does it hurt the shooter?"
  - "How does the Energy Laser charge, and what cancels it?"
  - "How close must you be to pick up health in Arena?"
  - "How does the Energy Laser bend towards a target?"
  - "How does the dash beam work, and what did the originator choose?"
  - "What does projectile assist do, and who gets it?"
  - "Do walls stop explosions in Arena?"
  - "How much does a rocket jump cost, and when does my own rocket cost more?"
  - "How much does the Range Beam slow people, and for how long?"
  - "How long does the Range Beam fire on a full bar?"
  - "How does the third-person camera aim, and what does it let a player see?"
  - "Which key switches between first and third person?"
  - "How do the creatures hunt, and where can they be tried?"
  - "Does picking up a gun switch to it, and what does Switch on next press do?"
extras:
  lifecycle: open
@scry.entry.end -->

# Arena: a shooter that gets built while you play it

"Arena" is a working title. This describes the game as of 2026-12-31. The
numbers below are the starting values; `level.js` holds the current ones.

## Concept

A fast arena shooter in the spirit of Quake 3 that runs in a browser tab.
Several people build it through reflect during the match: someone asks for a
gun, a bridge or lower gravity, and it appears around the players mid-fight.
Nobody loses their place.

It was conceived as a live demo. Three things carry it:

1. **Nothing to explain.** Open a link, type a name, shoot.
2. **Movement is the skill.** Rocket jumps and air control matter as much as aim.
3. **The change is the show.** Updates arrive in seconds and never stop play.

Players are on computers with a mouse and keyboard, or on a phone or tablet by touch
(see Touch controls).

## Touch controls

For phones and tablets (`public/touch.js`). The joystick is on the left half and the
right half aims and fires, as in Fortnite and Call of Duty Mobile. Settings has
"Joystick side: Left / Right", kept on the device, which swaps the halves. Until
2027-01-02 the joystick was on the right for everybody; whoever has never chosen a
side gets the left. `public/touch-sides.js` holds the choice and everything that
follows from it: the places of the buttons, of the texts at the bottom, and the
words that name a side.

| Touch | Does |
|---|---|
| The joystick's half | a joystick appears under the thumb; push it to move, always at full speed |
| Tap on the other half | fire |
| Hold on the other half | keep firing |
| Drag on the other half | aim. Only one finger at a time aims |
| FIRE, where the aiming thumb lies | fires at once and for as long as it is held; drag from it to aim |
| Buttons, on the half that aims | jump, crouch (stays down until pressed again), change gun, scope, ride |
| Buttons, at the top left | pause, chat, first or third person (beside crouch on an upright phone) |

- Aiming by dragging and the buttons were added by the builder, not asked for.
- Touch screens are detected from the pointer, and Fight or Resume closes the menu
  without capturing a mouse. Full screen and sideways are asked for where the
  browser allows it. iPhone Safari does not allow it, so the menu there says to add
  the page to the Home Screen.
- The picture fills the space the browser gives the page, and controls and text stay
  clear of the notch and rounded corners.
- Checked only in an emulated phone browser. Not yet tried on a real phone.

### FIRE, and a layout for index fingers

Chosen by the originator in question 1854 (2027-01-02): "A FIRE button first, then
an index-finger layout as a setting that starts off."

- **FIRE is there for every touch player.** Before, a thumb could aim and fire at
  once only when it first rested for a quarter of a second. Tapping and holding the
  aiming half still fire.
- **The layout for index fingers** is for a grip in which both index fingers come
  over the upper edge: Settings, "Buttons for: Thumbs and index fingers"
  (`public/index-fingers.js`). FIRE goes to the upper corner of the hand on the
  joystick, and JUMP, CROUCH and SCOPE to the other. GUN and RIDE stay with the
  aiming thumb. It follows "Joystick side", and has places of its own for a phone
  and for a tablet.
- **In it FIRE only fires,** as an index finger that slides would spoil the thumb's
  aim. A finger that lands in the top 40% of the screen does not become the
  joystick. The row with pause does nothing for 0.7 s after one of the four
  buttons, or a finger that lands a little high pauses a fight.
- **Two sliders in place of an editor:** "Button size" and "Height of the hands".
- **An upright phone keeps the buttons for thumbs,** whatever is chosen.
- **Out of their way:** the team's name and the chat go inward or under the
  buttons, the radar goes right into its corner, the kill feed beside it, and marks
  of objectives go round them (`way-arrows.js`).
- The places are first guesses out of researcher's report on the claw grip. Nobody
  has played it on a real phone or tablet yet. An iPad changes apps on a swipe with
  four fingers, and Settings says there how to stop that.

### Auto fire

Chosen by the originator in question 1765 (2027-01-02). The gun of somebody on a
touch screen fires by itself while the crosshair is on an enemy (`public/auto-fire.js`).
The first time they press Fight, before the match, they are asked how they want to
fire: Auto fire, marked as recommended, or Fire by hand (`public/fire-choice.js`). The
device keeps the answer, and Settings has the same choice. Until somebody has answered,
they fire by hand. With auto fire on, a tap still fires every gun. Players with a mouse, a
keyboard or a controller do not have it.

| Gun | The crosshair must be on them for | Up to | At best |
|---|---|---|---|
| Rail | 250 ms, again after each reload | any distance | a shot every 1.25 s, by hand every 1 s |
| Shotgun | 200 ms, again after each reload | 12 m | a shot every 1.1 s, by hand every 0.9 s |
| Assault rifle | 150 ms, then it keeps firing | 25 m | as by hand |

- Every other gun is fired by hand, and so is the rail in Instagib, where one shot kills.
  A driver fires the vehicle's guns by hand; a passenger has auto fire.
- The waits are there because touch players share rooms with mouse players. The
  crosshair must also be on the body itself: a hand-fired shot that passes up to 0.1 m
  beside somebody hits them (0.3 m with the shotgun), but auto fire does not fire there.
  A slip of up to 0.1 s does not start the wait again.
- It fires only at whom the player can see. Walls, vehicles and ice stop it. In fog it
  reaches as far as a bot sees, 25 m on Mirewood. In a blizzard it reaches as far as the
  storm lets one see, whether the player or the enemy is in it. Ferns, bushes, reeds, grass
  and leaves count as solid (`public/leaf-screen.js`), though shots go through them. On
  Mirewood that keeps it silent at 15% of the people who stand in the open within 25 m and
  at 39% of those who crouch (3,000 places picked at random).
- It does not fire at teammates, paused people, the people in the player's own vehicle
  or practice boards. It does fire at the Sandbox's dummies and walking figures, so that
  it can be tried there, and at creatures. `enemy()` in `public/auto-fire.js` is the one
  place that says who counts.
- The browser decides all this, as it decides when a mouse button is down. The server
  sees an ordinary shot.

## Movement

Distances are in metres. The browser and the server share one movement model,
so players and bots obey the same physics.

| Thing | Value |
|---|---|
| Run speed | 18 m/s |
| Gravity | 16 m/s² |
| Jump height | about 3 m |
| Step climbed or descended without jumping | 1 m |
| Gap walked across without jumping | up to 6 m, if the far side is within 1 m of the same height |
| Land Assist (`public/land-assist.js`), a room setting, on unless the host turns it off | a fall against a side with the feet up to 0.5 m below the top ends on the top; so does coming down up to 0.3 m beside an edge. On Mirewood's leaves too, with Leaf Landing on (`public/leaf-assist.js`) |
| Vehicle Assist (`public/vehicle-assist.js`), a room setting from 0 (off) to 10, at 2 unless the host changes it | steers a person's buggy or hover bike past what it would run into, by at most 8° for each step and looking 0.1 s further ahead for each. One that stands against a pillar or an edge is moved aside until it is free. The view does not turn. Not for bots, not away from an opponent, and never towards a drop |
| Crouch stops you at edges (`public/crouch-edge.js`), a room setting, off unless the host turns it on | whoever crouches and walks stops at a drop of more than 1 m, with the middle of the body at its edge (`LEAN`), or slides along it; also at a gap they could walk across standing, and at a belt's end |
| Player size | 0.8 m wide, 1.8 m tall, 1 m crouched |
| Crouched speed | half of run speed |

- Air control is weak but real, so a jump can be steered. Friction applies only
  on the ground, and holding Space jumps again on landing.
- **Walking across gaps:** keep heading for a close platform and you walk over the
  gap. Stop, turn away or get hit half way and you fall. The limits are `STEP` and
  `GAP` in `public/shared.js`.
- **Crouch:** hold Shift or C. You are a smaller target, a level shot passes over
  you, and low cover hides you. You stay down until there is room to stand. In
  the air it does not slow you. Bots do not crouch. Not Caps Lock (Macs treat it
  as an on/off switch) and not Ctrl (Ctrl+W closes the tab).
- **Rocket jump:** aim down and fire at your feet as you jump. You take 20% of the
  damage, so at most 20 health, and all of the push. That is for a rocket fired
  while you aim 45 degrees or more below level (`DOWN` in `public/rocket-jump.js`).
  Your own rocket fired any other way, as into a wall ahead, takes 40%, so at
  most 40. The originator, on 2027-01-02: "half of what it is right now",
  and "that's only if you're aiming down". The room setting for splash damage
  never makes either cost more. Grenades take 40% however you aim. Bots follow
  the same rule.
- **Jump pads** set your velocity, so a pad always throws you the same way.
  Two small green carets lying flat on each pad show where.
  They are aimed from the gravity setting, and in flight you can only nudge your
  course by a few metres, so holding a direction does not make you miss.

## Guns

Everyone starts with the rocket and the rail, with unlimited ammunition. The other
guns lie on the map. All guns share one reload timer, so switching does not get you
a faster shot.

**Walls stop shots, not explosions.** A beam, a pellet or a rocket in flight ends at
a wall. A blast does its damage and its push to anyone within its reach, also behind a wall:
rockets, grenades, the gravity gun, plasma, exploding crates and the Seismic Pulse,
for people and bots, on every map. The originator was asked on 2026-12-31 whether
walls should stop explosions and chose to keep it so (question 1589). The one thing
that needs a clear line is the certain death right beside a crate (see Exploding crates).

| Gun | Behaviour | Damage | Reload |
|---|---|---|---|
| Rocket | Flies at 45 m/s and explodes, 4 m radius, strong push | up to 100, less with distance | 0.8 s |
| Rail | Hits instantly at any range, small push; leaves a line of particles with a spiral round it and sparks where it hits (`public/trail.js`) | 90 | 1 s |

Guns found on the map:

| Gun | Where | Behaviour | Damage | Shots | Reload |
|---|---|---|---|---|---|
| Shotgun | under the tower, two side decks | 10 pellets that spread (0.08); each still hits if it passes within 0.3 m of someone (`wide`) | 9 each | 10 | 0.9 s |
| Grenades | both balconies | lobbed in an arc that kicks up 5 m/s first (`lift`), so a level shot lands about 22 m away; explode on contact, 7.5 m radius | up to 120 | 8 | 0.9 s |
| Gravity gun | the other two side decks | its blast pulls people in, 9 m radius; its shot is a bright core with particles spiralling in from exactly that reach, 18 m across; when it goes off they rush to the middle, then scatter (`public/swarm.js`); and goes off when its centre passes within 2 m of anyone; and flies at 45 m/s, so it is easy to land | up to 45, none to yourself | 6 | 1.1 s |
| Seismic Pulse | on no map yet; a level lists it as a pickup | a blast all round whoever fires it, 8 m reach, that throws people outward; it goes through walls like every other blast, and never hurts or moves the one who fires it. It does not look like a gun: it is a heavy machine carried on your back (the drum with pink rings, `assets/pulse-drum.glb`; the originator picked it on 2026-12-31 over a hammer and a reactor, whose models stay in `assets/`), with a trigger on a cable in your hand while the other hand holds the shoulder strap; a jetpack moves out behind it, and on the map the machine is what lies there | 55 beside you, 22 at the edge | 10 | 0.7 s |
| Range Beam | on no map yet; a level lists it as a pickup | hold to sweep a cone 14 m long and 17 degrees either side of the aim (`public/cone.js`); it hits everyone in it who is in sight, and works up from 3 to 12 a hit over two seconds of firing, turning white and rising in pitch. It slows whoever it hits, people and bots, to 70% of their speed until 0.3 s after the last hit (`slow` and `slowFor` in `level.js`; the originator asked for "a little bit" on 2026-12-31); two beams slow no more than one. A jump already in the air when the beam catches someone lands where it would have, the next one starts slowed, and people in vehicles are not slowed. The slowed player sees cold blue light at both sides of the screen and the word SLOWED. A curved line on the ground marks where it stops hurting: at 14 m or at a wall. The line is true in the middle; its sides bend back towards the eye so that it looks round, though the cone hurts to 14 m there too. Its crosshair (`public/reach.js`) is four arcs of an alien ring, at the top, right, bottom and left, as wide as the cone ("only has the left, right, top, and bottom portions of the circle with a pattern", 2026-12-31), with the metres to whoever is in it, or to the surface aimed at: green in reach, white and glowing with a player in it, dim red and "too far" out of it. The picture and three others are in `agent/design/mocks/range-reticle`. Its bar lasts about five seconds ("You need to be able to, like, hold it for, like, five seconds before it runs out of juice", 2026-12-31) and refills in six, also while it fires, like the plasma gun's: no need to wait for it to fill. That is why `burst` is 26 and not 50: 50 would last half a minute. A screen that draws 60 times a second fires a little slower than one that draws faster, and gets up to a second more. Empty, it cools and only sputters | 3 rising to 12, ten times a second | never runs out | 0.1 s |
| Dash Beam | Sandbox only, for the originator to try | throws you 18 m in 0.42 s in a straight line wherever you aim, up and down too; walls stop you. Two curved blades of light, like a lightsaber's, shoot out of the weapon to your left and right, from 0.5 m at the start to 5 m at the end, curved back like the arms of a crossbow so that the tips trail 2 m behind you, and hit everyone they meet once | 20 at the start, climbing to 100 from 17 m on | 10 | 0.9 s |
| Assault rifle | on no map yet; a level lists it as a pickup | hold to fire ten shots a second; a full bar is 30 shots | 8 each, 16 to the head | never runs out | 0.1 s |
| Energy Laser | the Sandbox and Vantage | hold to charge, let go to fire a beam that hits at once at any range; a full charge holds until you let go | 15 for a quick tap, rising to 120 after 2.5 s; no extra to the head | 6 | 1.4 s |

- Pickup is always automatic. What happens to the gun in your hand is a Settings choice for each player, "When you pick up a gun":
  Switch at once (the default), Switch on next press (the change-gun button, or the wheel, takes the new gun for 1 second after the
  pickup, once, and then cycles again), or Don't switch. The rule is in `public/pickup-choice.js`.
  For that second the gun's name, the button and a bar in the gun's colour are at the bottom right, and the bar is empty at the moment
  the button stops taking the gun (`public/pickup-bar.js`; the originator asked for this on 2027-01-02). They stand above whatever else
  has that corner. A shared slot for such messages is sketched in `design.arenacraft-hud-info-slot~90972aac`, and not built.
- **The assault rifle's bar** drains as it fires. Let go and after 0.4 s it starts to refill, 2.5 s from
  empty to full. Drain it completely and it turns red and will not fire until it is full again; other guns
  still work meanwhile. `burst` and `refill` in `level.js` do this for any gun. Bots switch gun while they wait.
  Its crosshair is a thin circle round a point, in three equal arcs with a gap at the very top (`public/rifle-sight.js`; the originator
  asked for it on 2027-01-02). It is as wide as the next shot may go, by the same sum the server uses (`wander()` in `public/shared.js`),
  so it grows from 15 to 77 pixels (of a screen 900 high) over two seconds of firing and is small again 0.7 s after you let go. Any gun with `spray` gets it.
  Its shot plays at 0.42 of its volume, with copies of itself one and two octaves down (`clip` in `public/game.js`).
- **The Energy Laser** is the originator's idea ("rainbow color, and the longer you hold to charge it up, the more
  damage it does. Basically, kind of like the Spartan laser", 2026-12-31). He settled that a full charge holds until
  you let go and never fires by itself (question 13). `charge` and `tap` in `level.js` do this for any beam. The
  server times the charge, so a page cannot claim one. Up to 0.2 s counts as a quick tap.
  - It holds 6 shots and has no zoom. He thought of 8 shots and a two-step scope like the sniper's, and took both back
    the same day because the gun is strong enough (2026-12-31).
  - Dying, changing gun or opening the menu throws the charge away and uses no shot. Overdrive charges it twice as fast.
  - Everyone sees a rainbow glow grow at its muzzle and hears a sound that climbs, so they know a shot is coming
    (`public/rainbow.js`). Your own reload bar fills with the colours, and flashes at full.
  - A shot to the head does no more than one to the body: with double damage, half a charge would kill.
  - Bots charge it to somewhere between half and full, then fire.
  - Its shot bends ("make it bend towards the target ... three different layers like an onion ... the longer you charge, the
    more the curve will follow them", 2026-12-31). Three rings sit round the crosshair, 9.7, 5.7 and 2.9 degrees wide on
    each side. Someone inside one when you let go pulls the shot 40, 70 or 95% of the way over to them at a full charge,
    and less in step with the charge. The beam still hits at once. It leaves along your aim, curves more and more, and
    stops at a wall on the curve. Only someone you can see pulls it, so the rings give nobody away. Bots get the same.
    All six numbers are `lock` in `level.js`; the rule is `public/bend.js`, which the server decides with.
  - It hits up to 0.5 m beside the beam, reloads in 1.4 s, and the beam is drawn as wide as it hits.
  - The rings are the "talon" look, made from pictures drawn on Replicate; the ring someone is in lights up, and its
    light runs round it with the charge. The gun is the "manta", from Meshy, which the originator chose on 2026-12-31. Its
    stock was a fish's tail and is now a plain rifle stock in the same shell, and its grip has a round bottom, because he
    asked for hilts "a little less like a fishtail" (`originals/stock.py` made both; `stock.jpg` shows before and after).
    The two other reticles and the beetle and nautilus guns are in `agent/design/mocks/rainbow-laser`.
- Walk over one to take it. You switch to it, unless you already had one, in which
  case it refills. It returns to the map after 20 s.
- You lose found guns when you die. An empty one drops you back to the rocket.
- Bots run for guns they can see nearby and use them.
- The Dash Beam (question 17, option v, with ten dashes): the originator chose the straight dash, the beams to both
  sides, the damage that climbs, black with white edges, and ten dashes. Chosen by the builder and easy to change in
  `level.js`: the name, the lengths and times, the last metre at full damage, the reload (Overdrive halves the wait, not
  the dash), and that bots leave it. Standing on the ground, aiming down goes along the floor. A push while dashing is
  felt when it ends. The dash is part of `move()` in `public/shared.js`; the server makes the same dash itself (`rush` in `sim.js`) and
  decides the hits from that; the beams others see are `public/dash.js`. The weapon is two Meshy models (`public/dash-gun.js`),
  black with white light lines: a pistol with a heavy crossbow head for the map and other fighters' hands, and the same head with a bar behind it,
  which your own hand holds, for your own view. On 2026-12-31 the originator took the solid wings off: the arms are to be beams, "a curved lightsaber", that come out of
  the weapon and not out of the body, and the crossbow had to be bigger, with firing jets. So each arm ends in a socket with a curved blade
  of light, and a rocket nozzle stands behind each arm (`public/launcher.js`). At rest the blades are short; they grow back as it reloads. In a
  dash their tips are where the server has the beams, and they start at the weapon, so near the body the picture runs up to about half a
  metre ahead of what hits. Nothing stands between the arms (he had a sword taken out). How they were made: `agent/design/mocks/dash-beam/originals/`. Pictures, slowed down: `agent/design/mocks/dash-beam/`.
- The Dash Beam makes whoever fires it lighter (the originator, 2027-01-02): a fifth of their gravity is gone from the shot until 1 s after
  the dash. He asked for a value of the gun and not a room setting, one that may be turned off for good some day: `float: 0.2` and
  `floatFor: 1000` on `weapons.dash` in `level.js`, and `float: 0` turns it off. The dash itself is a straight line that gravity never bent,
  so it shows in the jump or fall after it. A second dash starts the second again and does not add to it. Whoever a jump pad
  throws has their full weight, or they would fly past the place it is aimed at. It is `public/dash-float.js`; the test is `test-dash-float.js`.
- Whoever holds the Dash Beam sees a faint curved line on the ground where a dash would end if they fired now, as wide as the blades reach
  there (the originator, 2027-01-02, "similar" to the Range Beam's line). Only they see it, and only while the gun is ready.
  `public/dash-mark.js` tries the dash out on a copy of the body with the game's own movement, so walls, slopes, strikes, jump pads and the
  speed power-up are right without rules of their own. Where the dash ends in the air, the line lies on the ground below, fainter the higher
  it is, and over an abyss there is none. The line itself is `public/ground-line.js`, which the Range Beam's uses too. `test-dash-mark.js`
  compares it with dashes that the server plays out.
- The Dash Beam's blades are black and glow white, for everyone (the originator's pick, question 1658, 2027-01-01, over blue-white blades;
  his words: "where the beam itself is black, but it glows white"). What they leave behind in a dash is white, with a black line behind each
  tip. The jets burn blue. `launcher.js` and `dash.js` draw it. The black is drawn below zero, or the bloom of its white edges would turn it
  grey, and `game.js` cuts it off at zero at the very end.
- Each gun has its own model, made with Meshy, with bright strips in the gun's colour
  (`colour` in `level.js`), so you can tell what anyone is holding. The fighter's own
  colour stays on the armour. `public/guns.js` places the strips and the hand; a gun
  without a model gets a plain shape with the same strips.
- The shotgun is finished: the originator approved it on 2026-12-31 ("Shotgun looks
  great. We don't need anything new on shotgun"). Leave it as it is unless he asks.
  Later that day he found it hard to aim and asked for more spread or bigger pellets, so
  the spread went from 0.07 to 0.08 and the pellets became 0.3 m wide (`wide`).
- The plasma gun (2026-12-31, the originator asked for Meshy, a Replicate texture and glowing blue) was painted by
  FLUX on Replicate, and Meshy built the model and its surface from that picture. `assets/gun-plasma-2.glb` holds a
  second picture that lights only the plasma; `shine` in `public/guns.js` sets how strongly. Sources: `agent/design/mocks/plasma-gun`.
- A rocket in flight is a Meshy model with an engine flame and smoke
  (`public/rocket.js`, `assets/rocket.glb`). Its nose glows when it comes toward the viewer and not from behind. Grenades keep the plain glowing shape.
- The sniper is a pickup in each of Vantage's four corner nests (each back 90 s after it is
  taken; the originator asked for all four on 2026-12-31). Its sound is the first sniper shot and
  the air cannon from the jump pad page at 1.2x speed, together (`sounds/sniper-air-cannon.wav`): 8 shots, any one kills from full health, at any distance. A shot that passes
  within 0.9 m of a fighter still counts, but never through a wall. It cools for 3 s on
  its own timer, so changing gun does not hurry it; the other guns are ready after 0.8 s. (Until 2026-12-31: 6 s, 4 shots, back after 45 s; the originator asked for the change.)
  The right button opens a 3.5x scope, with a second level at 7x (`closer` in `level.js`; the originator asked for two
  levels on 2026-12-31): toggle goes 3.5x, 7x, closed; hold gets 7x when let go and pressed again within 350 ms. It is a round
  sight with crosshairs where the shot goes. Settings chooses hold (default with a mouse or
  controller) or toggle (default on touch screens, which get a SCOPE button). Death, a change
  of gun and the menu close it. Bots do not pick it up. Its code is `public/sniper.js`
  (particles), `wide`, `swap` and `bots` in `level.js`, and `passed` in `sim.js`.
- `ammo` on a gun in `level.js` is what makes it a pickup, and `G(...)` places one.
- Picking a gun up shows how to use it (`how` in `level.js`). The hint clears
  8 seconds after that gun is first in hand (`drawLesson` in `public/game.js`).

A new gun is an entry in `level.js`: `rocket` or `beam`, plus damage, reload,
pellets, spread, drop, push and colour. Up to nine guns. Any other behaviour,
such as a grappling hook, needs code. It also needs a grip, so that your hands
are on it in first person (`agent/design/mocks/own-arms/README.md`).

Your own hands and forearms are on the gun in first person, with plates in your
team's colour, so that you can tell which side you are on. Asked for by the
originator on 2026-12-31. Outside the team modes they are a neutral light grey.

Your team's name also stands in the top left corner of the screen for the whole of
a team match, in its colour and with its mark (`public/team-name.js`), because people
still forgot which team they were on (question 1836).

Rail shots are checked against where the shooter saw the target, up to 0.4 s
back, so a delayed connection can still aim fairly.

## Health, death and score

- You start with 100 health. Pickups can raise it to 150.
- Small pickups give 50 and return after 15 s. Large pickups, on the tower and
  the high outposts, give 100 and return after 30 s.
- You take health from up to 2.5 m to the side, and by jumping over it (asked for
  on 2026-12-31). Guns and power-ups are taken from 1.5 m. The numbers are
  `HEALTH_REACH` and `ITEM_REACH` in `public/shared.js`; bots follow them too.
- You respawn after 1.8 s, usually at the point furthest from living enemies.
- A kill is worth one frag. Dying never lowers your score, including blowing
  yourself up or drifting into space unaided. It still counts as a death.
- First to 20 frags wins.
- After a match the result stands for 3 s, and then everyone votes for 30 s on
  the next one (`next-vote.js`, `public/vote.js`). There are eight matches to
  pick from: the one just played, and seven random pairs of a mode and a level.
  They are all team modes after a team match, and none of them is after any
  other. Bots have no vote. Once everyone has picked, a flashing countdown of
  5 s runs, in which they can still change their vote, and then the vote
  closes. It never goes past the 30 s. A tie is drawn by lot, and without a vote the same match is played
  again. The Sandbox, and dev's Firefight test yard, only come up when they were just played. While others vote,
  the menu cannot change the level or the mode. With only bots there is no
  vote, and the same match starts again after 9 s.
- **The announcer says what is written large during a match**
  (`public/announcer.js`). Ordinary kills and headshots are only written (the
  originator, 2027-01-02); the other exceptions are in `SILENT` there, each
  with its reason. `test-announcer.js` fails when a new large text is neither
  said nor listed.
  - Kills within 5 s of the one before, with any gun, heard by whoever makes
    them (`QUICK`; it was 3 s until 2027-01-02, which is as long as the sniper
    rifle takes between two shots, so it could hardly make a triple): Double,
    Triple, Quadra, Penta, Hexa, Septa, Octa, Nona, Deca kill, and on in Latin
    for as long as the chain lasts (the originator, 2027-01-02: "just keep
    counting up indefinitely"): 11 Undeca, 12 Duodeca, 20 Viginti, 24
    Viginti-quadra, 100 Centi, 124 Centi-viginti-quadra, 1000 Milli. Past
    twenty the announcer says a name in pieces. Those recordings are fetched at
    the fifth quick kill. The first kill of a match is "First blood".
  - Kills in a row without dying, told to everybody (`public/streaks.js`):
    "<name> is on a rampage" at 5, "is dominating" at 10, "is unstoppable" at
    15, "is godlike" at 20. The server counts them. Bots count like people.
  - A bot's name is part of a recording. A person's is said by a voice of
    their listener's own browser, followed by a recording of the rest. Where
    that cannot be, the announcer says "Rampage" and the name is only read.
  - When both come from one kill, one's own multi-kill is said first and the
    streak after it. No line runs over another, except that a newer multi-kill
    cuts an older one off.
- On screen, health, gun, shots left, reload bar and speed sit together at the
  bottom centre, with no dark backdrop. The score stays at the top centre. The
  kill feed is top right.
- The reload bar has the colour of the gun you hold (`public/reloadbar.js`,
  from the gun's `colour`). On top of that: a charging gun shows every colour
  and flashes when full; a drained automatic gun shows dark stripes in red,
  pulsing, so it does not look like the red bar of the sniper; Overdrive is
  gold with a glow round the bar, so it does not look like the shotgun's.

## Menu and levels

The menu opens at the start and whenever you press Esc: Fight or Resume, Levels,
Settings (match mode, weapons, bot difficulty and projectile assist, shared by everyone and set by the host; mouse speed, volume, sound, the camera, and under Graphics glow, shadows and eight more effects (`public/graphics.js`),
remembered by the browser) and Controls.

Under the volume and the sound switch are three more sliders: Announcer volume, Effects volume and Music volume. The volume is the master
of all three. What the announcer says is the first, the match's music the third, and every other sound of the page is an effect
(`public/volume-groups.js`).

### Third person

Asked for by the originator on 2026-12-31 as a Settings choice, `Camera`: first person (default) or third person.
It is each player's own view. Nothing about it is sent, and the server's hit rules are the same for both.
V switches it while you play, and on a touch screen the button with a camera on it does (asked for later the same day).
Both change the same setting. While you drive or zoom, the view stays as it is and a short text names the one you picked.

- The camera stands 2.7 m behind the right shoulder (`FOOT` in `public/third.js`). It moves in when a wall, a roof,
  the ground or a vehicle is behind you, and eases back out.
- A shot starts at your eye, as in first person, and goes to the point under the crosshair. It is drawn from the
  muzzle. When a wall that the camera sees past stops the shot, nothing says so:
  the crosshair is the only thing in the middle (the originator, 2026-12-31).
- Zooming the rail or the sniper is first person until you let go. A driver keeps the vehicle's camera.
- **What it lets a player see.** The camera is 0.3 m above the eye looking level, and 1.3 m above it looking 23 degrees
  down, so it sees over a wall that hides you completely. Between 2,000 pairs of random places on each level, 4 to 35 m
  apart, it sees someone in 25% to 60% of the cases where first person sees nobody. The originator decided on
  2026-12-31 that it needs no limit (question 1602).

| Level | What it is |
|---|---|
| Orbit | the big one, described below |
| Foundry | closed in by 14 m walls and a solid roof, with catwalks and close fights; nobody can fall or be blasted out |
| Moonshot | gravity 6 instead of 16, islands far apart joined by jumps and pads |
| Pocket | one small deck and two ledges, for quick matches |
| Vantage | the largest, 274 m square, three times Orbit's area; made for long shots. One flowing violet build with sunken lounges, rises, a tapering edge, pits people can run out of, and alien towers, domes and ships round the map; see below and `mocks/vantage-v2/README.md` |
| Mirewood | an overgrown forest in fog so thick that nobody can be seen from more than about 30 m, with bogs that slow people; see `design.arena-mirewood-level~8dd7b2da.md` |

- Everyone shares one arena, so choosing a level starts a new match there for
  everyone, with scores at zero. Anyone may choose.
- It happens at once if no other person is fighting or the match is over. Otherwise
  everyone gets 5 seconds' notice, and choosing the current level calls it off.
- The level stays until someone chooses another.
- Orbit is in `level.js`, the others in `levels.js`. They share the guns. Each can
  set its own gravity, speed, jump and frag limit. A new entry appears in the menu.
- A level that is taken out gets an entry in `public/gone-levels.js`, which says what took its place: a saved room, a
  choice or an open vote that names it goes on with that one. `test-gone-levels.js` checks it.

## Vantage

This is the level that was called Vantage V3 until 2027-01-01. The first Vantage and the grey Vantage V2, which it was made
from, were taken out of `main` that day ("now that Vantage V3 is canon", the originator), and then it got the name Vantage.
Its id is still `vantage3`, so rooms and votes that were on it went on. It has the layout of both: what lies where is in `vantage-layout.js`, the shapes of the platforms
and the floor in `public/vantage2-plan.js`, and `level-vantage3.js` puts them together. How it is built and drawn is in
`mocks/vantage-v2/README.md`.

Built so that long-range play pays off. One open ground with a ring of walkways 8 to
12 m above it, joining two bases, two side platforms and four corners, and four spans
from those in to a centre deck.

- A sniper's nest stands above each corner, at 14 or 18 m, reached by a ramp, with low
  walls to crouch behind. Two opposite corners are higher than the other two.
- Walkways are 12 m wide, twice what they were at first. Ramps from the ground are 7 m
  wide, the others 5 to 5.5 m. Those to the bases, side platforms and tower each end on a landing wider than the ramp.
  The nest ramps start in the middle of the corner platform, facing the walkway, and go straight into the nest.
  The originator asked for this on 2026-12-31.
- The centre tower is at 17 m. It has the large pickup, and everyone can see it.
- Everything can be walked to without jumping. Jump pads from the ground are quicker.
- Crates and walls from 1.3 to 4.5 m, and two hills in half steps, give cover on the ground.
- The ground has sunken courts 3 m down (level -1), most with a pit 6 m down (level -2), and a trench
  from one middle court to the other under a bridge. Steps lead in and out, and their walls are slopes people run up, so no jumping is needed.
  Health and guns sit below. The `dig` and `ramp` calls in `vantage-layout.js` place them; the ground is built
  around them in solid pieces, so there is no gap to space. The level lists `ways`, so bots go down and up.
  The originator asked for this on 2026-12-31.
- Bots do not linger down there. `low` on the level tells them which floors are pits: they go down for a pickup or a
  fight and not to pass through (a way through counts double, `DOWN` in `paths.js`), and one that falls in works out
  its way from where it lands. Every place to stand below the ground must have a route out: `test-pits.js` checks
  that and how long they stay, and `node test-pits.js --long` prints the numbers. The originator asked for this on 2026-12-31.
- North and south halves are the same, turned half way round, in different colours.
- Every gun that is a pickup is somewhere here, at least twice (the originator asked for this on 2026-12-31, which
  lifts his earlier "no new guns on the old maps" for Vantage only). Seismic Pulse: in the trench under each bridge.
  Assault rifle: on each base. Plasma gun: on each side platform. Range beam: on the centre
  deck, where the walkway from each base comes in (moved there on 2026-12-31, because hardly anyone found it in the courts).
  Energy Laser: on the landing at the top of each ramp up the centre tower, which has the longest views outside the
  nests; back 90 s after it is taken, like the sniper (the originator, 2026-12-31). Dash beam: on the square half way along each centre span, with the courts below on both sides. The originator
  asked for these two on Vantage on 2026-12-31. Bots leave the dash beam where it lies (`bots: false`).
- The four pits beside the Seismic Pulse trenches each hold a blue health (100, back after 30 s), as a reward for the
  risk of going down (the originator asked for this on 2026-12-31). Two of them held grenades and two a green health.
- Every other health below ground on Vantage is blue too (asked for on 2026-12-31: "any pit where we have a health bar"):
  the two pits by the side platforms that hold health, and the four sunken courts behind the bases.
- Power-ups (the originator asked for them on 2026-12-31): two jetpacks and two speeds, one in the middle of each of the
  four long side walkways, and one Overdrive on top of the centre tower. Each is back 30 s after it is taken.
- Bots top it up to 10 fighters instead of 5 (`fill` in `level-vantage3.js`).
- Haze starts further away on large levels, and beams reach 500 m on every level.

## The arena (Orbit)

Open space: stars, a ringed planet and no walls, so anyone can be blasted off.
The planet (`public/planet.js`) is a gas giant: slowly turning cloud bands stirred by
the nebula picture, and a ring with gaps in which 16,000 ice particles orbit.
A 60 m main deck holds the centre tower with the large pickup, two balconies
reached by stairs, and cover. Around it, the same layout on all four sides:

- a side deck, stepping stones and a corner deck, forming a ring you can run.
  Gaps are 6 m or less, while a running jump clears about 22 m;
- a high outpost with a large pickup and a low outpost with a small one, both
  reached by jump pad;
- a jump pad on each corner deck and each low outpost that throws you up to the
  next high outpost clockwise: green to orange, orange to purple, purple to cyan,
  cyan to green. High outposts have no pads to each other, only one back down to
  their own side deck.

The look is Forerunner, after Halo: silver metal, clean angles, lines of light.
The solid pieces are plain boxes to the physics but drawn that way by
`public/shapes.js`: cut corners, chevrons on cover, waisted pillars, round glyphs in
the larger floors, and ribbed hulls ending in a needle under everything that floats.
Any box added to the level gets this by itself. Each area keeps its colour in its
lights and edges, with a tint in the metal. Around the arena, out of reach, stand four leaning
gates and four split spires with a beam rising from each; these are scenery only.
Their lights, and those under the platforms and on the pillars, have a gentle glow, much weaker than that of the other lights (`SOFT` in
`public/game.js`).

Fall and you lose a frag. If someone hit you in the last 5 s, they get the kill
instead. Bots stop at edges and jump the gaps. All graphics are
original and generated in code. So are the sounds, except the shotgun, the
railgun and the gravity gun (a plasma shot, part synthesised, and one for the pull), which are recordings made with Stable Audio on Replicate
(the railgun layers a low metal bolt ring with a small explosion)
(`public/sounds.js`, originals in `sounds/`); ElevenLabs versions are to be compared
with them. No Quake maps, models or audio are used.

What you hear when your shot hits somebody's body goes by family of weapon (`public/hit-sounds.js`, recordings
in `assets/hits/`), as the originator picked on 2027-01-02 in questions 1608 to 1612. All five are synthesised.
A hit on a vehicle counts too. A headshot and being hit yourself have sounds of their own.

| family    | weapons                                                              | sound           |
|-----------|----------------------------------------------------------------------|-----------------|
| ballistic | assault rifle, shotgun, railgun, sniper, the buggy's launcher        | Armour crack    |
| energy    | plasma gun, energy laser, the hover bike's bolts                     | Sizzle          |
| beam      | Range Beam, at most four times a second                              | Relay           |
| explosive | rocket, grenades, Seismic Pulse, crates, wrecks, the bomb            | Boom and debris |
| impact    | Dash Beam, gravity gun, being run over, being knocked off the level  | Body slam       |

## Teams

Asked for on 2026-12-31, in magenta and cyan. **Match mode** (Settings) is one
setting for the arena, set by the host: Deathmatch, which is how the game was and
is where it starts, or Teams. A new mode is a new match for everyone, at once if
the host plays alone and after 5 s if others are in the fight. The modes and the
teams' colours are in `public/modes.js`, the rules in `teams.js`, the test is
`test-teams.js`.

- **Who is on which team.** People go where there are fewer people, so that two
  people who join play against each other, each with bots. Teams are dealt
  anew at every match.
- **Both teams are the same size.** Bots see to that while there are any. A
  number the host sets is how many bots there are at least: with 6 and one person
  there are 7, so that it is 4 against 4. Only where 11 would be needed there is
  one fewer than the 10 that were set. None stays none, and a deathmatch has
  exactly the number. Whoever is paused or has dropped out for 5 s is not counted,
  as with the game open in a second tab: a bot fights in their place until they
  are back. Bots come, go and change sides for this; people never do. The test is
  `test-even-teams.js`.
- **Teammates cannot hurt each other**, with any gun, blast, crate or vehicle,
  and do not push each other either, as a push off an edge would kill. Shots and
  rockets go through a teammate and hit whoever is behind. A vehicle with a
  teammate in it takes nothing from you, and nobody gets in beside an enemy
  driver. Your own rockets still hurt you.
- **Score.** Every frag counts for the team, and the first team to 40 wins (twice
  the frag limit). The top of the screen shows both scores, your own team first.
  The scoreboard lists the teams with their people under them.
- **Colours.** Magenta `#ff70e4` and cyan `#10c4ec` colour the body, the name, the
  kill feed and the scoreboard. They are equally light to the eye, so neither
  stands out by being brighter. A diamond marks magenta names and a triangle cyan
  ones, for people who cannot tell the two colours apart.

## The Railgun going through people and bouncing, off by default

The Railgun stops at the first body or wall. On 2027-01-01 the originator tried
it going through people and bouncing, and wants it as an advanced room setting:
"I don't want that in the main game". The host of a room turns it on in Settings,
Room settings, Advanced room settings, under Guns: **Railgun goes through
players** (on or off) and **Railgun bounces** (off, once or twice). Both are
dials (`public/dials.js`) and hold for everyone in the room, bots too, at once,
and for the Railgun of Instagib as well. With both on, one shot
hits everybody on its line, each for the full damage and each once. Walls,
floors, slopes, crates and vehicles throw it back at the angle it came in, twice
at most, and it goes 500 m in all. It never hurts the shooter and passes through
teammates unharmed. A vehicle takes the damage and throws the shot back. The
drawn beam follows the whole path. Bots' shots do the same, but bots do not aim
for a bounce. The buggy's six barrels are a gun of their own and never do
either. The path is worked out in `rail-bounce.js`, and the test is
`test-rail-bounce.js`.

## Weapons: Normal, Shotty Snipers and Instagib

Asked for by the originator on 2026-12-31: "it can be paired with any other
existing game mode". **Weapons** (Settings, under Match mode) is the host's, and
a change starts a new match as a new mode does. It stays for the matches and
levels after. `public/kits.js` has the three, and `test-kits.js` tests them. Instagib was called
Railgun Insta-kill until 2027-01-02; its id is `insta`.

|                 | Normal        | Shotty Snipers         | Instagib              |
|-----------------|---------------|------------------------|-----------------------|
| You start with  | rocket, rail  | shotgun, sniper rifle  | railgun               |
| Shots           | as usual      | endless                | endless               |
| Guns on the map | the level's   | none                   | none                  |
| Health          | the level's   | the level's            | none                  |
| Power-ups       | the level's   | the level's            | the level's           |
| Vehicles        | drive, shoot  | drive only             | drive only            |
| One rail hit    | 90            |                        | kills, a Titan too    |

- **How it works.** A set changes the level that both the server and the page
  play on: its list of guns, its pickups, and whether vehicles shoot. The number
  keys, the Guide and the bots follow from that.
- **Vehicles** are left to drive because their guns are weapons too. A passenger
  fires the gun they carry. A rail hit on the vehicle itself wrecks it.
  Where the name of the vehicle's gun would stand, the driver reads "No vehicle guns in
  Instagib" (`noVehicleGuns()` in `public/kits.js`).
- **Modes keep their own rules**, but for a Titan's toughness, which does not
  count against the railgun. The infected of Outbreak have their Dash Beam and
  no other gun.
  Crates still explode, and so does the bomb.
- **The vote after a match.** The match just played keeps its weapons. Of the seven
  other matches one, drawn by lot, has Shotty Snipers and one Instagib;
  the rest are Normal.
- **Bots** have the same guns (`bot-kit.js`). In Shotty Snipers half of them
  climb to a high place nearby and snipe, and the rest run at people. All use the
  shotgun within its 12 m. With the Instagib Railgun they aim half as well as
  with the usual one and wait longer, so that on Normal difficulty people live
  about as long as before. `node tools/kit-bots.js` measures that.

## King of the Hill, Relic, Titan and Outbreak

Asked for on 2026-12-31: four more match modes, everyone for themselves, in the
same list as Teams. What each is played for scores points, and frags are only
counted. The first to the limit wins, or whoever has most when the time is up.
A line under the score says how things stand, and a mark on the screen shows
where to go, through walls and with the distance. `modes.js` runs them, each has
a file (`mode-hill.js` and so on), the places are in `mode-places.js`, what the
page draws is in `public/objective.js`, and the test is `test-modes.js`.

| Mode | A point for | Ends at | Time |
|---|---|---|---|
| King of the Hill | each second alone in the circle | 60 | 8 min |
| Relic | each second with the relic | 60 | 8 min |
| Titan | each frag as the Titan, and killing the Titan | 15 | 8 min |
| Outbreak | each second as a survivor | 240 | 10 min |

- **King of the Hill.** The circle is 6.25 m wide to each side, half of what it was until 2027-01-02, and moves every
  40 s to one of the nearer places, and the announcer says "Hill moved". For the
  last 5 s before that its ring, its beam and its crown blink twice a second
  (`public/hill-blink.js`, test `test-hill-blink.js`). With two people in it nobody
  scores, and the line under the score says "The hill is contested". Whoever holds it alone sees it, as everyone does, in
  the colour of their own character; red is a fight and white is nobody. Whoever holds it also has a plate in that
  colour in the centre of the lower third, "You control the hill", with the time until it moves (`public/lower-third.js`).
  The plate is there only then: not in a fight, nor when it is somebody else's or nobody's. Its places
  are its own, in `hill-places.js`: a whole circle on one floor, with no edge to
  fall off and no conveyor belt in it. Pocket's is 10 m and that of Moonshot's
  islands 8.5 m, as before: the originator asked for half of those that were 12.5 m.
  So Moonshot's middle one, 6.25 m, is now smaller than its others. The test is `test-hill.js`.
- **Relic.** It floats over whoever holds it, for everyone to see. The holder can
  still shoot. It drops where they die; left for 20 s, or lost in space, it comes
  back at another place.
- **Titan.** Chosen by lot 4 s into the match. A third bigger, and takes a third
  of the damage, at most 33 health from one hit, so no gun kills a Titan in one
  shot. Whoever kills the Titan is the next. If the Titan dies by their own hand
  or leaves, someone is chosen by lot.
- **Outbreak.** A match has rounds of up to 75 s. One in four starts infected,
  those who have least often been. The infected have a Dash Beam and no other
  gun, run 1.3 times as fast and take 40% of the damage. It is the one from the map
  (0.9 s between dashes, more damage the further it has come, all of it after 17 m)
  but never runs out, also in Shotty Snipers and Instagib, where no map has it.
  They cannot pick up guns. Until 2027-01-01 they had claws instead.
  Whoever they kill turns. Survivors cannot hurt each other. Whoever joins in the
  middle of a round is infected. The infected see a pointer over every living
  survivor, through walls and at any distance, with the metres to them; out of
  view only the nearest has one, at the edge of the screen (`public/survivors.js`,
  test `test-survivors.js`). Survivors have no such mark over anyone. Bots are
  not changed by it: they always knew where the nearest survivor is.
  Whoever turns hears the announcer say "Infected"; the large text is "You are
  infected". The others hear how many survivors are left, "Two survivors
  remaining", from ten down, and have a line in the feed. A count waits for the
  line being said, and a newer count takes its place. At the start of a match, and after the
  "Go" of a later round, each hears their own side, "You start infected" or "Survive" (`public/outbreak-voice.js`, test
  `test-outbreak-voice.js`). With ten seconds left and a survivor alive, the
  announcer counts "Ten" to "One" with the clock on the screen, then says
  "Survivors win this round". Then comes the break between rounds, below.
  The count ends when the last survivor turns. While it runs no count of
  survivors and no "Double kill" is spoken; only your own "Infected" is, and the
  number gives way to it (`public/outbreak-countdown.js`, test
  `test-outbreak-countdown.js`).
- **Infected bots** (`bot-dash.js`) run at the nearest survivor and dash at them
  from as far as a dash reaches, aiming where the survivor will be. They do not dash
  where it would take them off the level. `node tools/outbreak-bots.js` shows how
  rounds go with bots alone, and the test is `test-outbreak.js`.
- **Bots** go for the circle, the relic, the Titan or the survivors. On levels
  that list no ways for bots they find routes for this all the same.
- **Bots on the hill** (`bot-hold.js`). Every bot goes for the circle, each to a
  place of its own, and turns back before it leaves it. They fight whoever is in
  the circle first, then whoever is within 12 m of it, within 14 m of them, or has
  just hit them. They leave it for health below 45 and for a gun when they have
  none, if one is near. They come back to life nearer to it than people do.
  `tools/hill-bots.js` measures how well they hold it.
- **A new level** needs two in `flag-places.js`, at least three places in `hill-places.js` and three in
  `mode-places.js`, and says which
  of them the team modes use. Without them
  the modes use places where people start.

## Territories, Bomb and Advance

Three modes for the two teams, asked for on 2026-12-31. Teammates, bots and the
scoreboard are as in Teams; frags are counted and score nothing. The rules are in
`mode-territories.js`, `mode-bomb.js` and `mode-advance.js`, the tests are
`test-team-modes.js` and `test-bomb.js`. Which places each uses is in `mode-places.js`: `zones`,
`sites` and `line`.

- **Territories.** Three circles, or five on Vantage, Sunder and Gulch. A team
  takes one by being in it for 3 s with no enemy there. Every circle scores a
  point a second for the team that holds it. First to 500, or the most after
  8 minutes.
- **Who hears that a circle was taken** (the originator, 2027-01-02). In
  Territories the announcer says "Territory captured" to the team that takes one
  and "Territory lost" to the team that held it, with the same words large on the
  screen. A team that sees the enemy take a circle that was nobody's hears
  nothing. When several change hands at once each of the two is said once, 2 s
  apart. In Advance the same words say where to go next: "Territory captured: on
  to B", "Territory lost: fall back to B". The code is in
  `public/territory-voice.js` and `public/news.js`, the test is
  `test-territory-voice.js`. The circle of King of the Hill has no such line: it
  belongs to one person, not a team, and changes hands whenever somebody steps in.
- **Bomb.** One team attacks. There is one bomb. It lies where the attackers
  start, and the first of them to touch it carries it, on their back for all to
  see. Only the carrier plants it, by standing on site A or B for 4 s; it goes
  off after 30 s and kills whoever is near. A defender defuses it by standing
  beside it for 3 s. Leaving or dying starts either over.
  No bomb planted in 90 s, or a bomb defused, is a round for the defenders. The
  teams swap after every round, and 4 rounds win.
- **Where the Bomb's sites are** (the originator, 2027-01-02). A and B are
  equally far on foot from where the attackers start, to a tenth, and two
  different kinds of place: on Vantage the deck in the middle and a sunken court
  behind a base. They are never one spot on both sides of the map. Sunder's and
  the ice level's are where the originator put them. `tools/bomb-sites.js`
  measures them, finds others and lets bots play them; `test-bomb-sites.js` checks them.
- **The break between rounds** (the originator, 2027-01-02), the same in Bomb,
  Outbreak and Advance. Nobody is frozen. For 4 s everybody runs on and sees and
  hears how the round ended: "Round won" or "Round lost" in Bomb, who has won in
  Outbreak, how many circles were taken in Advance. Then everybody is put at a
  start, and 4.5 s are counted: "Next round", 3, 2, 1, "Go", with what you are to
  do under the numbers. Until "Go" nothing counts: no damage to people or
  vehicles, no frags, no points, no bomb to pick up, and whoever falls off the
  level is back at a start. A match without time for another round stays with the
  result. The match clock runs on. The code is in `round-break.js` and
  `public/round-break.js`, the test is `test-round-break.js`.
  In Outbreak the infected use the countdown to run up to the survivors: with
  bots, from about 50 m off to about 8 m (measured on four levels).
- **A dropped bomb.** A carrier who dies, leaves, pauses or gets into a vehicle
  drops it where they are, or, over the edge, where they last stood. Any attacker
  picks it up by touching it. Defenders cannot. After 30 s on the ground it is
  back where the attackers start, and it flashes for the last 5 of them.
- **Who sees the bomb** (the originator, 2026-12-31). The attackers have a mark
  over it at all times, through walls and at the edge of the screen. The
  defenders have one once it is planted. Then the seconds that are left stand over
  it, and round them a ring in the defenders' colour that empties while it is
  defused. All of this is in `public/bomb.js`.
- **Bots with the bomb.** The two nearest go for a bomb that lies there. Most of
  the others stay beside whoever has it, and one in four goes to the other site.
- **Advance.** Attackers take circle A, which opens B, and so on to the last. There
  are three, and six on Sunder (A to F). Each takes 8 s in the circle with no
  defender in it, and what is done stays done. They have 2 minutes, and 45 s more
  for each circle. Then the teams swap. More circles wins; with as many, the faster team; with neither, it is a draw.
- **A circle fills while it is taken** (the originator, 2026-12-31). In
  Territories and Advance its ring and its beam fill round together, clockwise from
  the same side (+Z), in the colour of the team that takes it. Until 2027-01-02 the
  beam filled from the ground up; the originator asked for it to go round. It stands
  still while the circle is fought over, and goes back when it is left, as the rules
  have it. Sunder's own beam over the Raft is that circle's beam and has its colour. The code is in `public/point-fill.js`, `public/ring.js`
  and `public/level-beam.js`, the test is `test-point-fill.js`.
- **No beam goes away when you stand in it** (the originator, 2027-01-02). People walk
  through the beam of a circle, a bomb site, the hill or a flag and see it from
  inside, at 70% of its strength (`INSIDE` in `public/ring.js`), so that it does not
  hide the fight.
- **Where people start in Advance.** A rule, asked for on 2026-12-31. Attackers
  never start near the circle they attack: 45 m off at least, on the smaller
  levels 28 m or more, and 22 m for B on Pocket, which is too small for more. Defenders start outside the circle they defend, 5 m
  from its edge at least, and nearer to it than any attacker. A bot needs about
  4 s from an attacker's start and 2 s from a defender's. On Moonshot it is 8 s
  and 4 s for A and C, which are on islands that can only be jumped to. The rule
  is in `advance-starts.js` and the places in `advance-spots.js`, which
  `node tools/advance-starts.js` writes from the circles in `mode-places.js`. Run
  it again for a level whose ground or circles change; `test-advance-starts.js`
  says when.
- **Where Advance is played.** On every level. Gulch suits it best: its circles
  run the length of the canyon, from west to east.

## Capture the Flag

Asked for on 2026-12-31 (question 1632), a team mode like the three above. Each
team has a flag on a stand at its base. Touching the other team's flag takes it,
and it scores when it is brought to your own stand while your own flag is there.
First to 3, or the most after 10 minutes. The rules are in `mode-flag.js`, the
places in `flag-places.js`, how it looks in `public/flag.js`, and the test is
`test-flag.js`.

- **Dropping.** A carrier who dies, leaves, pauses or gets into a vehicle drops
  the flag where they are. Touching your own flag there returns it. Nobody
  touches it for 30 s, or it falls into space, and it is home again.
- **Home** is your own flag's stand, with a ring of light in your team's colour.
  While you carry the enemy's flag the ring beats, and a house with HOME and the
  distance points to it, also when it is behind you. The match starts with a
  small line that says where to bring the flag.
- **Own flag must be home to score** (Room settings, on at first) is the rule
  above. The host can turn it off: then a flag counts whenever it is brought
  home, also while your own is carried off or lies somewhere, and bots go
  straight home with it (the originator, 2027-01-02).
- **Everyone sees both flags**, through walls and with the distance, as with the
  relic. The small line under the score says who has them. Each cloth has its
  team's mark, for people who cannot tell the two colours apart. Nothing about
  the flags is ever large on the screen (the originator, 2026-12-31).
- **The announcer** says what happens, from your team's side: "Your flag was
  taken", "Your flag was dropped", "Your flag is home again", "Enemy flag taken",
  "Enemy flag dropped", "Flag captured", "Enemy captured your flag". The
  lines wait for each other, and one that is 4 s late is left out. A page whose
  player is paused announces nothing of the match: with the game open in two tabs,
  the second one told the same event from the other team's side.
- **People come back near their own flag**, unless an enemy is there.
- **Bots.** One in four guards the flag and the others go for the enemy's. On a
  long way two in three go round by a side. The carrier runs home, and waits there
  while its own flag is gone. The others stay by the carrier, or go after whoever
  has their own flag. `tools/flag-bots.js` measures how often they score.
- **Vantage.** The flags stand in opposite corners, 297 m apart, on the platforms
  8 m up under the sniper nests, at the originator's word (2027-01-02). Magenta has
  the north-east one, cyan the south-west one.
- **Gulch.** The flags stand on the two unfinished bridges, 5 m from the end that
  hangs in the air, at the originator's word. The level's `hops` tell bots that
  they can drop off those ends, and jump onto the south bridge from the mesa.
- **Places.** On every level. Orbit, Foundry, Moonshot, Pocket, Vantage and
  Sirocco have two matched halves, and the flags match too. Sunder, Gulch,
  Mirewood and the Sandbox do not, so one team may have it a little easier there.
  On Sirocco they stand inside the bunkers, where the corridors of the lower
  floor cross, at the originator's word. On Sunder they stand 14 m up, also at
  the originator's word: magenta's on the wide deck of the pink tower in the east, and
  cyan's on the ledge along the Dam in the west, the orange side.

## Players, bots and the big screen

- Up to 24 people. Bots top the arena up to five fighters and leave as people
  join.
- **Number of bots** (menu, Settings) belongs to the arena, so the host sets it for
  everyone: Automatic is the topping up above, None leaves only people, and 1 to 10
  is exactly that many however many people play. It stays until the host changes it,
  also when everyone has left.
- Bots use rockets up close and the rail beyond 16 m. They lead moving targets,
  react after about half a second and miss on purpose some of the time.
- **Bot difficulty** (Settings: Newbie, Easy, Normal, Hard, Brutal) is one setting
  for the whole arena. Only the host can change it, it applies at once without
  a new match, and everyone sees who changed it. It changes reaction time, aim,
  pause between shots, turning and (on Easy) how well they lead a moving target;
  never health or damage. Normal is how bots were before. The numbers are `SKILLS`
  in `sim.js`. It lasts through live updates; after more than a minute offline
  it is Normal again.
- **Newbie bots** (`newbie.js`) are for people who play for the first time. They
  aim worse and shoot later than Easy ones, and they also behave like beginners.
  In a fight they jump about a quarter as often and mostly stand or walk
  straight. Every 3.5 to 9 s they stop to look round for 0.9 to 2.6 s, unless a
  hit wakes them, and after that they often go somewhere else or walk on past a
  fight. They pick up and use everything as other bots do.
- **The host** is the human who has been in the game longest (`host` in `sim.js`;
  ids only count up). Only the host changes what is set for everyone: match
  mode, weapons, bot difficulty, number of bots, projectile assist and Vehicles. The server refuses anyone else, and
  their controls are disabled, with a line saying who the host is. A dropped
  connection or a reload keeps the role for 10 s; then it passes to the next
  longest. Bots and `/?watch` screens are never host. A choice made before
  joining counts only if that player is the host. Levels stay open to everyone.
- **Projectile assist** (Settings, 0 to 10, starts at 0) is one level for the
  arena, set by the host. It makes everyone's body bigger, for hits only and on
  every side, for shots that people fire: 0.05 m a step (`ASSIST` in
  `public/shared.js`), so 0.5 m at 10. Shots bots fire never get it. It counts
  for beams, for rockets and everything else that flies, for blasts, for the
  Range Beam's cone (its crosshair agrees), for the dash beam's wings and for the
  Seismic Pulse. A blast is
  no bigger, but is measured to the bigger body, except for whoever fired it. A hit
  that needs the bigger body needs the real one in sight, so the assist adds no hit
  through or round a wall. That is about the assist only: a blast still reaches
  through walls as far as it does with the assist off (see Guns). Such a hit is
  never a headshot, and whoever a beam really meets comes first. Exploding crates do
  not get it. The rules are in `sim.js`, the test is `assist-test.js`. It replaced aim assist, which turned the player's view.
- **Radar** (Room settings, off at first: Motion or Firing) looks like Halo 3's
  motion tracker, at the originator's word of 2027-01-02: a slightly tilted blue
  disc with a lighter wedge for what is ahead, and its range beside it. Where he
  wants something else than Halo 3 has, his word holds: it is at the top right and
  has no ring inside, dots are white and red, of one size and with soft edges
  (`public/radar.js`, `test-radar.js`). The kill feed goes under it.
- **Show map coordinates** (Room settings, off at first) puts where you stand at the
  top of the screen, in metres: X runs east, Y is how high your feet
  are and Z runs south, the game's own axes. A place somebody reads out goes into a
  level file as `[X, Y, Z]`. North is the smaller Z on every level. The compass bar
  is above it. `public/map-position.js`, test `test-map-position.js`.
- **Compass bar** (Room settings, on at first) is the whole circle as one strip at
  the top of the screen. It slides as you turn. N, E, S and W are letters, and large
  ticks stand for the four between them. The flags, the hill and the other objectives
  are below the letters, also when they are behind you. Nothing is drawn behind it. The
  scores stand at its two ends, yours at the left, and the score line is gone. An upright
  phone keeps the scores in its corner and has the bar under the radar.
  `public/compass.js`, test `test-compass.js`.
- **Pausing** (Esc, or switching to another window) takes you out of the arena, so
  you can go and ask reflect for a change. You cannot be hit, and Resume puts you
  back in the same place with the same health and score. You vanish from the
  arena and from everyone else's scoreboard at once, for as long as you are away.
- `/?watch` is a circling camera with live scores, for a projector.

## Creatures

The creature comes in four stages: larva, leaper, sprinter and scythe crab. Each
is a file of numbers (`public/creature-<stage>.js`). The match mode Firefight has
them. Until the ice level has it, it is played on a flat copy of that level's ways,
the Firefight test yard, which is in the Levels menu of the dev copy only, marked
TEST (`trial-levels.js`). They can also be tried in the Sandbox, through the
gate to the left of the start. In the first yard they hurt nobody. Behind it, past
a red bar that has to be jumped, is a second yard where they attack.

- **Hunters and feeders.** A hunter goes for the nearest person. A feeder goes to
  a place the mode gives it and stays, and turns on whoever comes within 9 m.
- **Nobody holds up a firefight from a ledge.** When three ways in a row did not
  lead to somebody, which takes about 4 s, a creature leaves them be for 10 s and
  goes for the nearest person it can get to. When there is nobody like that, a
  hunter goes to the vein's front and feeds it. Every 10 s it asks whether there
  is a way to them now, without leaving the vein. Somebody in the air or in a
  vehicle is given up after 10 s. It still leaps at whoever it sees within its
  leap. In the Sandbox's yards nobody is given up (`creature-give-up.js`).
- **They go only where they fit.** Ways are worked out for each stage's size. The
  crab takes no tunnel 4 m wide. It bends its tail down under a roof of 5 m, and
  then it is 4 m high. Only larvae use the crouch tunnels; the leaper would fit,
  but those are kept for the larvae.
- **A raised blade comes before every bite,** for 0.15 s (larva) to 0.75 s (crab).
  Whoever walks away in that time is not bitten.
- **The crab scuttles, and sprints in bursts.** It goes at 6 m/s. At somebody it
  sees who is more than 12 m from it, body to body, it sprints at 12 m/s for 2.5 s at
  most, until it is 8 m from him or loses sight of him, and then not again for 4 s. In
  the Sandbox's first yard, where it is after nobody, it walks at 1.9 m/s. The other
  stages have one speed (`sprint` in a stage's file).
- **The crab strikes on the way.** When it comes straight at somebody its blade goes up
  6.5 m from him and it scuttles on until the blade comes down, but not into him. One
  that stands strikes from where it stands, as the other stages do (`bite.coming`).
- **Leaps.** All but the larva leap at somebody they see, every 4 s at most, and
  only where there is floor to come down on.
- **The larva has no eyes.** It notices people within 9 m, also behind a wall, and
  otherwise keeps to its route. The others run straight at whoever they see within
  45 m.
- **They do not step off an edge.** A push throws them off: all of it moves a
  larva, 15% of it a crab.
- **Nothing pushes them into something solid.** One that would end a step in a
  wall, in a roof or under the ground stays where it was. Otherwise the next step
  would throw it out on the far side, on top of the ice.
- **The crab has six legs and moves of its own.** It walks up to 3 m/s, scuttles up
  to 9 and sprints faster than that. Strikes go left and right in turn, and the
  blade crosses its front as the bite lands. Running, its legs keep their step
  while it strikes. Its tail lies behind it while it runs and under a roof lower
  than 6.6 m, and is curled over its back otherwise. The scythes never point back.
  The moves are in `assets/creature-crab-2.glb`; `public/crab-act.js` chooses them,
  `public/creature-clips.js` plays them and `test-crab-act.js` measures them. The
  other three stages still have the older body of stiff parts.
- **Their kills count for nobody.** The death counts for the person who died.

`creature-mind.js` has what they do, `creature-paths.js` their ways, and
`test-creature-hunt.js` tests both. `test-crab-pace.js` tests how fast the crab goes. `creature-solid.js` keeps them out of walls and
roofs, tested by `test-creature-solid.js`, and `test-creature-give-up.js` tests whom
they leave alone.

## Live updates

| Change | What players see |
|---|---|
| Map, guns, pickups, speed, gravity, sky | "Arena updated", in place |
| Graphics, controls, rules, bots | "Game updated", no page reload |
| The server itself | a short reconnect, same place and health |
| A broken edit | refused, or undone if it crashes in the first seconds |

Rules that every change must keep:

- **Nobody loses their place.** Position, speed, health, score, held keys and
  the captured mouse survive. Someone who leaves vanishes at once; their place is
  kept for 10 s in case they reconnect.
- **Nobody ends up inside a wall.** Anyone caught by new geometry is moved to
  the nearest free spot.
- **The server decides** hits, health and scores.

The README lists which file to edit for each kind of change.

## Power-ups

Timed power-ups are items a level lists as `{ p, power, wait }`, with `power` one of the keys of
`POWERS` in `public/shared.js`. The server keeps when each ends in `p.has`, and dying ends them all.

| power | what it does | lasts |
|---|---|---|
| `jetpack` | hold jump to fly; 6 s of fuel, refills in 6 s | 30 s |
| `haste` (OVERDRIVE) | halves every reload, refill and jetpack recharge | 25 s |
| `speed` | runs 1.5 times as fast, with sparks behind the feet | 40 s |

Sunder has `speed`, 7 m from the Yard shotgun, and `jetpack`, on top of the orange pyramid (the
Ziggurat's 17 m deck). `haste` is on Sunder's crane cab, the green 18 m deck, and on Ice Caverns' lower bridge. `jet-test.js` holds the list and checks it.

Whoever thrusts with the jetpack has a jet of moving plasma out of each nozzle, with bright shock diamonds in it and a faint
light on the floor when that is less than 7 m below (`public/plume.js`). The jet is drawn by adding up light through a volume,
so it has no hard edge from any side, and everybody's jets share one shape and one material.
The hover bike's two nozzles have the same jets, pointing back (`public/bike-jets.js`).

### Bots with a power-up

- **Bots pick up all three.** They run for a jetpack or speed that is within 22 m, on their own
  level and in sight, as they do for a gun, whether or not they hold a gun already. They leave it
  if they still have 10 s of the same one, or if they are sniping from a perch. They do not run
  for overdrive; they take it in passing.
- **They fly** (`bot-jet.js`). A bot flies up to a high place within 35 m, or, in a fight,
  sometimes to a spot 8 to 18 m to the side, and stays over it for a while, swinging and shooting.
  Each flight is first flown on a copy of the bot with the real physics; one that would hit
  something or land with under 30% of the tank left is not flown. A bot that is knocked off course,
  or nearly out of fuel, comes down where it is. One that falls off the level flies back.
- **Difficulty** (`FLYING`) sets how long they stay on the ground between flights (easy 5 to 9 s,
  normal 2 to 5, hard 1 to 2.5, brutal under 1) and how long they stay up to fight (1, 2.5, 3.5
  and 4.5 s). Newbies overuse it: they take off again as soon as the tank allows, stay up 5 s to
  fight, and with nobody about they fly to any place, not only a high one.
- **Running with speed** they look further ahead for edges and do not jump about in a fight, as
  such a jump goes 34 m.
- **Every bot** works out where a jump or a step off an edge will land, and does not take it when
  that is open space (`lands` in `sim.js`).
- `npm run powers` plays bot matches and counts pickups, flights, dry tanks and falls.

## Practice dummies

The Sandbox's crash-test dummies have two pieces to each arm, each leg and the body, and a neck. The
originator asked for that on 2027-01-02, so that "all of its limbs move in ridiculous directions" when a
weapon throws one.

- A knock that changes a dummy's speed by more than 2 m/s makes it limp. Every piece then flops at its
  joint while it flies, bounces and slides. About half a second after it lies still it gets up, and 8 s
  after the last hit it is back in its place, as before.
- Each browser works the flopping out for itself, so two players see the limbs lie differently. Where the
  dummy is, is the same for both. What can be hit is still the upright box of a player, also while the
  dummy lies on the floor.
- A standing dummy costs no working out, and a figure is drawn in 3 draws instead of 18.

## Practice boards

Flat yellow and black targets, for the Sandbox and for the tutorial that is planned. The originator asked on
2027-01-02 for "little pop-up targets" and for one that is "moving back and forth".

- A board has any width and height, and is plain or has the outline of a soldier, whose head counts double.
- What it does is data: it stands, it goes down by itself after `stay` ms and comes up again after `back`, or it
  slides between two places. Without `hp` any hit drops it; with it, it is whole again 3 s after the last hit.
  `public/board.js` lists every field.
- A shot meets a thin plate, not the upright box of a player. The Sniper, the Shotgun, the Energy Laser and
  projectile assist reach as far past a board's edge as past a person.
- It is looked up where the shooter saw it, between two steps of the server too, as one that slides at 8 m/s is a
  metre further by the time a shot arrives.
- It is a `prop` in `sim.js`, as the dummies are: no score, no bot, no aim of bots, no vehicle meets it. Blasts and
  pulls do not move it.
- Code runs boards with `put`, `change`, `start`, `stop` and `remove` (`boards.js`). On the page, `tell()` in
  `public/board-look.js` fills the bar over one or lights it up, and `plateOf()` says where it is drawn.
- The Sandbox has three between its dummies: a plain one and a soldier that pop up, and one on a rail.

## Exploding crates

An orange crate with a flame on each side blows up when it is shot, kills whoever is close and hurts
whoever is near. The originator asked for them on 2026-12-31. Sunder has 25, in twos and threes, most of
them in the Yard, and the Sandbox has five to try. The other maps stay without.

- Any gun sets one off with one hit, and so does a blast that reaches it. A wall stops a beam but, as
  for people, not a blast.
- Whoever is within 2 m of its side (`KILL` in `crates.js`) and in sight of it dies, whatever their
  health: people, bots, riders in a vehicle, and whoever set it off. The originator: "if you're standing
  close to one when it blows up, it should kill you."
- Further out it does damage, about 55 just outside that and none at 6 m, and throws people back. Whoever
  set it off takes half. This part goes through walls, as every explosion does (question 1589); the certain
  death does not, so nobody dies outright behind a wall.
- The dummies and walking figures of the Sandbox cannot die. They take the damage of the distance.
- One crate sets off others within reach, each about a tenth of a second or more after the last.
- Whoever fired the first shot gets every kill, through a chain too. The kill feed says CRATE.
- It comes back after 20 s, once nobody is within 3 m of it. All of them are back at a new match.
- Bots walk round them and set them off by accident. They do not aim at them.

A level lists them as `crates: [{ p }]`, at most 30, and `checkLevel` refuses one that is inside
something or has no floor. The figures and rules are in `crates.js`. The look is in `public/crates.js` and
`public/crate-model.js`: the sci-fi model Cradle, made on Replicate and Meshy and picked by the originator from three
([how it is made and drawn](mocks/exploding-crate/README.md)). `test-crate-model.js` checks it, and
`crates-test.js` checks both the rules and which levels have them. The explosion is in
`public/explosion.js` ([how it was made](mocks/crate-blast/README.md)), checked by `test-explosion.js`. Standing crates are kept in the
same squares as the level's boxes (`setCrates` in `public/shared.js`), so people, bots and shots meet them
as they meet a box. The server says which are gone in every update (`cr`, one bit each), which is how
someone who joins late knows.

## Rooms

- Each room has its own players, bots, scores, level and bot settings.
- Opening the page joins a public room. One room fills to 24 before another
  is opened.
- Whoever goes into a private room, a firefight or a tutorial is out of the
  public game at once: no place is kept for them, and nothing of it is heard.
  A paused public game in another tab of the same browser is left as well. A
  tab in the background makes no sound.
- A private room is a code of 4 letters, or its link, `/r/<code>`. The server
  picks one that no open room has (`room-codes.js`). 24 letters, without I and
  O, give 331,776 codes, so a stranger could guess one; the originator chose
  short codes knowing that (2027-01-01). A friend opens the link, or types the
  code under "Join a room". Older, longer links still work.
- A room with nobody in it is removed after 2 minutes; its link makes it
  again. At most 20 rooms run at once.
- The big screen shows the busiest public room, or a named one.

## Known limits

- Players' browsers report their own position, so a cheater could teleport.
  Accepted by the originator for the public copy (2026-12-31).
- Not yet tried with a room of real players, or for feel on a real graphics card.
- The public copy, https://arena.us.org, is one small server. It restarts by
  itself after a crash or a reboot, and changes only when redeployed.

## Open

- **Several builders at once:** how people send reflect their requests, who may,
  and what happens when two requests clash.
- **Name:** "Hot Reload" is the suggested front-runner. Not chosen.
- A player who loses health flashes solid red for about a quarter second (`flasher` in `public/soldier.js`, set from `w.hurtAt` in `public/game.js`); every viewer sees it.
