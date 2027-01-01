# Takes the old hand and forearm off the Dash Beam's first-person model (assets/dash-fist-2.glb) and puts a bar behind its head instead, which the new
# arm holds: assets/dash-fist-3.glb. The head, its lights and nozzles stay point for point.   python3 head.py
import io, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..'); sys.path.insert(0, HERE)
from guns import load
from save import save
P, N, T, I, im = load(ROOT + '/assets/dash-fist-2.glb'); Q = P[I]
old = (Q[:, :, 0] > -.046).any(1) & (np.abs(Q[:, :, 2]) < .064).all(1); I = I[~old]
_, same = np.unique(P.round(4), axis=0, return_inverse=True); same = same.ravel(); up = np.arange(same.max() + 1) # what hangs together; small bits of the thumb that are left go too
def root(i):
    while up[i] != i: up[i] = up[up[i]]; i = up[i]
    return i
for a, b, c in same[I]: r = root(a); up[root(b)] = r; up[root(c)] = r
piece = np.array([root(a) for a in same[I[:, 0]]]); ids, n = np.unique(piece, return_counts=True); mid = {k: P[I[piece == k]].reshape(-1, 3).mean(0) for k in ids}
gone = [k for k, c in zip(ids, n) if c < 400 and mid[k][0] > -.03 and abs(mid[k][2]) < .085]; I = I[~np.isin(piece, gone)]; print('triangles', len(old), 'to', len(I), 'bits', len(gone))
used, I = np.unique(I, return_inverse=True); I = I.reshape(-1, 3); P, N, T = P[used], N[used], T[used]
px = np.asarray(im).astype(float).mean(-1); h, w = px.shape; s = 24; flat = np.array([[px[i:i + s, j:j + s].std() + abs(px[i:i + s, j:j + s].mean() - 34) for j in range(0, w - s, s)] for i in range(0, h - s, s)]); a, b = np.unravel_index(flat.argmin(), flat.shape); uv = [(b * s + s / 2) / w, (a * s + s / 2) / h]
def rod(p, q, r, k=12):  # a round bar with closed ends
    global P, N, T, I
    p, q = np.array(p, float), np.array(q, float); d = (q - p) / np.linalg.norm(q - p); u = np.cross(d, [0, 1, 0] if abs(d[1]) < .9 else [1, 0, 0]); u /= np.linalg.norm(u); v = np.cross(d, u); t = np.arange(k) * 2 * np.pi / k; o = np.cos(t)[:, None] * u + np.sin(t)[:, None] * v
    n = len(P); P = np.concatenate([P, p + o * r, q + o * r, p + o * r, q + o * r]); N = np.concatenate([N, o, o, np.tile(-d, (k, 1)), np.tile(d, (k, 1))]); T = np.concatenate([T, np.tile(uv, (4 * k, 1))])
    f = [[n + i, n + (i + 1) % k, n + k + i] for i in range(k)] + [[n + (i + 1) % k, n + k + (i + 1) % k, n + k + i] for i in range(k)] + [[n + 2 * k, n + 2 * k + i + 1, n + 2 * k + i] for i in range(1, k - 1)] + [[n + 3 * k, n + 3 * k + i, n + 3 * k + i + 1] for i in range(1, k - 1)]; f = np.array(f); c = np.cross(P[f[:, 1]] - P[f[:, 0]], P[f[:, 2]] - P[f[:, 0]]); m = np.einsum('ij,ij->i', c, N[f].sum(1)) < 0; f[m] = f[m][:, ::-1]; I = np.concatenate([I, f])
rod((.017, -.032, -.066), (.017, -.032, .066), .0125)
for z in (-.06, .06): rod((-.06, -.012, z), (.017, -.032, z), .0115)
b = io.BytesIO(); im.save(b, 'JPEG', quality=88, optimize=True); save(ROOT + '/assets/dash-fist-3.glb', P, N, T, I, b.getvalue())
