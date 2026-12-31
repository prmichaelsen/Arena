# Gives the Energy Laser (the manta) a rifle stock in place of its fish tail, and rounds the bottom of its pistol grip. Everything in front of
# the grip keeps every point and every texel. The new stock's look is stock-shell.png, which redraw.py had drawn over a side view of the gun.
#   uv run --with pillow --with numpy --with scipy python stock.py <old .glb> <new .glb>
import io, json, os, struct, sys
import numpy as np
from PIL import Image
from scipy.interpolate import PchipInterpolator as Curve, RBFInterpolator
HERE = os.path.dirname(os.path.abspath(__file__)); from glb import Glb
g = Glb(sys.argv[1]); S = 0.42 / 3072 # one step of the drawing below, in the model's units
X = lambda P: (P[:, 0] - 0.08) / S - 1150; Y = lambda P: (0.1335 - P[:, 1]) / S - 500       # the model as drawn on the picture: x to the back, y down
back = lambda x, y: np.stack([0.08 + (x + 1150) * S, 0.1335 - (y + 500) * S], -1)
# 1. the grip: its forward-swept fin point goes, and its bottom becomes round
move = [[228, 1083, 266, 1058], [234, 1050, 246, 1035], [290, 1075, 322, 1078], [345, 1040, 372, 1066], [400, 1005, 428, 1040], [460, 965, 480, 996], [510, 920, 512, 940], [500, 900, 520, 900], [522, 850, 513, 850], [515, 795, 494, 800],
  [530, 780, 498, 780], [545, 745, 530, 738], [310, 970, 310, 978], [470, 765, 466, 768]] + [[x, y, x, y] for x, y in ((140, 705), (180, 740), (205, 800), (230, 870), (240, 940), (241, 1000), (180, 655), (310, 590), (300, 800), (420, 830), (585, 700), (540, 600), (390, 690), (640, 690))]
move = np.array(move, float); bend = RBFInterpolator(move[:, :2], move[:, 2:] - move[:, :2], kernel='thin_plate_spline')
P, N, T, I = g.P.copy(), g.N.copy(), g.T.copy(), g.I
x, y = X(P), Y(P); fin = (x > 130) & (x < 600) & (y > 690); d = bend(np.stack([x[fin], y[fin]], 1)) * np.clip((y[fin] - 690) / 60, 0, 1)[:, None]
P[fin, 0] += d[:, 0] * S; P[fin, 1] -= d[:, 1] * S; print('grip points moved', fin.sum(), 'at most', round(float(np.abs(d).max() * S), 4))
# 2. the tail: every triangle that reaches past the neck goes
I = I[~((x[I] > 672) | ((x[I] > 596) & (y[I] > 632))).any(1)]; print('triangles kept', len(I), 'of', len(g.I))
# 3. the new stock: rings from the neck, inside the body, to a blunt end
top = Curve([540, 630, 730, 860, 1050, 1330, 1580, 1700], [338, 328, 331, 322, 309, 326, 345, 353]); low = Curve([540, 640, 740, 850, 1000, 1200, 1300, 1500, 1700], [672, 655, 652, 692, 778, 875, 913, 966, 985])
wide = Curve([540, 640, 690, 850, 1150, 1500, 1700], [.0085, .0122, .0140, .0122, .0122, .0136, .0138]) # half its thickness
END, R, M = 1652, 52, 20                                                                    # M points round half a ring
a = np.linspace(0, np.pi / 2, 6); cols = [(c, 0.0, 1.0) for c in np.linspace(540, END - R, 26)] + [(END - R + R * np.sin(t), R * (1 - np.cos(t)), 0.45 + 0.55 * np.cos(t)) for t in a[1:]]
s = np.linspace(0, np.pi, M + 1); rings, sheet = [], []
for c, inset, thin in cols:
    t, l = top(c) + inset, low(c) - inset; v = (1 - np.sign(np.cos(s)) * np.abs(np.cos(s)) ** 0.8) / 2; z = wide(c) * thin * np.sin(s) ** 0.62
    yy = t + (l - t) * v; xx = c - 0.075 * np.clip((c - 900) / 700, 0, 1) * (yy - 480)       # the end leans as it does in the picture
    far = np.r_[0, np.cumsum(np.hypot(np.diff(yy) * S, np.diff(z)))]; w = 0.5 * far / far[-1] + 0.5 * v  # the picture goes over the edge to the middle of the back
    rings.append(np.c_[back(xx, yy), z]); sheet.append(np.c_[xx, t + (l - t) * w])
