# Makes the game's file from a raw crate: scaled on each axis to a cube 1 wide with its middle at 0,0,0, turned smaller by fit.mjs, its picture
# shrunk, and a second picture of what shines (the seams and the heart of the flame). Numbers are packed small.
#   MESHOPT=<folder with node_modules/meshoptimizer> python3 pack.py <raw name, without -raw.glb> <game name> [triangles, 5000]
# It writes assets/crate-<game name>.glb: `near`, the model, and `far`, a plain cube with the model's own sides on it.
import io, json, os, struct, subprocess, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..'); args = sys.argv[1:]
raw, name = args[:2]; NEAR = int(args[2]) if len(args) > 2 else 5000; SIZE = 1024
b = open(f'{HERE}/{raw}-raw.glb', 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); c = b[28 + n:]; prim, = j['meshes'][0]['primitives']
def data(i):
    k = j['accessors'][i]; m = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[k['type']]; v = j['bufferViews'][k['bufferView']]; t = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2'}[k['componentType']])
    return np.ndarray((k['count'], m), t, c, v.get('byteOffset', 0) + k.get('byteOffset', 0), (v.get('byteStride') or m * t.itemsize, t.itemsize))
P, N, T = (data(prim['attributes'][k]).astype(np.float32) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')); I = data(prim['indices']).ravel().astype(np.uint32)
lo, hi = P.min(0), P.max(0); k = 1 / (hi - lo); P = ((P - (lo + hi) / 2) * k).astype(np.float32); N = N / k; N = (N / np.linalg.norm(N, axis=1, keepdims=True)).astype(np.float32); T = T - np.floor(T.min(0))
print(raw, 'raw size', (hi - lo).round(3), 'triangles', len(I) // 3)
tmp = f'/tmp/crate-fit-{os.getpid()}'; os.makedirs(tmp); [open(f'{tmp}/{q}', 'wb').write(np.ascontiguousarray(x).tobytes()) for q, x in (('p', P), ('n', N), ('t', T.astype(np.float32)), ('i', I))]
print(subprocess.run(['node', HERE + '/fit.mjs', tmp, str(NEAR)], capture_output=True, text=True, check=True).stdout.strip())
near, keep = (np.fromfile(f'{tmp}/{q}', np.uint32) for q in ('near', 'keep')); P, N, T = P[keep], N[keep], T[keep]; assert len(P) < 65536
mat = j['materials'][prim['material']]; pic = lambda t: Image.open(io.BytesIO(c[(v := j['bufferViews'][j['images'][j['textures'][t['index']]['source']]['bufferView']]).get('byteOffset', 0):][:v['byteLength']])).convert('RGB').resize((SIZE, SIZE), Image.LANCZOS)
a = np.asarray(pic(mat['pbrMetallicRoughness']['baseColorTexture'])).astype(float) / 255; r, g, bl = a[..., 0], a[..., 1], a[..., 2]
hot = np.clip((np.minimum(r, g) - 0.62) / 0.16, 0, 1) * np.clip((r - bl - 0.12) / 0.12, 0, 1) # pale yellow and amber: the seams, the flame's heart
orange = np.clip((r - bl - 0.3) / 0.2, 0, 1) * (1 - hot)
typical = np.median(a[orange > 0.9], axis=0); gain = np.array([1.0, 0.353, 0.078]) / typical; print('orange', typical.round(2), 'gain', gain.round(2)) # brought to the old crate's orange, #ff5a14
a = np.clip(a * (1 + (gain - 1) * orange[..., None]), 0, 1)
lit = a * (0.08 + 0.37 * orange)[..., None] + hot[..., None] * np.array([0.72, 0.5, 0.2]) # the orange shines as strongly as the old crate did, so that it reads in the shade
print('share that shines', round(float(hot.mean()), 3), 'orange', round(float(orange.mean()), 3))
def jpg(x, q): s = io.BytesIO(); Image.fromarray((x.clip(0, 1) * 255).round().astype('uint8')).save(s, 'JPEG', quality=q, optimize=True); return s.getvalue()
out, views, accs = bytearray(), [], []
def put(d, target=None, stride=None):
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d), **({'target': target} if target else {}), **({'byteStride': stride} if stride else {})}); out.extend(d); return len(views) - 1
def acc(x, kind, comp, norm=False, stride=None, box=False):
    accs.append({'bufferView': put(x.tobytes(), 34963 if kind == 'SCALAR' else 34962, stride), 'componentType': comp, 'count': len(x), 'type': kind, **({'normalized': True} if norm else {}), **({'min': x[:, :3].min(0).tolist(), 'max': x[:, :3].max(0).tolist()} if box else {})}); return len(accs) - 1
pad = lambda x: np.concatenate([x, np.zeros((len(x), 1), x.dtype)], 1)
def mesh(P, N, T, I, material):
    at = {'POSITION': acc(pad((P * 32767).round().astype('<i2')), 'VEC3', 5122, True, 8, True), 'NORMAL': acc(pad((N * 127).round().astype('i1')), 'VEC3', 5120, True, 4), 'TEXCOORD_0': acc((T.clip(0, 1) * 65535).round().astype('<u2'), 'VEC2', 5123, True, 4)}
    return {'primitives': [{'attributes': at, 'indices': acc(I.astype('<u2').ravel(), 'SCALAR', 5123), 'material': material}]}
