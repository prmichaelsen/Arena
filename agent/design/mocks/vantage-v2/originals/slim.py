# Leaves the normal and roughness pictures out of the raw models, which pack.py does not read: a third of the size for the repo.
import glob, json, os, struct
for f in glob.glob(os.path.dirname(os.path.abspath(__file__)) + '/*-raw.glb'):
    b = open(f, 'rb').read(); n = struct.unpack_from('<I', b, 12)[0]; j = json.loads(b[20:20 + n]); c = b[28 + n:]; t = j['materials'][0]['pbrMetallicRoughness']['baseColorTexture']['index']; keep = j['textures'][t]['source']
    if len(j['images']) == 1: continue
    img = j['images'][keep]; used = sorted({a['bufferView'] for a in j['accessors']} | {img['bufferView']}); out, views = bytearray(), []
    for i in used: v = j['bufferViews'][i]; o = v.get('byteOffset', 0); out += b'\0' * (-len(out) % 4); views.append({**v, 'byteOffset': len(out)}); out += c[o:o + v['byteLength']]
    out += b'\0' * (-len(out) % 4)
    for a in j['accessors']: a['bufferView'] = used.index(a['bufferView'])
    j.update(images=[{**img, 'bufferView': used.index(img['bufferView'])}], textures=[{'source': 0}], materials=[{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}}}], bufferViews=views, buffers=[{'byteLength': len(out)}]); j.pop('samplers', None)
    s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4); open(f, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + out)
