// Gives a packed gun a second, coarser list of triangles over the same points, which the game draws from a distance.
//   node far.mjs <gun.glb> [triangles, 3500]     needs `npm i meshoptimizer` in a folder named by MESHOPT, as the game itself does not use it
import fs from 'fs';
const { MeshoptSimplifier: M } = await import(process.env.MESHOPT + '/node_modules/meshoptimizer/index.js'); await M.ready;
const file = process.argv[2], want = +(process.argv[3] ?? 3500), b = fs.readFileSync(file), n = b.readUInt32LE(12), j = JSON.parse(b.subarray(20, 20 + n)), bin = b.subarray(28 + n), mesh = j.meshes[0], near = mesh.primitives[0];
if (mesh.primitives.length > 1) throw Error('it has one already');
const at = (i) => { const a = j.accessors[i], v = j.bufferViews[a.bufferView]; return { a, o: v.byteOffset, step: v.byteStride }; };
const p = at(near.attributes.POSITION), t = at(near.attributes.TEXCOORD_0), count = p.a.count, P = new Float32Array(count * 3), T = new Float32Array(count * 2);
for (let i = 0; i < count; i++) { for (let k = 0; k < 3; k++) P[i * 3 + k] = bin.readInt16LE(p.o + i * p.step + k * 2) / 32767; for (let k = 0; k < 2; k++) T[i * 2 + k] = bin.readUInt16LE(t.o + i * t.step + k * 2) / 65535; }
const x = at(near.indices), I = Uint32Array.from({ length: x.a.count }, (_, i) => bin.readUInt16LE(x.o + i * 2));
const [far, off] = M.simplifyWithAttributes(I, P, 3, T, 2, [0.5, 0.5], null, want * 3, 0.05, []);
const list = Buffer.from(Uint16Array.from(far).buffer), pad = Buffer.alloc((4 - bin.length % 4) % 4), end = Buffer.alloc((4 - list.length % 4) % 4), out = Buffer.concat([bin, pad, list, end]);
j.bufferViews.push({ buffer: 0, byteOffset: bin.length + pad.length, byteLength: list.length, target: 34963 }); j.accessors.push({ bufferView: j.bufferViews.length - 1, componentType: 5123, count: far.length, type: 'SCALAR' });
mesh.primitives.push({ ...near, indices: j.accessors.length - 1 }); j.buffers[0].byteLength = out.length;
let s = Buffer.from(JSON.stringify(j)); s = Buffer.concat([s, Buffer.alloc((4 - s.length % 4) % 4, 32)]);
const head = Buffer.alloc(20); head.write('glTF'); head.writeUInt32LE(2, 4); head.writeUInt32LE(28 + s.length + out.length, 8); head.writeUInt32LE(s.length, 12); head.write('JSON', 16); const mid = Buffer.alloc(8); mid.writeUInt32LE(out.length); mid.write('BIN\0', 4);
fs.writeFileSync(file, Buffer.concat([head, s, mid, out])); console.log(file.split('/').pop(), 'triangles', I.length / 3, 'and from afar', far.length / 3, 'off by', off.toFixed(4), 'bytes', 28 + s.length + out.length);