rings, sheet = np.array(rings), np.array(sheet); K, n = len(rings), M + 1
def grid(side):
    p = rings * [1, 1, side]; du, dv = np.gradient(p, axis=0), np.gradient(p, axis=1); q = np.cross(dv, du) * side; q[:, 0], q[:, -1] = [0, 1, 0], [0, -1, 0]
    q[-1] = q[-1] * 0.3 + [np.linalg.norm(q[-1], axis=1).max(), 0, 0]; q /= np.linalg.norm(q, axis=2, keepdims=True) + 1e-12
    i = np.arange(K * n).reshape(K, n); A, B, C, D = i[:-1, :-1].ravel(), i[1:, :-1].ravel(), i[:-1, 1:].ravel(), i[1:, 1:].ravel(); f = np.r_[np.c_[A, C, B], np.c_[B, C, D]]
    return p.reshape(-1, 3), q.reshape(-1, 3), f if side > 0 else f[:, ::-1]
# the picture's place: a strip added under the old texture, which keeps its size
W, H = 512, 316; X0, X1, Y0, Y1 = 530, 1690, 290, 1006; old = g.im[0].size; full = old[1] + H + 4
pic = Image.open(f'{HERE}/stock-shell.png').convert('RGB'); f = pic.size[0] / 3072; pic = np.asarray(pic).astype(float)
def shot(xx, yy): # the picture at a place of the drawing
    j, i = np.clip((yy + 500) * f, 0, pic.shape[0] - 2), np.clip((xx + 1150) * f, 0, pic.shape[1] - 2); b, k = j.astype(int), i.astype(int); u, v = (i - k)[..., None], (j - b)[..., None]
    return (pic[b, k] * (1 - u) + pic[b, k + 1] * u) * (1 - v) + (pic[b + 1, k] * (1 - u) + pic[b + 1, k + 1] * u) * v
