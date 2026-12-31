// Aim assist, for human players only (bots aim in sim.js and never come here). The level, 0 to 10, belongs to the
// arena: the server holds it and only the host changes it. 0 changes nothing.
// `me` is { S, me, people, myId, weapon, yaw, pitch, delay }.

// How far the view is from the best shot at the enemy nearest the crosshair, or null if nobody in sight is within
// `cone` radians of it, counted from the edge of their body so that it works close up too. Straight shots keep the
// height you aim at, head included; shots that take time to land are aimed ahead of a runner, and above for their drop.
function nearest({ S, me, people, myId, weapon, yaw, pitch, delay }, cone) {
  const o = [me.p[0], me.p[1] + S.eyeUp(me), me.p[2]], w = S.WEAPONS[weapon]; let best = null;
  if (w.kind === 'pulse') return null; // goes off all round: nothing to aim
  const open = (v) => { const l = Math.hypot(...v); return S.rayWorld(o, v.map((x) => x / l)) >= l - 0.5; };
  for (const [id, q] of people) {
    if (id === myId || q.dead || q.paused || !q.mesh?.visible || q.snaps.length < 2) continue;
    const b = q.snaps[q.snaps.length - 1], a = q.snaps[Math.max(0, q.snaps.length - 4)], m = q.mesh.position, tall = S.tall({ low: b.low });
    const at = [m.x, m.y + tall * 0.55, m.z], to = at.map((x, i) => x - o[i]), far = Math.hypot(...to);
    if (far < 1 || far > S.SIGHT || !open(to)) continue; // behind a wall, or lost in a level's fog
    if (w.kind === 'rocket') { // where they will be when it gets there: a second pass settles the flight time
      const step = Math.max(0.001, (b.t - a.t) / 1000), from = [to[0], to[2]], rise = to[1] - tall * 0.4; // low: a near miss then bursts at their feet
      let t = far / w.speed;
      for (let i = 0; i < 2; i++) {
        to[0] = from[0] + (b.p[0] - a.p[0]) * (t + delay / 1000) / step; to[2] = from[1] + (b.p[2] - a.p[2]) * (t + delay / 1000) / step;
        to[1] = rise + (w.drop || 0) * t * t / 2 - (w.lift || 0) * t; t = Math.hypot(...to) / w.speed;
      }
      if (!open([to[0], rise, to[2]])) continue; // they are about to be behind one
    } else {
      to[1] = Math.max(m.y + tall * 0.25 - o[1], Math.min(m.y + tall * 0.95 - o[1], Math.hypot(to[0], to[2]) * Math.tan(pitch)));
      if (!open(to)) continue;
    }
    const side = Math.atan2(-to[0], -to[2]) - yaw, dy = Math.atan2(Math.sin(side), Math.cos(side)), dp = Math.atan2(to[1], Math.hypot(to[0], to[2])) - pitch;
    const off = Math.hypot(dy * Math.cos(pitch), dp) - Math.atan2(0.45, far); // 0.45: half a body's width
    if (off < cone && (!best || off < best.off)) best = { dy, dp, off, on: w.kind === 'beam' && S.rayPlayer(o, S.dir(yaw, pitch), [m.x, m.y, m.z], tall) < Infinity };
  }
  return best;
}
// Draws the view towards them: from 1.2 degrees outside the body at 1 to 12 degrees at 10, gently at the edge so that
// it never grabs. Gives the new [yaw, pitch].
export function pull(state, level, dt) {
  const { yaw, pitch } = state, cone = level * 0.021, n = level && nearest(state, cone);
  if (!n) return [yaw, pitch];
  const k = 1 - Math.exp(-level * 0.7 * (1 - Math.max(0, n.off) / cone) * dt);
  return [yaw + n.dy * k, Math.max(-1.55, Math.min(1.55, pitch + n.dp * k))];
}
// The direction a shot leaves in. Bends one that would just miss, and leaves one that is on target alone: up to 0.35
// degrees wide of the body at 1 and 3.5 degrees at 10.
export function aimed(state, level) {
  const { S, yaw, pitch } = state, n = level && nearest(state, level * 0.0061);
  return n && !n.on ? S.dir(yaw + n.dy, pitch + n.dp) : S.dir(yaw, pitch);
}
