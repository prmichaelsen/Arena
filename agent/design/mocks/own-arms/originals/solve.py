# Folds the hands round every gun: finds where each hand sits and how far each joint closes, so that palm and fingers touch the gun and do not go into it.
#   uv run --with numpy --with scipy --with pillow --with numba python solve.py [gun ...]       writes grips.json here and public/grips.js
# Everything is in the holder's own metres (public/guns.js): the grip at 0,0,0, x to the right, y up, z back to the player. A left hand is a right
# hand on the mirrored gun. HOLD says where to begin: for a pistol grip its two ends and the trigger; for a fore-grip the middle of its underside.
import json, os, sys
import numpy as np
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation as Rot
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..'); sys.path.insert(0, HERE)
from rig import FINGERS, JOINTS, SIZE, WRIST, axes, unit
from guns import gun
D = np.pi / 180; J = {f: np.array(JOINTS[f]) for f in FINGERS}; AX = {f: axes(f) for f in FINGERS}
HOLD = json.load(open(HERE + '/hold.json'))
def closed(f, a, p, k):  # points p on the finger's bone k (0 to 2) after its joints turned by a, in the hand's raw units
    j, ax = J[f], AX[f]
    for i in range(k, -1, -1): p = Rot.from_rotvec(ax[i] * a[i]).apply(p - j[i]) + j[i]
    return Rot.from_rotvec(np.array([0, -1, 0] if f == 'thumb' else [0, 0, -1]) * a[3]).apply(p - j[0]) + j[0]
ALONG = np.array([.15, .4, .65, .9]); THICK = {'thumb': (.075, .07, .066)}
SPOTS = {f: [J[f][k] + ALONG[:, None] * (J[f][k + 1] - J[f][k]) for k in range(3)] for f in FINGERS}
PALM = np.array([(x, y, 0) for y in (.12, .22, .32, .41) for x in (-.06, .05, .16, .24)]); BULK = np.repeat([.15, .14, .115, .1], 4)
TIPS = {f: J[f][3] for f in FINGERS}
def hand(v): return v[:3], Rot.from_rotvec(v[3:6]), v[6:].reshape(5, 4)
def spots(v):
    at, R, a = hand(v); out, r, tag = [PALM], [BULK], [('palm', 0)] * len(PALM)
    for f, b in zip(FINGERS, a):
        for k in range(3): out.append(closed(f, b, SPOTS[f][k], k)); r.append(np.full(4, THICK.get(f, (.066, .063, .058))[k])); tag += [(f, k)] * 4
    return R.apply(np.concatenate(out) * SIZE) + at, np.concatenate(r) * SIZE, tag
def solid(id, mirror, cut):
    P, N, _, I, _ = gun(id); a, b, c = P[I[:, 0]], P[I[:, 1]], P[I[:, 2]]; n = np.cross(b - a, c - a); size = np.linalg.norm(n, axis=1); rng = np.random.default_rng(1); t = rng.choice(len(I), 90000, p=size / size.sum())
    u = rng.random((len(t), 2)); m = u.sum(1) > 1; u[m] = 1 - u[m]; p = a[t] + u[:, :1] * (b - a)[t] + u[:, 1:] * (c - a)[t]; q = n[t] / size[t][:, None]
    if mirror: p, q = p * [-1, 1, 1], q * [-1, 1, 1]
    if cut: m = eval(cut, {'x': p[:, 0], 'y': p[:, 1], 'z': p[:, 2]}); p, q = p[~m], q[~m]
    return cKDTree(p), p, q
def deep(tree, p):  # how far from the gun's skin, below 0 inside it
    t, P, Q = tree; d, i = t.query(p, k=5); s = np.einsum('ikj,ikj->i', p[:, None] - P[i], Q[i]); return np.where(s >= 0, d[:, 0], -d[:, 0])
