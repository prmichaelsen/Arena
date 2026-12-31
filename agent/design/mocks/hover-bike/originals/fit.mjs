// Coarser lists of triangles over the raw model's points, for pack.py: node fit.mjs <folder with p n t i w j> <near> <far>. w: the points of the raw model
// joined where they lie on each other, without the seams of the picture; j: its triangles over them. The far version is made from those.
import fs from 'fs';
const { MeshoptSimplifier: M } = await import(process.env.MESHOPT + '/node_modules/meshoptimizer/index.js'); await M.ready;
const [d, near, far] = process.argv.slice(2), f = (n) => { const b = fs.readFileSync(`${d}/${n}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); }, save = (n, l) => fs.writeFileSync(`${d}/${n}`, Buffer.from(Uint32Array.from(l).buffer));
const P = new Float32Array(f('p')), N = new Float32Array(f('n')), T = new Float32Array(f('t')), I = new Uint32Array(f('i')), W = new Float32Array(f('w')), J = new Uint32Array(f('j')), A = new Float32Array(P.length / 3 * 5);
for (let i = 0; i < P.length / 3; i++) A.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], T[i * 2], T[i * 2 + 1]], i * 5);
const say = ([x, off]) => { console.log('triangles', x.length / 3, 'off by', off.toFixed(4)); const at = new Map(), keep = [], s = Array.from(x, (i) => { if (!at.has(i)) { at.set(i, keep.length); keep.push(i); } return at.get(i); }); return [s, keep]; };
for (const [n, [s, keep]] of [['near', say(M.simplifyWithAttributes(I, P, 3, A, 5, [0.15, 0.15, 0.15, 0.5, 0.5], null, near * 3, 0.05))], ['far', say(M.simplify(J, W, 3, far * 3, 0.3))]]) { save(n, s); save(n + '-keep', keep); }
