<!-- @scry.entry
id: design.arenacraft-hud-info-slot~90972aac
kind: design
status: active
weight: 0.5
extras:
  lifecycle: open
tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:messages", "messages", "info-slot", "toast", "pickup-bar"]
summary: >
  Sketch of one shared place for ArenaCraft's messages at the bottom right of
  the screen; not built. Lists what shows there today, and recommends that a
  new message replaces an older one about the same thing, while messages about
  different things stack upward, two at most on a phone and three on a
  desktop. Says how the pickup text and bar would move onto it. Also: HUD info
  slot, toast, toasts, stack, replace, overlap, bottom right, infoSlot(),
  pickup-bar.js, TAKEN, perch, #how, #ride, #pick.
rationale: >
  Each message at the bottom right has a position of its own today, so every
  new one has to be kept clear of all the others.
applies: >
  building a shared slot for messages on ArenaCraft's screen, adding a message
  to the bottom right, deciding whether messages replace each other or stack
seeded_questions:
  - "What would a shared HUD info slot look like in ArenaCraft?"
  - "Which messages show at the bottom right of ArenaCraft's screen?"
  - "arena HUD messages replace or stack like toasts"
depends_on:
  - "code.arena-pickup-bar~45bd541b"
@scry.entry.end -->

# A shared slot for messages at the bottom right (sketch, not built)

The originator asked on 2027-01-02 what a reusable info slot would look like.
He named two ways for a new message to behave while another is up: it takes
the other one's place, or the two stack like toasts. He left the choice open.

## What shows at the bottom right today

| message                                             | how long                | where                                             |
|-----------------------------------------------------|-------------------------|---------------------------------------------------|
| How to use the gun in your hand (`#how`)            | 8 s, once per pickup    | the corner; on an upright phone above the health  |
| A gun just picked up, and its bar (`#pick`)         | 1 s                     | the same corner                                   |
| The line about a vehicle nearby (`#ride`)           | while you stand near it | bottom centre; on an upright phone at the right   |
| Health, gun, and the time left of power-ups (`#dash`) | always                | bottom centre; on an upright phone, and in third person, towards the right |

The kill feed and the green "Picked up" line are at the top right. The marks
of objectives pass along the bottom edge, and keep above the health and the
pickup text.

Each of these has a position of its own. `#pick` measures the others and goes
above them (`perch()` in `public/pickup-bar.js`). `#how` and `#ride` do not,
so on an upright phone those two can lie over each other beside a vehicle.

## Recommendation: replace about the same thing, stack about different things

Every message has a subject. A new message with the same subject takes the
old one's place at once. Messages with different subjects stack upward.

```
   first                 a second gun           and a vehicle nearby

                                                +--------------------+
                                                | R  drive the buggy |
  +------------------+  +------------------+    +--------------------+
  | SNIPER           |  | PLASMA GUN       |    | PLASMA GUN         |
  | press Y to use it|  | press Y to use it|    | press Y to use it  |
  | =========        |  | ================ |    | ==========         |
  +------------------+  +------------------+    +--------------------+
                         same subject (gun):     another subject:
                         it replaces             it stacks
```

- **Replacing only** loses something you need: walking over a gun beside a
  vehicle would hide how to get in.
- **Stacking only** shows two guns with two bars, although the button takes
  only the newer one.
- **A message with a countdown has the lowest row,** nearest the corner, and
  does not move while it counts. The others go above it.
- **Three rows at most, two on a phone.** When there are more, the one
  without a countdown that has been up longest goes.
- **The slot keeps clear of the health and the gun** by measuring them, as
  `perch()` does now. No message knows about another.

## What it would take

A new file `public/info-slot.js` with one element at the corner whose rows
are laid out by the browser, and two calls:

```js
slot.say('gun', { title, text, colour, left: () => 0..1, until })
slot.drop('gun')
```

`#how` and `#pick` would both use the subject `gun`, `#ride` the subject
`vehicle`. The text and bar of a picked up gun are ready for it: everything
they show comes from one value, `waiting()` in `public/pickup-choice.js`, and
only `perch()` and the `#pick` rules in `index.html` would go.

It is worth building when a third subject wants the corner. With two, the
measuring that is there now is enough.