CURL = {'grip': [(20, 35, 20, 0), (70, 92, 50, 0), (74, 92, 50, 0), (76, 90, 50, 0), (5, 20, 20, 85)], 'under': [(25, 40, 25, 0), (28, 45, 25, 0), (32, 45, 25, 0), (36, 45, 25, 0), (0, 5, 5, 45)]}
def near(h, side, back): return np.array(h.get('side', [-1, 0, 0]), float) * side + np.array([0, 0, back])  # `side`: where the fingers end, the left of a pistol grip
def start(h):
    if h['how'] == 'grip':
        a, b = np.array(h['top']), np.array(h['end']); x = unit(b - a); turn = h.get('yaw', 35) * D  # the fingers go forward and round to the left
        y = near(h, np.sin(turn), -np.cos(turn)); y = unit(y - x * (x @ y)); z = np.cross(x, y); mid = a + (b - a) * h.get('low', .45); R = np.stack([x, y, z], 1); at = mid - R @ (np.array([.12, .29, -.13]) * SIZE) + z * h['half'][0]
    else:
        turn = h.get('yaw', 45) * D; roll = h.get('roll', 15) * D; y = np.array([-np.cos(turn), 0, -np.sin(turn)]); z = unit(np.array([np.sin(roll) * np.cos(turn), -np.cos(roll), np.sin(roll) * np.sin(turn)])); y = unit(y - z * (y @ z)); x = np.cross(y, z)
        R = np.stack([x, y, z], 1); at = np.array(h['at']) - R @ (np.array([.08, .33, -.13]) * SIZE)
    return np.concatenate([at, Rot.from_matrix(R).as_rotvec(), np.array(h.get('curl') or CURL[h['how']], float).ravel() * D])
LOW = np.array([(-8, -5, -5, -8)] * 4 + [(-25, -20, -20, -15)]).ravel() * D; HIGH = np.array([(95, 105, 75, 8)] * 4 + [(45, 55, 65, 110)]).ravel() * D
def told(at, R, a, elbow): # as public/grips.js has it; the arm turns at the wrist until it points at the elbow
    way = R.inv().apply(unit(elbow - R.apply(np.array(WRIST) * SIZE) - at)); down = np.array([0, -1, 0.]); ax = np.cross(down, way); n = np.linalg.norm(ax); bend = ax / (n + 1e-9) * np.arctan2(n, down @ way)
    return {'at': at.round(4).tolist(), 'turn': R.as_quat().round(4).tolist(), 'bend': bend.round(3).tolist(), 'close': a.round(3).tolist()}
def solve(id, side):
    h = HOLD[id][side]
    if h['how'] == 'fist': # a closed fist round a bar that lies across, set by hand: nothing to search for
        t = h['tilt'] * D; R = Rot.from_matrix(np.stack([[1, 0, 0], [0, np.sin(t), -np.cos(t)], [0, np.cos(t), np.sin(t)]], 1)); at = np.array(h['bar']) - R.apply(np.array([.085, .42, -.205]) * SIZE); return told(at, R, np.array(h['close'], float) * D, np.array(h['elbow']))
    tree = solid(id, side == 'left', h.get('cut')); v0 = start(h); R0 = Rot.from_rotvec(v0[3:6]); _, _, tag = spots(v0); names = np.array([t[0] for t in tag]); bone = np.array([t[1] for t in tag])
    aim = h.get('trigger'); elbow = np.array(h['elbow']); free = np.array([n in ('middle', 'ring', 'little') or (n == 'index' and not aim) for n in names])
    if h['how'] == 'grip': top, end = np.array(h['top']), np.array(h['end']); down = unit(end - top); seat = top + (end - top) * h.get('low', .45)
    def cost(v, hard=1.):
        p, r, _ = spots(v); s = deep(tree, p); at, R, a = hand(v); q = [np.minimum(s - r * .93, 0) / .0008 * hard]
        gap = np.maximum(s - r, 0); touch = np.where(free & (bone >= 1), 1., 0) + np.where((names == 'thumb') & (bone == 2), 1.2, 0) + np.where(names == 'palm', .35, 0); q.append(touch * gap / (gap + .02) * 3.2)
        t = names == 'thumb'
        for f in ('index', 'middle'): o = names == f; d = np.linalg.norm(p[t][:, None] - p[o][None], axis=2) - (r[t][:, None] + r[o][None]) * .93; q.append(np.minimum(d.min(1), 0) / .0015)
        q += [(at - v0[:3]) / .014, (R * R0.inv()).as_rotvec() / (14 * D), (v[6:] - v0[6:]) / (45 * D), (a[1:4, :2] - a[0:3, :2]).ravel()[2 if aim else 0:] / (28 * D), (a[:4, 2] - a[:4, 1] * .6) / (22 * D), a[:4, 3] / (5 * D)]
        wrist = R.apply(np.array(WRIST) * SIZE) + at; back = unit(elbow - wrist); q.append([np.arccos(np.clip(-R.as_matrix()[:, 1] @ back, -1, 1)) / (40 * D)])
        if h['how'] == 'grip': q.append((R.apply(np.array([.12, .27, -.135]) * SIZE) + at - seat - near(h, -h['half'][0] * h.get('palm', [.8, .6])[0], h['half'][1] * h.get('palm', [.8, .6])[1])) / .006)
        if h['how'] == 'grip': # the three lower fingers end on the grip's left side, one under the other, and the thumb above them
            for f, k in ((() if aim else (('index', -.2),)) + (('middle', -.095), ('ring', .02), ('little', .125), ('thumb', h.get('thumb', -.15)))):
                to = seat + down * (k * SIZE) + near(h, h['half'][0] + .9 * THICK.get(f, (.058,) * 3)[2] * SIZE, -h['half'][1] * (.2 if f != 'thumb' else h.get('fore', .1)))
                if f == 'thumb' and 'press' in h: to = np.array(h['press']) # the thumb on a button
                q.append((R.apply(closed(f, a[FINGERS.index(f)], (J[f][2] * .25 + J[f][3] * .75)[None], 2) * SIZE)[0] + at - to) / (.007 if f != 'thumb' else .011))
        if aim: tip = R.apply(closed('index', a[0], (J['index'][2] * .3 + J['index'][3] * .7)[None], 2) * SIZE)[0] + at; q.append((tip - aim) / .004)
        return np.concatenate([np.ravel(x) for x in q])
    lo, hi = np.concatenate([np.full(6, -np.inf), LOW]), np.concatenate([np.full(6, np.inf), HIGH]); best = None
    for k in range(6):
        w = v0.copy(); rng = np.random.default_rng(k)
        if k: w[:3] += rng.normal(0, .006, 3); w[6:] += rng.normal(0, 14 * D, 20); w[22:] += rng.normal(0, 14 * D, 4)
        for hard, most in ((.04, 25), (.2, 25), (1., 45)): o = least_squares(cost, np.clip(w, lo + 1e-6, hi - 1e-6), bounds=(lo, hi), diff_step=1e-4, max_nfev=most, args=(hard,)); w = o.x # first through the gun, then out of it to the near side
        best = o if best is None or o.cost < best.cost else best
    v = best.x; p, r, _ = spots(v); s = deep(tree, p); at, R, a = hand(v); g = told(at, R, a, elbow)
    m = names != 'palm'; print(f'{id:8} {side:5} cost {best.cost:6.1f}  deepest finger {1000 * min(0, (s - r)[m].min()):5.1f} mm, palm {1000 * min(0, (s - r)[~m].min()):5.1f}  pads off', {f: round(1000 * float((s - r)[(names == f) & (bone == 2)].min()), 1) for f in FINGERS}, ' wrist', round(float(np.linalg.norm(g['bend']) / D)), flush=True)
    return g
