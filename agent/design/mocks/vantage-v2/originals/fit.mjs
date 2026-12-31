// Coarser lists of triangles over a raw model's points, for pack.py: node fit.mjs <folder with p n t i> <near> <far> [plain]
// The far one, and with `plain` the near one too, is made from the points joined where they lie on each other, without the seams of the picture (w, j): those
// hold a model of many small patches at 2,000 triangles and more, and it breaks into shards when forced below. bake.py then gives it a picture of its own.
import fs from 'fs';
const { MeshoptSimplifier: M } = await import(process.env.MESHOPT + '/node_modules/meshoptimizer/index.js'); await M.ready;
const [d, near, far, plain] = process.argv.slice(2), f = (n) => { const b = fs.readFileSync(`${d}/${n}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const P = new Float32Array(f('p')), N = new Float32Array(f('n')), T = new Float32Array(f('t')), I = new Uint32Array(f('i')), W = new Float32Array(f('w')), J = new Uint32Array(f('j')), A = new Float32Array(P.length / 3 * 5);
for (let i = 0; i < P.length / 3; i++) A.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], T[i * 2], T[i * 2 + 1]], i * 5);
const save = (n, [x, off]) => { console.log(n, 'triangles', x.length / 3, 'off by', off.toFixed(4)); fs.writeFileSync(`${d}/${n}`, Buffer.from(Uint32Array.from(x).buffer)); };
save('near', plain ? M.simplify(J, W, 3, near * 3, 0.3) : M.simplifyWithAttributes(I, P, 3, A, 5, [0.15, 0.15, 0.15, 0.5, 0.5], null, near * 3, 0.02)); save('far', M.simplify(J, W, 3, far * 3, 0.3));
