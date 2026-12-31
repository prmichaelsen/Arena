# Shrinks one of Meshy's machines for the game: 1 high, its middle at 0,0,0, one 1024 px picture, and a second picture
# that lights it: the metal faintly and the glowing parts strongly. Run:
#   uv run --with pillow --with numpy python3 pack.py <raw.glb> <out.glb> [pink] [gun]
# The glowing parts are the cyan ones (the jetpacks), or with `pink` the pink ones (the Seismic Pulse machines).
# With `gun` it is 0.9575 long instead of 1 high, as guns.js wants its models.
import io, json, struct, sys
import numpy as np
from PIL import Image, ImageFilter
b = open(sys.argv[1], 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); c = b[28 + n:]
def blob(v): v = j['bufferViews'][v]; o = v.get('byteOffset', 0); return c[o:o + v['byteLength']]
mesh = j['meshes'][0]['primitives'][0]; mat = j['materials'][mesh['material']]
tex = j['textures'][mat['pbrMetallicRoughness']['baseColorTexture']['index']]; im = Image.open(io.BytesIO(blob(j['images'][tex['source']]['bufferView']))).convert('RGB').resize((1024, 1024), Image.LANCZOS)
a = np.asarray(im).astype(float) / 255; r, g, bl = a[..., 0], a[..., 1], a[..., 2]
one, other = (r, g) if 'pink' in sys.argv[3:] else (g, r)
hot = np.clip((np.minimum(one, bl) - other - 0.2) / 0.2, 0, 1) * np.clip((bl - 0.4) / 0.2, 0, 1)
hot = np.asarray(Image.fromarray((hot * 255).astype('uint8')).filter(ImageFilter.GaussianBlur(1))).astype(float)[..., None] / 255
print('share of the picture that glows', round(float((hot > 0.5).mean()), 3))
lit = a * 0.6 * (1 - hot) + np.clip(a * 1.25, 0, 1) * hot
def jpg(x):
    s = io.BytesIO(); Image.fromarray((np.clip(x, 0, 1) * 255).astype('uint8')).save(s, 'JPEG', quality=86); return s.getvalue()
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
assert len(j['meshes']) == 1 and len(j['meshes'][0]['primitives']) == 1
P = data(mesh['attributes']['POSITION']).astype('<f4'); lo, hi = P.min(0), P.max(0); print('raw size', lo, hi)
size = (hi[0] - lo[0]) / 0.9575 if 'gun' in sys.argv[3:] else hi[1] - lo[1]
P = ((P - (lo + hi) / 2) / size).astype('<f4'); I = data(mesh['indices']); print('size', P.min(0), P.max(0), 'triangles', len(I) // 3)
at = {'POSITION': acc(P, 'VEC3', 5126), 'NORMAL': acc(data(mesh['attributes']['NORMAL']).astype('<f4'), 'VEC3', 5126), 'TEXCOORD_0': acc(data(mesh['attributes']['TEXCOORD_0']).astype('<f4'), 'VEC2', 5126)}
idx = acc(I.astype('<u4'), 'SCALAR', 5125)
J = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}], 'meshes': [{'primitives': [{'attributes': at, 'indices': idx, 'material': 0}]}],
  'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}, 'emissiveTexture': {'index': 1}, 'emissiveFactor': [1, 1, 1]}],
  'textures': [{'source': 0}, {'source': 1}], 'images': [{'bufferView': put(jpg(a * (1 - 0.8 * hot))), 'mimeType': 'image/jpeg'}, {'bufferView': put(jpg(lit)), 'mimeType': 'image/jpeg'}], 'accessors': accs, 'bufferViews': views}
while len(out) % 4: out.append(0)
J['buffers'] = [{'byteLength': len(out)}]; s = json.dumps(J, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
open(sys.argv[2], 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + out); print('bytes', 28 + len(s) + len(out))
