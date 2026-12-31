<!-- @scry.entry
id: design.arena-sandbox-music~bfe4ac41
kind: design
status: active
weight: 0.7
tags: ["topic:arena", "arena", "topic:music", "music", "topic:sandbox", "sandbox", "jukebox", "music-circles", "replicate"]
summary: >
  The Sandbox's music: forty ambient space loops, the same ten moods from
  four music models (Lyria 3 Pro, Stable Audio 2.5, MusicGen, ACE-Step), a
  floor circle for each behind the start, and a jukebox box that opens the
  list when shot. Heard only by the player who picks. Says how the tracks
  are made and cut to loops, what they cost, and how the models compared.
  Also: game music, soundtrack, background music, circles, public/music.js,
  musicFloor, assets/music, manifest.json, generate.py, loops.py, seamless loop.
rationale: >
  The tracks are there so that one sound can be chosen for the game. Without
  this, nobody knows how to make more of the chosen kind, or why the files
  hold a little more than their loop.
applies: >
  adding or replacing a music track, choosing the game's music, putting music
  in another level, changing the jukebox or the music circles, generating
  music with Replicate
seeded_questions:
  - "How were the Sandbox's music tracks made and what did they cost?"
  - "Which music model sounds best for ambient space music?"
  - "arena music loop mp3 seamless crossfade"
  - "How do I add a track to the jukebox?"
depends_on: ["design.live-arena-shooter~921334d3"]
@scry.entry.end -->

# Music in the Sandbox

The game has no music. The Sandbox has forty tracks to choose its sound from:
ten moods, each made by four models from the same words.

- **Circles.** Four rows behind the start, one for each model, tracks 1 to 10
  from left to right. Stepping on a circle plays its track, which goes on
  until you step on another. The red circles at both ends of the floor stop it.
- **Jukebox.** Shooting the box with the note opens a list of all forty and
  "No music".
- **Only you hear it.** It is all in the browser (`public/music.js`); the
  server knows nothing of it. Sound off (M) and the volume setting apply.
- **Other levels have none.** A level has music if it has `circles`. Leaving
  for a level without them stops it.

## The tracks

`generate.py` makes them and `loops.py` cuts them. The loop is a steady
stretch of 47 to 60 s whose end is faded into its start over 5 s. Every loop is
brought to -20 LUFS, so that a louder model does not seem better.
`assets/music/manifest.json` has the prompt, model, version and cost of each.
A file is fetched when it is first played, about 0.7 MB.

| model            | a track  | came out as                          | ear score |
|------------------|---------:|--------------------------------------|----------:|
| Stable Audio 2.5 | $0.20    | 80 s, and fades out from about 65 s  |       8.3 |
| Lyria 3 Pro      | $0.08    | about 92 s                           |       8.1 |
| MusicGen (large) | $0.24    | 70 s, takes 3 minutes to make        |       7.8 |
| ACE-Step         | under $0.01 | 80 s, drums in several though asked for none | 4.9 |

The ear score is not a person's. Gemini 3.8 Flash heard the four versions of
each mood without being told which was which, twice, in different orders, and
gave each 0 to 10. It put the first of the four on top 12 times out of 20, so
the first three are too close to call; ACE-Step's last place is not.

## Adding a track

Add its mood to `MOODS` or its model to `MODELS` in both `generate.py` and
`public/music.js`, and run the two scripts. The circle and the jukebox's line
follow. `test-music.js` checks that files, manifest and list agree.
