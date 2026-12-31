# Makes assets/bomb-1.glb from raw.glb: exactly as large as the case it replaced, standing on 0, in metres, with fewer triangles, a smaller picture
# and its numbers packed small. A new model needs a new file name: browsers keep the old file for a day.
#   MESHOPT=<folder with node_modules/meshoptimizer> uv run --with numpy --with pillow python pack.py [triangles] [picture size]
import io, json, os, struct, subprocess, sys, tempfile
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..'); sys.path.insert(0, HERE + '/../../rainbow-laser/originals')
from glb import Glb
WANT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000; PX = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; OUT = f'{ROOT}/assets/bomb-1.glb'; SIZE = np.array([0.74, 0.6, 0.54])
g = Glb(f'{HERE}/raw.glb'); lo, hi = g.P.min(0), g.P.max(0); k = SIZE / (hi - lo); print('scaled by', k.round(3))
P, T, I = (g.P - [(lo[0] + hi[0]) / 2, lo[1], (lo[2] + hi[2]) / 2]) * k, g.T - np.floor(g.T.min(0)), g.I; N = g.N / k; N /= np.linalg.norm(N, axis=1, keepdims=True); assert T.max() <= 1.0001
tmp = tempfile.mkdtemp(); [open(f'{tmp}/{q}', 'wb').write(np.ascontiguousarray(x).tobytes()) for q, x in (('p', P.astype('<f4')), ('n', N.astype('<f4')), ('t', T.astype('<f4')), ('i', I.astype('<u4').ravel()))]
print(subprocess.run(['node', HERE + '/../../exploding-crate/originals/fit.mjs', tmp, str(WANT)], capture_output=True, text=True, check=True).stdout.strip())
I, keep = (np.fromfile(f'{tmp}/{q}', np.uint32) for q in ('near', 'keep')); P, N, T = P[keep], N[keep], T[keep]
j = g.j; pic = io.BytesIO(); g.im[j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']].convert('RGB').resize((PX, PX), Image.LANCZOS).save(pic, 'JPEG', quality=86, optimize=True)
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
  'textures': [{'source': 0}], 'images': [{'bufferView': put(pic.getvalue()), 'mimeType': 'image/jpeg'}], 'accessors': accs, 'bufferViews': views}
while len(out) % 4: out.append(0)
J['buffers'] = [{'byteLength': len(out)}]; h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(out)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(out), b'BIN\0') + out)
print('triangles', len(I) // 3, 'points', len(P), 'size', (P.max(0) - P.min(0)).round(3), 'bytes', os.path.getsize(OUT))
