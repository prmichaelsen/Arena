# Makes the game's files from the raw models: turned the way block.py has them, stretched to 1 by 1 by 1 (x and z around 0, y from 0),
# in two meshes, `near` and `far`, each with a picture of the colours and one of the light. The light runs wherever the white shell
# meets the dark graphite. It is found in space, not in the picture, so it goes on across the seams of the picture.
#   MESHOPT=<folder with node_modules/meshoptimizer> python3 pack.py [piece ...]      needs numpy, scipy and Pillow
# It writes assets/v2-<piece>-b.glb (a changed model needs a new name: browsers keep the old file for a day) and the boxes that stop people and shots, <piece>-solid.json, which solid.py joins into vantage2-solid.js.
import io, json, os, struct, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree
from block import PIECES
from bake import bake, surface
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..'); BAKE = 1024
# Triangles near and far, width of the picture. What is seen from below only (spans, piers, canopies) had 6,000 to 8,000 and pictures of 2048 until the
# originator found on 2026-12-31 that the level lagged and that the undersides had more of the triangles than the tops. The 212 blocks of cover had as many again.
FINE = {'low': (420, 90, 1024), 'tall': (420, 90, 1024), 'fin': (900, 110, 1024), 'nest': (2200, 320, 1024), 'pier': (1400, 320, 1024), 'span': (1900, 300, 1024), 'tower': (3400, 500, 1024), 'centre': (3600, 1200, 1024)}
PLAIN = ('low', 'tall', 'pier', 'centre') # near, too, from the joined points with a picture of its own
def load(piece):
    b = open(f'{HERE}/{piece}-raw.glb', 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); c = b[28 + n:]; prim, = j['meshes'][0]['primitives']
    def data(i):
        k = j['accessors'][i]; m = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[k['type']]; v = j['bufferViews'][k['bufferView']]; t = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2'}[k['componentType']])
        return np.ndarray((k['count'], m), t, c, v.get('byteOffset', 0) + k.get('byteOffset', 0), (v.get('byteStride') or m * t.itemsize, t.itemsize))
    P, N, T = (data(prim['attributes'][k]).astype(np.float32) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')); I = data(prim['indices']).ravel().astype(np.uint32)
    t = j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']; v = j['bufferViews'][j['images'][j['textures'][t]['source']]['bufferView']]
    return P, N, T, I, Image.open(io.BytesIO(c[v.get('byteOffset', 0):][:v['byteLength']])).convert('RGB')
def stood(piece, P, N): # turned by a quarter as often as it takes to fit block.py's shape best, and stretched to its size
    f, size = PIECES[piece]; size = np.array(size, float); best = None
    if piece == 'fin': size = np.array([16.0, 26, 3.6])
    for q in range(4):
        p, n = P.copy(), N.copy()
        for _ in range(q): p, n = (np.stack([v[:, 2], v[:, 1], -v[:, 0]], 1) for v in (p, n))
        lo, hi = p.min(0), p.max(0); s = size / (hi - lo); p = (p - (lo + hi) / 2) * s; p[:, 1] += size[1] / 2; shift = np.array([-1.0, 0, 0]) if piece == 'fin' else 0
        off = np.abs(f(p[::5].astype(float) + shift)).mean() + (3 if s.max() / s.min() > 1.6 else 0)
        if best is None or off < best[0]: n = n / s; best = (off, q, p, n / np.linalg.norm(n, axis=1, keepdims=True), s)
    print(piece, 'turned', best[1], 'off by', round(best[0], 3), 'm, stretched', (best[4] / best[4].mean()).round(3)); return best[2].astype(np.float32), best[3].astype(np.float32), size
def places(P, T, I): # for every point of the picture that is used, where on the model it is
    at = np.full((BAKE, BAKE, 3), np.nan, np.float32); X, Y = T[:, 0] * BAKE, T[:, 1] * BAKE
    for t in I.reshape(-1, 3):
        x, y = X[t], Y[t]; d = (y[1] - y[2]) * (x[0] - x[2]) + (x[2] - x[1]) * (y[0] - y[2])
        if abs(d) < 1e-9: continue
        x0, x1, y0, y1 = max(int(x.min()) - 1, 0), min(int(x.max()) + 2, BAKE), max(int(y.min()) - 1, 0), min(int(y.max()) + 2, BAKE); gx, gy = np.meshgrid(np.arange(x0, x1) + 0.5, np.arange(y0, y1) + 0.5)
        a = ((y[1] - y[2]) * (gx - x[2]) + (x[2] - x[1]) * (gy - y[2])) / d; b = ((y[2] - y[0]) * (gx - x[2]) + (x[0] - x[2]) * (gy - y[2])) / d; c = 1 - a - b
        on = (a >= -0.02) & (b >= -0.02) & (c >= -0.02); at[y0:y1, x0:x1][on] = (a[..., None] * P[t[0]] + b[..., None] * P[t[1]] + c[..., None] * P[t[2]])[on]
    return at
def light(at, pic, wide): # 0 to 1: the white side of every border between a good stretch of white and a good stretch of dark
    l = nd.median_filter(np.asarray(pic.resize((BAKE, BAKE), Image.LANCZOS)).astype(float).min(-1) / 255, 5); used = ~np.isnan(at[..., 0]); white, dark = used & (l > 0.55), used & (l < 0.4)
    W, D = at[white], at[dark]
    if not len(D): return np.zeros((BAKE, BAKE))
    tw, td = cKDTree(W[::3]), cKDTree(D[::3]); far = td.query(W, workers=4)[0]; near = far < wide * 2
    r = wide * 4; full = np.zeros(len(W), bool); q = W[near] # both sides must be a stretch, not a speck
    nd_, nw_ = (t.query(q, k=[40], distance_upper_bound=r, workers=4)[0][:, 0] < np.inf for t in (td, tw)); full[near] = nd_ & nw_
    g = np.zeros((BAKE, BAKE)); g[white] = np.where(full, np.clip((wide - far) / (wide * 0.35), 0, 1), 0); return g
def solids(piece, P, N, I, size): # boxes for the legs: a square as large as each separate cut, layer by layer up to where they join
    H = size[1]; layers = {'fin': [], 'span': [], 'low': [], 'tall': [], 'pier': [0, .06, .35, .55, .72, .88]}.get(piece, [0, .06, .4, .65, .84]); tri = P[I.reshape(-1, 3)]; r = np.random.default_rng(1); out = []
    a, b = r.random((2, 60)); over = a + b > 1; a[over], b[over] = 1 - a[over], 1 - b[over]; area = np.linalg.norm(np.cross(tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]), axis=1)
    dots = (tri[:, None, 0] + a[None, :, None] * (tri[:, 1] - tri[:, 0])[:, None] + b[None, :, None] * (tri[:, 2] - tri[:, 0])[:, None]).reshape(-1, 3); cell = 0.1
    for y0, y1 in zip(layers, layers[1:]):
        m = dots[np.abs(dots[:, 1] - (y0 + y1) / 2 * H) < max(0.1, (y1 - y0) * H * 0.18)]; g = np.zeros((int(size[2] / cell) + 3, int(size[0] / cell) + 3), bool)
        g[((m[:, 2] + size[2] / 2) / cell + 1).astype(int), ((m[:, 0] + size[0] / 2) / cell + 1).astype(int)] = True; g = nd.binary_fill_holes(nd.binary_closing(np.pad(g, 6), iterations=4)); ids, n = nd.label(g)
        for i in range(1, n + 1):
            zs, xs = np.where(ids == i); A = len(xs) * cell * cell
            if A < 0.3: continue
            w, d = np.ptp(xs) * cell + cell, np.ptp(zs) * cell + cell; cx, cz = (xs.min() + xs.max() - 13) / 2 * cell - size[0] / 2, (zs.min() + zs.max() - 13) / 2 * cell - size[2] / 2
            if A / (w * d) < 0.55 or w * d > 0.3 * size[0] * size[2] and piece != 'tower': continue # a wall with legs, or the vault: see solid.py
            k = np.sqrt(A / (w * d)); out.append([round(float(v), 3) for v in ((cx - w * k / 2) / size[0], y0, (cz - d * k / 2) / size[2], (cx + w * k / 2) / size[0], y1, (cz + d * k / 2) / size[2])])
    return out
