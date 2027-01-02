<!-- @scry.entry
id: design.arena-level-cards~71ebe1bd
kind: design
status: active
weight: 0.6
tags: ["topic:arena", "arena", "topic:level-card", "level-card", "topic:menu", "menu", "topic:level-design", "level-design"]
summary: >
  Every card in ArenaCraft's Levels menu, and in the vote between matches, shows a picture taken in the game,
  assets/card-<level>-<number>.jpg, named by the level's `card` field. Where each picture was taken from is in views.json beside this
  page; it does not follow the level by itself, so whoever changes how a level looks takes it again under a new number. Also:
  thumbnail, level picture, overview map, plan from above, views.json, 780x288, test-level-cards.js, retake a card, free camera, foggy level, washed out, thin the fog for a picture, gamma.
rationale: >
  A picture that no longer looks like its level misleads whoever picks a level by it, and nothing in the game notices.
applies: >
  adding a level, changing how a level looks, taking a new picture for a level's card, changing the Levels menu
seeded_questions:
  - "How do I replace the picture of a level in the Levels menu?"
  - "Does a new ArenaCraft level need a picture?"
  - "Where was a level's card picture taken from?"
  - "retake level card picture"
  - "How do I take a card picture of a level in thick fog?"
@scry.entry.end -->

# The pictures on the level cards

Every level has a picture of itself, taken in the game, on its card in the
Levels menu. The vote between matches draws the same pictures. A level names
its file in `card`; the file is in `assets/`.

- **Take it again when the level looks different.** Nothing does this by
  itself. Give the file the next number (`card-gulch-2.jpg`), since browsers
  keep a picture for a day, change `card` and delete the old file.
- **A new level needs one too.** Without `card` its card shows a plan drawn
  from its boxes, which is enough while you build it. `test-level-cards.js`
  fails until it has a picture.
- **Size.** 780x288 pixels, at most 90 kB. The menu cuts a little off the left
  and right, and on a phone more, so keep what matters in the middle.

## Where they were taken from

`views.json` has the place of the camera, the point it looks at and the
height of the view in degrees, for each level. `fog`, where it stands, is where
the fog began and ended in metres for the picture only, and `gamma` how much
the picture was brightened afterwards. Vantage has its own
in [the page about it](../vantage-v2/README.md).

To take one: join a private room without bots, put the camera there, draw at
1560x576 without the gun and the texts on the screen, and make it half as
large:

    ffmpeg -i big.jpg -vf scale=780:288:flags=lanczos -q:v 4 assets/card-gulch-2.jpg

In thick fog a wide view is pale and empty. For Mirewood's picture the page's own
copy of the level's `fog` was set to begin and end further off, and `,eq=gamma=1.3`
was added to the `-vf` above. The level itself was not changed.

Set the camera before `frame()` in `public/game.js` decides what is in view,
or things like Sunder's crane are missing from the picture.

## What the page is told

`sim.js` sends the page the list of levels. For a level with a `card` that is
its name, its text and the name of the file. The plans that it sent before were
172,000 characters, 94% of what the page is told about a level.
