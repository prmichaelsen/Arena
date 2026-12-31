# Makes assets/crane.glb from the parts model.py built: each part is scaled to a cube 1 wide with its middle at 0,0,0 (crane-plan.js says how large it
# is in the game), turned smaller for two distances by fit.mjs, and its picture shrunk (the far one has plain colours instead). Numbers are packed small.
#   MESHOPT=<folder with node_modules/meshoptimizer> python3 pack.py
# The raw models are in /tmp/crane. When they are gone, ask Meshy for a task again (GET /openapi/v2/tasks/<id>; the ids are in <name>-raw.json) or build anew.
import io, json, os, struct, subprocess
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..')
PARTS = {'mast': (4200, 700, 1024), 'jib': (5000, 900, 1024), 'top': (9000, 1800, 1024), 'cab': (6500, 900, 1024), 'weight': (6000, 1000, 1024), 'hook': (4000, 500, 512), 'load': (2600, 1200, 1024)} # triangles near, triangles far, picture
out, views, accs, images, meshes = bytearray(), [], [], [], []
def put(d, target=None, stride=None):
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d), **({'target': target} if target else {}), **({'byteStride': stride} if stride else {})}); out.extend(d); return len(views) - 1
def acc(x, kind, comp, norm=False, stride=None, box=False):
    accs.append({'bufferView': put(x.tobytes(), 34963 if kind == 'SCALAR' else 34962, stride), 'componentType': comp, 'count': len(x), 'type': kind, **({'normalized': True} if norm else {}), **({'min': x[:, :3].min(0).tolist(), 'max': x[:, :3].max(0).tolist()} if box else {})}); return len(accs) - 1
