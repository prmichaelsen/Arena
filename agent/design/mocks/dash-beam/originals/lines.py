# Finds where the light lines of public/dash-gun.js lie on the packed models: each line is drawn flat, on a side, the top or the nose, and
# pushed onto the surface there. Prints the points to paste.   python3 lines.py
import importlib.util, json, os, struct, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..')
def load(f):
    b = open(f, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); c = b[28 + n:]; m = j['meshes'][0]['primitives'][0]
    a = j['accessors'][m['attributes']['POSITION']]; o = j['bufferViews'][a['bufferView']]['byteOffset']; P = np.ndarray((a['count'], 3), '<i2', c, o, (8, 2)) / 32767
    a = j['accessors'][m['indices']]; return P, np.frombuffer(c, '<u2', a['count'], j['bufferViews'][a['bufferView']]['byteOffset']).reshape(-1, 3)
def hit(P, I, axis, sign, u, v): # the outermost point of the surface over (u, v), seen along the axis
    a, b = [k for k in range(3) if k != axis]; t = P[I]; p = t[:, :, a] - u; q = t[:, :, b] - v
    w = np.stack([p[:, 1] * q[:, 2] - p[:, 2] * q[:, 1], p[:, 2] * q[:, 0] - p[:, 0] * q[:, 2], p[:, 0] * q[:, 1] - p[:, 1] * q[:, 0]], 1); s = w.sum(1); ok = ((w >= 0).all(1) | (w <= 0).all(1)) & (np.abs(s) > 1e-12)
    if not ok.any(): return None
    d = (w[ok] * t[ok][:, :, axis]).sum(1) / s[ok]; r = np.zeros(3); r[a], r[b], r[axis] = u, v, sign * (sign * d).max(); return r
def run(P, I, axis, sign, corners, step=0.02):
    out = []
    for (u0, v0), (u1, v1) in zip(corners, corners[1:]):
        n = max(1, round(np.hypot(u1 - u0, v1 - v0) / step)); out += [hit(P, I, axis, sign, u0 + (u1 - u0) * k / n, v0 + (v1 - v0) * k / n) for k in range(n)]
    out.append(hit(P, I, axis, sign, *corners[-1])); return [None if q is None else [round(float(x), 4) for x in q] for q in out]
G, F = load(f'{ROOT}/assets/dash-gun-1.glb'), load(f'{ROOT}/assets/dash-fist-1.glb')
for s in (1, -1):
    print('side', s, 'A', run(*G, 2, s, [(-.211, .084), (-.116, .084), (-.061, .128)])); print('side', s, 'B', run(*G, 2, s, [(.002, .029), (.066, .06), (.121, .06), (.145, .108)]))
    print('nose top', s, run(*G, 1, 1, [(-.46, s * .031), (-.33, s * .031)])); print('nose front', s, run(*G, 0, -1, [(.12, s * .031), (-.03, s * .031)]))
    print('fist top', s, run(*F, 1, 1, [(-.107, s * .0134), (-.063, s * .0134)], .01)); print('fist front', s, run(*F, 0, -1, [(.03, s * .0134), (-.03, s * .0134)], .01))
for x in (.095, .1, .104, .108, .112): m = np.abs(F[0][:, 0] - x) < .002; q = F[0][m]; q = q[np.abs(q[:, 2]) < .06]; print('ring', x, len(q), q.min(0).round(4) if len(q) else '', q.max(0).round(4) if len(q) else '')
for name, (P, I), lo, hi in (('gun', G, .071, .326), ('fist', F, .05, .2185)): # the wings' lights: on top of the front edge, where whoever holds it sees them
    out = []
    for z in np.linspace(lo, hi, 10):
        q = [hit(P, I, 1, 1, x, s * z) for s in (1, -1) for x in np.arange(-.47, .1, .001)]; k = len(q) // 2; row = []
        for half in (q[:k], q[k:]): on = [r for r in half if r is not None]; row.append(on[min(len(on) - 1, 5 if name == 'fist' else 8)] if on else None)
        out.append([None if r is None else [round(float(x), 4) for x in r] for r in row])
    print(name, 'wing top', *out, sep='\n  ')
