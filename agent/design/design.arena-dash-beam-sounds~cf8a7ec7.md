<!-- @scry.entry
id: design.arena-dash-beam-sounds~cf8a7ec7
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:dash-beam", "dash-beam", "topic:sound", "sound"]
summary: >
  The Dash Beam sounds like "Comet", a recording from Stable Audio 2.5 that plays for your own dashes and for other people's. Says how
  loud it is against the guns, where the sound it replaced is still used, and which seven other candidates were turned down.
  Also: dash sound, Comet, comet.wav, sfx.dash, loadDash, assets/dash, Blade rush, Void snap, Crossbow, White flare, Black glass,
  Phase zap, Silk rip, synthesised sound, cut.py, generate.py, loudness of the guns, the dev-only setting that is gone.
rationale: >
  Comet was picked "for now". Whoever makes the next one has to know what was tried, how it was made and how loud it has to be.
applies: >
  changing the Dash Beam's sound, making or levelling a gun's sound, putting the Dash Beam's sound on the public game
seeded_questions:
  - "What does the Dash Beam sound like, and where is the file?"
  - "Which sounds were tried for the Dash Beam?"
  - "How loud are ArenaCraft's guns?"
  - "dash beam sound comet stable audio"
extras:
  lifecycle: decided
@scry.entry.end -->

# The Dash Beam's sound

Since 2027-01-01 every dash with the Dash Beam plays "Comet" (`assets/dash/comet.wav`), your own and other people's. Someone else's gets
quieter with distance, like a shot. Until the file has loaded, or if it does not come, the synthesised sound that was there before plays
(`sfx.dash` in `public/game.js`).

Comet was the pick out of eight candidates and that synthesised sound, for now: none of them was called great. They could be tried in
Settings on the dev copy. That setting and the other seven files are out of the game. Their takes are kept in
`mocks/dash-sounds/originals/`, and `python3 cut.py <name>` there cuts one again.

| name          | file           | made with        | what it is                                                             |
|---------------|----------------|------------------|------------------------------------------------------------------------|
| Synthesised   | none           | code, `sfx.dash` | rising noise with a low and a high tone                                |
| Blade rush    | `blade.wav`    | ElevenLabs       | asked for as a razor-thin blade: thin and bright, strongest at 0.2 s   |
| Void snap     | `void.wav`     | ElevenLabs       | asked for as an inhale that snaps: swells for 0.3 s, then stops dead   |
| Crossbow      | `crossbow.wav` | ElevenLabs       | asked for as an energy crossbow: full at once, then a short rush       |
| White flare   | `flare.wav`    | ElevenLabs       | asked for as a beam of white light: full at once, crackles away        |
| Black glass   | `glass.wav`    | Stable Audio 2.5 | asked for as a blade of black glass: a cold ringing tone, fading       |
| Phase zap     | `phase.wav`    | Stable Audio 2.5 | asked for as a phase dash: an electric tone, even from start to end    |
| Silk rip      | `rip.wav`      | Stable Audio 2.5 | asked for as silk torn in one stroke: a hiss that swells and fades     |
| Comet         | `comet.wav`    | Stable Audio 2.5 | asked for as a comet passing: a low rush of wind that swells           |

They last 0.34 to 0.5 s; a dash takes 0.42 s. All are equally loud: -20 when played, where your own sniper is at -13, shotgun -17,
rail and rocket -23 and plasma -26. The synthesised sound is at -30, so Comet is clearly louder than what was there.

The prompts are in `mocks/dash-sounds/originals/generate.py` and the cuts in `cut.py` beside it. Two more takes are there and not
in the game: `swoop`, which was nearly all bass and would be silent on a phone, and `tear`, which came out as a row of clicks.
