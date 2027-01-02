// The creature's small stage, 1 m long, which leaps at people. What the numbers mean is in creature-kinds.js.
export default {
  name: 'Leaper', hp: 60, run: 15, stroll: 2.4, push: 0.8,
  bite: { damage: 12, every: 900, raise: 250, reach: 1.2 }, leap: { far: 8, every: 4000 },
  body: { half: 0.36, tall: 0.78 }, roof: 1.4, /* it keeps out of the crouch tunnels, which are the larvae's */ shot: { half: 0.4, tall: 0.65, head: { up: 0.24, fore: 0.26, r: 0.18 } },
  feeds: 6, grows: { into: 'sprinter', after: 30 },
  model: { file: 'creature-crab-1', scale: 0.16 },
};
