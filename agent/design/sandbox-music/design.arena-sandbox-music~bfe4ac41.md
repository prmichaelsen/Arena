<!-- @scry.entry
id: design.arena-sandbox-music~bfe4ac41
kind: design
status: active
weight: 0.7
tags: ["topic:arena", "arena", "topic:music", "music", "topic:sandbox", "sandbox", "jukebox", "music-circles", "replicate", "random-track"]
summary: >
  The game's music: forty ambient space loops, the same ten moods from
  four music models (Lyria 3 Pro, Stable Audio 2.5, MusicGen, ACE-Step).
  Every match on every level plays one at random, and Settings shows which
  and opens the jukebox's list to change it for that match. The Sandbox has
  a floor circle for each behind the start, and a jukebox box that opens the
  list when shot. Heard only by the player whose page it is. Says how loud
  it is and why, how the tracks are made and cut to loops, what they cost,
  and how the models compared. Also: game music, match-music.js, set-music,
  random song per match, music volume, UNDER_FIRE, music covers shots or
  the announcer, soundtrack, background music, circles, public/music.js,
  musicFloor, assets/music, manifest.json, generate.py, loops.py, seamless loop.
rationale: >
  The tracks are there so that one sound can be chosen for the game. Without
  this, nobody knows how to make more of the chosen kind, or why the files
  hold a little more than their loop.
applies: >
  adding or replacing a music track, choosing the game's music, changing when
  music plays or how loud it is, changing the jukebox or the music circles, generating
  music with Replicate
seeded_questions:
  - "How were the Sandbox's music tracks made and what did they cost?"
  - "Which music model sounds best for ambient space music?"
  - "arena music loop mp3 seamless crossfade"
  - "How do I add a track to the jukebox?"
  - "Which music plays in a match, and how does a player change it?"
  - "How loud is the music in a match, and why?"
depends_on: ["design.live-arena-shooter~921334d3"]
@scry.entry.end -->

# The game's music

There are forty tracks to choose the game's sound from: ten moods, each made
by four models from the same words.

- **Every match has one at random,** on every level and in every mode, never
  the one you had before. It starts with the match and stops when it is over.
- **Settings has a Music line** with the track that is playing. Pressing it opens
  the jukebox's list of all forty and "No music". A pick holds until the match
  ends and is stored nowhere: the next match is random again
  (`public/match-music.js`).
- **Circles, in the Sandbox.** Four rows behind the start, one for each model,
  tracks 1 to 10 from left to right. Stepping on a circle plays its track, which
  goes on until you step on another. The red circles at both ends of the floor
  stop it. Only there is the name of the track on the screen while you play.
- **Jukebox, in the Sandbox.** Shooting the box with the note opens the same list.
- **Only you hear it.** It is all in the browser (`public/music.js`); the
  server knows nothing of it. Sound off (M) and the volume setting apply. A page
  nobody sees, as in another tab, is silent, and the big screen has no music.

## How loud

The Sandbox, where the tracks are compared, plays them at 0.5 (`LOUD`), and
every other level at 0.25 (`UNDER_FIRE`), 6 dB less. At 0.5 the loud parts of
some tracks cover an assault rifle 30 m away by 8 dB or more in every third of
an octave, and the announcer's flag and bomb lines stand only 0 to 4 dB out of
them. This was calculated from the sound files. Nobody has judged it by ear.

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