def pack(piece):
    P, N, T, I, pic = load(piece); P, N, size = stood(piece, P, N); T = T - np.floor(T.min(0)); near, far, wide = FINE.get(piece, (2800, 420, 1024))
    at = places(P, T, I); g = light(at, pic, 0.045 if piece in ('low', 'tall') else 0.14); used = ~np.isnan(at[..., 0]); print(piece, 'share lit', round(float(g[used].mean()), 4))
    json.dump(solids(piece, P, N, I, size), open(f'{HERE}/{piece}-solid.json', 'w'))
    _, first, joined = np.unique((P * 1000).round().astype(int), axis=0, return_index=True, return_inverse=True); W, J = P[first], joined.ravel()[I.reshape(-1, 3)]; J = J[(J[:, 0] != J[:, 1]) & (J[:, 1] != J[:, 2]) & (J[:, 0] != J[:, 2])]
    tmp = f'/tmp/v2-fit-{os.getpid()}'; os.makedirs(tmp, exist_ok=True); [open(f'{tmp}/{q}', 'wb').write(np.ascontiguousarray(x).tobytes()) for q, x in (('p', P), ('n', N), ('t', T.astype(np.float32)), ('i', I), ('w', W.astype('<f4')), ('j', J.astype('<u4').ravel()))]
    print(subprocess.run(['node', HERE + '/fit.mjs', tmp, str(near), str(far), *(['plain'] if piece in PLAIN else [])], capture_output=True, text=True, check=True).stdout.strip())
    a = np.asarray(pic).astype(float) / 255; shell = np.median(a[a.min(-1) > 0.6], 0); a = np.clip(a * np.where(a.min(-1, keepdims=True) > 0.5, np.array([0.86, 0.88, 0.91]) / shell, 1), 0, 1) # the same white on every piece
    I1, I2 = (np.fromfile(f'{tmp}/{q}', np.uint32) for q in ('near', 'far')); raw = surface(P, N, T, I, a, g); looks = []
    def own(L, width): p, n, t, c, l = bake(W, L, raw, width); looks.append((p, n, t, None, c, l))
    if piece in PLAIN: own(I1, wide)
    else: keep, short = np.unique(I1, return_inverse=True); looks.append((P[keep], N[keep], T[keep], short.ravel(), a, g))
    own(I2, 256 if piece in ('low', 'tall') else 512)
    out, views, accs = bytearray(), [], []
    def put(d, target=None, stride=None):
        while len(out) % 4: out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d), **({'target': target} if target else {}), **({'byteStride': stride} if stride else {})}); out.extend(d); return len(views) - 1
    def acc(x, kind, comp, norm=False, stride=None, box=False):
        accs.append({'bufferView': put(x.tobytes(), 34963 if kind == 'SCALAR' else 34962, stride), 'componentType': comp, 'count': len(x), 'type': kind, **({'normalized': True} if norm else {}), **({'min': x[:, :3].min(0).tolist(), 'max': x[:, :3].max(0).tolist()} if box else {})}); return len(accs) - 1
    four = lambda x: np.concatenate([x, np.zeros((len(x), 1), x.dtype)], 1)
    def jpg(im, q): s = io.BytesIO(); im.save(s, 'JPEG', quality=q, optimize=True); return s.getvalue()
    meshes, mats, images = [], [], []
    for k, (p, n, t, i, c, l) in enumerate(looks):
        p, n = p / size, n * size; n /= np.linalg.norm(n, axis=1, keepdims=True); assert len(p) < 65536
        at = {'POSITION': acc(four((p * 32767).round().astype('<i2')), 'VEC3', 5122, True, 8, True), 'NORMAL': acc(four((n * 127).round().astype('i1')), 'VEC3', 5120, True, 4), 'TEXCOORD_0': acc((t.clip(0, 1) * 65535).round().astype('<u2'), 'VEC2', 5123, True, 4)}
        meshes.append({'primitives': [{'attributes': at, **({'indices': acc(i.astype('<u2'), 'SCALAR', 5123)} if i is not None else {}), 'material': k}]}); w = c.shape[0] if i is None else wide
        for x, q in ((Image.fromarray((c * 255).astype('uint8')).resize((w, w), Image.LANCZOS), 82), (Image.fromarray((l * 255).astype('uint8')), 80)): images.append({'bufferView': put(jpg(x, q)), 'mimeType': 'image/jpeg'})
        mats.append({'pbrMetallicRoughness': {'baseColorTexture': {'index': 2 * k}, 'metallicFactor': 0}, 'emissiveTexture': {'index': 2 * k + 1}, 'emissiveFactor': [1, 1, 1]})
    J = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [0, 1]}], 'nodes': [{'mesh': 0, 'name': 'near'}, {'mesh': 1, 'name': 'far'}], 'meshes': meshes,
      'materials': mats, 'textures': [{'source': i} for i in range(4)], 'images': images, 'accessors': accs, 'bufferViews': views}
    while len(out) % 4: out.append(0)
    J['buffers'] = [{'byteLength': len(out)}]; s = json.dumps(J, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); to = f'{ROOT}/assets/v2-{piece}-b.glb'
    open(to, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + out); print(to.split('/')[-1], 'triangles', [len(x[3] if x[3] is not None else x[0]) // 3 for x in looks], 'bytes', os.path.getsize(to), flush=True)
if __name__ == '__main__':
    if sys.argv[1:2] == ['solids']: # only the boxes
        for piece in PIECES: P, N, T, I, _ = load(piece); P, N, size = stood(piece, P, N); json.dump(solids(piece, P, N, I, size), open(f'{HERE}/{piece}-solid.json', 'w'))
    else: [pack(piece) for piece in sys.argv[1:] or PIECES]
