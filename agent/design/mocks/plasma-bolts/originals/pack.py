# Makes the game's file from raw.glb: 1 long, pointing along -z, its middle at 0,0,0 (the middle of the hull, not counting the foot), as wide as
# top.png drew it, fewer triangles, a smaller picture and a second picture of what shines. Numbers are packed small.
#   MESHOPT=<folder with node_modules/meshoptimizer> uv run --with numpy --with pillow python pack.py [triangles, 4500]
import io, json, os, struct, subprocess, sys, tempfile
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..'); sys.path.insert(0, HERE + '/../../rainbow-laser/originals')
from glb import Glb
WANT = int(sys.argv[1]) if len(sys.argv) > 1 else 4500; SIZE = 1024; WIDE = 0.3; OUT = f'{ROOT}/assets/plasma-pod-1.glb' # WIDE: share of its length
g = Glb(HERE + '/raw.glb'); lo, hi = g.P.min(0), g.P.max(0); k = 1 / (hi[0] - lo[0]); s = np.array([k, k, WIDE / (hi[2] - lo[2])])
nose = g.P[g.P[:, 0] < lo[0] + 0.25 * (hi[0] - lo[0])]; mid = (lo + hi) / 2; mid[1] = (nose[:, 1].min() + nose[:, 1].max()) / 2 # the height of the muzzle
P = (g.P - mid) * s; N = g.N / s; N /= np.linalg.norm(N, axis=1, keepdims=True)
turn = lambda a: np.stack([-a[:, 2], a[:, 1], a[:, 0]], 1); P, N = turn(P), turn(N) # from pointing along -x to -z
T = g.T - np.floor(g.T.min(0)); assert T.max() <= 1.0001
tmp = tempfile.mkdtemp(); [open(f'{tmp}/{q}', 'wb').write(np.ascontiguousarray(x).tobytes()) for q, x in (('p', P.astype('<f4')), ('n', N.astype('<f4')), ('t', T.astype('<f4')), ('i', g.I.astype('<u4').ravel()))]
print(subprocess.run(['node', HERE + '/../../exploding-crate/originals/fit.mjs', tmp, str(WANT)], capture_output=True, text=True, check=True).stdout.strip())
I, keep = (np.fromfile(f'{tmp}/{q}', np.uint32) for q in ('near', 'keep')); P, N, T = P[keep], N[keep], T[keep]
j = g.j; im = lambda t: g.im[j['textures'][t['index']]['source']]; a = np.asarray(im(j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']).resize((SIZE, SIZE), Image.LANCZOS)).astype(float) / 255
r, gr, b = a[..., 0], a[..., 1], a[..., 2]
teal = np.clip((gr - r - 0.22) / 0.2, 0, 1) * np.clip((gr - 0.42) / 0.2, 0, 1) * np.clip((gr - b + 0.12) / 0.1, 0, 1) # the slits, not the blue sheen of the plates
teal = np.maximum(teal, np.clip((gr - r - 0.06) / 0.08, 0, 1) * np.clip((gr - 0.85) / 0.08, 0, 1) * np.clip((gr - b + 0.02) / 0.04, 0, 1)) # and their pale middles
pink = np.clip((np.minimum(r, b) - gr - 0.3) / 0.12, 0, 1) * np.clip((r - 0.78) / 0.1, 0, 1)
z = np.zeros((SIZE, SIZE)) # the pink core is told from the pink sheen by its place on the model: near the axis, between the claws
for t in I.reshape(-1, 3):
    c = P[t].mean(0)
    if c[2] < -0.33 and np.hypot(c[0], c[1]) < 0.075:
        q = T[t] * SIZE; x0, y0 = np.maximum(np.floor(q.min(0)).astype(int) - 1, 0); x1, y1 = np.minimum(np.ceil(q.max(0)).astype(int) + 2, SIZE); z[y0:y1, x0:x1] = 1
core = z * np.maximum(pink, np.clip((r - gr - 0.12) / 0.15, 0, 1) * np.clip((r - 0.7) / 0.15, 0, 1)); print('shines: teal', round(float(teal.mean()), 4), 'core', round(float(core.mean()), 4))
lit = a * 0.16 + a * teal[..., None] * np.array([0.6, 1.0, 0.95]) + core[..., None] * np.array([1.0, 0.25, 0.9])
def jpg(x, q): f = io.BytesIO(); Image.fromarray((x.clip(0, 1) * 255).round().astype('uint8')).save(f, 'JPEG', quality=q, optimize=True); return f.getvalue()
out, views, accs = bytearray(), [], []
def put(d, target=None, stride=None):
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d), **({'target': target} if target else {}), **({'byteStride': stride} if stride else {})}); out.extend(d); return len(views) - 1
def acc(x, kind, comp, norm=False, stride=None, box=False):
    accs.append({'bufferView': put(x.tobytes(), 34963 if kind == 'SCALAR' else 34962, stride), 'componentType': comp, 'count': len(x), 'type': kind, **({'normalized': True} if norm else {}), **({'min': x[:, :3].min(0).tolist(), 'max': x[:, :3].max(0).tolist()} if box else {})}); return len(accs) - 1
pad = lambda x: np.concatenate([x, np.zeros((len(x), 1), x.dtype)], 1)
at = {'POSITION': acc(pad((P * 32767).round().astype('<i2')), 'VEC3', 5122, True, 8, True), 'NORMAL': acc(pad((N * 127).round().astype('i1')), 'VEC3', 5120, True, 4), 'TEXCOORD_0': acc((T.clip(0, 1) * 65535).round().astype('<u2'), 'VEC2', 5123, True, 4)}
J = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
  'meshes': [{'primitives': [{'attributes': at, 'indices': acc(I.astype('<u2'), 'SCALAR', 5123), 'material': 0}]}], 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}, 'emissiveTexture': {'index': 1}, 'emissiveFactor': [1, 1, 1]}],
  'textures': [{'source': 0}, {'source': 1}], 'images': [{'bufferView': put(jpg(x, q)), 'mimeType': 'image/jpeg'} for x, q in ((a, 86), (lit, 82))], 'accessors': accs, 'bufferViews': views}
while len(out) % 4: out.append(0)
J['buffers'] = [{'byteLength': len(out)}]; h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(out)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(out), b'BIN\0') + out)
print('triangles', len(I) // 3, 'points', len(P), 'size', (P.max(0) - P.min(0)).round(3), 'from', P.min(0).round(3), 'bytes', os.path.getsize(OUT))
if '-d' in sys.argv: [Image.fromarray((x.clip(0, 1) * 255).astype('uint8')).save(f'/tmp/plasma-{n}.png') for n, x in (('map', a), ('lit', lit))]
