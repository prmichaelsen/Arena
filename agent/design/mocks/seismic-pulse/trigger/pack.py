# Makes assets/pulse-trigger-2.glb from Meshy's model (views-raw.glb): sized and turned like the trigger the game had, its hose rolled out
# into a tile and laid along the way the old cable went, the guard bar and the blade added (shapes.json), and a light map in which only
# the pink parts shine.   python3 pack.py [out.glb]      needs numpy and pillow
import io, json, os, struct, sys
import numpy as np
from PIL import Image, ImageFilter
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..'); sys.path.insert(0, HERE + '/../../rainbow-laser/originals')
from glb import Glb, raster, sample
OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + '/assets/pulse-trigger-2.glb'
g = Glb(HERE + '/views-raw.glb'); base = g.im[g.j['textures'][g.j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]; views = Image.open(HERE + '/views.jpg').convert('RGB')
UP, OUTWARD = 0.1087, 0.1087 * 1.22; AXIS, STUB = (0.5918, 0.0), -0.075 # Meshy made it a fifth too thin; the hose's middle (y, z) and where it leaves the coupling, in Meshy's numbers
def place(P): return np.stack([-P[:, 2] * OUTWARD, (P[:, 1] + 0.9516) * UP - 0.135, (P[:, 0] - 0.43) * OUTWARD], 1)
S = 1536 # the picture: the body's S x S on top, below it the hose tile (left) and the left view's piece with guard and blade (right)
LOW = 512
def spread(a, have, steps): # gives texels without a colour that of their neighbours, step by step outwards, so that no seam shows what lies beside it
    a, have = a * have[..., None], have.copy(); h_, w_ = have.shape
    for _ in range(steps):
        if have.all(): break
        total, n, f, h = np.zeros_like(a), np.zeros(have.shape), np.pad(a, ((1, 1), (1, 1), (0, 0))), np.pad(have, 1).astype(float)
        for dy, dx in ((0, 1), (2, 1), (1, 0), (1, 2)): w = h[dy:dy + h_, dx:dx + w_]; total += f[dy:dy + h_, dx:dx + w_] * w[..., None]; n += w
        new = ~have & (n > 0); a[new] = total[new] / n[new][:, None]; have |= new
    return a
# ---- the hose, rolled out: how far out it is and its colour, by angle and place along it
I = g.I; tri = g.P[I]; hose = (tri[:, :, 0].max(1) < STUB) ; y, z = g.P[:, 1] - AXIS[0], g.P[:, 2] - AXIS[1]; angle, far = np.arctan2(z, y) / (2 * np.pi), np.hypot(y, z)
Q, A, J = [], [], []
for t in I[(tri[:, :, 0].min(1) < STUB + 0.02) & (np.hypot(tri[:, :, 1] - AXIS[0], tri[:, :, 2] - AXIS[1]).max(1) < 0.16)]:
    a = angle[t].copy(); a[a < a.max() - 0.5] += 1
    for off in (-1, 0, 1): J.append([len(Q), len(Q) + 1, len(Q) + 2]); Q.extend(np.stack([a + off, g.P[t, 0], far[t]], 1)); A.extend(np.column_stack([g.T[t], far[t]]))
FROM, TO = -0.72, -0.10; H = 1240; out, tid, _ = raster(np.array(Q), np.array(J), LOW, H, (0, 1, FROM, TO), np.array(A)); print('hose tile without a surface', float((tid < 0).mean()).__round__(4))
out[tid < 0] = np.median(out[tid >= 0], 0); profile = np.median(out[:, :, 2], 1); p = profile - profile.mean(); lag = np.arange(60, 240); like = np.array([(p[:-l] * p[l:]).mean() for l in lag]); step = lag[like.argmax()]
ribs = 5; start = int(np.argmin([np.abs(profile[s:s + 20] - profile[s + step * ribs:s + step * ribs + 20]).sum() for s in range(H - step * ribs - 20)])); print('a rib every', step * (TO - FROM) / H, 'tile starts at', start)
skin = sample(base, out[start:start + step * ribs, :, :2]); one = np.mean([profile[start + k * step:start + (k + 1) * step] for k in range(ribs)], 0)
rolled = np.roll(skin, len(skin) // 2, 0); ease = np.clip(1 - np.abs(np.arange(len(skin)) - len(skin) / 2) / 14, 0, 1)[:, None, None] # the join, eased
tile = np.roll(rolled * (1 - ease) + np.asarray(Image.fromarray(rolled.clip(0, 255).astype('uint8')).filter(ImageFilter.GaussianBlur(5))) * ease, -(len(skin) // 2), 0)
tile = np.asarray(Image.fromarray(tile.clip(0, 255).astype('uint8')).resize((LOW, LOW), Image.LANCZOS)).astype(float)
# ---- the piece with the guard and the blade; the grey behind them is replaced by the nearest colour of the gun, so that no edge shows it
crop = (240, 340, 450, 840); k = views.size[0] / 2000; piece = np.asarray(views.crop([int(v * k) for v in crop]).resize((LOW, LOW), Image.LANCZOS)).astype(float)
behind = np.array([200, 206, 209.]); solid = (np.abs(piece - behind).max(-1) > 38); solid &= ~((piece[..., 0] > 185) & (piece[..., 1] > 140))
solid = np.asarray(Image.fromarray(solid).convert('L').filter(ImageFilter.MinFilter(7))) > 0; fill = piece * solid[..., None]; have = solid.copy()
piece = spread(fill, have, 400)
# ---- what shines: the button and the bars in their frames, which Meshy left dark red. They get a tile of their own, so that no pink lies beside metal in the picture
P = place(g.P); spot = P[I].mean(1); X, Y, Z = spot.T; dark = sample(base, g.T[I].mean(1)); plum = (dark[:, 0] > dark[:, 1] * 1.35) & (dark[:, 0] - dark[:, 1] > 8)
button = plum & (Y > 0.058) & (np.hypot(X, Z) < 0.027); bar = plum & (np.abs(Y - 0.0325) < 0.006) & (np.abs(Z) > 0.0335) & (np.abs(Z) < 0.046) & (np.abs(X) < 0.036); print('triangles that shine: button', int(button.sum()), 'bars', int(bar.sum()))
WIDE = 0.0255; v, u = np.mgrid[0:LOW, 0:LOW] / (LOW - 1) * 2 - 1; ring = np.hypot(u, v)[..., None] / 0.9
PINK, PALE = np.array([255, 28, 160.]), np.array([255, 190, 238.]); lines = np.clip(1.6 - np.abs(ring - [0.0, 0.5, 0.88]) / 0.055, 0, 1).max(-1)[..., None] # pale rings, and pulse-gun.js draws two more between them
disc = PINK * 0.42 * (1 - lines) + PALE * lines; disc[(np.abs(u) > 0.8) & (np.abs(v) > 0.8)] = PINK * 0.9; plate = np.ones((LOW, LOW, 1)) * [0.13, 0.03, 0.08]
blade_lit = np.clip((piece[..., :1] - piece[..., 1:2] - 70) / 60, 0, 1)
# ---- one picture and one light map: bright steel is bent down towards the Drum's, and the metal gives a little light of its own, as the Drum's does
def tone(a, gain=1.0):
    a = a / 255 * gain; l = a.max(-1, keepdims=True); knee, top = 0.15, 0.33; return np.where(l > knee, a / np.maximum(l, 1e-6) * (knee + (top - knee) * (1 - np.exp(-(l - knee) / (top - knee)))), a)
def sheet(body, a, b, c, s): im = Image.new('RGB', (s, s + s // 3)); [im.paste(Image.fromarray((x.clip(0, 1) * 255).round().astype('uint8')).resize(size, Image.LANCZOS), at) for x, size, at in ((body, (s, s), (0, 0)), (a, (s // 3, s // 3), (0, s)), (b, (s // 3, s // 3), (s // 3, s)), (c, (s // 3, s // 3), (s // 3 * 2, s)))]; return im
body = np.asarray(base.resize((S, S), Image.LANCZOS)).astype(float); metal = [tone(body, 1.1), tone(tile, 1.0), tone(piece, 0.62)]; metal[2] = metal[2] * (1 - blade_lit) + piece / 255 * 0.5 * blade_lit
color = sheet(*metal, plate, S); own = [np.asarray(Image.fromarray((m * 255).astype('uint8')).resize(m.shape[1::-1], Image.LANCZOS)) / 255 * 0.5 for i, m in enumerate(metal)]
own[2] = own[2] * (1 - blade_lit) + PINK / 255 * 0.9 * blade_lit; light = sheet(*own, disc / 255, 1024)
def jpg(im, **more): b = io.BytesIO(); im.save(b, 'JPEG', quality=86, optimize=True, **more); return b.getvalue()
# ---- shapes
tall = S / (S + LOW); parts = []; flip = lambda u, v, col: np.stack([(col + u * 0.996 + 0.002) / 3, tall + (v * 0.996 + 0.002) * (1 - tall)], -1)
N = g.N / [OUTWARD, UP, OUTWARD]; N = np.stack([-N[:, 2], N[:, 1], N[:, 0]], 1); T = (g.T % 1.0000001) * [1, tall]
flat = P[:, [0, 2]] / WIDE; r = np.hypot(*flat.T)[:, None]; flat = flat / np.maximum(r, 1e-6) * np.minimum(r, 0.98) * 0.9 / 2 + 0.5
for some, uv in ((~hose & ~button & ~bar, T), (button, flip(flat[:, 0], flat[:, 1], 2)), (bar, flip(np.full(len(P), 0.03), np.full(len(P), 0.03), 2))):
    used, back = np.unique(I[some], return_inverse=True); parts.append((P[used], N[used], uv[used], back.reshape(-1, 3)))
for name, m in json.load(open(HERE + '/shapes.json')).items():
    q = np.array(m['P']).reshape(-1, 3); px = np.stack([(q[:, 0] + (0.007 if name == 'blade' else 0)) / 0.00028 + 500, 500 - (q[:, 1] + 0.03) / 0.00028], 1); u, v = (px[:, 0] - crop[0]) / (crop[2] - crop[0]), (px[:, 1] - crop[1]) / (crop[3] - crop[1])
    if name == 'guard': u = np.minimum(u, (409 - crop[0]) / 210)
    parts.append((q, np.array(m['N']).reshape(-1, 3), flip(u.clip(0, 1), v.clip(0, 1), 1), np.arange(len(q)).reshape(-1, 3)))
way = np.array([[0.0, 0.0327, -0.054], [0.008, 0.027, -0.11], [0.05, -0.07, -0.18], [0.2, -0.26, -0.2], [0.45, -0.3, -0.17], [0.72, -0.14, -0.1]]) # the old cable's points
def curve(P, n=4000): # centripetal Catmull-Rom, as three.js draws it
    P = np.vstack([2 * P[0] - P[1], P, 2 * P[-1] - P[-2]]); C = []
    for a, b, c, d in zip(P, P[1:], P[2:], P[3:]):
        t0 = 0; t1 = t0 + np.linalg.norm(b - a) ** .5; t2 = t1 + np.linalg.norm(c - b) ** .5; t3 = t2 + np.linalg.norm(d - c) ** .5; t = np.linspace(t1, t2, n // 5, endpoint=False)[:, None]
        A1, A2, A3 = (t1 - t) / (t1 - t0) * a + (t - t0) / (t1 - t0) * b, (t2 - t) / (t2 - t1) * b + (t - t1) / (t2 - t1) * c, (t3 - t) / (t3 - t2) * c + (t - t2) / (t3 - t2) * d
        B1, B2 = (t2 - t) / (t2 - t0) * A1 + (t - t0) / (t2 - t0) * A2, (t3 - t) / (t3 - t1) * A2 + (t - t1) / (t3 - t1) * A3; C.append((t2 - t) / (t2 - t1) * B1 + (t - t1) / (t2 - t1) * B2)
    return np.vstack([*C, P[-2]])
C = curve(way); long = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); size = 0.0165 / one.max(); pitch = step * (TO - FROM) / H * size; count = int(long[-1] / pitch); print('cable', long[-1].round(3), 'm,', count, 'ribs, one every', round(pitch * 1000, 1), 'mm')
AROUND = 12; low, high = one.min() * size, one.max() * size; top = one > (one.min() + one.max()) / 2; edge = np.flatnonzero(top != np.roll(top, 1)) / step; print('rib edges', edge.round(2), 'radius', low.round(4), high.round(4))
up, rows = np.array([0, 1.0, 0]), []
def frame(s):
    global up
    i = min(np.searchsorted(long, s), len(C) - 2); f = C[i + 1] - C[max(i - 1, 0)]; f /= np.linalg.norm(f); up = up - f * (up @ f); up /= np.linalg.norm(up); return C[i], up.copy(), np.cross(f, up), f
ribbed = 0.45 # metres from the hand with true ribs; beyond it the ribs are only in the picture
HP, HN, HT, HI = [], [], [], []
def loop(s, r, v):
    c, a, b, f = frame(s); t = np.arange(AROUND + 1) / AROUND * 2 * np.pi; d = np.cos(t)[:, None] * a + np.sin(t)[:, None] * b; HP.extend(c + d * r); HN.extend(d); HT.extend(flip(t / 2 / np.pi, np.full(AROUND + 1, v), 0)); return len(HP) - AROUND - 1
def join(a, b): HI.extend([[a + k, a + k + 1, b + k] for k in range(AROUND)] + [[a + k + 1, b + k + 1, b + k] for k in range(AROUND)])
rises = [e for e in edge if top[int(round(e * step)) % step]][0]; falls = [e for e in edge if not top[int(round(e * step)) % step]][0]; soft = 0.07
for r in range(count):
    x0 = 1 - rises; x1 = 1 - falls; lo, hi = min(x0, x1), max(x0, x1); inside = top[int(round((1 - (lo + hi) / 2) * step)) % step]; ra, rb = (low, high) if inside else (high, low)
    marks = [(0, ra), (lo - soft, ra), (lo + soft, rb), (hi - soft, rb), (hi + soft, ra), (1, ra)] if r * pitch < ribbed else [(0, (low + high) / 2), (1, (low + high) / 2)]
    was = None
    for x, rad in marks:
        x = min(max(x, 0), 1); now = loop((r + x) * pitch, rad, ((r % ribs) + x) / ribs); was is None or join(was, now); was = now
HP, HN, HT, HI = map(np.array, (HP, HN, HT, HI)); e = HP[HI]; flat = np.cross(e[:, 1] - e[:, 0], e[:, 2] - e[:, 0]); out = (flat * HN[HI].mean(1)).sum(1); HI[out < 0] = HI[out < 0][:, ::-1]
soft_n = np.zeros_like(HP); flat = np.cross(HP[HI][:, 1] - HP[HI][:, 0], HP[HI][:, 2] - HP[HI][:, 0]); [np.add.at(soft_n, HI[:, k], flat) for k in range(3)]; soft_n[::AROUND + 1] += soft_n[AROUND::AROUND + 1]; soft_n[AROUND::AROUND + 1] = soft_n[::AROUND + 1]
parts.append((HP, soft_n / np.linalg.norm(soft_n, axis=1, keepdims=True), HT, HI))
n = np.cumsum([0] + [len(p[0]) for p in parts]); P, N, T = (np.vstack([p[i] for p in parts]) for i in range(3)); I = np.vstack([p[3] + o for p, o in zip(parts, n)]); print('points', len(P), 'triangles', [len(p[3]) for p in parts], len(I)); assert len(P) < 65536
# ---- the file, packed small as gun-remakes/originals/pack.py does
bin_, bv, accs = bytearray(), [], []
def put(d, target=None, stride=None):
    while len(bin_) % 4: bin_.append(0)
    bv.append({'buffer': 0, 'byteOffset': len(bin_), 'byteLength': len(d), **({'target': target} if target else {}), **({'byteStride': stride} if stride else {})}); bin_.extend(d); return len(bv) - 1
def acc(x, kind, comp, norm=False, stride=None, box=False): accs.append({'bufferView': put(x.tobytes(), 34963 if kind == 'SCALAR' else 34962, stride), 'componentType': comp, 'count': len(x), 'type': kind, **({'normalized': True} if norm else {}), **({'min': x[:, :3].min(0).tolist(), 'max': x[:, :3].max(0).tolist()} if box else {})}); return len(accs) - 1
pad = lambda x: np.concatenate([x, np.zeros((len(x), 1), x.dtype)], 1); N = N / np.linalg.norm(N, axis=1, keepdims=True)
at = {'POSITION': acc(pad((P * 32767).round().astype('<i2')), 'VEC3', 5122, True, 8, True), 'NORMAL': acc(pad((N * 127).round().astype('i1')), 'VEC3', 5120, True, 4), 'TEXCOORD_0': acc((T.clip(0, 1) * 65535).round().astype('<u2'), 'VEC2', 5123, True, 4)}
J = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
  'meshes': [{'primitives': [{'attributes': at, 'indices': acc(I.astype('<u2').ravel(), 'SCALAR', 5123), 'material': 0}]}], 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}, 'emissiveTexture': {'index': 1}, 'emissiveFactor': [1, 1, 1]}],
  'textures': [{'source': 0}, {'source': 1}], 'images': [{'bufferView': put(jpg(color)), 'mimeType': 'image/jpeg'}, {'bufferView': put(jpg(light, subsampling=0)), 'mimeType': 'image/jpeg'}], 'accessors': accs, 'bufferViews': bv}
while len(bin_) % 4: bin_.append(0)
J['buffers'] = [{'byteLength': len(bin_)}]; s = json.dumps(J, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(bin_)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(bin_), b'BIN\0') + bin_); print('bytes', os.path.getsize(OUT))
if os.environ.get('SEE'): color.save(os.environ['SEE'] + '/color.png'); light.save(os.environ['SEE'] + '/light.png')