def views_of(pics, res=768): # the model's front and top, straight on, side by side in one picture 512 by 256 for each of `pics`
    halves = []
    for u, v, w, flip in ((0, 1, 2, 1), (0, 2, 1, -1)): # across, up, towards you
        x, y, z = ((P[:, u] + 0.5) * res), ((0.5 - P[:, v] * flip) * res), P[:, w]; deep = np.full((res, res), -9.0); at = np.zeros((res, res, 2))
        for t in near.reshape(-1, 3):
            X, Y, Z = x[t], y[t], z[t]; d = (Y[1] - Y[2]) * (X[0] - X[2]) + (X[2] - X[1]) * (Y[0] - Y[2])
            if abs(d) < 1e-6: continue
            x0, x1, y0, y1 = max(int(X.min()), 0), min(int(X.max()) + 2, res), max(int(Y.min()), 0), min(int(Y.max()) + 2, res)
            gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5); p = ((Y[1] - Y[2]) * (gx - X[2]) + (X[2] - X[1]) * (gy - Y[2])) / d; q = ((Y[2] - Y[0]) * (gx - X[2]) + (X[0] - X[2]) * (gy - Y[2])) / d; r = 1 - p - q
            h = p * Z[0] + q * Z[1] + r * Z[2]; on = (p >= -1e-3) & (q >= -1e-3) & (r >= -1e-3) & (h > deep[y0:y1, x0:x1])
            deep[y0:y1, x0:x1][on] = h[on]; at[y0:y1, x0:x1][on] = (p[..., None] * T[t[0]] + q[..., None] * T[t[1]] + r[..., None] * T[t[2]])[on]
        halves.append((deep > -9, at))
    out = []
    for k, pic in enumerate(pics):
        row = [np.where(on[..., None], pic[(uv[..., 1] * SIZE).astype(int).clip(0, SIZE - 1), (uv[..., 0] * SIZE).astype(int).clip(0, SIZE - 1)], (0.11, 0.08, 0.07) if k == 0 else 0) for on, uv in halves]
        out.append(np.asarray(Image.fromarray((np.hstack(row).clip(0, 1) * 255).astype('uint8')).resize((512, 256), Image.LANCZOS)).astype(float) / 255)
    return out
def cube(): # its four sides show the left half of the picture of views_of(), its top and underside the right half
    p, n, t, i = [], [], [], []
    for face, (u, v) in {(0, 0, 1): ((1, 0, 0), (0, 1, 0)), (1, 0, 0): ((0, 0, -1), (0, 1, 0)), (0, 0, -1): ((-1, 0, 0), (0, 1, 0)), (-1, 0, 0): ((0, 0, 1), (0, 1, 0)), (0, 1, 0): ((1, 0, 0), (0, 0, -1)), (0, -1, 0): ((1, 0, 0), (0, 0, 1))}.items():
        i += [[len(p) + q for q in x] for x in ((0, 1, 2), (0, 2, 3))]
        for a, b in ((0, 0), (1, 0), (1, 1), (0, 1)): p.append((np.array(face) + np.array(u) * (2 * a - 1) + np.array(v) * (2 * b - 1)) * 0.49); n.append(face); t.append(((a * 0.98 + 0.01) / 2 + (0.5 if face[1] else 0), 0.99 - b * 0.98))
    return tuple(np.array(x, np.float32) for x in (p, n, t)) + (np.array(i),)
def skin(k): return {'pbrMetallicRoughness': {'baseColorTexture': {'index': k}, 'metallicFactor': 0}, 'emissiveTexture': {'index': k + 1}, 'emissiveFactor': [1, 1, 1]}
def write(to, meshes, pics):
    global out, views, accs; out, views, accs = bytearray(), [], []; made = [mesh(*m, i) for i, (_, m) in enumerate(meshes)]; images = [{'bufferView': put(p), 'mimeType': 'image/jpeg'} for p in pics]
    J = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(made)))}], 'nodes': [{'mesh': i, 'name': n} for i, (n, _) in enumerate(meshes)], 'meshes': made,
      'materials': [skin(2 * i) for i in range(len(made))], 'textures': [{'source': i} for i in range(len(pics))], 'images': images, 'accessors': accs, 'bufferViews': views}
    while len(out) % 4: out.append(0)
    J['buffers'] = [{'byteLength': len(out)}]; s = json.dumps(J, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
    open(to, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + out)
to, model, pics = f'{ROOT}/assets/crate-{name}.glb', ('near', (P, N, T, near)), [jpg(a, 86), jpg(lit, 80)]
far = [jpg(x, 88) for x in views_of((a, lit))]
write(to, [model, ('far', cube())], pics + far); print(to.split('/')[-1], 'triangles', len(near) // 3, 'and 12, points', len(P), 'bytes', os.path.getsize(to))
