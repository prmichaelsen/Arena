<!-- @scry.entry
id: design.arena-sirocco-bunker-props~d620e701
kind: design
status: active
weight: 0.35
summary: >
  How the radar dish and the console bank in the bunkers of ArenaCraft's
  Sirocco were made: one picture each from Nano Banana, one model each from
  Meshy, 60 credits in all, packed to 3,000 triangles. Also: bunker-radar.glb,
  bunker-console.glb, props.py, pack.py, prop box, command console, military
  radar, cheap level props.
tags: ["topic:arena", "arena", "topic:meshy", "meshy", "topic:bunker", "bunker", "sirocco"]
rationale: >
  Without this somebody who wants another prop there starts over, or changes a
  model without knowing which way it must face and how large it is.
applies: >
  adding a prop to the Sirocco bunkers, remaking the radar dish or the
  consoles, making a level prop on Meshy
seeded_questions:
  - "How were the radar dish and consoles on Sirocco made?"
  - "How do I add a Meshy prop to a bunker?"
  - "sirocco bunker props meshy"
@scry.entry.end -->

# The radar dish and the consoles in Sirocco's bunkers

| file | where it stands | size | triangles | bytes |
|---|---|---|---|---|
| `assets/bunker-radar.glb` | on top of the rock, one a side | 6.5 m wide and tall | 3,000 | 270 k |
| `assets/bunker-console.glb` | command room, four a side | 4 m long, 1.9 m tall | 3,000 | 296 k |

1. `props.py paint` draws a picture of each with Nano Banana, 0.039 dollars
   apiece. Both were right the first time.
2. `props.py build` has Meshy make a model from that one three-quarter picture,
   30 credits apiece.
3. `pack.py` stands it on 0, makes it 1 m wide and takes out two thirds of the
   triangles. Both raw models face +z, and so must another one.

A box in `sirocco-bunker.js` with `prop: [name, metres wide]` gets the model
at its middle, looking out of the front of the bunker. What people bump into
are that box and the others of `mil: 'desk'` or `mil: 'dish'`, fitted by hand.
They are drawn themselves until the model is there. The consoles' screens
shine: `public/bunker.js` brightens what is blue in the picture.
