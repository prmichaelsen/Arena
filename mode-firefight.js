// @scry.entry
// id: code.arena-mode-firefight~71345e82
// kind: code
// status: active
// weight: 0.65
// tags: ["topic:arenacraft", "arenacraft", "topic:firefight", "firefight", "topic:match-modes", "match-modes", "creature", "waves", "co-op"]
// summary: >
//   ArenaCraft's match mode `firefight`, on the server: everybody together against waves of creatures, which come out of a level's nests and feed a vein until it
//   reaches what the defenders hold. Who comes out when and where, the vein's front, growth into the next stage, lives shared by the team, bots that fill a small
//   team, creatures that are cut off, and hunters that feed while they can get to nobody. Also: mode-firefight.js, feeders, hunters, no lives left, out until the wave ends, standin, helper bots, empty match,
//   cut off creature goes back to its nest, won, lost by the vein, `firefight` messages.
// rationale: >
//   One file holds how the mode plays; its numbers are in public/firefight.js and what a creature does in creature-mind.js.
// applies: >
//   changing how a firefight is won or lost, who feeds the vein, how the team's lives work, adding the last wave, telling the page of something new in it
// seeded_questions:
//   - "How does ArenaCraft's firefight decide who feeds the vein and who hunts?"
//   - "What happens in a firefight when the team has no lives left?"
//   - "What does a firefight do with a creature that cannot get anywhere?"
//   - "arenacraft firefight mode server"
// @scry.entry.end
// Firefight: the people of the room, with bots beside them, against waves of creatures. A wave is an amount of health, shared out over the stages (public/firefight.js). Of
// every two creatures one goes to the front of the vein and feeds it, and the other hunts; one that can get to nobody feeds too. Won when the last wave is cleared; lost when the vein has reached the end of its
// line, or when everybody is down and the team has no lives left.
//   st.m: wave (0 before the first), rest: when the pause ends, or 0 in a wave; front: metres; lives; left: the stages still to come out; down: who waits for the wave to end;
//   did: { id: [creatures slain, health taken] }. st.fire: the room's own NUMBERS, those that are not normal.
//   Of a creature: nest: which it came out of; fed: seconds beside the vein or a nest; cut: since when it has had no way to the front.
// The page is told { t: 'firefight', what }: 'wave' (n), 'nest' (name: one that opens with this wave), 'clear' (n), 'near' (the vein is at three quarters of its way),
// 'lives' (none are left); and at the end { t: 'over', fire: { won, why, wave, did } }, why: 'waves', 'vein', 'lives' or 'empty', when nobody is left in the room.
import * as S from './public/shared.js';
import { KINDS } from './public/creature-kinds.js';
import { FEEDS, FIRST, HARD, HEALTH, HELPER, LATE, MORE, MOST, ROOM, SHRINK, WAVES, along, lengthOf, numbers } from './public/firefight.js';

const GROWS = 10;        // metres from the vein's front or a nest within which a creature grows
const HELP_BACK = 10000; // ms until a bot that helps is back
const CUT = 10000;       // ms without a way to the front until a creature is put back at a nest
const flat = (a, b) => Math.hypot(a[0] - b[0], a[2] - b[2]);

