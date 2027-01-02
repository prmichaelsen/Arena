// @scry.entry
// id: code.arena-place-mark~b4e9212a
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:objective-marks", "objective-marks", "topic:territories", "territories", "topic:advance", "advance", "place-mark"]
// summary: >
//   The mark over a circle of Territories and Advance in ArenaCraft, in the form of the flags' marks in Capture the Flag: an icon in the colour of
//   the team that holds it, a map pin with the circle's letter in it, and under it always how far off it is, after how much of it is taken.
//   Also: place-mark.js, pinned(), pin(), words(), zone mark, letter A B C, territory behind you, map pin, capture per cent, flag marks.
// rationale: >
//   These marks were found confusing where the flags' were not (2027-01-02). A bare A or D under a turning arrow looks like a key to press, which an icon does not.
// applies: >
//   changing the marks over the circles of Territories or Advance, changing what stands under a mark, giving another mode places with letters
// seeded_questions:
//   - "What does the mark over a territory look like in ArenaCraft?"
//   - "Why is the letter of a circle in a map pin?"
//   - "zone mark same as flag mark"
// @scry.entry.end
// It has no look of its own in index.html, so that it has the flag's sizes, outline and arrow, in view and at the edge of the screen.

const PIN = 'M12 23C10 21.1 2.4 16.2 2.4 10.4a9.6 9.6 0 0 1 19.2 0C21.6 16.2 14 21.1 12 23Z'; // like Lucide's map-pin, with a wider head, so that the letter can be read on a phone

export const pinned = (m, mode) => m.k === 'zone' && !!m.name && (!!m.pin || mode === 'territories' || mode === 'advance'); // `pin`: the tutorial's (course.js). The places of the Bomb keep their letter in a ring
// What is drawn in the icon's svg, a box of 24 by 24
export function pin(doc, name) {
  const make = (tag, at) => { const e = doc.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in at) e.setAttribute(k, at[k]); return e; };
  const letter = make('text', { x: 12, y: 10.8, 'text-anchor': 'middle', 'dominant-baseline': 'central', 'font-size': 15, 'font-weight': 800, fill: 'currentColor', stroke: 'none' }); letter.textContent = name;
  return [make('path', { d: PIN }), letter];
}
// What stands under a mark: what there is to say of it, and always how far off it is
export const words = (m, far, pinned) => (m.k === 'home' ? `HOME ${far} m` : m.take ? (pinned ? `${m.take}% ${far} m` : `${m.take}%`) : `${far} m`);