if __name__ == '__main__':
    from concurrent.futures import ProcessPoolExecutor
    out = json.load(open(HERE + '/grips.json')) if os.path.exists(HERE + '/grips.json') else {}; want = [(i, s) for i in (sys.argv[1:] or HOLD) for s in HOLD[i]]
    with ProcessPoolExecutor(4) as ex:
        for (i, s), g in zip(want, ex.map(solve, *zip(*want))): out.setdefault(i, {})[s] = g
    json.dump(out, open(HERE + '/grips.json', 'w'))
    m = lambda v: '[' + ', '.join(f'{round(float(x), 5):g}' for x in v) + ']'; rnd = lambda f: '[' + ', '.join(m(p) for p in f) + ']'
    text = ['// Written by agent/design/mocks/own-arms/originals/solve.py: how your own hands hold each gun. Change hold.json there and run it again.', '// JOINTS: of each finger, the thumb last, where its three joints are (metres, the hand open) and what each turns about. WRIST: where the hand turns on the arm.',
      f'export const WRIST = {m(np.array(WRIST) * SIZE)};', 'export const JOINTS = [', *[f'  {{ at: {rnd(J[f][:3] * SIZE)}, about: {rnd(AX[f])} }},' for f in FINGERS], '];',
      '// at, turn: where the hand is and which way (a quaternion), with the gun\'s grip at 0,0,0; bend: how the arm turns at the wrist; close: how far each finger', '// closes at its three joints and goes to the side, in radians. `left` is a right hand for the gun seen in a mirror.', 'export const GRIPS = {']
    for i in HOLD: text.append(f'  {i}: {{ ' + ', '.join(f"{s}: {{ at: {m(g['at'])}, turn: {m(g['turn'])}, bend: {m(g['bend'])}, close: {rnd(g['close'])} }}" for s, g in out[i].items()) + ' },')
    open(ROOT + '/public/grips.js', 'w').write('\n'.join(text + ['};', '']))
