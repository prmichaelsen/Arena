# Makes the game's file from raw.glb: pointing along -z, stretched to the size of the body it replaces, in metres of the bike's own frame divided by 2 (the
# numbers are packed small and must stay below 1), in two meshes, `near` and a `far` one in plain colours, with a picture of the colours and one of what shines (the teal slits).
#   MESHOPT=<folder with node_modules/meshoptimizer> python3 pack.py [near, 7000] [far, 1100]      needs numpy, scipy and Pillow
import subprocess, tempfile
from view import *
from glb import Glb
NEAR, FAR = (int(v) for v in (sys.argv[1:3] + ['7000', '1100'][len(sys.argv) - 1:])[:2]); OUT = f'{ROOT}/assets/bike-body-1.glb'; COLOUR, LIGHT = 2048, 1024
BOX = np.array([[-0.73, 0.22, -2.0], [0.73, 1.12, 1.86]]) # the old body, its handlebars and lift rings
g = Glb(HERE + '/raw.glb'); turned = lambda a: np.stack([-a[:, 2], a[:, 1], a[:, 0]], 1); P, N = turned(g.P), turned(g.N) # from pointing along -x to -z
lo, hi = P.min(0), P.max(0); s = (BOX[1] - BOX[0]) / (hi - lo); P = (P - lo) * s + BOX[0]; N = N / s; N /= np.linalg.norm(N, axis=1, keepdims=True); print('stretched', (s / s.mean()).round(3))
low = P[P[:, 1] < 0.26]; [print('lift disc, middle z', round(float((d[:, 2].min() + d[:, 2].max()) / 2), 3), 'x', round(float(np.abs(d[:, 0]).max()), 3), 'long', round(float(np.ptp(d[:, 2])) / 2, 3), 'high', d[:, 1].min().round(3), 'to', P[(np.abs(P[:, 2] - d[:, 2].mean()) < .1) & (np.abs(P[:, 0]) > .3) & (P[:, 1] < .4)][:, 1].max().round(3)) for d in (low[low[:, 2] < 0], low[low[:, 2] > 0])]
eng = P[(np.abs(P[:, 0]) > 0.3) & (P[:, 2] > 1.2) & (P[:, 1] < 0.8) & (P[:, 1] > .3)]; end = eng[eng[:, 2] > eng[:, 2].max() - 0.05]; r = end[end[:, 0] > 0]; print('nozzle: ends at z', eng[:, 2].max().round(3), 'x', r[:, 0].min().round(3), r[:, 0].max().round(3), 'y', r[:, 1].min().round(3), r[:, 1].max().round(3))
T = g.T - np.floor(g.T.min(0)); assert T.max() <= 1.0001
_, first, joined = np.unique((P * 5000).round().astype(int), axis=0, return_index=True, return_inverse=True); joined = joined.ravel(); W, J = P[first], joined[g.I]; J = J[(J[:, 0] != J[:, 1]) & (J[:, 1] != J[:, 2]) & (J[:, 0] != J[:, 2])]
tmp = tempfile.mkdtemp(); [open(f'{tmp}/{q}', 'wb').write(np.ascontiguousarray(x).tobytes()) for q, x in (('p', P.astype('<f4')), ('n', N.astype('<f4')), ('t', T.astype('<f4')), ('i', g.I.astype('<u4').ravel()), ('w', W.astype('<f4')), ('j', J.astype('<u4').ravel()))]
print(subprocess.run(['node', HERE + '/fit.mjs', tmp, str(NEAR), str(FAR)], capture_output=True, text=True, check=True).stdout.strip())
I1, keep, I2, keep2 = (np.fromfile(f'{tmp}/{q}', np.uint32) for q in ('near', 'near-keep', 'far', 'far-keep')); raw = P, T; P, N, T = P[keep] / 2, N[keep], T[keep]; assert len(P) < 65536
j = g.j; im = g.im[j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
def teal(a): r, gr, b = a[..., 0], a[..., 1], a[..., 2]; return np.clip((gr - r - 0.22) / 0.16, 0, 1) * np.clip((gr - 0.36) / 0.16, 0, 1) * np.clip((gr - b + 0.14) / 0.1, 0, 1) # the slits, not the blue sheen of the plates
a = np.asarray(im).astype(float) / 255; b = np.asarray(im.resize((LIGHT, LIGHT), Image.LANCZOS)).astype(float) / 255; t = teal(b); print('shines', round(float((t > 0.5).mean()), 4))
# the far version: every triangle has points of its own, and one colour, the mean of the picture on the part of the raw model near it
from scipy.spatial import cKDTree
F = W[keep2][I2.reshape(-1, 3)]; c = np.cross(F[:, 1] - F[:, 0], F[:, 2] - F[:, 0]); c /= np.maximum(np.linalg.norm(c, axis=1, keepdims=True), 1e-9)
tri = g.I; mids = raw[0][tri].mean(1); rn = np.cross(raw[0][tri[:, 1]] - raw[0][tri[:, 0]], raw[0][tri[:, 2]] - raw[0][tri[:, 0]]); size = np.linalg.norm(rn, axis=1); rn /= np.maximum(size[:, None], 1e-12); hue = sample(im, raw[1][tri].mean(1)) / 255
_, near_by = cKDTree(mids).query(F.mean(1), k=40); w = size[near_by] * np.clip((rn[near_by] * c[:, None]).sum(-1), 0.02, 1); FC = (hue[near_by] * w[..., None]).sum(1) / w.sum(1, keepdims=True); FC = np.where(FC <= 0.04045, FC / 12.92, ((FC + 0.055) / 1.055) ** 2.4)
FP, FN, FC = F.reshape(-1, 3) / 2, np.repeat(c, 3, 0), np.repeat(FC, 3, 0)
lit = b * 0.2 + t[..., None] * (b * np.array([0.7, 1.0, 0.95]) + 0.12 * np.array([0.1, 1, 0.9]))
def jpg(x, q, size): f = io.BytesIO(); Image.fromarray((x.clip(0, 1) * 255).round().astype('uint8')).resize((size, size), Image.LANCZOS).save(f, 'JPEG', quality=q, optimize=True); return f.getvalue()
out, views, accs = bytearray(), [], []
def put(d, target=None, stride=None):
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d), **({'target': target} if target else {}), **({'byteStride': stride} if stride else {})}); out.extend(d); return len(views) - 1
def acc(x, kind, comp, norm=False, stride=None, box=False):
    accs.append({'bufferView': put(x.tobytes(), 34963 if kind == 'SCALAR' else 34962, stride), 'componentType': comp, 'count': len(x), 'type': kind, **({'normalized': True} if norm else {}), **({'min': x[:, :3].min(0).tolist(), 'max': x[:, :3].max(0).tolist()} if box else {})}); return len(accs) - 1
