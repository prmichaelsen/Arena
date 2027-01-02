// @scry.entry
// id: code.arena-bot-drive~a6e562a3
// kind: code
// status: active
// weight: 0.55
// tags: ["topic:arena", "arena", "topic:vehicles", "vehicles", "topic:bots", "bots", "hover-bike", "buggy"]
// summary: >
//   How ArenaCraft's bots drive the hover bike and the buggy: when they get in, where they go, whom they shoot. On a bike they shoot only where its nose points and turn it to their target; the buggy's gun turns on its roof. Also: chauffeur, hails, bots at the wheel, track, fixed, bots fire backwards.
// applies: >
//   changing how bots drive or shoot from a vehicle, adding a vehicle that bots drive
// seeded_questions:
//   - "How do ArenaCraft's bots drive?"
//   - "Why can a bot not shoot behind its hover bike?"
//   - "bot driver chauffeur hover bike buggy"
// @scry.entry.end
// Bots at the wheel. On a level with vehicles and a `track` to drive round, a bot near an empty one sometimes gets in, two at most at a
// time, so that people still find some. It drives round the track, shooting, and at anyone on foot just ahead; it gets
// out after a while, or when the vehicle is nearly done for.
import * as S from './public/shared.js';
import { KINDS, again, ahead } from './public/vehicles.js';

const DRIVERS = 2;
const sub = (a, b) => a.map((x, i) => x - b[i]), len = (a) => Math.hypot(...a), unit = (a) => { const l = len(a) || 1; return a.map((x) => x / l); };
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function botDrivers(st, { cars, all, here, prop, mates, sees, eye, fire, track: trackOf, skill: skillOf }) {
  function hails(b, now) { // true: it has got in
    const a = b.ai; a.hail = null;
    if (!trackOf() || !S.carGuns || now < (a.noRide ??= now + Math.random() * 15000) || all().filter((p) => p.bot && p.car).length >= DRIVERS) return false;
    const near = cars.list().filter((c) => cars.up(c) && !c.seats[0] && !c.seats[1] && Math.abs(c.p[1] - b.p[1]) < 4 && len(sub(c.p, b.p)) < 28 && sees(eye(b), [c.p[0], c.p[1] + 1.6, c.p[2]])).sort((p, q) => len(sub(p.p, b.p)) - len(sub(q.p, b.p)))[0];
    if (!near) return false;
    if (cars.free(b)?.c !== near) { a.hail = near.p; return false; }
    cars.enter(b, near, 0); b.ai = {};
    return true;
  }
  function chauffeur(b, now) {
    const a = b.ai, c = cars.of(b), track = trackOf(), K = KINDS[c.kind], [, w] = cars.gunOf(b) ?? []; if (!w) return cars.leave(b);
    if (!a.way) { a.way = Math.random() < 0.5 ? 1 : -1; a.until = now + 25000 + Math.random() * 30000; } // here and not on getting in: new code empties `ai` while it drives
    if (!a.next || now > a.next) {
      a.next = now + 250; a.foe = 0; let best = 90;
      for (const e of all()) if (e !== b && !prop(e) && here(e) && !mates(e, b) && !(e.car && e.car.id === b.car.id)) { const d = len(sub(e.p, b.p)); if (d < best && sees(eye(b), eye(e))) { best = d; a.foe = e.id; } }
      if (!a.foe) a.since = 0; else a.since ||= now;
      if (now > a.until || c.hp < K.hp * 0.25) { cars.leave(b); b.ai.noRide = now + 20000 + Math.random() * 20000; return; }
    }
    const flat = (p) => Math.hypot(p[0] - c.p[0], p[2] - c.p[2]), speed = Math.hypot(c.v[0], c.v[2]), n = track.length;
    a.leg ??= track.reduce((m, p, i) => (flat(p) < flat(track[m]) ? i : m), 0);
    while (flat(track[a.leg]) < 8) a.leg = (a.leg + a.way + n) % n;
    const foe = st.players[a.foe] && here(st.players[a.foe]) ? st.players[a.foe] : null;
    let to = track[a.leg]; const [fx, fz] = K.fixed && speed > 2.5 ? [c.v[0] / speed, c.v[2] / speed] : ahead(c.yaw); // the way it goes; the bike's nose may be elsewhere
    if (foe && !foe.car && Math.abs(foe.p[1] - c.p[1]) < 2 && flat(foe.p) < 24 && ((foe.p[0] - c.p[0]) * fx + (foe.p[2] - c.p[2]) * fz) > flat(foe.p) * 0.8) to = foe.p;
    if (speed > 2.5) a.moved = now; else if (now - (a.moved ??= now) > 1100) { a.back = now + 900; a.moved = now + 900; a.fixes = now - (a.fixed ?? -Infinity) < 8000 ? a.fixes + 1 : 1; a.fixed = now; if (a.fixes > 3) { cars.leave(b); b.ai.noRide = now + 20000; return; } } // backing out has not helped: it gets out
    const back = now < (a.back || 0), go = Math.atan2(c.p[0] - to[0], c.p[2] - to[2]), boost = !back && !!K.hover && to === track[a.leg] && c.fuel > 0.6 && Math.random() < 0.02;
    a.wheel = back ? { f: -1, s: 0, jump: false, yaw: c.yaw } : { f: 1, s: 0, jump: boost, yaw: go };
    if (!foe) { b.yaw = c.yaw; b.pitch = 0; return; }
    const skill = skillOf(), lead = w.kind === 'rocket' ? len(sub(foe.p, b.p)) / w.speed : 0, at = [0, 1, 2].map((i) => foe.p[i] + (i === 1 ? 0.6 + (w.drop || 0) * lead * lead / 2 : foe.v[i] * lead * skill.lead)), d = unit(sub(at, eye(b)));
    const aim = Math.atan2(-d[0], -d[2]); b.pitch = Math.asin(d[1]);
    if (K.fixed) { // its gun points where the bike does, so the nose goes to the target while it rides on the way it was going, as a person does by looking there
      const way = back ? go + Math.PI : go; Object.assign(a.wheel, { f: Math.cos(way - aim), s: -Math.sin(way - aim), yaw: aim }); b.yaw = c.yaw;
      if (Math.abs(wrap(aim - c.yaw)) > K.fixed) return; // not round yet
    } else b.yaw = aim; // the buggy's gun turns on its roof
    if (now - a.since < skill.react || now < (a.shoot || 0) || now < b.ready - (w.bolt ? 20 : 0)) return; // its bolts keep their pace from shot to shot, which the gun's own clock does not know
    a.shoot = (w.bolt ? again(a.shoot || 0, now, w.reload) : now + w.reload) + (w.bolt ? (Math.random() < 0.08 ? 900 : 0) : skill.rest[0] + Math.random() * (skill.rest[1] - skill.rest[0]));
    const miss = () => (Math.random() - 0.5) * 0.13 * skill.miss, most = K.fixed ?? Infinity;
    fire(b, cars.gunOf(b)[0], S.dir(c.yaw + Math.max(-most, Math.min(most, wrap(aim + miss() - c.yaw))), b.pitch + miss()));
  }
  return { hails, chauffeur };
}
