// Fewer triangles over a raw part's points, for pack.py: node fit.mjs <folder with p, a and i> <values in `a` for each point> <weights,...> <triangles> <furthest off, 0 to 1>
import fs from 'fs';
const { MeshoptSimplifier: M } = await import(process.env.MESHOPT + '/node_modules/meshoptimizer/index.js'); await M.ready;
const [d, n, w, want, off] = process.argv.slice(2), f = (x) => { const b = fs.readFileSync(`${d}/${x}`); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
const [list, by] = M.simplifyWithAttributes(new Uint32Array(f('i')), new Float32Array(f('p')), 3, new Float32Array(f('a')), +n, w.split(',').map(Number), null, want * 3, +off, ['Prune']);
const at = new Map(), keep = [], short = Uint32Array.from(list, (i) => { if (!at.has(i)) { at.set(i, keep.length); keep.push(i); } return at.get(i); });
fs.writeFileSync(`${d}/out`, Buffer.from(short.buffer)); fs.writeFileSync(`${d}/keep`, Buffer.from(Uint32Array.from(keep).buffer)); console.log(list.length / 3, 'triangles, off by', by.toFixed(4));
