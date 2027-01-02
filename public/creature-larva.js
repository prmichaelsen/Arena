// The creature's first stage, 0.5 m long: born alive and blind. What the numbers mean is in creature-kinds.js.
export default {
  name: 'Larva', hp: 20, run: 9, stroll: 2, push: 1, blind: true,
  bite: { damage: 6, every: 800, raise: 150, reach: 0.8 }, leap: null,
  body: { half: 0.25, tall: 0.45 }, shot: { half: 0.3, tall: 0.45, head: { up: 0.2, fore: 0.18, r: 0.14 } },
  feeds: 4, grows: { into: 'small', after: 20 },
  model: { file: 'creature-crab-1', scale: 0.12, without: ['plate', 'ruff', 'eye', 'arm', 'tail_7'] }, // no plated face, no eyes and no scythes yet
};
