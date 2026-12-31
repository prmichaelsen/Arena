<!-- @scry.entry
id: design.arena-crate-explosion~fc08bf85
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:crates", "crates", "topic:explosion", "explosion", "topic:replicate", "replicate", "topic:flipbook", "flipbook"]
summary: >
  How the explosion of Arena's exploding crates was made: a five-second film
  of a fireball from a video model on Replicate, cut into a flipbook of 36
  frames that the game plays on a card facing the eye, with sparks, a ring on
  the ground and a light added in the shader. Models tried, prompts, cost,
  the cut-out, and how to change it. Also: blast.jpg, blast-cover.jpg,
  explosion.js, film.py, flipbook.py, seedance-1-pro-fast, wan-2.2-t2v-fast,
  sprite sheet, fireball, smoke, premultiplied alpha, black first frame.
rationale: >
  The way from a film to a cut-out flipbook took several tries, and works for
  any other effect that is hard to draw in a shader.
applies: >
  changing how a crate goes off in Arena, giving the rocket or a vehicle a
  real explosion, making a flipbook of fire or smoke from a video model
seeded_questions:
  - "How was the crate explosion in Arena made?"
  - "How do I turn a film from a video model into a sprite sheet with see-through parts?"
  - "explosion flipbook Replicate seedance cost"
@scry.entry.end -->

# The explosion of a crate

![Nine moments of it in the game](moments.jpg)

The fire and the smoke are a film, because a filmed fireball has detail that a
shader cheap enough for several at once does not. `public/explosion.js` plays it
on a flat card that faces the eye, and adds what a film cannot do: sparks that
fly past you, a ring that runs over the ground to the edge of the blast, and a
light on whatever is near. One explosion is three draws, and eight can play at
once. No 3D model is used, so Meshy was not needed.

## The films

Seven, made on 2026-12-31 with `originals/film.py`, for 0.475 US dollars at list
prices.

| film           | model                | USD   | what came out                                  |
|----------------|----------------------|-------|------------------------------------------------|
| fuel, wan      | wan-2.2-t2v-fast     | 0.05  | a firework on a post, trees behind             |
| burst, wan     | wan-2.2-t2v-fast     | 0.05  | a round firework, smoke behind it              |
| fuel, seedance | seedance-1-pro-fast  | 0.075 | a good fireball, with a floor and older smoke  |
| burst, seedance| seedance-1-pro-fast  | 0.075 | a good fireball with thick burning arms        |
| void, seedance | seedance-1-pro-fast  | 0.075 | a good fireball on a stone floor               |
| void, black    | seedance-1-pro-fast  | 0.075 | **used**: black behind it from start to end    |
| void, black 2  | seedance-1-pro-fast  | 0.075 | much the same, leaning to one side             |

Every prompt asked for pure black behind the explosion, and only the last two
have it. They were given an all-black picture as their first frame.
The film used is `originals/void-black.mp4`.

## From film to game

`originals/flipbook.py` takes 36 frames, closer together at the start, and writes
`assets/blast.jpg` (the colours) and `assets/blast-cover.jpg` (how much of what
is behind is hidden).

- The colours stay as they are on black. In the game they are added to what is
  behind them, less what the cover hides. So sparks and glow add light, and
  smoke covers.
- The cover is the outline of the cloud with its holes filled. Taking it from
  the brightness instead made the dark smoke in the middle see-through.
- The light on the film's floor is taken out by colour: it has no blue in it,
  smoke has.
- Two JPEGs and not one picture with transparency, as Safari may drop the
  colour of points that are fully see-through.

## To change it

- **Another film:** `film.py`, then `flipbook.py <film> ../../../../../assets/blast-2`,
  and the new name in `explosion.js`. A changed picture needs a new name, because
  browsers keep the old one for a day.
- **Bigger or longer:** `FILM` and `LIFE` in `explosion.js`.
- **For something else than crates:** `explosions(...).at(ground, reach)`.
