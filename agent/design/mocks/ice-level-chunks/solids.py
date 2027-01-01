# @scry.entry
# id: code.arena-ice-level-pieces-solids~e5dc9e07
# kind: code
# status: active
# weight: 0.5
# tags: ["topic:arena", "arena", "topic:level-design", "level-design", "ice-level", "blockout"]
# summary: >
#   Shapes for rough level models with manifold3d, in a level's own coordinates:
#   ways with sloped floors, boxes, figures, veins and eggs, and writers for
#   binary STL and for GLB with colours. Also: sweep, strip, hull, write_stl,
#   write_glb, z up, y up.
# rationale: >
#   A rough model of a level needs the same few shapes each time.
# applies: >
#   making a rough 3D model of another level, writing an STL or GLB from
#   manifold3d
# seeded_questions:
#   - "How do I write a GLB from manifold3d?"
#   - "sweep a way through a block of ice"
# @scry.entry.end
"""Shapes for the rough pieces. Places are (x, z, y) as in plan.mjs: x east, z south, y up, in metres. A solid is kept with
its second axis pointing north, so that it is not mirrored, and z up, as an STL is printed."""
import json
import math
import struct

import numpy as np
from manifold3d import Manifold

SEG = 28


def disc(x, z, y, r, h, seg=SEG):
    return Manifold.cylinder(h, r, r, seg).translate((x, -z, y))


def sweep(pts, wide, high, seg=SEG):
    """What someone fills who walks along pts with a round footprint: floors slope between two heights."""
    d = [disc(x, z, y, wide / 2, high, seg) for x, z, y in pts]
    return Manifold.batch_boolean([Manifold.batch_hull([a, b]) for a, b in zip(d, d[1:])], ADD) if len(d) > 1 else d[0]


def strip(a, b, wide, high):
    """One straight leg with square ends."""
    (x0, z0, y0), (x1, z1, y1) = a, b
    l = math.hypot(x1 - x0, z1 - z0)
    nx, nz = -(z1 - z0) / l * wide / 2, (x1 - x0) / l * wide / 2
    return Manifold.hull_points(np.array([(x + s * nx, -(z + s * nz), y + h) for x, z, y in (a, b) for s in (1, -1) for h in (0, high)]))


def box(x0, x1, z0, z1, y0, y1):
    return Manifold.cube((x1 - x0, z1 - z0, y1 - y0)).translate((x0, -z1, y0))


def turned(x, z, y, w, d, h, yaw, tilt=0):
    return Manifold.cube((w, d, h), True).rotate((tilt, 0, yaw)).translate((x, -z, y))


def figure(x, z, y, tall=1.8):
    r = 0.35
    return Manifold.batch_hull([Manifold.sphere(r, 12).translate((x, -z, y + r)), Manifold.sphere(r, 12).translate((x, -z, y + tall - r))])


def chain(pts, r, seg=6):
    """A vein: a line of points with a thickness."""
    b = [Manifold.sphere(r * k, seg).translate((x, -z, y)) for (x, z, y), k in zip(pts, np.linspace(1, 0.5, len(pts)))]
    return Manifold.batch_boolean([Manifold.batch_hull([p, q]) for p, q in zip(b, b[1:])], ADD)


def eggs(x, z, y, n, rng):
    return Manifold.batch_boolean([Manifold.sphere(rng.uniform(0.4, 0.8), 14).scale((1, 1, 1.3)).translate((x + rng.uniform(-1.3, 1.3), -z + rng.uniform(-1.3, 1.3), y + 0.5)) for _ in range(n)], ADD)


def union(items):
    return Manifold.batch_boolean(list(items), ADD)


from manifold3d import OpType  # noqa: E402

ADD = OpType.Add

MATS = {  # colour, how much shows through (1: nothing), glow
    'ice': (0x58AFD2, 1, 0), 'ice-east': (0x6E8FA8, 1, 0), 'snow': (0xF1FAFF, 1, 0), 'floor': (0xBFE3F0, 1, 0), 'fallen': (0x8AD3EA, 1, 0),
    'resin': (0x35262F, 1, 0), 'amber': (0xFF9A2E, 1, 0.8), 'egg': (0xD9CDB6, 1, 0), 'pane': (0xD4F6FF, 0.38, 0.1),
    'figure': (0xFF4A12, 1, 0.5), 'pink': (0xFF70E4, 1, 0.5), 'cyan': (0x10C4EC, 1, 0.5),
}


def triangles(m):
    mesh = m.to_mesh()
    v = np.asarray(mesh.vert_properties)[:, :3]
    return v[np.asarray(mesh.tri_verts)]


def write_stl(path, m):
    t = triangles(m).astype('<f4')
    n = np.cross(t[:, 1] - t[:, 0], t[:, 2] - t[:, 0])
    n /= np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)
    rec = np.zeros(len(t), dtype=[('n', '<f4', 3), ('v', '<f4', (3, 3)), ('a', '<u2')])
    rec['n'], rec['v'] = n, t
    path.write_bytes(b'ArenaCraft ice level, rough piece, metres, z up'.ljust(80) + struct.pack('<I', len(t)) + rec.tobytes())
    return len(t)


def write_glb(path, parts):
    """parts: [(name, solid, material, lid)]. y up, as the game has it. Parts that are the lid have names that begin with "lid"."""
    blob, views, acc, meshes, nodes, mats = b'', [], [], [], [], []
    names = list(MATS)
    for n in names:
        c, a, glow = MATS[n]
        rgb = [((c >> s & 255) / 255) ** 2.2 for s in (16, 8, 0)]
        mats.append({'name': n, 'pbrMetallicRoughness': {'baseColorFactor': [*rgb, a], 'metallicFactor': 0, 'roughnessFactor': 0.85},
                     'emissiveFactor': [x * glow for x in rgb], **({'alphaMode': 'BLEND', 'doubleSided': True} if a < 1 else {})})
    for name, m, mat, lid in parts:
        mesh = m.to_mesh()
        v = np.asarray(mesh.vert_properties)[:, :3]
        v = np.stack([v[:, 0], v[:, 2], -v[:, 1]], 1).astype('<f4')
        i = np.asarray(mesh.tri_verts).astype('<u4').ravel()
        for data, target in ((v.tobytes(), 34962), (i.tobytes(), 34963)):
            views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data), 'target': target})
            blob += data
        acc += [{'bufferView': len(views) - 2, 'componentType': 5126, 'count': len(v), 'type': 'VEC3', 'min': v.min(0).tolist(), 'max': v.max(0).tolist()},
                {'bufferView': len(views) - 1, 'componentType': 5125, 'count': len(i), 'type': 'SCALAR'}]
        meshes.append({'primitives': [{'attributes': {'POSITION': len(acc) - 2}, 'indices': len(acc) - 1, 'material': names.index(mat)}]})
        nodes.append({'name': ('lid ' if lid else '') + name, 'mesh': len(meshes) - 1})
    head = json.dumps({'asset': {'version': '2.0', 'generator': 'ice-level-chunks/build.py'}, 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}],
                       'nodes': nodes, 'meshes': meshes, 'materials': mats, 'accessors': acc, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}).encode()
    head += b' ' * (-len(head) % 4)
    out = struct.pack('<III', 0x46546C67, 2, 28 + len(head) + len(blob)) + struct.pack('<II', len(head), 0x4E4F534A) + head + struct.pack('<II', len(blob), 0x004E4942) + blob
    path.write_bytes(out)
    return out
