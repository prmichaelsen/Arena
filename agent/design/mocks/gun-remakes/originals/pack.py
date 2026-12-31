# Makes the game's file from Meshy's raw model: turned and sized exactly like the gun it replaces, its picture shrunk and
# brought to the old one's brightness and tint, its numbers packed small (positions and picture places in 16 bits, normals in 8).
#   python3 pack.py <gun> [picture size, 1536]     writes assets/gun-<gun>-2.glb and prints how far the surface moved under each light strip
import io, json, os, re, struct, sys
import numpy as np
from PIL import Image, ImageDraw
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..')
gun = sys.argv[1]; SIZE = int(sys.argv[2]) if len(sys.argv) > 2 else 1536; OUT = sys.argv[3] if len(sys.argv) > 3 else f'{ROOT}/assets/gun-{gun}-2.glb'
# How strongly the picture takes the old one's tint: 1 is wholly. The grenade launcher came back olive and was blue-green.
TINT = {'grenade': 1.0}
class Glb:
    def __init__(s, path):
        b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; s.j = json.loads(b[20:20 + n]); s.c = b[28 + n:]; m = s.j['meshes'][0]['primitives'][0]
        s.P, s.N, s.T = (s.data(m['attributes'][k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')); s.I = s.data(m['indices']).reshape(-1, 3).astype(int)
        t = s.j['textures'][s.j['materials'][m['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]; s.im = Image.open(io.BytesIO(s.blob(s.j['images'][t['source']]['bufferView']))).convert('RGB')
    def blob(s, v): v = s.j['bufferViews'][v]; o = v.get('byteOffset', 0); return s.c[o:o + v['byteLength']]
    def data(s, i):
        k = s.j['accessors'][i]; m = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[k['type']]; v = s.j['bufferViews'][k['bufferView']]; t = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2'}[k['componentType']])
        o = v.get('byteOffset', 0) + k.get('byteOffset', 0); step = v.get('byteStride') or m * t.itemsize
        return np.ndarray((k['count'], m), t, s.c, o, (step, t.itemsize))
    def colours(s): # the picture under each triangle's middle, and the triangle's area
        a = np.asarray(s.im).astype(float) / 255; uv = s.T[s.I].mean(1) % 1; h, w = a.shape[:2]; e = s.P[s.I]
        return a[(uv[:, 1] * h).astype(int) % h, (uv[:, 0] * w).astype(int) % w], np.linalg.norm(np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]), axis=1)
def depth(P, I, axis, sign, res=700): # how far out the surface reaches on one side, over a grid 1 long
    u, v = (0, 1) if axis == 2 else (0, 2); g = np.full((res, res), -np.inf)
    for t in P[I]:
        a = (t[:, [u, v]] + 0.5) * res; lo = np.maximum(np.floor(a.min(0)).astype(int), 0); hi = np.minimum(np.ceil(a.max(0)).astype(int) + 1, res)
        if (hi <= lo).any(): continue
        X, Y = np.meshgrid(np.arange(lo[0], hi[0]) + 0.5, np.arange(lo[1], hi[1]) + 0.5, indexing='ij'); d = (a[1, 1] - a[2, 1]) * (a[0, 0] - a[2, 0]) + (a[2, 0] - a[1, 0]) * (a[0, 1] - a[2, 1])
        if abs(d) < 1e-9: continue
        p = ((a[1, 1] - a[2, 1]) * (X - a[2, 0]) + (a[2, 0] - a[1, 0]) * (Y - a[2, 1])) / d; q = ((a[2, 1] - a[0, 1]) * (X - a[2, 0]) + (a[0, 0] - a[2, 0]) * (Y - a[2, 1])) / d; r = 1 - p - q
        z = np.where((p >= -0.01) & (q >= -0.01) & (r >= -0.01), sign * (p * t[0, axis] + q * t[1, axis] + r * t[2, axis]), -np.inf); g[lo[0]:hi[0], lo[1]:hi[1]] = np.maximum(g[lo[0]:hi[0], lo[1]:hi[1]], z)
    return g
old, new = Glb(f'{ROOT}/assets/gun-{gun}.glb'), Glb(f'{ROOT}/agent/design/mocks/{gun}-gun/originals/raw.glb')
lo, hi, a, b = old.P.min(0), old.P.max(0), new.P.min(0), new.P.max(0); k = (hi - lo) / (b - a); print(gun, 'scale by axis', k.round(4), 'relative', (k / k[0]).round(3))
k[2] = k[0] if abs(k[2] / k[0] - 1) > 0.12 else k[2] # a knob that sticks out must not squash the whole gun
P = (new.P - (a + b) / 2) * k + (lo + hi) / 2
sides = {}
for name, axis, sign in (('left', 2, 1), ('right', 2, -1), ('top', 1, 1)): sides[name] = depth(old.P, old.I, axis, sign), depth(P, new.I, axis, sign)
o, n = (np.isfinite(d) for d in sides['left']); print('outline shared with the old gun', round(float((o & n).sum() / (o | n).sum()), 3))
def reach(d, x, y, l, h): r = len(d); c = d[int((x - l / 2 + 0.5) * r):int((x + l / 2 + 0.5) * r) + 1, int((y - h / 2 + 0.5) * r):int((y + h / 2 + 0.5) * r) + 1]; c = c[np.isfinite(c)]; return (float(np.percentile(c, 90)), float(c.min())) if len(c) else (None, None)
line = re.search(rf"^  {gun}: .*$", open(f'{ROOT}/public/guns.js').read(), re.M).group(0)
for m in re.finditer(r'(\.\.\.both\(|, \[|strips: \[\[)([-\d., ]+)[)\]]', line):
    v = [float(q) for q in m.group(2).split(',')]
    if len(v) == 5: x, y, z, l, h = v; print('  both', v, 'outer face', round(z + 0.007, 3), *(f'{s} old %s new %s' % tuple(None if r[0] is None else round(r[0], 3) for r in (reach(d, x, y, l, h) for d in sides[s])) for s in ('left', 'right')))
    elif len(v) == 6: x, y, z, l, h, w = v; print('  top ', v, 'outer face', round(y + h / 2, 3), 'old %s new %s' % tuple(None if r[0] is None else round(r[0], 3) for r in (reach(d, x, z, l, w) for d in sides['top'])))
# the picture: the middle brightness of the metal goes to the old gun's, and its tint part of the way
def middle(g):
    c, w = g.colours(); dull = c.max(1) - c.min(1) < 0.3; c, w = c[dull], w[dull]; o = np.argsort(c.mean(1)); w = np.cumsum(w[o]); return c[o][np.searchsorted(w, w[-1] * np.array([0.5]))[0]], (c * g.colours()[1][dull][:, None]).sum(0) / g.colours()[1][dull].sum()
(_, x), (_, y) = middle(old), middle(new); grey = x.mean() / y.mean(); tint = (x / x.mean()) / (y / y.mean()); gain = grey * tint ** TINT.get(gun, 0.5); print('metal, old', x.round(3), 'new', y.round(3), 'gain', gain.round(2))
im = np.asarray(new.im.resize((SIZE, SIZE), Image.LANCZOS)).astype(float) / 255; raw = im; vivid = np.clip((im.max(-1) - im.min(-1) - 0.25) / 0.2, 0, 1)[..., None]
if gun == 'grenade': green = np.clip((im[..., 1:2] - im[..., 2:]) / (im.max(-1, keepdims=True) + 0.02) * 6, 0, 1); green = 0.4 + 0.6 * green; gain = gain * green + grey * (1 - green) # bare steel stays nearly grey
if gun == 'gravity': # Meshy put a second violet lens on the back end, where the old gun has a dark cap: its picture loses its colour there
    cap = Image.new('L', (SIZE, SIZE)); pen = ImageDraw.Draw(cap)
    for t, uv in zip(P[new.I], new.T[new.I]):
        if t[:, 0].min() > 0.44: pen.polygon([tuple(q * SIZE) for q in uv % 1.0000001], fill=255, outline=255)
    c = (np.asarray(cap) > 0)[..., None] * np.clip((im[..., 2:] - im[..., 1:2]) / (im[..., 2:] + 0.02) * 6 - 0.6, 0, 1); im = im * (1 - c) + np.minimum(im.mean(-1, keepdims=True), 0.75) ** 1.4 * 0.55 * y / y.mean() * c; vivid = vivid * (1 - c)
    brass = np.clip((im[..., :1] - im[..., 2:]) / (im[..., :1] + 0.02) * 3 - 0.5, 0, 1) * (im[..., :1] > 0.3); vivid = vivid * (1 - brass); im = im * (1 - brass * np.array([0.3, 0.4, 0.55])) # the brass and the cables glared
im = im * gain
c, w = old.colours(); l = c.max(1); o = np.argsort(l); w = np.cumsum(w[o]); knee, top = (float(l[o][np.searchsorted(w, w[-1] * q)]) for q in (0.7, 0.98)); top = max(top * 1.12, knee * 1.35) if gun == 'rifle' else max(top * 1.5, knee * 1.8)
l = im.max(-1, keepdims=True); soft = np.where(l > knee, knee + (top - knee) * (1 - np.exp(-(l - knee) / (top - knee))), l); print('bright metal bends at', round(knee, 2), 'and stays under', round(top, 2)) # the game lights these pictures strongly, and bright steel would burn out to white
im = np.clip(im * (soft / np.maximum(l, 1e-6)) * (1 - vivid) + raw * vivid, 0, 1); s = io.BytesIO(); Image.fromarray((im * 255).round().astype('uint8')).save(s, 'JPEG', quality=84, optimize=True); jpg = s.getvalue()
out, views, accs = bytearray(), [], []
def put(d, target=None, stride=None):
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d), **({'target': target} if target else {}), **({'byteStride': stride} if stride else {})}); out.extend(d); return len(views) - 1
def acc(x, kind, comp, norm=False, stride=None, box=False):
    accs.append({'bufferView': put(x.tobytes(), 34963 if kind == 'SCALAR' else 34962, stride), 'componentType': comp, 'count': len(x), 'type': kind, **({'normalized': True} if norm else {}), **({'min': x[:, :3].min(0).tolist(), 'max': x[:, :3].max(0).tolist()} if box else {})}); return len(accs) - 1
pad = lambda x: np.concatenate([x, np.zeros((len(x), 1), x.dtype)], 1)
T = new.T - np.floor(new.T.min(0)); assert T.max() <= 1.0001, 'picture places run past 1'
normal = new.N / k; normal /= np.linalg.norm(normal, axis=1, keepdims=True)
at = {'POSITION': acc(pad((P * 32767).round().astype('<i2')), 'VEC3', 5122, True, 8, True), 'NORMAL': acc(pad((normal * 127).round().astype('i1')), 'VEC3', 5120, True, 4), 'TEXCOORD_0': acc((T.clip(0, 1) * 65535).round().astype('<u2'), 'VEC2', 5123, True, 4)}
J = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
  'meshes': [{'primitives': [{'attributes': at, 'indices': acc(new.I.astype('<u2').ravel(), 'SCALAR', 5123), 'material': 0}]}], 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}],
  'textures': [{'source': 0}], 'images': [{'bufferView': put(jpg), 'mimeType': 'image/jpeg'}], 'accessors': accs, 'bufferViews': views}
while len(out) % 4: out.append(0)
J['buffers'] = [{'byteLength': len(out)}]; s = json.dumps(J, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + out)
print('triangles', len(old.I), '->', len(new.I), 'bytes', os.path.getsize(f'{ROOT}/assets/gun-{gun}.glb'), '->', os.path.getsize(OUT), 'of which the picture', len(jpg))
