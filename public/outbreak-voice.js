// @scry.entry
// id: code.arena-outbreak-voice~6d6253a3
// kind: code
// status: active
// weight: 0.45
// tags: ["topic:arena", "arena", "topic:outbreak", "outbreak", "topic:announcer", "announcer"]
// summary: >
//   What ArenaCraft's page shows and says when something happens in Outbreak: the announcer says "You are infected" to whoever turns and to nobody else, and "You start infected" or "Survive" at the start of a round. Also: outbreak-voice.js, tellOutbreak, OUTBREAK_LINES, infected announcer line, zombie voice.
// applies: >
//   changing what the announcer says in Outbreak, adding a line to Outbreak
// seeded_questions:
//   - "Who hears the announcer say You are infected?"
//   - "outbreak announcer lines"
// @scry.entry.end
// Recorded in assets/voice/, and in LINES in game.js.
export const INFECTED = 'You are infected', START = { sick: 'You start infected', well: 'Survive' };
export const OUTBREAK_LINES = [INFECTED, START.sick, START.well];

// m: the server's message. `side()`: mine, 'sick' or 'well', or undefined for someone who watches. `say` cuts off what is being said, `sayAfter` waits for its end;
// `after(f, ms)` is a timer. The large "You are infected" is not from here: it comes with the change of colour, in who() in game.js.
export function tellOutbreak(m, { me, side, name, note, big, say, sayAfter, after }) {
  if (m.what === 'turned') {
    if (m.who === me) say(INFECTED);
    else note(m.by === undefined ? `${name(m.who)} is infected` : `${name(m.by)} infected ${name(m.who)}`); // nobody did it when the last of the infected has left and someone is chosen by lot
  } else if (m.what === 'end') big(m.left ? `${m.left} survived` : 'Everyone is infected', 3500);
  else after(() => { const mine = side(); big(START[mine] ?? START.well, 2600); if (START[mine]) sayAfter(START[mine]); }, 700); // at a match's start the level's name is being said
}