pad = lambda x: np.concatenate([x, np.zeros((len(x), 1), x.dtype)], 1)
def raw(name):
    b = open(f'/tmp/crane/{name}-raw.glb', 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); c = b[28 + n:]; prim, = j['meshes'][0]['primitives']
    def data(i):
        k = j['accessors'][i]; m = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[k['type']]; v = j['bufferViews'][k['bufferView']]; t = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2'}[k['componentType']])
        return np.ndarray((k['count'], m), t, c, v.get('byteOffset', 0) + k.get('byteOffset', 0), (v.get('byteStride') or m * t.itemsize, t.itemsize))
    P, N, T = (data(prim['attributes'][k]).astype(np.float32) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')); I = data(prim['indices']).ravel().astype(np.uint32)
    t = j['textures'][j['materials'][prim['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]; v = j['bufferViews'][j['images'][t['source']]['bufferView']]
    return P, N, T - np.floor(T.min(0)), I, Image.open(io.BytesIO(c[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB')
def nearest(spots, at): # which of `spots` is nearest to each of `at`
    return np.concatenate([((x[:, None] - spots[None]) ** 2).sum(-1).argmin(1) for x in np.array_split(at.astype(np.float32), max(1, len(at) // 40))])
def picture(name, im):
    a = np.asarray(im).astype(float) / 255
    if name != 'load': # the paint a little brighter and purer, to stand out from the orange wall
        paint = np.clip((a[..., 0] - a[..., 2] - 0.18) / 0.2, 0, 1)[..., None]; a = a * (1 + paint * np.array([0.45, 0.24, -0.25]))
    if name == 'cab': # its glass is lit from inside
        glass = np.clip((a[..., 2] - a[..., 0] - 0.04) / 0.04, 0, 1)[..., None]; a = a * (1 - glass) + glass * (a * 1.6 + np.array([0.12, 0.3, 0.36]))
    return a.clip(0, 1)
for name, (near, far, size) in PARTS.items():
    P, N, T, I, pic = raw(name); lo, hi = P.min(0), P.max(0); wide = (hi - lo); P = ((P - (lo + hi) / 2) / wide).astype(np.float32); N = N * wide; N = (N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)).astype(np.float32)
    shape = (P * wide / wide.max()).astype(np.float32) # the simplifier measures in the part's true proportions
    tmp = f'/tmp/crane/fit-{name}'; os.makedirs(tmp, exist_ok=True)
    def fewer(P, A, I, weights, want, off):
        for q, x in (('p', P.astype(np.float32)), ('a', A.astype(np.float32)), ('i', I.astype(np.uint32))): open(f'{tmp}/{q}', 'wb').write(np.ascontiguousarray(x).tobytes())
        said = subprocess.run(['node', HERE + '/fit.mjs', tmp, str(A.shape[1]), ','.join(map(str, weights)), str(want), str(off)], capture_output=True, text=True, check=True).stdout.strip(); print(name, wide.round(3), said)
        return np.fromfile(f'{tmp}/out', np.uint32), np.fromfile(f'{tmp}/keep', np.uint32)
    a = picture(name, pic.resize((size, size), Image.LANCZOS))
    # near: with the part's picture
    idx, keep = fewer(shape, np.hstack([N, T]), I, [0.15] * 3 + [0.6] * 2, near, 0.05); p, n, t = P[keep], N[keep], T[keep]; assert len(p) < 65536
    at = {'POSITION': acc(pad((p * 32767).round().astype('<i2')), 'VEC3', 5122, True, 8, True), 'NORMAL': acc(pad((n * 127).round().astype('i1')), 'VEC3', 5120, True, 4), 'TEXCOORD_0': acc((t.clip(0, 1) * 65535).round().astype('<u2'), 'VEC2', 5123, True, 4)}
    meshes.append((f'{name}-near', {'primitives': [{'attributes': at, 'indices': acc(idx.astype('<u2'), 'SCALAR', 5123), 'material': len(images)}]}))
    # far: no picture, a plain colour at each corner, so that the picture's seams do not hold the triangles back
    _, one, same = np.unique((shape * 4000).round().astype(int), axis=0, return_index=True, return_inverse=True); same = same.ravel(); tri = same[I.reshape(-1, 3)]; colour = np.zeros((len(one), 4))
    spots, shades = [], []
    for k in np.random.default_rng(1).dirichlet((1, 1, 1), 12):
        uv = np.einsum('k,tkc->tc', k, T[I.reshape(-1, 3)]) % 1; c = a[(uv[:, 1] * (size - 1)).astype(int), (uv[:, 0] * (size - 1)).astype(int)]
        spots.append(np.einsum('k,tkc->tc', k, shape[I.reshape(-1, 3)])); shades.append(c)
        for q in range(3): np.add.at(colour, tri[:, q], np.hstack([c, np.ones((len(c), 1))]))
    pick = np.random.default_rng(3).permutation(len(I) // 3 * 12)[:24000]; spots, shades = np.vstack(spots)[pick].astype(np.float32), np.vstack(shades)[pick]
    def near_colours(q):
        return np.mean([shades[nearest(spots, np.einsum('k,tkc->tc', k, q))] for k in np.random.default_rng(2).dirichlet((1, 1, 1), 12)], 0)
    colour = colour[:, :3] / np.maximum(colour[:, 3:], 1); tri = tri[(tri[:, 0] != tri[:, 1]) & (tri[:, 1] != tri[:, 2]) & (tri[:, 0] != tri[:, 2])]
    idx, keep = fewer(shape[one], colour, tri.ravel(), [0.12] * 3, far, 0.1); idx = idx.reshape(-1, 3); q = shape[one][keep][idx]; flat = np.cross(q[:, 1] - q[:, 0], q[:, 2] - q[:, 0]) * wide; ok = np.linalg.norm(flat, axis=1) > 1e-9
    idx, flat = idx[ok], (flat[ok] / np.linalg.norm(flat[ok], axis=1, keepdims=True)).repeat(3, 0); p = P[one][keep][idx.ravel()]
    c = near_colours(shape[one][keep][idx]).repeat(3, 0) # each far triangle has the mean colour of the surface it stands for, as its corners lie on dark edges
    at = {'POSITION': acc(pad((p * 32767).round().astype('<i2')), 'VEC3', 5122, True, 8, True), 'NORMAL': acc(pad((flat * 127).round().astype('i1')), 'VEC3', 5120, True, 4), 'COLOR_0': acc(pad((np.where(c < 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4) * 255).round().clip(0, 255).astype('u1')), 'VEC3', 5121, True, 4)}
    meshes.append((f'{name}-far', {'primitives': [{'attributes': at, 'material': -1}]}))
    s = io.BytesIO(); Image.fromarray((a * 255).round().astype('uint8')).save(s, 'JPEG', quality=82, optimize=True); images.append(s.getvalue())
pics = [{'bufferView': put(p), 'mimeType': 'image/jpeg'} for p in images]
for _, m in meshes:
    if m['primitives'][0]['material'] < 0: m['primitives'][0]['material'] = len(pics) # one without a picture, for all the far ones
while len(out) % 4: out.append(0)
J = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(meshes)))}], 'nodes': [{'mesh': i, 'name': n} for i, (n, _) in enumerate(meshes)], 'meshes': [m for _, m in meshes],
  'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': i}, 'metallicFactor': 0}} for i in range(len(pics))] + [{'pbrMetallicRoughness': {'metallicFactor': 0}}], 'textures': [{'source': i} for i in range(len(pics))], 'images': pics, 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}]}
s = json.dumps(J, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); to = ROOT + '/assets/crane.glb'
open(to, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + out); print('crane.glb', os.path.getsize(to), 'of which pictures', sum(map(len, images)))
