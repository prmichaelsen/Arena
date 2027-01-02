// @scry.entry
// id: code.arena-team-name~0409a244
// kind: code
// status: active
// weight: 0.5
// tags: ["topic:arena", "arena", "topic:hud", "hud", "topic:teams", "teams", "team-name"]
// summary: >
//   Your team's name in the top left corner of ArenaCraft's screen, with its mark and in its colour, for the whole of a team match, also while you are dead.
//   Says what makes room for it there. Also: team-name.js, #team, which team am I on, Magenta, Cyan, body.teamed, --named, corner.
// rationale: >
//   People forgot which team they were on: the banner at the start is gone after 2.6 seconds, and the colour of your own hands was not enough (asked for on
//   2027-01-02, question 1836).
// applies: >
//   changing how ArenaCraft says which team you are on, adding something to the top left corner of the screen, moving the radar or the chat
// seeded_questions:
//   - "Where does ArenaCraft say which team I am on?"
//   - "What makes room for the team's name in the top left corner?"
//   - "arena team name corner hud"
// @scry.entry.end
import { css, teamName } from './teams.js';
import { TEAMS } from './modes.js';

// --named: how far what stood in that corner goes down for it: the radar, and on a touch screen the chat and, upright, the compass bar (compass.js).
// On a touch screen the name is under the row of round buttons. In a narrower window the score at the left end of the compass bar is beside it, so it goes under that.
export const CSS = `#team { left: calc(var(--corner) + 24px); top: 14px; font-size: 26px; line-height: 32px; font-weight: 800; white-space: nowrap; text-shadow: 0 0 3px #000, 0 2px 6px #000 } #team svg { margin-right: -.1em; filter: drop-shadow(0 0 2px #000) } body:not(.in) #team, #team:empty { display: none }
body { --named: 0px } body.teamed { --named: 38px } #radar { margin-top: var(--named) }
@media (max-width: 1340px) { body:not(.touch) #team { top: 46px } body.teamed:not(.touch) { --named: 72px } } @media (max-width: 1200px) { body.teamed:not(.touch) { --named: 12px } }
.touch #team { left: calc(env(safe-area-inset-left) + 16px); top: calc(64px + env(safe-area-inset-top)); font-size: 14px; line-height: 18px } body.teamed.touch { --named: 18px } .touch #chat { margin-top: var(--named) }
@media (max-width: 740px) and (max-height: 430px) { .compass.compass-ends.touch #team { top: calc(var(--under) + var(--lines) * var(--line)) } body.compass.compass-ends.teamed.touch { --named: 30px } }
@media (max-width: 600px) and (min-height: 401px) { .touch #where { margin-top: var(--named) } .compass.touch :is(#chat, #where) { margin-top: 0 } }`; // on a small phone on its side the line under the compass bar reaches that far to the left, so the name goes under it. Upright, with the compass bar: they hang from it, and it has gone down already

// Gives show(team): the number of my team, or undefined while there is none to show.
export function teamCorner(el, doc = document) {
  let style = doc.getElementById('team-look'); if (!style) { style = doc.createElement('style'); style.id = 'team-look'; doc.head.append(style); } if (style.textContent !== CSS) style.textContent = CSS;
  let was; el.replaceChildren(); doc.body.classList.toggle('teamed', false);
  return (team) => {
    if (team === was) return; was = team; const t = TEAMS[team]; doc.body.classList.toggle('teamed', !!t); el.style.color = t ? css(t.colour) : '';
    el.replaceChildren(...(t ? [teamName(team, t.name.toUpperCase())] : []));
  };
}