export function firefight(st, { here, fighters, human, beasts, add, cast, level, over }) {
  const m = st.m, { nests, vein } = level(), long = lengthOf(vein), set = numbers(st.fire);
  const helper = (p) => !human(p) && !p.standin; // `standin`: a bot that plays for a person, in tools/firefight-bots.js
  const people = () => fighters().filter((p) => !helper(p)), mine = () => beasts.all().filter((b) => !b.pen && !b.dead);
  const open = (wave) => nests.filter((n) => (n.from ?? 1) <= wave);
  // the front's place, on the floor under the line
  const front = () => { const p = along(vein, m.front), d = S.rayWorld([p[0], p[1] + 1.5, p[2]], [0, -1, 0]); return d < 6 ? [p[0], p[1] + 1.5 - d, p[2]] : p; };
  const clear = () => { for (const b of beasts.all()) if (!b.pen) beasts.gone(b); };
  const say = (what, more) => cast({ t: 'firefight', what, ...more });
  const end = (why) => over({ name: why === 'waves' ? 'The defenders' : 'The creatures', fire: { won: why === 'waves', why, wave: m.wave, did: m.did } });
  const size = () => { const all = fighters(), n = all.filter((p) => !helper(p)).length; return Math.max(1, n + HELPER * (all.length - n)); }; // in people

  // The ways from the nests are worked out before the first wave, one a step: the first takes the server half a second on a large level. Again after the code was swapped
  const ways = nests.flatMap((n) => n.stages.map((k) => [n.p, k]));
  const prepare = () => { const w = ways.shift(); if (w) beasts.way(w[0], vein.at(-1), w[1]); };

  function next(now) {
    const n = size(), health = HEALTH[m.wave] * (1 + MORE * (n - 1)) * (HARD[st.skill] ?? 1) * set.health / 100, share = WAVES[m.wave]; m.wave++; m.rest = 0; m.n = n; m.left = []; m.born = now;
    for (const [k, s] of Object.entries(share)) for (let i = Math.max(1, Math.round(health * s / KINDS[k].hp)); i > 0; i--) m.left.push(k);
    for (let i = m.left.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [m.left[i], m.left[j]] = [m.left[j], m.left[i]]; }
    m.left.sort((a, b) => LATE.includes(a) - LATE.includes(b));
    say('wave', { n: m.wave }); for (const q of nests) if (m.wave > 1 && q.from === m.wave) say('nest', { name: q.name });
  }
  // somewhere in the nest's opening
  function mouth(nest, kind) {
    const { half, tall } = KINDS[kind].body, r = Math.max(0, Math.min(4, nest.wide / 2 - half)) * Math.sqrt(Math.random()), a = Math.random() * 2 * Math.PI;
    return S.unstick([nest.p[0] + Math.cos(a) * r, nest.p[1] + 0.3, nest.p[2] + Math.sin(a) * r], KINDS[kind].stoop ?? tall, half);
  }
  const nestFor = (kind) => { const fit = open(m.wave).filter((n) => n.stages.includes(kind)); return fit[Math.floor(Math.random() * fit.length)]; };
  function birth(now) {
    if (!m.left.length || now < m.born || mine().length >= Math.min(MOST, Math.round(ROOM[0] + ROOM[1] * m.n))) return;
    const kind = m.left.shift(), nest = nestFor(kind), feeds = !nest.hunts && m.feeders * 2 <= m.made; m.made++; m.feeders += feeds;
    beasts.put(kind, mouth(nest, kind), feeds ? { job: { at: front() } } : {}).nest = nests.indexOf(nest);
    m.born = now + Math.max(150, 1400 / (1 + MORE * (m.n - 1)));
  }
  // beside the vein, or a nest that the next stage gets out of, a creature grows into it
  function grow(b, at, dt) {
    const next = KINDS[b.beast].grows; if (!next || (flat(b.p, at) > GROWS && !open(m.wave).some((n) => n.stages.includes(next.into) && flat(n.p, b.p) < GROWS))) return;
    b.fed = (b.fed ?? 0) + dt; if (b.fed < next.after) return;
    b.fed = 0; m.grown++; beasts.turn(b, next.into);
  }
  // One that gets nowhere would hold up the wave. Only those are asked whose own way ended short of where they go, one a step and each once a second
  function free(all, at, now) {
    for (const b of all) if (b.ai.all !== false) b.cut = 0;
    const b = all.find((b) => b.ai.all === false && b.ground && now >= (b.asked ?? 0)); if (!b) return; b.asked = now + 1000;
    if (beasts.way(b.p, at, b.beast)?.all) { b.cut = 0; return; }
    b.cut ||= now; if (now - b.cut < CUT) return;
    b.cut = 0; m.freed++; const own = nests[b.nest], nest = own?.stages.includes(b.beast) ? own : nestFor(b.beast) ?? own; beasts.back(b, mouth(nest, b.beast));
  }

  return {
    begin(now) { clear(); const n = people().length; Object.assign(m, { wave: 0, rest: now + set.pause * 1000, front: FIRST, top: FIRST, n: 1, lives: set.lives + set.each * n, seen: n, left: [], born: 0, made: 0, feeders: 0, down: {}, back: {}, did: {}, deaths: 0, grown: 0, freed: 0 }); },
    end: clear,
    tick(dt, now) {
      prepare(); const all = people(), foes = mine();
      for (; m.seen < all.length; m.seen++) m.lives += set.each; // somebody more than ever before brings their lives
      if (!all.length) { if (m.wave) return end('empty'); m.rest = now + set.pause * 1000; return; } // it begins when somebody is there
      const at = front(), was = m.front, near = long * 0.75;
      for (const b of foes) {
        (b.job ?? (b.spare ??= {})).at = at; // a hunter feeds too while there is nobody it can get to, so that somebody on a ledge does not hold up the match
        if (b.job || b.ai.idle) { if (flat(b.p, at) < FEEDS && Math.abs(b.p[1] - at[1]) < 4) m.front += KINDS[b.beast].feeds / 60 * dt; }
        grow(b, at, dt);
      }
      free(foes, at, now); m.top = Math.max(m.top, m.front); if (was < near && m.front >= near) say('near');
      if (m.front >= long) { m.front = long; return end('vein'); }
      if (!m.lives && all.every((p) => p.dead && m.down[p.id])) return end('lives');
      if (m.rest) { m.front = Math.max(FIRST, m.front - SHRINK * dt); if (now >= m.rest && !ways.length) next(now); return; }
      birth(now); if (m.left.length || mine().length) return;
      // the wave is over: whoever was out comes back, and everything lies there again to be picked up
      say('clear', { n: m.wave }); if (m.wave >= WAVES.length) return end('waves');
      m.lives += set.back * all.length; m.down = {}; st.itemAt = []; m.rest = now + set.pause * 1000;
    },
    mates: (a, b) => a !== b, // only the creatures are against anybody
    killed(who) {
      if (helper(who)) { m.back[who.id] = Date.now() + HELP_BACK; return; }
      m.deaths++; if (!m.lives) m.down[who.id] = 1; else if (!--m.lives) say('lives');
    },
    out: (p, now) => (helper(p) ? now < (m.back[p.id] ?? 0) : !!m.down[p.id]), // whether somebody who died has to wait
    wounded(b, by, n) { if (by && by.id in st.players && !by.beast) (m.did[by.id] ??= [0, 0])[1] += n; },
    slain(b, by) { if (!by || by.beast) return; (m.did[by.id] ??= [0, 0])[0]++; add(by, 1); },
    fill: () => set.fill,
    // the starts on the vein's end of the level
    near() { const [a, z] = [vein[0], vein.at(-1)], own = S.spawns.filter((s) => flat(s, z) < flat(s, a)).sort((p, q) => flat(p, z) - flat(q, z)).slice(0, 8); return own.length ? { among: own } : null; },
    goal: () => ({ p: front(), r: 16 }), // bots keep to the vein's front, and choose whom they fight themselves
    view: (now) => ({ wave: m.wave, of: WAVES.length, foes: m.left.length + mine().length, coming: m.left.length, lives: m.lives, front: Math.round(m.front * 10) / 10, rest: m.rest ? Math.max(0, m.rest - now) : 0, down: Object.keys(m.down).map(Number) }),
  };
}
