// Coarser lists of triangles over a raw model's points, for pack.py: node fit.mjs <folder with p n t i> <near> <far>
import fs from 'fs';
const { MeshoptSimplifier: M } = await import(process.env.MESHOPT + '/node_modules/meshoptimizer/index.js'); await M.ready;
const [d, near, far] = process.argv.slice(2), f = (n) => { const b = fs.readFileSync(`${d}/${n}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const P = new Float32Array(f('p')), N = new Float32Array(f('n')), T = new Float32Array(f('t')), I = new Uint32Array(f('i')), A = new Float32Array(P.length / 3 * 5);
for (let i = 0; i < P.length / 3; i++) A.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], T[i * 2], T[i * 2 + 1]], i * 5);
const less = (want, e, w, how = []) => { const [x, off] = M.simplifyWithAttributes(I, P, 3, A, 5, w, null, want * 3, e, how); console.log('triangles', x.length / 3, 'off by', off.toFixed(4)); return x; };
const a = less(+near, 0.05, [0.15, 0.15, 0.15, 0.5, 0.5]), b = less(+far, 0.3, [0.05, 0.05, 0.05, 0.1, 0.1], ['Permissive']), at = new Map(), keep = [], short = (l) => Uint32Array.from(l, (i) => { if (!at.has(i)) { at.set(i, keep.length); keep.push(i); } return at.get(i); });
for (const [n, l] of [['near', short(a)], ['far', short(b)], ['keep', null]]) fs.writeFileSync(`${d}/${n}`, Buffer.from((l ?? Uint32Array.from(keep)).buffer));
