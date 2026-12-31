# Makes the game's file from raw.glb: the launcher in metres / LONG, pointing along -z, its middle at 0,0,0, stretched so that its barrels stand where
# GUNS.buggyrail (public/vehicles.js) has them, with the upper middle barrel put in (Meshy left it out behind the first clamp), fewer triangles and a
# smaller picture. The light lines are not in here: public/buggy-gun.js draws them. Numbers are packed small.
#   MESHOPT=<folder with node_modules/meshoptimizer> uv run --with numpy --with pillow python pack.py [triangles, 7000]
import io, json, os, struct, subprocess, sys, tempfile
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..'); sys.path.insert(0, HERE + '/../../rainbow-laser/originals')
from glb import Glb
WANT = int(sys.argv[1]) if len(sys.argv) > 1 else 7000; SIZE = 1024; LONG, ACROSS, UP = 2.1, 0.25, 0.3; OUT = f'{ROOT}/assets/buggy-volley-1.glb'
g = Glb(HERE + '/raw.glb'); P, N, T, I = g.P - (g.P.min(0) + g.P.max(0)) / 2, g.N, g.T, g.I
# where the barrels are in the raw model, from the points of the mouths: it points along -x, z is across
mouth = P[P[:, 0] < P[:, 0].min() + 0.03]; cols = [mouth[(mouth[:, 2] > a) & (mouth[:, 2] < b)][:, 2] for a, b in ((-1, -0.1), (-0.1, 0.1), (0.1, 1))]; rows = [mouth[mouth[:, 1] * s > 0][:, 1] for s in (-1, 1)]
mid = lambda v: (v.min() + v.max()) / 2; zc, yc = [mid(v) for v in cols], [mid(v) for v in rows]; print('columns', np.round(zc, 3), 'rows', np.round(yc, 3))
c = P[I]; lo, hi = c.min(1), c.max(1); w, h = 0.5 * (cols[0].max() - cols[0].min()) + 0.012, 0.5 * (rows[1].max() - rows[1].min()) + 0.012 # a barrel is a little inside the clamps
part = (np.abs(lo[:, 2] - zc[0]) < w) & (np.abs(hi[:, 2] - zc[0]) < w) & (np.abs(lo[:, 1] - yc[1]) < h) & (np.abs(hi[:, 1] - yc[1]) < h) & (hi[:, 0] < 0.06) & (lo[:, 0] > -0.9)
use, back = np.unique(I[part], return_inverse=True); print('barrel put in:', part.sum(), 'triangles', P[use].min(0).round(3), P[use].max(0).round(3))
I = np.concatenate([I, back.reshape(-1, 3) + len(P)]); P = np.concatenate([P, P[use] + [0, 0, zc[1] - zc[0]]]); N = np.concatenate([N, N[use]]); T = np.concatenate([T, T[use]])
P[:, 2] -= zc[1]; P[:, 1] -= sum(yc) / 2
k = 1 / (P[:, 0].max() - P[:, 0].min()); s = np.array([k, UP / LONG / (yc[1] - yc[0]), ACROSS / LONG / ((zc[2] - zc[0]) / 2)]); print('stretched by', (s / k).round(3))
P = P * s; N = N / s; N /= np.linalg.norm(N, axis=1, keepdims=True)
turn = lambda a: np.stack([-a[:, 2], a[:, 1], a[:, 0]], 1); P, N = turn(P), turn(N)
T = T - np.floor(T.min(0)); assert T.max() <= 1.0001
tmp = tempfile.mkdtemp(); [open(f'{tmp}/{q}', 'wb').write(np.ascontiguousarray(x).tobytes()) for q, x in (('p', P.astype('<f4')), ('n', N.astype('<f4')), ('t', T.astype('<f4')), ('i', I.astype('<u4').ravel()))]
print(subprocess.run(['node', HERE + '/../../exploding-crate/originals/fit.mjs', tmp, str(WANT)], capture_output=True, text=True, check=True).stdout.strip())
I, keep = (np.fromfile(f'{tmp}/{q}', np.uint32) for q in ('near', 'keep')); P, N, T = P[keep], N[keep], T[keep]
j = g.j; a = np.asarray(g.im[j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']].resize((SIZE, SIZE), Image.LANCZOS)).astype(float) / 255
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
  'meshes': [{'primitives': [{'attributes': at, 'indices': acc(I.astype('<u2'), 'SCALAR', 5123), 'material': 0}]}], 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}],
  'textures': [{'source': 0}], 'images': [{'bufferView': put(jpg(a, 88)), 'mimeType': 'image/jpeg'}], 'accessors': accs, 'bufferViews': views}
while len(out) % 4: out.append(0)
J['buffers'] = [{'byteLength': len(out)}]; h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(out)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(out), b'BIN\0') + out)
print('triangles', len(I) // 3, 'points', len(P), 'metres', ((P.max(0) - P.min(0)) * LONG).round(3), 'from', (P.min(0) * LONG).round(3), 'bytes', os.path.getsize(OUT))
