# Puts the picture Meshy painted (raw.glb) on the game's Range Beam model, whose shape and picture places stay as they are, and brings
# it to the old picture's brightness and colours. Writes assets/gun-cone-2.glb. Run with a Python that has numpy and Pillow:
#   python3 pack.py [picture size, 1536]
import io, json, os, struct, sys
import numpy as np
from PIL import Image
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *['..'] * 5)); SIZE = int(sys.argv[1]) if len(sys.argv) > 1 else 1536
def read(path):
    b = open(path, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); c = b[28 + n:]; blob = lambda v: c[v.get('byteOffset', 0):v.get('byteOffset', 0) + v['byteLength']]
    m = j['meshes'][0]['primitives'][0]; tex = j['textures'][j['materials'][m['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
    def data(i): k = j['accessors'][i]; w = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[k['type']]; return np.frombuffer(blob(j['bufferViews'][k['bufferView']]), {5126: '<f4', 5125: '<u4', 5123: '<u2'}[k['componentType']], k['count'] * w, k.get('byteOffset', 0)).reshape(-1, w)
    v = j['images'][tex]['bufferView']; return j, blob, v, data(m['attributes']['POSITION']), data(m['attributes']['TEXCOORD_0']), data(m['indices']).ravel(), np.asarray(Image.open(io.BytesIO(blob(j['bufferViews'][v]))).convert('RGB').resize((SIZE, SIZE), Image.LANCZOS)).astype(float) / 255
j, blob, view, P, T, I, old = read(f'{ROOT}/assets/gun-cone.glb'); _, _, _, Q, U, K, new = read('raw.glb')
# the two must be one model: the same corners in the same places on the picture
far = lambda A, a, B, b: np.abs(A[a] - B[b]).max() if len(a) == len(b) else np.inf
moved = far(P / np.abs(P).max(), I, Q / np.abs(Q).max(), K), far(T, I, U, K); print('most a corner moved: shape %.5f, picture %.5f' % moved); assert max(moved) < 0.004 # Meshy puts the middle at 0
mid = lambda im, on: np.median(im[on], axis=0)
green = lambda im: (im[..., 1] - im[..., 0]) / (im.max(-1) + 0.02)
g0, g1 = green(old) > 0.18, green(new) > 0.25; bright = old.min(-1) > 0.7
metal = mid(old, ~g0 & ~bright), mid(new, ~g1); paint = mid(old, g0), mid(new, g1); print('metal old, new', *(m.round(3) for m in metal), 'green old, new', *(m.round(3) for m in paint))
k = np.clip((green(new) - 0.15) / 0.12, 0, 1)[..., None]; grey = metal[0].mean() / metal[1].mean(); tint = (metal[0] / metal[0].mean()) / (metal[1] / metal[1].mean())
im = new * (1 - k) * grey * tint ** 0.5 + new * k * paint[0] / paint[1]
l = im.max(-1, keepdims=True); knee, top = 0.34, 0.62; im = np.clip(im * np.where(l > knee, knee + (top - knee) * (1 - np.exp(-(l - knee) / (top - knee))), l) / np.maximum(l, 1e-6), 0, 1) # the game lights this strongly: bare steel would burn out
s = io.BytesIO(); Image.fromarray((im * 255).round().astype('uint8')).save(s, 'JPEG', quality=85, optimize=True); out = bytearray()
for i, v in enumerate(j['bufferViews']):
    d = s.getvalue() if i == view else blob(v)
    while len(out) % 4: out.append(0)
    v['byteOffset'], v['byteLength'] = len(out), len(d); out += d
while len(out) % 4: out.append(0)
j['buffers'] = [{'byteLength': len(out)}]; h = json.dumps(j, separators=(',', ':')).encode(); h += b' ' * (-len(h) % 4); f = f'{ROOT}/assets/gun-cone-2.glb'
open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(h) + len(out)) + struct.pack('<I4s', len(h), b'JSON') + h + struct.pack('<I4s', len(out), b'BIN\0') + out); print(os.path.getsize(f), 'bytes')
