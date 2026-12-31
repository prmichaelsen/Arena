# Makes the game's two files from body-raw.glb and wheel-raw.glb:
#   assets/buggy-body-1.glb   the body in metres, in the buggy's own measure (public/vehicles.js): forward is -z, its hubs in the middle of
#                             the wheels' places. A second mesh, `glow`, has the lamps and light strips, laid on the body's surface; the game
#                             gives them the driver's colour. A third, `far`, is the body in fewer triangles.
#   assets/buggy-wheel-1.glb  one wheel round 0,0,0, its outer side to +x, and `far` too.
#   MESHOPT=<folder with node_modules/meshoptimizer> uv run --with numpy --with pillow python pack.py [body triangles] [wheel triangles]
import io, json, os, struct, subprocess, sys, tempfile
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..'); sys.path.insert(0, HERE + '/../../rainbow-laser/originals')
from glb import Glb
WHEELS = {'front': -1.35, 'rear': 1.3, 'up': 0.56}; RADIUS = 0.56; WIDE = 0.46; POST = 1.22 # as in public/garage.js; POST: where the launcher turns
BODY, WHEEL = [int(x) for x in sys.argv[1:3]] or (15000, 5600)
def smooth(a, b, x): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def load(name):
    g = Glb(f'{HERE}/{name}-raw.glb'); j = g.j; im = g.im[j['textures'][j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]
    T = g.T - np.floor(g.T.min(0)); assert T.max() <= 1.0001; return g, T, im
def fit(P, N, T, I, want, far=False): # fewer triangles; returns the points that are left as well
    tmp = tempfile.mkdtemp(); [open(f'{tmp}/{q}', 'wb').write(np.ascontiguousarray(x).tobytes()) for q, x in (('p', P.astype('<f4')), ('n', N.astype('<f4')), ('t', T.astype('<f4')), ('i', I.astype('<u4').ravel()))]
    print(subprocess.run(['node', HERE + '/thin.mjs', tmp, str(want)] + (['far'] if far else []), capture_output=True, text=True, check=True).stdout.strip())
    J, keep = (np.fromfile(f'{tmp}/{q}', np.uint32) for q in ('near', 'keep')); return P[keep], N[keep], T[keep], J.reshape(-1, 3)
def hit(P, I, o, d): # how far along each ray o + d t the surface is, inf for none
    a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]; e, f = b - a, c - a; out = []
    for p in o:
        h = np.cross(d, f); k = (e * h).sum(1); k = np.where(np.abs(k) < 1e-12, 1e-12, k); s = p - a; u = (s * h).sum(1) / k; q = np.cross(s, e); v = (q * d).sum(1) / k; t = (f * q).sum(1) / k
        ok = (u >= 0) & (v >= 0) & (u + v <= 1) & (t > 0); out.append(t[ok].min() if ok.any() else np.inf)
    return np.array(out)
OFF = 0.007 # metres a light stands off the metal
def strip(P, I, at, way, wide, n=24): # a ribbon through the points `at`, seen along `way`, `wide` across, laid on what it meets first
    at, way = np.array(at, float), np.array(way, float); l = np.r_[0, np.cumsum(np.linalg.norm(np.diff(at, axis=0), axis=1))]; mid = np.stack([np.interp(np.linspace(0, l[-1], n), l, at[:, k]) for k in range(3)], 1)
    side = np.cross(np.gradient(mid, axis=0), way); side *= wide / 2 / np.linalg.norm(side, axis=1, keepdims=True); rows = []
    for e in (mid - side, mid + side): t = hit(P, I, e, way); assert np.isfinite(t).all(), 'a light beside the body'; rows.append(e + way * (t - OFF)[:, None])
    t = [[(k, n + k, k + 1), (k + 1, n + k, n + k + 1)] for k in range(n - 1)]; return face((np.concatenate(rows), np.array(t).reshape(-1, 3)), way)
