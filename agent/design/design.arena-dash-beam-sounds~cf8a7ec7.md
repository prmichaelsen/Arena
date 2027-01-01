<!-- @scry.entry
id: design.arena-dash-beam-sounds~cf8a7ec7
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:dash-beam", "dash-beam", "topic:sound", "sound", "topic:settings", "settings"]
summary: >
  Eight generated sounds for the Dash Beam to choose from, four from ElevenLabs and four from Stable Audio 2.5, in a setting that
  only the dev copy shows. Says what each is, how loud they are against the guns, and what to change when one is picked.
  Also: dash sound candidates, Blade rush, Void snap, Crossbow, White flare, Black glass, Phase zap, Silk rip, Comet, Present sound,
  sfx.dash, dash-sound.js, assets/dash, dev-only setting, onTrial, cut.py, loudness of the guns.
rationale: >
  The setting is for a trial. Whoever ends it has to know where the sounds come from and what goes away.
applies: >
  picking the Dash Beam's sound, making one of them the game's sound, showing a setting on the dev copy only, making or levelling a gun's sound
seeded_questions:
  - "Which sounds are there for the Dash Beam?"
  - "How do I show a setting on dev.arena.us.org only?"
  - "How loud are ArenaCraft's guns?"
  - "dash beam sound candidates elevenlabs stable audio"
extras:
  lifecycle: open
@scry.entry.end -->

# Sounds for the Dash Beam

On the dev copy, Settings has a row "Dash Beam sound", under Sound. Picking one plays it. From then on your own dashes sound like
that, on that device. Other people's dashes keep the present sound, and so does everybody on arena.us.org, where the row is not there.

| name          | file           | made with        | what it is                                                             |
|---------------|----------------|------------------|------------------------------------------------------------------------|
| Present sound | none           | code, `sfx.dash` | rising noise with a low and a high tone                                |
| Blade rush    | `blade.wav`    | ElevenLabs       | asked for as a razor-thin blade: thin and bright, strongest at 0.2 s   |
| Void snap     | `void.wav`     | ElevenLabs       | asked for as an inhale that snaps: swells for 0.3 s, then stops dead   |
| Crossbow      | `crossbow.wav` | ElevenLabs       | asked for as an energy crossbow: full at once, then a short rush       |
| White flare   | `flare.wav`    | ElevenLabs       | asked for as a beam of white light: full at once, crackles away        |
| Black glass   | `glass.wav`    | Stable Audio 2.5 | asked for as a blade of black glass: a cold ringing tone, fading       |
| Phase zap     | `phase.wav`    | Stable Audio 2.5 | asked for as a phase dash: an electric tone, even from start to end    |
| Silk rip      | `rip.wav`      | Stable Audio 2.5 | asked for as silk torn in one stroke: a hiss that swells and fades     |
| Comet         | `comet.wav`    | Stable Audio 2.5 | asked for as a comet passing: a low rush of wind that swells           |

They last 0.34 to 0.5 s; a dash takes 0.42 s. All are equally loud: -20 when played, where your own sniper is at -13, shotgun -17,
rail and rocket -23 and plasma -26. The present sound is at -30, so each of the new ones is clearly louder than it.

The prompts are in `mocks/dash-sounds/originals/generate.py` and the cuts in `cut.py` beside it. Two more takes are there and not
in the game: `swoop`, which was nearly all bass and would be silent on a phone, and `tear`, which came out as a row of clicks.

## When one is picked

Play it in `sfx.dash` for everyone, with the synthesised sound until its file is here, and take away `public/dash-sound.js`, its
test, its lines in `game.js` and the files of the others.
