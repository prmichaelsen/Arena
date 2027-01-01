// How well do bots use the jetpack and the speed power-up? Bot matches on a clock of their own, much faster than real
// time, with the pickups where the level has them, and what the bots did with them added up. It never touches the running game.
//   npm run powers                                        Sunder and Vantage, 6 matches of 5 minutes each
//   npm run powers -- --give speed --levels vantage3      every bot has speed all the time, for a fair count of falls
// --give is none (default: only what they pick up), bare (nothing at all to pick up but guns and health), speed or jetpack.
import * as S from '../public/shared.js';
import level from '../level.js';
const arg = (k, or) => { const i = process.argv.indexOf(`--${k}`); return i < 0 ? or : process.argv[i + 1]; };
const set = { levels: arg('levels', 'sunder,vantage3').split(','), skill: arg('skill', 'normal'), matches: +arg('matches', 6), seconds: +arg('seconds', 300), fighters: +arg('fighters', 8), give: arg('give', 'none') };
const { create } = await import(new URL(arg('sim', '../sim.js'), import.meta.url)); // --sim: another copy of the rules, to compare with
let seed = +arg('seed', 1) >>> 0, clock = 1e12;
Math.random = () => { seed = (seed + 0x6d2b79f5) >>> 0; let t = seed; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32; };
Date.now = () => clock;
const DT = 1 / 60, trial = structuredClone(level);
for (const l of [trial, ...trial.levels]) { l.rules = { ...l.rules, fragLimit: 1e9 }; if (set.give !== 'none') l.items = l.items.filter((i) => !i.power); }

for (const id of set.levels) {
  const n = { minutes: 0, fast: 0, taken: {}, ran: 0, furthest: 0, flights: 0, up: 0, shots: 0, kills: 0, airKills: 0, dry: 0, aloft: 0, left: [], lost: 0, lostFast: 0, lostJet: 0, slips: 0, slipsFast: 0, stuck: 0, slowest: 0 };
  for (let m = 0; m < set.matches; m++) {
    const st = { level: id, skill: set.skill, bots: set.fighters }, now = new Map(); // what each bot was doing a moment ago
    const cast = (e) => {
      const by = st.players[e.by];
      if (e.t === 'item' && S.items[e.i].power) { const k = S.items[e.i].power; n.taken[k] = (n.taken[k] || 0) + 1; }
      if (by?.ai?.fly && !by.ground && ['rail', 'rocket', 'cone', 'pulse'].includes(e.t) && !e.n) n.shots++;
      if (e.t === 'kill') {
        if (e.by !== e.who) { n.kills++; if (by?.ai?.fly && !by.ground) n.airKills++; }
        const who = st.players[e.who]; if (e.w === 'VOID') { n.lost++; if (who.swift) n.lostFast++; if (who.jet) n.lostJet++; }
      }
    };
    const game = create(st, trial, { cast, send() {} });
    for (let i = 0; i < set.seconds / DT; i++) {
      clock += DT * 1000;
      for (const p of Object.values(st.players)) if (S.POWERS[set.give] && !p.dead) p.has = { [set.give]: clock + 30000 };
      const began = performance.now(); game.tick(DT, clock); n.slowest = Math.max(n.slowest, i > 60 ? performance.now() - began : 0);
      for (const p of Object.values(st.players)) {
        const w = now.get(p.id) ?? {}; now.set(p.id, w);
        if (p.dead) { now.delete(p.id); continue; }
        n.minutes += DT / 60; if (p.swift) n.fast += DT / 60;
        const want = p.ai.want && S.items.find((it) => it.p === p.ai.want && it.power);
        if (want && w.want !== want) { n.ran++; n.furthest = Math.max(n.furthest, Math.hypot(...want.p.map((x, k) => x - p.p[k]))); } w.want = want;
        if (p.ai.fly && !w.fly) { n.flights++; w.from = p.p[1]; w.low = 1; w.off = clock; }
        if (p.ai.fly) w.low = Math.min(w.low, p.fuel ?? 1);
        if (p.ai.fly && p.dry && !w.dry) n.dry++; w.dry = p.dry;
        if (!p.ai.fly && w.fly && p.ground) { n.left.push(w.low); n.aloft += (clock - w.off) / 1000; if (p.p[1] > w.from + 2.5) n.up++; }
        w.fly = p.ai.fly;
        // a slip: it walked off something more than 4 m high, with no jump, throw, flight or knock
        if (p.ground) { if (w.y !== undefined && w.y - p.p[1] > 4 && !w.other) { n.slips++; if (p.swift) n.slipsFast++; } w.y = p.p[1]; w.other = false; }
        else if (p.ai.fly || p.ai.thrown || p.flung || p.ai.hop || (p.shoved && clock - p.shoved.at < 1500)) w.other = true;
        if (!w.at || Math.hypot(p.p[0] - w.at[0], p.p[2] - w.at[2]) > 2) { w.at = [...p.p]; w.since = clock; } else if (clock - w.since > 5000 && !p.ai.perch) { n.stuck++; w.since = clock; if (process.env.WHERE) console.log(id, 'stood', p.p.map((x) => +x.toFixed(1)), 'want', p.ai.want, 'to', p.ai.path?.[0] ?? p.ai.goal, { swift: p.swift, jet: p.jet, foe: p.ai.foe }); }
      }
    }
  }
  const per = (x, min) => (min ? (x / min).toFixed(2) : '-'), slow = n.minutes - n.fast, left = n.left.sort((a, b) => a - b);
  console.log(`${id}: ${set.matches} matches of ${set.seconds} s, ${set.fighters} ${set.skill} bots, given ${set.give}; ${Math.round(n.minutes)} bot minutes, ${Math.round(n.fast)} of them with speed
  picked up ${JSON.stringify(n.taken)}; set off for a jetpack or speed ${n.ran} times, from ${n.furthest.toFixed(1)} m at most
  flights ${n.flights}, landed ${n.left.length} after ${per(n.aloft, n.left.length)} s on average, ${n.up} of them somewhere over 2.5 m higher; tanks run dry in the air ${n.dry}; the least left in the tank: worst ${Math.round((left[0] ?? 1) * 100)}%, middle ${Math.round((left[left.length >> 1] ?? 1) * 100)}%
  shots in flight ${n.shots}; frags ${n.kills}, ${n.airKills} of them from the air
  lost in space ${n.lost} (${n.lostJet} with a jetpack); a minute with speed ${per(n.lostFast, n.fast)}, without ${per(n.lost - n.lostFast, slow)}
  walked off a drop of over 4 m, a minute: with speed ${per(n.slipsFast, n.fast)}, without ${per(n.slips - n.slipsFast, slow)}
  stood within 2 m for 5 s ${n.stuck} times (${per(n.stuck, n.minutes)} a minute); slowest tick ${n.slowest.toFixed(1)} ms`);
}
