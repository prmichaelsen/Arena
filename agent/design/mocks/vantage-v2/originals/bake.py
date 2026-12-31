# Gives a coarse version of a model its own picture: every triangle gets a corner of a square in it, coloured from the raw model's surface nearest to each point.
import numpy as np
from scipy.spatial import cKDTree
def surface(P, N, T, I, pic, light, n=900000): # points all over the raw model: where, which way it faces, its colour, and how much it shines
    tri = I.reshape(-1, 3); r = np.random.default_rng(3); area = np.linalg.norm(np.cross(P[tri[:, 1]] - P[tri[:, 0]], P[tri[:, 2]] - P[tri[:, 0]]), axis=1); k = r.choice(len(tri), n, p=area / area.sum()); a, b = r.random((2, n)); over = a + b > 1; a[over], b[over] = 1 - a[over], 1 - b[over]
    w = np.stack([1 - a - b, a, b], 1)[..., None]; mix = lambda x: (x[tri[k]] * w).sum(1); uv = mix(T); at = lambda im: im[(uv[:, 1] * im.shape[0]).astype(int).clip(0, im.shape[0] - 1), (uv[:, 0] * im.shape[1]).astype(int).clip(0, im.shape[1] - 1)]
    m = mix(N); return mix(P), m / np.maximum(np.linalg.norm(m, axis=1, keepdims=True), 1e-9), at(pic), at(light)
def bake(W, L, raw, size): # W: points, L: triangles (n, 3) over them. Returns the points, normals and places in the picture of all corners, the picture and the light
    X, M, C, G = raw; tree = cKDTree(X); L = np.array(L).reshape(-1, 3); e = np.stack([np.linalg.norm(W[L[:, (k + 1) % 3]] - W[L[:, (k + 2) % 3]], axis=1) for k in range(3)], 1); first = e.argmax(1); L = np.stack([L[np.arange(len(L)), (first + k) % 3] for k in range(3)], 1) # the longest side lies across the square
    F = W[L]; flat = np.cross(F[:, 1] - F[:, 0], F[:, 2] - F[:, 0]); flat /= np.maximum(np.linalg.norm(flat, axis=1, keepdims=True), 1e-9); n = int(np.ceil(np.sqrt(len(L) / 2))); cell = size / n; pad = 2.5
    _, near = tree.query(W, k=24); smooth = np.einsum('ijk->ik', M[near]); smooth /= np.maximum(np.linalg.norm(smooth, axis=1, keepdims=True), 1e-9); N = smooth[L]; hard = (N * flat[:, None]).sum(-1) < 0.6; N[hard] = np.broadcast_to(flat[:, None], N.shape)[hard]
    UV = np.zeros((len(L), 3, 2)); pic = np.zeros((size, size, 3)); lit = np.zeros((size, size)); where, face, spot = [], [], []
    for i in range(len(L)):
        c = i // 2; x0, y0 = c % n * cell, c // n * cell; near_, far_ = pad, cell - pad; gap = pad * 1.5 # two triangles in a square, a little apart
        q = np.array([[near_, near_], [far_ - gap, near_], [near_, far_ - gap]]) if i % 2 == 0 else np.array([[far_, far_], [near_ + gap, far_], [far_, near_ + gap]]); UV[i] = (q + [x0, y0]) / size
        xs, ys = np.arange(int(x0), min(int(np.ceil(x0 + cell)), size)), np.arange(int(y0), min(int(np.ceil(y0 + cell)), size)); gx, gy = np.meshgrid(xs + 0.5 - x0, ys + 0.5 - y0); mine = (gx + gy <= cell) if i % 2 == 0 else (gx + gy > cell)
        v, w = q[1] - q[0], q[2] - q[0]; d = v[0] * w[1] - v[1] * w[0]; px, py = gx[mine] - q[0][0], gy[mine] - q[0][1]; a = (px * w[1] - py * w[0]) / d; b = (py * v[0] - px * v[1]) / d; a, b = a.clip(-0.02, 1.02), b.clip(-0.02, 1.02)
        where.append(F[i, 0] + a[:, None] * (F[i, 1] - F[i, 0]) + b[:, None] * (F[i, 2] - F[i, 0])); face.append(np.broadcast_to(flat[i], where[-1].shape)); jy, jx = np.meshgrid(ys, xs, indexing='ij'); spot.append(np.stack([jy[mine], jx[mine]], 1))
    where, face, spot = (np.concatenate(v) for v in (where, face, spot)); dist, near = tree.query(where, k=8, workers=4); turned = (M[near] * face[:, None]).sum(-1); best = (dist + np.where(turned < 0.2, dist.mean() * 6, 0)).argmin(1); hit = near[np.arange(len(near)), best]
    pic[spot[:, 0], spot[:, 1]] = C[hit]; lit[spot[:, 0], spot[:, 1]] = G[hit]; return F.reshape(-1, 3), N.reshape(-1, 3), UV.reshape(-1, 2), pic, lit
