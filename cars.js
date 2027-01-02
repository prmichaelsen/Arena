// The rules of the vehicles: getting in and out, damage, wrecks, running people over, and coming back. How they drive
// is in public/vehicles.js, the look in public/garage.js.
// Whoever drives has the vehicle in their own browser and reports where it is, as people on foot report themselves; with
// nobody at the wheel it rolls to a stop here. Everything lives in st.cars, plain data that outlasts a swap of this file:
// { id, kind, home, p, v, yaw, hp, seats: [player id or 0], back: when a wreck returns, left: when its last rider got out, by: who hit it last }
import * as S from './public/shared.js';
import * as V from './public/vehicles.js';
import { knock } from './public/tumble.js';
import { family } from './public/hit-sounds.js';

export const BACK = 20000, ALONE = 30000, AWAY = 6; // ms before a wreck returns; ms an empty one stays where it was left, if further than AWAY metres from its place
export const WRECK = { name: 'WRECK', damage: 95, radius: 6.5, push: 20, self: 1, colour: 0xff7a1f };
const MOWED = 700; // ms before the same vehicle can hurt the same person again
const len = (a) => Math.hypot(...a);

export function motorPool(st, { all, here, mates, rivals, hurt, push, send, cast, explode, safe = () => false }) { // safe(): nothing counts just now, and a vehicle takes no harm either
  const rows = () => (on() ? S.VEHICLES : []), on = () => S.VEHICLES.length > 0 && (st.driving || S.vehiclesAlways); // none unless the host turned them on, but the Sandbox always has them
  const fresh = () => {
    for (const p of all()) p.car = null;
    st.cars = { level: st.level, list: rows().map((r, i) => ({ id: i + 1, kind: r.kind, home: r, seats: V.KINDS[r.kind].seats.map(() => 0), ...parked(r) })) };
  };
  const parked = (r) => ({ p: [...r.p], v: [0, 0, 0], yaw: r.yaw, hp: V.KINDS[r.kind].hp, back: 0, left: 0, by: null, fuel: 1, mowed: {}, reel: null });
  if (st.cars?.level !== st.level || st.cars.list.length !== rows().length || st.cars.list.some((c, i) => c.kind !== rows()[i].kind)) fresh(); // the level was edited
  else st.cars.list.forEach((c, i) => { c.home = rows()[i]; });
  const list = () => st.cars.list, up = (c) => !c.back;
  const of = (p) => (p.car ? list()[p.car.id - 1] : null), driving = (p) => !!p.car && p.car.seat === 0;
  const others = (c) => list().filter((o) => o !== c && up(o)).map((o) => ({ p: o.p, half: V.KINDS[o.kind].half }));
  const place = (p, c) => { p.p = V.seat(c, p.car.seat); p.v = [...c.v]; p.low = true; p.thrust = false; };

  // the nearest vehicle someone on foot could get into, and the seat they would have
  function free(p) {
    let best = null, near = V.REACH;
    for (const c of list()) { const seat = c.seats.indexOf(0), d = V.offCar(p.p, c); if (c.seats.some((id) => st.players[id] && rivals(st.players[id], p))) continue; if (up(c) && seat >= 0 && d < near && d < V.REACH - 1 && Math.abs(p.p[1] - c.p[1]) < 2.5) { near = d; best = { c, seat }; } }
    return best;
  }
  function enter(p, c, seat) {
    c.seats[seat] = p.id; c.left = 0; p.car = { id: c.id, seat }; p.charging = p.dash = null; p.float = undefined; p.hist = []; p.epoch++; place(p, c);
    send(p.id, { t: 'on', id: c.id, seat, e: p.epoch, p: c.p, v: c.v, yaw: c.yaw, r: c.reel ?? undefined });
  }
  // out of the vehicle, wherever they go next (dead, gone, or put down beside it by leave)
  function drop(p) {
    const c = of(p); p.car = null; p.low = false; if (!c) return null;
    c.seats = c.seats.map((id) => (id === p.id ? 0 : id)); if (!c.seats.some(Boolean)) c.left = Date.now();
    return c;
  }
  // put down on the first side with room, moving as the vehicle does
  function leave(p, up = 0) {
    const seat = p.car?.seat, c = drop(p); if (!c) return;
    const K = V.KINDS[c.kind], side = K.wide + 0.8, sides = [[-side, 0], [side, 0], [0, K.long + 0.9], [0, -K.long - 0.9]]; if (seat === 1) sides.unshift(sides.splice(1, 1)[0]);
    let to = null;
    for (const [x, z] of sides) { const q = V.spot(c, [x, 0.3, z]), under = q[1] + 1.2 - S.rayWorld([q[0], q[1] + 1.2, q[2]], [0, -1, 0]); if (Math.abs(under - c.p[1]) < 2 && !S.blocked([q[0], under + 0.05, q[2]]) && S.rayWorld([c.p[0], c.p[1] + 1.1, c.p[2]], dirTo([c.p[0], 0, c.p[2]], [q[0], 0, q[2]])) > side) { to = [q[0], under + 0.05, q[2]]; break; } }
    p.p = S.unstick(to ?? [c.p[0], c.p[1] + K.high, c.p[2]]); p.v = [c.v[0] * 0.7, up, c.v[2] * 0.7]; p.ground = false; p.hist = []; p.epoch++; p.ai = {};
    send(p.id, { t: 'off', p: p.p, v: p.v, e: p.epoch });
  }
  const dirTo = (a, b) => { const v = b.map((x, i) => x - a[i]), l = len(v) || 1; return v.map((x) => x / l); };

  function wreck(c, by) {
    c.back = Date.now() + BACK;
    const riders = c.seats.map((id) => st.players[id]).filter(Boolean);
    for (const p of riders) leave(p, 6);
    c.seats = c.seats.map(() => 0);
    explode({ id: 0, by: by ?? 0, w: WRECK, car: c.id }, [c.p[0], c.p[1] + 0.6, c.p[2]]);
    Object.assign(c, { v: [0, 0, 0], mowed: {}, reel: null });
  }
  function strike(c, amount, by, weapon) {
    if (!up(c) || amount < 1 || st.overUntil || safe() || friendly(c, by)) return;
    c.hp -= Math.round(amount); if (by) c.by = { id: by.id, at: Date.now() };
    if (by && !c.seats.includes(by.id)) send(by.id, { t: 'hit', n: Math.round(amount), h: 0, f: family(weapon) });
    if (c.hp <= 0) wreck(c, by?.id ?? (c.by && Date.now() - c.by.at < 8000 ? c.by.id : 0));
  }
  const friendly = (c, by) => c.seats.some((id) => mates(st.players[id], by)); // a teammate is in it
  // thrown about: the driver's own browser moves and turns it, so tell them; how it leans is worked out here as well, for everybody else
  function jolt(c, v, w) { const id = c.seats[0], p = st.players[id], theirs = p && !p.bot; if (theirs) send(id, { t: 'jolt', v, w }); V.jolt(c, theirs ? [0, 0, 0] : v, w); c.still = false; }

  // a vehicle at speed against everyone on foot
  function mow(c, was, now) {
    const K = V.KINDS[c.kind], speed = Math.hypot(c.v[0], c.v[2]), driver = st.players[c.seats[0]]; if (speed < K.ram[0]) return;
    for (const p of all()) {
      if (p.car || p.board || !here(p) || now - (c.mowed[p.id] || 0) < MOWED || mates(p, driver ?? st.players[c.by?.id]) || Math.abs(p.p[1] - c.p[1]) > 2) continue;
      // how near they came to the middle of its front on the way here from where it was
      const nose = V.spot(c, [0, 0, -K.long * 0.6]), back = [was[0] + nose[0] - c.p[0], 0, was[2] + nose[2] - c.p[2]], dx = nose[0] - back[0], dz = nose[2] - back[2], l2 = dx * dx + dz * dz || 1;
      const t = Math.max(0, Math.min(1, ((p.p[0] - back[0]) * dx + (p.p[2] - back[2]) * dz) / l2));
      if (Math.hypot(p.p[0] - back[0] - dx * t, p.p[2] - back[2] - dz * t) > K.wide + (p.beast ? p.half : S.HALF) + 0.35) continue;
      const hit = speed - Math.max(0, (p.v[0] * c.v[0] + p.v[2] * c.v[2]) / speed); if (hit < K.ram[0]) continue;
      c.mowed[p.id] = now;
      push(p, [c.v[0] * 0.8, 6 + hit * 0.12, c.v[2] * 0.8]); hurt(p, (hit - K.ram[0]) * K.ram[1] + 15, driver ?? st.players[c.by?.id], K.name);
    }
  }

  return {
    of, driving, drop, leave, free, enter, strike, up, list, others,
    gunOf: (p) => { const c = of(p), k = c && driving(p) && S.carGuns ? V.KINDS[c.kind].gun : null; return k ? [k, V.GUNS[k]] : null; },
    reset: fresh, get on() { return !!on(); },
    // the host turned them on or off: whoever is in one is put down beside it first
    turned() { if (S.vehiclesAlways) return; for (const p of all()) if (p.car) leave(p); fresh(); },
    ride(p) { if (p.car) return leave(p); const f = free(p); if (f) enter(p, f.c, f.seat); },
    // the nearest vehicle along a ray, apart from the shooter's own: { far, c }
    ray(o, d, mine, grow) { let far = Infinity, c = null; for (const x of list()) if (up(x) && x.id !== mine) { const t = V.rayCar(o, d, x, grow); if (t < far) { far = t; c = x; } } return { far, c }; },
    // a blast at `at`; `spare`: the vehicle that has just gone up in it
    blast(at, w, r) {
      for (const c of list()) {
        const d = V.offCar(at, c); if (!up(c) || c.id === r.car || d >= w.radius || friendly(c, st.players[r.by]) || S.paned(at, [c.p[0], c.p[1] + 0.3, c.p[2]], [c.p[0], c.p[1] + 1.2, c.p[2]])) continue;
        const power = 1 - d / w.radius, away = dirTo(at, [c.p[0], Math.max(c.p[1] + 0.5, at[1] + 0.4), c.p[2]]);
        const K = V.KINDS[c.kind], push = power * (w.push ?? 15) * (K.hover ? 0.6 : 0.35); jolt(c, away.map((x) => x * push), knock(at, c, K, push));
        strike(c, w.damage * power * (c.seats.includes(r.by) ? w.self ?? 0.4 : 1), st.players[r.by], w.name);
      }
    },
    // what the driver's browser says: { p, v, h: where it points, yaw, pitch: the aim }
    report(p, m) {
      const c = of(p); if (!c || !driving(p) || m.e !== p.epoch) return;
      const K = V.KINDS[c.kind], lim = Math.max(K.top, K.boost ?? 0) * 1.7; if (Math.hypot(m.v[0], m.v[2]) > lim) return;
      const was = c.p; c.p = m.p; c.v = m.v; c.yaw = m.h; c.boosting = !!m.b; p.yaw = m.yaw; p.pitch = m.pitch; place(p, c);
      mow(c, was, Date.now());
    },
    tick(dt, now) {
      for (const c of list()) {
        if (!up(c)) {
          if (now < c.back || all().some((p) => here(p) && len(p.p.map((x, i) => x - c.home.p[i])) < 4)) continue;
          Object.assign(c, parked(c.home)); continue;
        }
        const driver = st.players[c.seats[0]];
        if (!driver || driver.bot) {
          const was = [...c.p], rolling = driver || len(c.v) > 0.05 || !c.still || c.reel;
          if (rolling) { V.drive(c, driver?.ai.wheel ?? null, dt, others(c)); c.still = !driver && !c.reel && len(c.v) < 0.05 && c.ground; if (c.still) c.v = [0, 0, 0]; mow(c, was, now); }
          else for (const o of others(c)) if (Math.hypot(o.p[0] - c.p[0], o.p[2] - c.p[2]) < V.KINDS[c.kind].half + o.half + 0.3 && Math.abs(o.p[1] - c.p[1]) < 1.8) c.still = false;
        } else { c.still = false; V.sway(c, dt); }
        c.seats.forEach((id) => { const p = st.players[id]; if (p) place(p, c); });
        if (c.p[1] < S.LOST) { wreck(c); continue; }
        if (c.left && now - c.left > ALONE && len(c.p.map((x, i) => x - c.home.p[i])) > AWAY) Object.assign(c, parked(c.home));
        else if (c.left && now - c.left > ALONE && c.hp < V.KINDS[c.kind].hp) c.hp = V.KINDS[c.kind].hp; // mended while nobody is about
      }
    },
    // on foot, a vehicle is in the way
    shove(p) { V.shove(p, list().filter(up)); },
    rows: () => list().filter(up).map((c) => [c.id, ...c.p.map((x) => Math.round(x * 100) / 100), +c.yaw.toFixed(3), Math.max(0, c.hp), c.seats, ...c.v.map((x) => Math.round(x * 10) / 10), +!!c.boosting, ...(c.reel ? c.reel.lean.map((x) => +x.toFixed(2)) : [])]), // and how it leans, while it does
  };
}
