# Makes the game's arm from Meshy's raw model: fewer triangles, a longer forearm with a plain dark sleeve behind it, and for each point which finger it
# is on and how much of each joint's turn it follows (the attribute _RIG, read by public/own-arms.js).   python3 pack.py [triangles, 8000] [picture size, 1024]
import io, os, subprocess, sys, tempfile
import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import distance_transform_edt
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..'); sys.path[:0] = [HERE, HERE + '/../../rainbow-laser/originals']
from glb import Glb
from save import save
from rig import FINGERS, JOINTS, SIZE, WRIST, unit
WANT = int(sys.argv[1]) if len(sys.argv) > 1 else 8000; PIC = int(sys.argv[2]) if len(sys.argv) > 2 else 1024; OUT = ROOT + '/assets/own-arm-1.glb'
g = Glb(HERE + '/arm-raw.glb'); P, N, T, I = g.P, g.N, g.T - np.floor(g.T.min(0)), g.I
with tempfile.TemporaryDirectory() as d:
    for n, x in (('p', P.astype('<f4')), ('n', N.astype('<f4')), ('t', T.astype('<f4')), ('i', I.astype('<u4'))): open(f'{d}/{n}', 'wb').write(x.tobytes())
    print(subprocess.run(['node', HERE + '/thin.mjs', d, str(WANT)], check=True, capture_output=True, text=True).stdout.strip())
    I = np.fromfile(d + '/i2', '<u4').reshape(-1, 3).astype(int); keep = np.fromfile(d + '/keep', '<u4').astype(int); P, N, T = P[keep], N[keep], T[keep]
step = lambda x, w: (lambda t: t * t * (3 - 2 * t))(np.clip((x + w) / (2 * w), 0, 1))
def off(p, a, b): a, b = np.array(a), np.array(b); t = np.clip((p - a) @ (b - a) / ((b - a) @ (b - a)), 0, 1); return np.linalg.norm(p - a - t[:, None] * (b - a), axis=1)
# which finger: the nearest bone; the palm's own bones run from the wrist to the knuckles
bones = np.stack([np.min([off(P, JOINTS[f][k], JOINTS[f][k + 1]) for k in range(3)], 0) for f in FINGERS], 1)
of = bones.argmin(1); palm = np.min([off(P, (WRIST[0] + dx, .06, 0), JOINTS[f][0]) for f, dx in zip(FINGERS[:4], (-.1, -.03, .04, .1))], 0)
rig = np.zeros((len(P), 4)); rig[:, 0] = of
for k, f in enumerate(FINGERS):
    j = np.array(JOINTS[f]); m = of == k; d = [unit(j[i + 1] - j[i]) for i in range(3)]; turn = [d[0], unit(d[0] + d[1]), unit(d[1] + d[2])]
    for i in range(3):
        wide = (.075 if i == 0 else .03) if f == 'thumb' else (.03, .028, .024)[i]
        rig[m, i + 1] = step((P[m] - j[i]) @ turn[i], wide)
    if f == 'thumb': rig[m, 1] *= step(palm[m] - bones[m, k], .05) # the ball of the thumb gives, the palm beside it stays
    else: rig[m & (P[:, 1] < j[0][1] - .05), 1:] = 0
arm = P[:, 1] < .06; rig[arm] = 0; rig[arm, 0] = 5; rig[arm, 1] = step(-(P[arm, 1] - WRIST[1]), .055)
# the forearm longer, a little slimmer at the elbow
y = P[:, 1]; low = np.minimum(0, y + .1); slim = 1 + .16 * low; c = np.array([.055, 0]); P = np.stack([c[0] + (P[:, 0] - c[0]) * slim, y + low * .9, P[:, 2] * slim], 1)
end = P[:, 1].min(); n = 14; a = np.arange(n) * 2 * np.pi / n; ring = lambda y, r: np.stack([c[0] + r * np.cos(a), np.full(n, y), r * .92 * np.sin(a)], 1)
im = g.im[0].resize((PIC, PIC), Image.LANCZOS); px = np.asarray(im).mean(-1); s = 12; dark = np.unravel_index(np.array([[px[i:i + s, j:j + s].max() for j in range(0, PIC - s, s)] for i in range(0, PIC - s, s)]).argmin(), ((PIC - 1) // s,) * 2)
at = len(P); P = np.concatenate([P, ring(end + .05, .19), ring(end - 1.9, .19)]); nn = np.stack([np.cos(a), 0 * a, np.sin(a)], 1); N = np.concatenate([N, nn, nn]); T = np.concatenate([T, np.tile([(dark[1] * s + s / 2) / PIC, (dark[0] * s + s / 2) / PIC], (2 * n, 1))]); rig = np.concatenate([rig, np.tile([5, 1, 0, 0], (2 * n, 1))])
I = np.concatenate([I, [[at + i, at + (i + 1) % n, at + n + i] for i in range(n)], [[at + (i + 1) % n, at + n + (i + 1) % n, at + n + i] for i in range(n)]]).astype(int); P = P * SIZE
# plates to an even light grey and rubber to near black, so that the team's colour goes on the plates alone
v = np.asarray(im).astype(float).mean(-1, keepdims=True) / 255; print('picture: dark', np.percentile(v, 10).round(3), 'middle', np.median(v).round(3), 'plates', np.percentile(v, 85).round(3))
# the picture's empty places take the colour of the nearest part, or light plates run into the dark rubber beside them from a little way off
at = ImageDraw.Draw(full := Image.new('1', (PIC, PIC))); [at.polygon([tuple(q) for q in (T[t] * PIC)], fill=1) for t in I if np.ptp(T[t], 0).max() > 0]
v = v[tuple(distance_transform_edt(~np.asarray(full), return_distances=False, return_indices=True))]
v = np.clip(v / np.percentile(v, 90), 0, 1.1) ** 1.25 * .9; b = io.BytesIO(); Image.fromarray((v.repeat(3, 2) * np.array([1, 1, 1.0]) * 255).clip(0, 255).round().astype('uint8')).save(b, 'JPEG', quality=88, optimize=True); jpg = b.getvalue()
rig[:, 0] /= 5
save(OUT, P, N, T, I, jpg, rig)
