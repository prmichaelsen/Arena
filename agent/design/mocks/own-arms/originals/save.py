# Writes a small .glb: one mesh with one picture, its numbers rounded to 8 and 16 bits. rig: four numbers from 0 to 1 for each point, as _RIG.
import json, os, struct
import numpy as np
def save(OUT, P, N, T, I, jpg, rig=None):
    out, views, accs = bytearray(), [], []
    def put(d, target=None, stride=None):
        while len(out) % 4: out.append(0)
        views.append({'buffer': 0, 'byteOffset': len(out), 'byteLength': len(d), **({'target': target} if target else {}), **({'byteStride': stride} if stride else {})}); out.extend(d); return len(views) - 1
    def acc(x, kind, comp, norm=False, stride=None, box=False):
        accs.append({'bufferView': put(x.tobytes(), 34963 if kind == 'SCALAR' else 34962, stride), 'componentType': comp, 'count': len(x), 'type': kind, **({'normalized': True} if norm else {}), **({'min': x[:, :3].min(0).tolist(), 'max': x[:, :3].max(0).tolist()} if box else {})}); return len(accs) - 1
    pad = lambda x: np.concatenate([x, np.zeros((len(x), 1), x.dtype)], 1); N /= np.linalg.norm(N, axis=1, keepdims=True); assert np.abs(P).max() < 1 and T.max() <= 1.0001 and len(P) < 65536
    prim = {'POSITION': acc(pad((P * 32767).round().astype('<i2')), 'VEC3', 5122, True, 8, True), 'NORMAL': acc(pad((N * 127).round().astype('i1')), 'VEC3', 5120, True, 4), 'TEXCOORD_0': acc((T.clip(0, 1) * 65535).round().astype('<u2'), 'VEC2', 5123, True, 4)}
    if rig is not None: prim['_RIG'] = acc((rig.clip(0, 1) * 255).round().astype('u1'), 'VEC4', 5121, True, 4)
    j = {'asset': {'version': '2.0'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': [0]}], 'nodes': [{'mesh': 0}],
      'meshes': [{'primitives': [{'attributes': prim, 'indices': acc(I.astype('<u2').ravel(), 'SCALAR', 5123), 'material': 0}]}], 'materials': [{'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0}}],
      'textures': [{'source': 0}], 'images': [{'bufferView': put(jpg), 'mimeType': 'image/jpeg'}], 'accessors': accs, 'bufferViews': views}
    while len(out) % 4: out.append(0)
    j['buffers'] = [{'byteLength': len(out)}]; s = json.dumps(j, separators=(',', ':')).encode(); s += b' ' * (-len(s) % 4)
    open(OUT, 'wb').write(struct.pack('<4sII', b'glTF', 2, 28 + len(s) + len(out)) + struct.pack('<I4s', len(s), b'JSON') + s + struct.pack('<I4s', len(out), b'BIN\0') + out); print(OUT, 'triangles', len(I), 'points', len(P), 'bytes', os.path.getsize(OUT))