four = lambda x: np.concatenate([x, np.zeros((len(x), 1), x.dtype)], 1)
at = {'POSITION': acc(four((P * 32767).round().astype('<i2')), 'VEC3', 5122, True, 8, True), 'NORMAL': acc(four((N * 127).round().astype('i1')), 'VEC3', 5120, True, 4), 'TEXCOORD_0': acc((T.clip(0, 1) * 65535).round().astype('<u2'), 'VEC2', 5123, True, 4)}
at2 = {'POSITION': acc(four((FP * 32767).round().astype('<i2')), 'VEC3', 5122, True, 8, True), 'NORMAL': acc(four((FN * 127).round().astype('i1')), 'VEC3', 5120, True, 4), 'COLOR_0': acc(four((FC.clip(0, 1) * 65535).round().astype('<u2')), 'VEC3', 5123, True, 8)}
meshes = [{'primitives': [{'attributes': at, 'indices': acc(I1.astype('<u2'), 'SCALAR', 5123), 'material': 0}]}, {'primitives': [{'attributes': at2, 'material': 0}]}]; images = [{'bufferView': put(jpg(x, q, w)), 'mimeType': 'image/jpeg'} for x, q, w in ((a, 84, COLOUR), (lit, 80, LIGHT))]
J = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [0, 1]}], 'nodes': [{'mesh': 0, 'name': 'near'}, {'mesh': 1, 'name': 'far'}], 'meshes': meshes,
  'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}, 'emissiveTexture': {'index': 1}, 'emissiveFactor': [1, 1, 1]}], 'textures': [{'source': 0}, {'source': 1}], 'images': images, 'accessors': accs, 'bufferViews': views}
while len(out) % 4: out.append(0)
J['buffers'] = [{'byteLength': len(out)}]; h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(out)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(out), b'BIN\0') + out); print('points', len(P), 'bytes', os.path.getsize(OUT))
