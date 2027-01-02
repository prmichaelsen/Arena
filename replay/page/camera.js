// Where a replay is watched from: a camera that finds the action by itself, one that follows a fighter you choose, and one you
// fly. `Director` says whom to follow. It knows what is about to happen, as the whole match is there, so it is with
// somebody before they score and not after.
const SOON = 7000, LEAST = 4000, MOST = 14000, DEAD = 1300; // ms: how far ahead it looks, how long it stays at least and at most, how long with somebody who died

export class Director {
  constructor(kills, who) { Object.assign(this, { kills, who, id: 0, since: 0, last: 0, died: 0 }); }
  worth(id, t) {
    let n = this.who[id]?.bot ? 0 : 0.5, lo = 0, hi = this.kills.length;
    while (lo < hi) { const mid = (lo + hi) >> 1; if (this.kills[mid][0] < t) lo = mid + 1; else hi = mid; }
    for (let i = lo; i < this.kills.length && this.kills[i][0] <= t + SOON; i++) { const [at, by, whom] = this.kills[i], k = 1 - (at - t) / (SOON * 1.5); if (by === id && whom !== id) n += 2 * k; else if (whom === id) n += 0.6 * k; }
    return n;
  }
  // t: the time in the match. here(id): is somebody in the arena and alive? Gives an id, or 0 when nobody is.
  pick(t, here) {
    if (t < this.last || t > this.last + 3000) this.id = 0; // the replay was moved to another moment
    this.last = t;
    const ids = Object.keys(this.who).map(Number).filter(here), alive = this.id && here(this.id);
    if (alive) this.died = 0; else this.died ||= t;
    if (this.id && !alive && t - this.died < DEAD) return this.id;
    if (!ids.length) { this.id = 0; return 0; }
    const held = t - this.since, now = alive ? this.worth(this.id, t) : -1;
    if (alive && held < LEAST) return this.id;
    const best = ids.map((id) => [id, this.worth(id, t)]).sort((a, b) => b[1] - a[1] || a[0] - b[0]).find(([id]) => id !== this.id || ids.length === 1);
    if (!alive || (best && best[1] > now + (held > MOST ? 0 : 0.8))) { this.id = best[0]; this.since = t; this.died = 0; }
    return this.id;
  }
}

const toward = (a, b, rate, dt) => a + (b - a) * (1 - Math.exp(-rate * dt)), turn = (a, b, rate, dt) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * (1 - Math.exp(-rate * dt));

// player: player.js. world(): { S, stand } of the game that is running: shared.js and the third-person camera of third.js
export function cameras(player, world, clock) {
  const director = new Director(player.rec.kills, player.rec.who);
  const here = (id) => { const w = player.where(id, clock.wall - 80); return !!w && !w.dead && !w.away; };
  let view = null, whom = 0, last = clock.run, pose = null; // pose: where the camera is, for whoever takes it over
  const cam = {
    mode: 'auto', chosen: 0, at: 0, fly: { p: [0, 20, 0], yaw: 0, pitch: -0.5 },
    cut() { view = null; }, // the next picture starts afresh
    takeOver() { if (pose) cam.fly = { ...pose, p: [...pose.p] }; },
    look(dx, dy) { cam.fly.yaw -= dx; cam.fly.pitch = Math.max(-1.55, Math.min(1.55, cam.fly.pitch - dy)); },
    move(ahead, side, up) { // metres, the way it looks
      const { p, yaw, pitch } = cam.fly, c = Math.cos(pitch);
      p[0] += -Math.sin(yaw) * c * ahead + Math.cos(yaw) * side; p[1] += Math.sin(pitch) * ahead + up; p[2] += -Math.cos(yaw) * c * ahead - Math.sin(yaw) * side;
    },
    // called by the game in every picture; false leaves the camera to the game, which then circles the level
    place(camera) {
      const dt = Math.max(0, Math.min(0.1, (clock.run - last) / 1000)); last = clock.run;
      const put = (p, yaw, pitch) => { camera.position.set(...p); camera.rotation.set(pitch, yaw, 0, 'YXZ'); pose = { p: [...p], yaw, pitch }; return true; };
      if (cam.mode === 'free') { cam.at = 0; return put(cam.fly.p, cam.fly.yaw, cam.fly.pitch); }
      const id = cam.at = cam.mode === 'auto' ? director.pick(clock.wall, here) : cam.chosen, w = id && player.where(id, clock.wall - 80), { S, stand } = world();
      if (!w || w.dead || w.away) { if (view && whom === id) return put(view.at, view.yaw, view.pitch); pose = null; view = null; whom = id; return false; } // it stays where they fell
      const size = S.SIZE ?? 1, eye = [w.p[0], w.p[1] + (S.eyeUp ? S.eyeUp({ low: w.low }) : 1.6), w.p[2]];
      if (!view || whom !== id || Math.hypot(...eye.map((x, i) => x - view.eye[i])) > 6) view = { eye, yaw: w.yaw, pitch: w.pitch * 0.75, room: 0, fresh: true };
      whom = id;
      view.eye = [eye[0], toward(view.eye[1], eye[1], 18, dt), eye[2]]; view.yaw = turn(view.yaw, w.yaw, 11, dt); view.pitch = toward(view.pitch, w.pitch * 0.75, 11, dt);
      const s = stand(view.eye, view.yaw, view.pitch, { side: 0.75 * size, up: 0.55 * size, back: 4 * size });
      view.room = view.fresh || s.room < view.room ? s.room : toward(view.room, s.room, 6, dt); view.fresh = false;
      view.at = s.from.map((x, i) => x - s.d[i] * view.room);
      return put(view.at, view.yaw, view.pitch);
    },
  };
  return cam;
}