def plate(P, I, edge, way, z): # a flat polygon [x, y], laid on the plane that fits the surface under it
    e = np.array(edge); mid = e.mean(0); spots = np.concatenate([mid + (e - mid) * k for k in (0.25, 0.5, 0.75)]); o = np.c_[spots, np.full(len(spots), z)]; t = hit(P, I, o, np.array(way, float)); q = o + np.array(way, float) * t[:, None]; q = q[np.isfinite(t)]
    A = np.c_[q[:, :2], np.ones(len(q))]; keep = np.ones(len(q), bool)
    for _ in range(4): f = np.linalg.lstsq(A[keep], q[keep, 2], rcond=None)[0]; off = np.abs(A @ f - q[:, 2]); keep = off < max(0.006, np.median(off) * 2)
    print('lamp: plane', f.round(3), 'off by', off[keep].max().round(4), 'spots', keep.sum(), 'of', len(q)); v = np.c_[e, np.c_[e, np.ones(len(e))] @ f] - np.array(way) * OFF * 2
    return face((v, np.array([(0, k, k + 1) for k in range(1, len(e) - 1)])), way)
def face(m, way): # turned so that it is seen by someone who looks along `way`
    v, i = m; n = np.cross(v[i[:, 1]] - v[i[:, 0]], v[i[:, 2]] - v[i[:, 0]]).sum(0); return (v, i) if n @ np.array(way, float) < 0 else (v, i[:, ::-1])
def both(m): v, i = m; return [(v, i), (v * [-1, 1, 1], i[:, ::-1])]
def jpg(im, size, q): f = io.BytesIO(); im.resize((size, size), Image.LANCZOS).save(f, 'JPEG', quality=q, optimize=True, subsampling=0); return f.getvalue()
def write(out, meshes, picture): # meshes: name -> (P, N, T, I), or (P, I) for one without a picture. Numbers are packed small
    data, views, accs, prims = bytearray(), [], [], []; big = max(np.abs(m[0]).max() for m in meshes.values()); pad = lambda x: np.concatenate([x, np.zeros((len(x), 1), x.dtype)], 1)
    def put(d, target=None, stride=None):
        while len(data) % 4: data.append(0)
        views.append({'buffer': 0, 'byteOffset': len(data), 'byteLength': len(d), **({'target': target} if target else {}), **({'byteStride': stride} if stride else {})}); data.extend(d); return len(views) - 1
    def acc(x, kind, comp, norm=False, stride=None, box=False):
        accs.append({'bufferView': put(x.tobytes(), 34963 if kind == 'SCALAR' else 34962, stride), 'componentType': comp, 'count': len(x), 'type': kind, **({'normalized': True} if norm else {}), **({'min': x[:, :3].min(0).tolist(), 'max': x[:, :3].max(0).tolist()} if box else {})}); return len(accs) - 1
    for name, m in meshes.items():
        at = {'POSITION': acc(pad((m[0] / big * 32767).round().astype('<i2')), 'VEC3', 5122, True, 8, True)}
        if len(m) == 4: at |= {'NORMAL': acc(pad((m[1] * 127).round().astype('i1')), 'VEC3', 5120, True, 4), 'TEXCOORD_0': acc((m[2].clip(0, 1) * 65535).round().astype('<u2'), 'VEC2', 5123, True, 4)}
        prims.append({'name': name, 'primitives': [{'attributes': at, 'indices': acc(m[-1].astype('<u2').ravel(), 'SCALAR', 5123), **({'material': 0} if len(m) == 4 else {})}]}); print(name, 'triangles', len(m[-1]), 'points', len(m[0]), 'from', m[0].min(0).round(3), 'to', m[0].max(0).round(3)); assert len(m[0]) < 65536
    J = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(prims)))}], 'nodes': [{'mesh': k, 'name': p['name'], 'scale': [float(big)] * 3} for k, p in enumerate(prims)],
      'meshes': prims, 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}], 'textures': [{'source': 0}], 'images': [{'bufferView': put(picture), 'mimeType': 'image/jpeg'}], 'accessors': accs, 'bufferViews': views}
    while len(data) % 4: data.append(0)
    J['buffers'] = [{'byteLength': len(data)}]; h = json.dumps(J, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4)
    open(out, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(data)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(data), b'BIN\0') + data); print(out, os.path.getsize(out), 'bytes')
