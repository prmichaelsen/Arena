// The other levels. The first one, Orbit, is in level.js with the guns and the rules.
// Each needs an id, a name, a line about it, boxes, pads, items and spawns. `rules` changes
// only what it names, so a level can have its own gravity. All of them share the guns.
// Add one to the list at the bottom and it appears in the game's menu.
export function more({ rules }) {
  const B = (x, y, z, w, h, d, c) => ({ min: [x - w / 2, y, z - d / 2], max: [x + w / 2, y + h, z + d / 2], c });
  const CYAN = 0x00e5ff, PINK = 0xff2bd6, ORANGE = 0xff8a1f, GREEN = 0x7cff4f, VIOLET = 0x9b6bff, GOLD = 0xffc23f, RED = 0xff5a3c, PALE = 0x9fb4e8;
  // Velocity from one place to another, rising `clear` metres above the higher one.
  const throwFrom = (g) => (from, to, clear) => {
    const up = Math.sqrt(2 * g * (Math.max(from[1], to[1]) + clear - from[1])), t = (up + Math.sqrt(up * up - 2 * g * (to[1] - from[1]))) / g;
    return { p: from, v: [(to[0] - from[0]) / t, up, (to[2] - from[2]) / t] };
  };
  const hp = (n, ...p) => ({ p, hp: n, wait: n > 50 ? 30000 : 15000 }), gun = (k, ...p) => ({ p, gun: k, wait: 20000 });

  // ---------- Foundry: walls all round, so nobody falls. Corners, catwalks and close fights ----------
  function foundry() {
    const launch = throwFrom(rules.gravity), boxes = [
      B(0, -1, 0, 66, 1, 50, 0x6b3a2a),
      B(-32.5, 0, 0, 1, 9, 50, RED), B(32.5, 0, 0, 1, 9, 50, RED), B(0, 0, -24.5, 64, 9, 1, ORANGE), B(0, 0, 24.5, 64, 9, 1, ORANGE),
      B(0, 3.5, -21.5, 50, 0.5, 5, GOLD), B(0, 3.5, 21.5, 50, 0.5, 5, GOLD), // catwalks
      B(0, 3.5, 0, 4, 0.5, 38, GOLD),                                         // the bridge between them
      B(-9, 0, 0, 6, 5.5, 10, RED), B(9, 0, 0, 6, 5.5, 10, RED),               // furnaces
      B(-20, 0, -8, 1.2, 4, 12, ORANGE), B(20, 0, 8, 1.2, 4, 12, ORANGE),
      B(-20, 0, 10, 1.2, 2.6, 8, ORANGE), B(20, 0, -10, 1.2, 2.6, 8, ORANGE),
      B(-12, 0, 13, 4, 1.4, 4, GOLD), B(12, 0, -13, 4, 1.4, 4, GOLD), B(-11, 0, -13, 2, 2.8, 5, GOLD), B(11, 0, 13, 2, 2.8, 5, GOLD),
    ];
    for (const x of [-1, 1]) for (const z of [-1, 1]) for (let i = 0; i < 8; i++) boxes.push(B(x * (30.625 - i * 0.75), 0, z * 21.5, 0.75, 0.5 * (i + 1), 5, GOLD));
    return { id: 'foundry', name: 'Foundry', about: 'Walled in. Close fights and catwalks, and nobody falls off.', sky: 0x140604, boxes,
      pads: [launch([-16, 0, 0], [-9, 5.5, 0], 2), launch([16, 0, 0], [9, 5.5, 0], 2)],
      items: [hp(100, 0, 4, 0), hp(50, -28, 0, 0), hp(50, 28, 0, 0), hp(50, 0, 0, -16), hp(50, 0, 0, 16),
        gun('shotgun', 0, 0, 0), gun('shotgun', -26, 0, 12), gun('shotgun', 26, 0, -12), gun('grenade', -9, 5.5, 3), gun('grenade', 9, 5.5, -3), gun('gravity', 0, 4, -21.5), gun('gravity', 0, 4, 21.5)],
      spawns: [[-28, 0, -14], [28, 0, 14], [-28, 0, 15], [28, 0, -15], [-16, 4, -21.5], [16, 4, 21.5], [16, 4, -21.5], [-16, 4, 21.5], [-5, 0, -12], [5, 0, 12]] };
  }

  // ---------- Moonshot: a third of the gravity, islands far apart ----------
  function moonshot() {
    const own = { gravity: 6, jump: 9 }, launch = throwFrom(own.gravity);
    const boxes = [B(0, -2, 0, 28, 2, 28, PALE), B(0, 15, 0, 13, 1, 13, VIOLET), B(-7, 0, 7, 4, 2.4, 4, VIOLET), B(7, 0, -7, 4, 2.4, 4, VIOLET), B(-7, 0, -7, 1.5, 4, 5, PALE), B(7, 0, 7, 1.5, 4, 5, PALE)];
    const pads = [launch([12, 0, 0], [3.5, 16, 0], 4), launch([-12, 0, 0], [-3.5, 16, 0], 4)];
    const items = [hp(100, 0, 16, 0), hp(50, 0, 0, 0), gun('gravity', 0, 0, 11), gun('gravity', 0, 0, -11)], spawns = [[-10, 0, 11], [10, 0, -11], [11, 0, 11], [-11, 0, -11]];
    for (let i = 0; i < 6; i++) {
      const a = i * Math.PI / 3, x = Math.round(Math.sin(a) * 42), z = Math.round(-Math.cos(a) * 42), top = i % 2 ? 6 : 0, c = [CYAN, PINK, GREEN][i % 3];
      boxes.push(B(x, top - 1.5, z, 18, 1.5, 18, c), B(x, top, z, 2.5, 2.4, 6, c));
      items.push(i % 2 ? hp(100, x + 5, top, z) : hp(50, x + 5, top, z), gun(i % 2 ? 'grenade' : 'shotgun', x - 5, top, z));
      spawns.push([x + 5, top, z + 5]);
      // each island throws you on to the next one round
      const b = a + Math.PI / 3, end = [Math.sin(b) * 42, -Math.cos(b) * 42], away = Math.hypot(end[0] - x, end[1] - z);
      const to = [end[0] - (end[0] - x) / away * 5, 6 - top, end[1] - (end[1] - z) / away * 5]; // short of the middle, to have room to stop
      pads.push(launch([x - 5, top, z - 6], to, 5));
    }
    return { id: 'moonshot', name: 'Moonshot', about: 'Low gravity. Huge jumps between floating islands.', sky: 0x040a1c, rules: own, boxes, pads, items, spawns };
  }

  // ---------- Pocket: one small deck and two ledges, for quick matches ----------
  function pocket() {
    const launch = throwFrom(rules.gravity), boxes = [
      B(0, -1, 0, 38, 1, 38, 0x6a2a7c), B(0, 0, 0, 5, 2.4, 5, PINK),
      B(-10, 0, -9, 6, 2.6, 1.4, VIOLET), B(10, 0, 9, 6, 2.6, 1.4, VIOLET), B(-10, 0, 9, 1.4, 2.6, 6, VIOLET), B(10, 0, -9, 1.4, 2.6, 6, VIOLET),
      B(-27, 2, 0, 9, 1, 16, CYAN), B(27, 2, 0, 9, 1, 16, ORANGE),
    ];
    return { id: 'pocket', name: 'Pocket', about: 'Tiny and brutal. Nowhere to hide, and an edge on every side.', sky: 0x0d0316, boxes,
      pads: [launch([-15, 0, 0], [-26, 3, 0], 3), launch([15, 0, 0], [26, 3, 0], 3)],
      items: [gun('gravity', 0, 2.4, 0), gun('shotgun', 0, 0, -13), gun('shotgun', 0, 0, 13), gun('grenade', -28, 3, 5), gun('grenade', 28, 3, -5), hp(50, -14, 0, 14), hp(50, 14, 0, -14), hp(100, -28, 3, -5), hp(100, 28, 3, 5)],
      spawns: [[-15, 0, -15], [15, 0, 15], [15, 0, -12], [-15, 0, 12], [-27, 3, 2], [27, 3, -2], [0, 0, -7], [0, 0, 7]] };
  }

  return [foundry(), moonshot(), pocket()];
}
