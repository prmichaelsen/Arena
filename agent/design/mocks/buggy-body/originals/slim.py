# Keeps of Meshy's raw model only what pack.py reads (the mesh and its colour picture, as JPEG): 13 MB becomes about 3.  python3 slim.py body wheel
import io, json, os, struct, sys
HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE + '/../../rainbow-laser/originals')
from glb import Glb
for name in sys.argv[1:]:
    g = Glb(f'/tmp/bbraw/{name}-raw.glb'); p = g.j['meshes'][0]['primitives'][0]; pic = g.j['textures'][g.j['materials'][p['material']]['pbrMetallicRoughness']['baseColorTexture']['index']]['source']
    out, views, accs = bytearray(), [], []
    def put(d): views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d)}); out.extend(d + b'\0' * (-len(d) % 4)); return len(views) - 1
    def keep(i): a = g.j['accessors'][i]; accs.append({**{k: v for k, v in a.items() if k != 'byteOffset'}, 'bufferView': put(g.data(i).tobytes())}); return len(accs) - 1
    b = io.BytesIO(); g.im[pic].save(b, 'JPEG', quality=93)
    j = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}], 'meshes': [{'primitives': [{'attributes': {k: keep(p['attributes'][k]) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0')}, 'indices': keep(p['indices']), 'material': 0}]}],
      'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}], 'textures': [{'source': 0}], 'images': [{'bufferView': put(b.getvalue()), 'mimeType': 'image/jpeg'}], 'accessors': accs, 'bufferViews': views, 'buffers': [{'byteLength': len(out)}]}
    s = json.dumps(j).encode(); s += b' ' * (-len(s) % 4)
    open(f'{HERE}/{name}-raw.glb', 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + out); print(name, os.path.getsize(f'{HERE}/{name}-raw.glb'))
