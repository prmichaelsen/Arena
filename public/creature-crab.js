// The scythe crab, 4.5 m wide, 4.9 m high and 6.4 m long with its tail up. What the numbers mean is in creature-kinds.js.
export default {
  name: 'Scythe crab', hp: 400, run: 12, stroll: 2.6, push: 0.15,
  bite: { damage: 45, every: 1600, raise: 500, reach: 3.5 }, leap: { far: 20, every: 4000 },
  body: { half: 2.25, tall: 4.9 }, stoop: 4, shot: { half: 1.6, tall: 2.6, head: { up: 1.35, fore: 1.45, r: 0.8 } },
  feeds: 25, grows: null,
  model: { file: 'creature-crab-2', scale: 1, moves: 'crab' },
};
