# Shrinks Meshy's model for the game (one 1024 px picture) and bakes a second picture that lights it: the metal
# faintly, as on the other guns, and the plasma strongly. Run: python3 pack.py <raw.glb> <out.glb>
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter
b = open(sys.argv[1], 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); c = b[28 + n:]
def blob(v): v = j['bufferViews'][v]; o = v.get('byteOffset', 0); return c[o:o + v['byteLength']]
mesh = j['meshes'][0]['primitives'][0]; mat = j['materials'][mesh['material']]
tex = j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]; im = Image.open(io.BytesIO(blob(j['images'][tex['source']]['bufferView']))).convert('RGB').resize((1024, 1024), Image.LANCZOS)
a = np.asarray(im).astype(float) / 255; r, g, bl = a[..., 0], a[..., 1], a[..., 2]
hot = np.clip((bl - r - 0.22) / 0.25, 0, 1) * np.clip((bl - 0.35) / 0.2, 0, 1)
hot = np.asarray(Image.fromarray((hot * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))).astype(float)[..., None] / 255
print('share of the picture that glows', round(float((hot > 0.5).mean()), 3))
l = np.clip(a.mean(-1) * 1.5, 0, 1) ** 1.6 # the painted light and dark, stretched so it still shows when lit
plasma = np.stack([0.1 + 0.45 * l ** 3, 0.24 + 0.56 * l, 0.72 + 0.28 * l], -1)
DIM = (1.1 / 1.5) ** (1 / 2.2) # guns.js lights this picture at 1.5 and the other guns' at 1.1
lit = a * DIM * (1 - hot) + plasma * hot
im = Image.fromarray((a * (1 - 0.8 * hot) * 255).astype('uint8')) # daylight adds little to the plasma
def jpg(x):
    s = io.BytesIO(); (x if isinstance(x, Image.Image) else Image.fromarray((np.clip(x, 0, 1) * 255).astype('uint8'))).save(s, 'JPEG', quality=86); return s.getvalue()
out, views, accs = bytearray(), [], []
def put(d):
    while len(out) % 4: out.append(0)
    views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d)}); out.extend(d); return len(views) - 1
def data(i):
    k = j['accessors'][i]; m = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[k['type']]; v = j['bufferViews'][k['bufferView']]; t = {5126: '<f4', 5125: '<u4', 5123: '<u2'}[k['componentType']]
    assert not v.get('byteStride') or v['byteStride'] == m * int(t[-1])
    o = v.get('byteOffset', 0) + k.get('byteOffset', 0); return np.frombuffer(c, t, k['count'] * m, o).reshape(-1, m)
def acc(x, kind, comp):
    k = {'bufferView': put(x.tobytes()), 'componentType': comp, 'count': len(x), 'type': kind}
    if kind == 'VEC3': k['min'], k['max'] = x.min(0).tolist(), x.max(0).tolist()
    accs.append(k); return len(accs) - 1
P = data(mesh['attributes']['POSITION']).astype('<f4'); lo, hi = P.min(0), P.max(0); print('raw size', lo, hi)
P = ((P - (lo + hi) / 2) * (0.9575 / (hi[0] - lo[0]))).astype('<f4'); print('size', P.min(0), P.max(0), 'vertices', len(P))
I = data(mesh['indices']); print('triangles', len(I) // 3)
at = {'POSITION': acc(P, 'VEC3', 5126), 'NORMAL': acc(data(mesh['attributes']['NORMAL']).astype('<f4'), 'VEC3', 5126), 'TEXCOORD_0': acc(data(mesh['attributes']['TEXCOORD_0']).astype('<f4'), 'VEC2', 5126)}
idx = acc(I.astype('<u4'), 'SCALAR', 5125)
J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}], 'meshes': [{'primitives': [{'attributes': at, 'indices': idx, 'material': 0}]}],
  'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}, 'emissiveTexture': {'index': 1}, 'emissiveFactor': [1, 1, 1]}],
  'textures': [{'source': 0}, {'source': 1}], 'images': [{'bufferView': put(jpg(im)), 'mimeType': 'image/jpeg'}, {'bufferView': put(jpg(lit)), 'mimeType': 'image/jpeg'}], 'accessors': accs, 'bufferViews': views}
while len(out) % 4: out.append(0)
J['buffers'] = [{'byteLength': len(out)}]; s = json.dumps(J, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + out); print('bytes', 28 + len(s) + len(out))
