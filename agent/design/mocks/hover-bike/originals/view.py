# Draws the bike without a browser: view.py's meshes(name) gives [(P, I, corner colours)], picture(meshes, view) an exact or a leaning view of them.
import io, json, os, struct, sys
import numpy as np
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..'); sys.path.insert(0, HERE + '/../../rainbow-laser/originals')
from glb import raster, sample
def packed(path): # one of the game's own files, its numbers packed small
    b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); c = b[28 + n:]; prim = j['meshes'][0]['primitives'][0]
    def data(i):
        k = j['accessors'][i]; m = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[k['type']]; v = j['bufferViews'][k['bufferView']]; t = np.dtype({5126: '<f4', 5125: '<u4', 5123: '<u2', 5122: '<i2', 5120: 'i1'}[k['componentType']])
        x = np.ndarray((k['count'], m), t, c, v.get('byteOffset', 0) + k.get('byteOffset', 0), (v.get('byteStride') or m * t.itemsize, t.itemsize)); return x / np.iinfo(t).max if k.get('normalized') else x
    ims = [Image.open(io.BytesIO(c[j['bufferViews'][i['bufferView']].get('byteOffset', 0):][:j['bufferViews'][i['bufferView']]['byteLength']])).convert('RGB') for i in j['images']]
    P, T = (np.asarray(data(prim['attributes'][k]), float) for k in ('POSITION', 'TEXCOORD_0')); return P, T, data(prim['indices']).reshape(-1, 3).astype(int), ims
def turn(yaw, up): # yaw 0 looks at its left side with the nose to the left, 90 at its nose
    a, b = np.radians([yaw, up]); ahead = np.array([np.cos(a) * np.cos(b), -np.sin(b), np.sin(a) * np.cos(b)]); right = np.array([-np.sin(a), 0, np.cos(a)]); return np.stack([right, np.cross(right, ahead), -ahead], 1)
def picture(meshes, yaw=0, up=0, wide=4.7, size=(1200, 800), mid=(0, 0.72, 0), ground=0.915): # meshes: (P, I, colour or (T, picture, light picture or None))
    W, H = size; R = turn(yaw, up); best = np.full((H, W), -1e9); img = np.full((H, W, 3), ground); box = (-wide / 2, wide / 2, -wide / 2 * H / W, wide / 2 * H / W); sun = np.array([-0.35, 0.8, -0.45]); sun /= np.linalg.norm(sun)
    for P, I, C in meshes:
        Q = (P - np.array(mid)) @ R; n = np.cross(P[I[:, 1]] - P[I[:, 0]], P[I[:, 2]] - P[I[:, 0]]); n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
        flat = isinstance(C[0], (int, float)); out, tid, Z = raster(Q, I, W, H, box, np.zeros((len(P), 2)) if flat else C[0]); on = (tid >= 0) & (Z > best); best[on] = Z[on]
        base = np.array(C) if flat else sample(C[1], out)[on] / 255; k = 0.5 + 0.55 * np.clip(n[tid[on]] @ sun, 0, 1) + 0.12 * n[tid[on]][:, 1]; col = base * k[:, None]
        if not flat and C[2] is not None: col = np.maximum(col, sample(C[2], out)[on] / 255)
        img[on] = np.clip(col, 0, 1)
    return Image.fromarray((img * 255).astype('uint8'))
def pods(at=(0.5, 0.83, -1.3), long=1.45):
    P, T, I, ims = packed(f'{ROOT}/assets/plasma-pod-1.glb'); return [(P * long + np.array([s * at[0], at[1], at[2]]), I, (T, *ims)) for s in (-1, 1)]
