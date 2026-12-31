// Fewer triangles over a raw model's points, for pack.py: node thin.mjs <folder with p n t i> <triangles> [far: also across the picture's seams]
import fs from 'fs';
const { MeshoptSimplifier: M } = await import(process.env.MESHOPT + '/node_modules/meshoptimizer/index.js'); await M.ready;
const [d, want, far] = process.argv.slice(2), f = (n) => { const b = fs.readFileSync(`${d}/${n}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const P = new Float32Array(f('p')), N = new Float32Array(f('n')), T = new Float32Array(f('t')), I = new Uint32Array(f('i')), A = new Float32Array(P.length / 3 * 5);
for (let i = 0; i < P.length / 3; i++) A.set([N[i * 3], N[i * 3 + 1], N[i * 3 + 2], T[i * 2], T[i * 2 + 1]], i * 5);
const [x, off] = M.simplifyWithAttributes(I, P, 3, A, 5, [0.15, 0.15, 0.15, 0.6, 0.6], null, want * 3, far ? 0.2 : 0.05, far ? ['Permissive'] : []); console.log('triangles', x.length / 3, 'off by', off.toFixed(4));
const at = new Map(), keep = [], short = Uint32Array.from(x, (i) => { if (!at.has(i)) { at.set(i, keep.length); keep.push(i); } return at.get(i); });
fs.writeFileSync(`${d}/near`, Buffer.from(short.buffer)); fs.writeFileSync(`${d}/keep`, Buffer.from(Uint32Array.from(keep).buffer));
