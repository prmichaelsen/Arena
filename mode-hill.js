// King of the Hill: a circle on the ground scores a point a second for whoever stands in it alone, and moves every MOVE ms.
// Where it can be is in hill-places.js, how bots hold it in bot-hold.js.
import { rival } from './bot-hold.js';

export const MOVE = 40000;
const HIGH = 3; // metres above the ground that still count, so a jump does not lose it
// is someone in a circle { p, r }? For every mode that has circles. A wide one on a slope says how low and high its floor is: `lo` and `hi`
export const inside = (p, z) => Math.hypot(p.p[0] - z.p[0], p.p[2] - z.p[2]) <= z.r && p.p[1] > (z.lo ?? z.p[1]) - 1.5 && p.p[1] < (z.hi ?? z.p[1]) + HIGH;

export function hill(st, { here, fighters, spots, add, cast }) {
  const m = st.m, all = () => spots('hills'), zone = () => all()[m.at % all().length];
  // the next one: not the same, and the nearer half of the others, so that a big level is not all running
  function next(now) {
    const from = all()[m.at]?.p, far = (z) => Math.hypot(...z.p.map((x, i) => x - from[i]));
    const rest = all().map((z, i) => ({ z, i })).filter(({ i }) => i !== m.at && i !== m.before).sort((a, b) => (from ? far(a.z) - far(b.z) : 0));
    const pick = from ? rest.slice(0, Math.max(2, Math.ceil(rest.length / 2))) : rest;
    m.before = m.at; m.at = (pick[Math.floor(Math.random() * pick.length)] ?? rest[0]).i; m.moves = now + MOVE;
  }
  return {
    begin(now) { m.at = -1; next(now); m.by = 0; m.many = 0; },
    tick(dt, now) {
      if (now >= m.moves) { next(now); cast({ t: 'hill', what: 'move' }); } // the announcer says it
      const who = fighters().filter((p) => here(p) && inside(p, zone()));
      m.many = who.length; m.by = who.length === 1 ? who[0].id : 0;
      if (m.by) add(who[0], dt);
    },
    // bots come back nearer to it than people do: on a big level they would spend most of a life on the way
    near: (p) => (p.bot ? { p: zone().p, k: 0.3 } : null),
    // for the page: the circle, who holds it (0: nobody, -1: fought over) and when it moves
    view: (now) => ({ marks: [{ k: 'zone', p: zone().p, r: zone().r, by: m.many > 1 ? -1 : m.by, left: m.moves - now }] }),
    // every bot goes to a place of its own in the circle and stays in it (`hold`, see think in sim.js)
    goal(b) { const z = zone(); return { p: z.stand[(b.id * 31 + b.deaths * 17) % z.stand.length], r: z.r, push: true, hold: z }; },
    bias: (b, e) => rival(b, e, zone()),
  };
}
