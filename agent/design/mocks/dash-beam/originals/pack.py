# Makes the game's two files from Meshy's raw models: turned to point along -x, scaled and folded to the size and place of the Dash Beam
# they replace, their pictures turned black. Prints where the front edges of the wings lie, for the light strips in public/dash-gun.js.
#   python3 pack.py gun-2|fist-2 [picture size, 1280]      in: <name>-raw.glb (model.py, slim.py), out: assets/dash-<name>.glb
# gun and fist (out: assets/dash-<name>-1.glb) are the first look, with long solid wings, which the launcher with its jets and beams replaced.
import io, json, os, struct, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..'); sys.path.insert(0, HERE + '/../../rainbow-laser/originals')
from glb import Glb
name = sys.argv[1]; SIZE = int(sys.argv[2]) if len(sys.argv) > 2 else 1280; OUT = f'{ROOT}/assets/dash-{name}{"" if name[-1].isdigit() else "-1"}.glb'
def fold(z, body, k): return np.sign(z) * np.where(np.abs(z) > body, body + (np.abs(z) - body) * k, np.abs(z)) # wings drawn in towards the body, which stays as it is
def gun(p): # 0.84 long, as the old one; the grip under the hand
    k = 0.84 / 1.7073; x, y, z = p.T
    return np.stack([(x + 0.84989) * k - 0.465, y * k - 0.062, fold(z, 0.2, 0.62) * k], 1)
CLOSE, WRIST, LONG, DOWN = 0.05, 0.085, 2.0, 0.42 # the gap between device and knuckles closed; where the forearm starts (raw), how much longer it is made, and how steeply it goes down, to leave the screen at the bottom
def fist(p): # 0.44 from tip to tip, as the old arms
    k = 0.44 / 1.9031; x, y, z = -p[:, 1], -p[:, 2], p[:, 0]
    x = np.where(x > -0.5, x - CLOSE, x); far = np.maximum(0, x - WRIST); wing = np.abs(z) > 0.3 # no wing may be bent with the arm
    bend = np.where(wing, 0, far); x = x + bend * (LONG - 1); y = y - np.tan(DOWN) * bend * LONG
    return np.stack([x * k + 0.095, y * k, z * k], 1)
def gun2(p): # the same length and grip; the head as wide as it was drawn
    k = 0.84 / 1.9031; x, y, z = p.T; return np.stack([(x + 0.951) * k - 0.475, y * k - 0.06, z * k], 1)
def fist2(p): # 0.48 from socket to socket; the gauntlet a little slimmer than drawn, so that it is the size it was
    k = 0.48 / 1.892; x, y, z = -p[:, 1], p[:, 2], -p[:, 0]
    arm = np.where(np.abs(z) < 0.27, np.clip((x + 0.5) / 0.06, 0, 1), 0) * 0.14; y, z = y * (1 - arm), z * (1 - arm)
    far = np.maximum(0, x - 0.06) * (np.abs(z) < 0.3); x = x + far * (LONG - 1); y = y - np.tan(DOWN) * far * LONG
    return np.stack([x * k + 0.08, y * k, z * k], 1)
place = {'gun': gun, 'fist': fist, 'gun-2': gun2, 'fist-2': fist2}[name]; g = Glb(f'{HERE}/{name}-raw.glb'); P = place(g.P)
e = 1e-4; J = np.stack([(place(g.P + e * np.eye(3)[i]) - place(g.P - e * np.eye(3)[i])) / (2 * e) for i in range(3)], 2) # normals follow the bends
N = np.einsum('nji,nj->ni', np.linalg.inv(J), g.N); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
print(name, 'from', P.min(0).round(3), 'to', P.max(0).round(3), 'triangles', len(g.I))
def edge(c, axis=2, up=None): # the foremost point of the surface where |z| = c
    out = []
    for s in (1, -1):
        d = P[g.I][:, :, 2] * s - c; best = None
        for a, b in ((0, 1), (1, 2), (2, 0)):
            m = d[:, a] * d[:, b] < 0; t = (d[m, a] / (d[m, a] - d[m, b]))[:, None]; q = P[g.I[m, a]] * (1 - t) + P[g.I[m, b]] * t
            if len(q): i = q[:, 0].argmin(); best = q[i] if best is None or q[i, 0] < best[0] else best
        out.append(best)
    return out
tip = P[:, 2].max(); print('front edge of the wings, z: left x y, right x y')
for c in np.linspace(0.05, tip - 0.002, 14): print(' ', round(float(c), 3), *(None if q is None else q[:2].round(4).tolist() for q in edge(c)))
im = np.asarray(g.im[0].resize((SIZE, SIZE), Image.LANCZOS)).astype(float) / 255; grey = im.mean(-1, keepdims=True); mid = float(np.median(grey))
DARK, HARD = {'gun': (0.15, 2.1), 'fist': (0.135, 1.6), 'gun-2': (0.15, 1.9), 'fist-2': (0.135, 1.6)}[name]
v = (grey / mid) ** HARD * DARK; v = np.where(v > 0.3, 0.3 + (v - 0.3) * 0.7, v) # more contrast than Meshy gave, bright enough at the edges to show the plates
im = np.clip(v * np.array([0.95, 0.98, 1.08]), 0, 0.75); b = io.BytesIO(); Image.fromarray((im * 255).round().astype('uint8')).save(b, 'JPEG', quality=88, optimize=True); jpg = b.getvalue()
out, views, accs = bytearray(), [], []
def put(d, target=None, stride=None):
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d), **({'target': target} if target else {}), **({'byteStride': stride} if stride else {})}); out.extend(d); return len(views) - 1
def acc(x, kind, comp, norm=False, stride=None, box=False):
    accs.append({'bufferView': put(x.tobytes(), 34963 if kind == 'SCALAR' else 34962, stride), 'componentType': comp, 'count': len(x), 'type': kind, **({'normalized': True} if norm else {}), **({'min': x[:, :3].min(0).tolist(), 'max': x[:, :3].max(0).tolist()} if box else {})}); return len(accs) - 1
pad = lambda x: np.concatenate([x, np.zeros((len(x), 1), x.dtype)], 1)
assert np.abs(P).max() < 1 and len(P) < 65536; T = g.T - np.floor(g.T.min(0)); assert T.max() <= 1.0001
at = {'POSITION': acc(pad((P * 32767).round().astype('<i2')), 'VEC3', 5122, True, 8, True), 'NORMAL': acc(pad((N * 127).round().astype('i1')), 'VEC3', 5120, True, 4), 'TEXCOORD_0': acc((T.clip(0, 1) * 65535).round().astype('<u2'), 'VEC2', 5123, True, 4)}
J = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
  'meshes': [{'primitives': [{'attributes': at, 'indices': acc(g.I.astype('<u2').ravel(), 'SCALAR', 5123), 'material': 0}]}], 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}],
  'textures': [{'source': 0}], 'images': [{'bufferView': put(jpg), 'mimeType': 'image/jpeg'}], 'accessors': accs, 'bufferViews': views}
while len(out) % 4: out.append(0)
J['buffers'] = [{'byteLength': len(out)}]; s = json.dumps(J, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + out); print(OUT, os.path.getsize(OUT), 'bytes, picture', len(jpg))