gx, gy = np.meshgrid(X0 + (np.arange(W) + .5) / W * (X1 - X0), Y0 + (np.arange(H) + .5) / H * (Y1 - Y0))
gun = np.abs(pic - np.median(pic[:20], axis=(0, 1))).max(-1) > 40 # where the picture shows the gun; its outline in each column, bridging the notch under the neck
cx = np.arange(700, 1700, 4.0); rows = [np.flatnonzero(gun[int(570 * f):int(1560 * f), int((c + 1150) * f)]) for c in cx]; ok = np.array([len(q) > 40 for q in rows]); last = cx[ok].max()
first = Curve(np.r_[540, 630, cx[ok]], np.r_[345, 345, [q[0] / f + 70 for q in np.array(rows, object)[ok]]]); final = Curve(np.r_[540, 640, cx[ok]], np.r_[560, 598, [q[-1] / f + 70 for q in np.array(rows, object)[ok]]])
ry = np.arange(400, 960, 4.0); edge = Curve(ry, [np.flatnonzero(gun[int((q + 500) * f), :int(2900 * f)])[-1] / f - 1150 for q in ry])(np.clip(gy, 404, 950)) - 18 # its back edge leans
px = np.minimum(np.minimum(gx, last), edge); v = np.clip((gy - top(px)) / (low(px) - top(px)), 0, 1); py = np.clip(gy + (final(px) - low(px)) * np.clip(v * 2 - 1, 0, 1), first(px) + 13, final(px) - 13); strip = shot(px, py)
# the redrawn shell came back bluer than the tail was: most of the way back to the tail's own colour, the dark seams left alone
tail = (x[g.I] > 700).all(1); a3 = np.linalg.norm(np.cross(g.P[g.I[:, 1]] - g.P[g.I[:, 0]], g.P[g.I[:, 2]] - g.P[g.I[:, 0]]), axis=1)[tail]; w = g.T[g.I].mean(1)[tail]; tex = np.asarray(g.im[0]).astype(float)
was = (tex[(w[:, 1] * old[1]).astype(int), (w[:, 0] * old[0]).astype(int)] * a3[:, None]).sum(0) / a3.sum(); now = strip.reshape(-1, 3).mean(0); gain = (was / was.mean() / (now / now.mean())) ** 0.85; print('tail', was.round(), 'shell', now.round(), 'gain', gain.round(2))
strip = np.clip(strip * (1 + (gain - 1) * np.clip(strip.max(-1, keepdims=True) / 120 - 0.4, 0, 1)), 0, 255)
# the pad on its end: dark ridges, drawn beside the picture
PX, PW = W + 24, 96; ridge = 0.62 + 0.38 * np.abs(np.sin(np.arange(H) / H * np.pi * 15))[:, None] ** 0.7 * np.ones((1, old[0] - W)); pad = ridge[..., None] * np.array([58, 48, 118.])
def sheeted(im, part, pad): b = np.zeros((full, old[0], 3)); b[:old[1]] = np.asarray(im); b[old[1] + 4:, :W] = part; b[old[1]:old[1] + 4] = b[old[1] - 1]; b[old[1] + 4:, W:] = pad; return Image.fromarray(b.round().clip(0, 255).astype('uint8'))
colour, light = sheeted(g.im[0], strip, pad), sheeted(g.im[1], strip * 0.6, pad * 0.6)
uv = np.stack([(sheet[..., 0] - X0) / (X1 - X0) * W / old[0], (old[1] + 4 + (sheet[..., 1] - Y0) / (Y1 - Y0) * H) / full], -1).reshape(-1, 2); T[:, 1] *= old[1] / full
for side in (1, -1):
    p, q, f3 = grid(side); I = np.r_[I, f3 + len(P)]; P, N, T = np.r_[P, p], np.r_[N, q], np.r_[T, uv]
    c = len(P); mid = rings[-1].mean(0) * [1, 1, 0]; rim = rings[-1] * [1, 1, side]; P = np.r_[P, rim, mid[None]]; N = np.r_[N, np.tile([1., 0, 0], (n + 1, 1))]; u = np.c_[(PX + PW * (0.5 + P[c:, 2] / 0.03)) / old[0], (old[1] + 4 + H * np.clip((Y(P[c:]) - 340) / 660, 0.01, 0.99)) / full]; T = np.r_[T, u] # the flat end
    e = np.c_[np.arange(n - 1), np.arange(1, n), np.full(n - 1, n)] + c; I = np.r_[I, e if side > 0 else e[:, ::-1]]
used = np.unique(I); to = np.zeros(len(P), int); to[used] = np.arange(len(used)); P, N, T, I = P[used], N[used], T[used], to[I]
# 4. the file, laid out as before
out, views = bytearray(), []
def put(b):
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(b)}); out.extend(b)
def jpg(im): b = io.BytesIO(); im.save(b, 'JPEG', quality=87, optimize=True); return b.getvalue()
for b in (P.astype('<f4').tobytes(), N.astype('<f4').tobytes(), T.astype('<f4').tobytes(), I.astype('<u2').ravel().tobytes(), jpg(colour), jpg(light)): put(b)
while len(out) % 4: out.append(0)
J = g.j; J['bufferViews'] = views; J['buffers'] = [{'byteLength': len(out)}]; A = J['accessors']
for k in A[:3]: k['count'] = len(P)
A[0]['min'], A[0]['max'] = P.astype('f4').min(0).tolist(), P.astype('f4').max(0).tolist(); A[1].pop('min', 0); A[1].pop('max', 0); A[3].update(count=I.size, componentType=5123)
b = json.dumps(J, separators=(',', ':')).encode(); b += b' ' * (-len(b) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(b) + len(out)) + struct.pack('<I4s', len(b), b'JSON') + b + struct.pack('<I4s', len(out), b'BIN\0') + out)
print('triangles', len(g.I), '->', len(I), 'bytes', os.path.getsize(sys.argv[1]), '->', os.path.getsize(sys.argv[2]), 'from', P.min(0).round(4), 'to', P.max(0).round(4))
