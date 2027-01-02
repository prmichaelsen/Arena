// The smaller of the creature's two middle stages, 1.9 m high and 2.5 m long. What the numbers mean is in creature-kinds.js.
export default {
  name: 'Sprinter', hp: 150, run: 14, stroll: 3, push: 0.4,
  bite: { damage: 25, every: 1200, raise: 350, reach: 2 }, leap: { far: 14, every: 4000 },
  body: { half: 0.88, tall: 1.9 }, shot: { half: 0.65, tall: 1.1, head: { up: 0.54, fore: 0.58, r: 0.32 } },
  feeds: 12, grows: { into: 'crab', after: 45 },
  model: { file: 'creature-crab-1', scale: 0.39 },
};