# ---------- the body: it points along -x, its left side is +z
g, T, im = load('body'); P = g.P; hub = lambda f: (lambda q: (q.min(0) + q.max(0)) / 2)(P[(np.abs(P[:, 2]) > 0.485) & (P[:, 1] < -0.2) & (np.abs(P[:, 0] - f * 0.571) < 0.1)]); a, b = hub(-1), hub(1)
k = (WHEELS['rear'] - WHEELS['front']) / (b[0] - a[0]); print('hubs', a.round(3), b.round(3), 'metres for 1:', k.round(3)); turn = lambda v: np.stack([-v[:, 2], v[:, 1], v[:, 0]], 1)
P, N = turn(P) * k, turn(g.N); P += [0, WHEELS['up'] - k * (a[1] + b[1]) / 2, WHEELS['front'] - k * a[0]]
post = (np.abs(P[:, 0]) < 0.26) & (P[:, 1] > 1.35) & (P[:, 2] > 0.88); q = P[post & (P[:, 1] > 1.98)]; mid = (q[:, 2].min() + q[:, 2].max()) / 2; print('the plate is at', mid.round(3), 'and', q[:, 1].max().round(3), 'high')
P[:, 2] += np.where(post, smooth(1.35, 1.95, P[:, 1]) * (POST - mid), 0) # the post leans back a little, so that the launcher turns in the middle of its plate
I = g.I; L = [(-0.435, 0.842), (-0.4, 0.856), (-0.25, 0.84), (-0.355, 0.79), (-0.42, 0.79)] # a lamp, seen from the front
lights = [*both(plate(P[:, :], I[(P[I][:, :, 2].mean(1) > -2.13)], L, (0, 0, 1), -3.0)), *both(strip(P, I, [(-3, 0.805, -0.34), (-3, 0.805, 0.27)], (1, 0, 0), 0.026)),
  strip(P, I, [(-0.31, 0.95, 4), (0.31, 0.95, 4)], (0, 0, -1), 0.03), *both(strip(P, I, [(-0.52, 0.95, 4), (-0.39, 0.95, 4)], (0, 0, -1), 0.05, 6))]
at = np.cumsum([0] + [len(v) for v, _ in lights]); glow = np.concatenate([v for v, _ in lights]), np.concatenate([i + n for (_, i), n in zip(lights, at)])
write(f'{ROOT}/assets/buggy-body-1.glb', {'body': fit(P, N, T, I, BODY), 'glow': glow, 'far': fit(P, N, T, I, BODY // 5, True)}, jpg(im, 2048, 84))
# ---------- the wheel: its outer side is +z
g, T, im = load('wheel'); P = g.P - (g.P.min(0) + g.P.max(0)) / 2; k = RADIUS / np.abs(P[:, :2]).max(); w = P[np.hypot(P[:, 0], P[:, 1]) > 0.8]; P[:, 2] -= (w[:, 2].min() + w[:, 2].max()) / 2; s = np.array([k, k, WIDE / (w[:, 2].max() - w[:, 2].min())]); print('wheel: metres for 1', s.round(3))
P = P * s; N = g.N / s; N /= np.linalg.norm(N, axis=1, keepdims=True); turn = lambda v: np.stack([v[:, 2], v[:, 1], -v[:, 0]], 1); P, N = turn(P), turn(N)
write(f'{ROOT}/assets/buggy-wheel-1.glb', {'wheel': fit(P, N, T, g.I, WHEEL), 'far': fit(P, N, T, g.I, 900, True)}, jpg(im, 1024, 84))
