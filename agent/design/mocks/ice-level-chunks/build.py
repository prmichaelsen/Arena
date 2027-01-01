# @scry.entry
# id: code.arena-ice-level-pieces-builder~ea1366b9
# kind: code
# status: active
# weight: 0.5
# tags: ["topic:arena", "arena", "topic:level-design", "level-design", "ice-level", "blockout"]
# summary: >
#   Builds the seven rough pieces of ArenaCraft's ice level from plan.mjs with
#   manifold3d: an STL and a GLB for each, and puts the models and view.js into
#   the page that turns them (index.html). Also: blockout builder, cut ways out of a block, lid, roof left out of
#   the STL, resin, veins, figures.
# rationale: >
#   The pieces follow the plan's numbers, so a place that moves there moves here.
# applies: >
#   changing a rough piece of the ice level, moving something on its plan
# seeded_questions:
#   - "How are the ice level's rough pieces built?"
#   - "ice level STL build.py manifold3d"
# @scry.entry.end
"""Builds the seven rough pieces from ../../ice-level/plan.mjs.   python build.py   (needs numpy, manifold3d and node)"""
import base64
import json
import math
import os
import random
import subprocess
from pathlib import Path

from manifold3d import Manifold

from solids import box, chain, disc, eggs, figure, strip, sweep, turned, union, write_glb, write_stl

HERE = Path(__file__).parent
# The eggs below are only in these models, made on 2027-01-01 before the originator said that the creature has none: it is born as a live larva. Build none in the game.
READ = 'const p = await import(process.env.PLAN); console.log(JSON.stringify({ ways: p.ways, nests: p.nests, cavern: p.CAVERN, W: p.W, E: p.E }))'
plan = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', READ], env={**os.environ, 'PLAN': str((HERE / '../../ice-level/plan.mjs').resolve())}))
WAY = {}
for name, wide, pts, kind in plan['ways']:
    WAY.setdefault(name, []).append((wide, pts, kind))
W, E = plan['W'], plan['E']
SKY, ROOM, LOW = 40, 3.5, 1.3  # how high a way is cut: to the sky, for walking, for crawling


def way(name, high, less=0, i=0):
    wide, pts, _ = WAY[name][i]
    return sweep(pts, wide - 2 * less, high - less)


def ways(name, high, less=0):
    return union(way(name, high, less, i) for i in range(len(WAY[name])))


def begins(pts, r):
    """The same way, but level until it is r metres from its first point: a base's floor stays flat up to its edge."""
    (x0, z0, y0), (x1, z1, _) = pts[:2]
    k = r / math.hypot(x1 - x0, z1 - z0)
    return [pts[0], [x0 + (x1 - x0) * k, z0 + (z1 - z0) * k, y0], *pts[1:]]


class Piece:
    def __init__(self, region):
        self.region, self.parts = region, []

    def add(self, name, solid, mat, lid=False):
        solid = solid ^ self.region
        if not solid.is_empty():
            self.parts.append((name, solid, mat, lid))

    def lidded(self, name, solid, mat, cutter):
        """What lies inside the cutter is the lid: it can be lifted off on the page, and is not in the STL."""
        self.add(name, solid - cutter, mat)
        self.add(name, solid ^ cutter, mat, True)


def ribs(volume, grown, step, lo, hi, axis):
    """Resin arches round a way, every `step` metres along x (0) or z (1)."""
    out = []
    at = lo
    while at < hi:
        out.append(box(at, at + 0.6, -200, 200, -30, 30) if axis == 0 else box(-200, 200, at, at + 0.6, -30, 30))
        at += step
    return (grown - volume) ^ union(out)


def piece1():  # a stretch of the north canyon with bridge 1
    p = Piece(box(-50, 16, -90, -26, -3, 16))
    canyon, high = way('north canyon', SKY), [way('north shelf', SKY), way('bridge 1, open', SKY), way('west crust', SKY)]
    grown = [sweep(WAY[n][0][1], WAY[n][0][0] + 1, SKY) for n in ('north shelf', 'bridge 1, open', 'west crust')]
    p.add('ice', box(-50, 16, -90, -26, -3, 12) - canyon, 'ice')
    p.add('ridges', box(-50, 16, -90, -26, 12, 15) - sweep(WAY['north canyon'][0][1], 24, SKY) - union(grown), 'ice')
    p.add('canyon floor', way('north canyon', 0.15), 'snow')
    p.add('ledges', (union(high) ^ box(-50, 16, -90, -26, 12, 12.15)) - canyon, 'snow')
    mid = -41 - 30 * 14 / 34  # where the canyon's middle runs under the bridge
    arch = disc(0, 0, -5, 1, 10, 48).rotate((0, 90, 0)).scale((1, 14.5, 9.5)).translate((-14, -mid, 1.4))
    span = strip([-14, -85, 4], [-14, -32, 4], 8, 8) ^ canyon
    p.add('bridge 1', span - arch, 'ice')
    p.add('bridge floor', strip([-14, -85, 12], [-14, -32, 12], 8, 0.15) ^ canyon, 'snow')
    for x, z, w, d, h, yaw, tilt in [(-34, -62, 5, 4, 3.4, 25, 8), (-29.5, -66, 3, 3, 2, 50, 0), (-2, -47, 6, 3.5, 2.8, -30, 10), (4, -40, 3.5, 3.5, 4.4, 15, -6), (-22, -52, 4, 2.5, 1.8, 70, 0), (-46, -55, 4, 5, 3, 10, 5)]:
        p.add('fallen ice', turned(x, z, h / 2 - 0.3, w, d, h, yaw, tilt) ^ box(-60, 30, -99, 0, 0, 20), 'fallen')
    p.add('figures', union([figure(-10, -50, 0.15), figure(-14, -58, 12.15), figure(-36, -52, 0.15)]), 'figure')
    return p


def piece2():  # bridge 3: a closed tunnel over the canyon, in the east half
    p = Piece(box(27, 69, -90, -27, -2, 18))
    canyon, name = way('north canyon', SKY), 'bridge 3, a tunnel'
    line = [[48, -79, 12], [48, -40, 12]]
    open_ = [way('north shelf', SKY), way('east crust', SKY), sweep([[48, -85, 12], [48, -79, 12]], 7, SKY), sweep([[48, -40, 12], [48, -34, 12]], 7, SKY)]
    p.add('ice', box(27, 69, -90, -27, -2, 12) - canyon, 'ice-east')
    p.add('ridges', box(27, 69, -90, -27, 12, 15) - sweep(WAY['north canyon'][0][1], 24, SKY) - union(open_) - strip(*line, 9, SKY), 'ice-east')
    p.add('canyon floor', way('north canyon', 0.15), 'snow')
    p.add('ledges', (union(open_) ^ box(27, 69, -90, -27, 12, 12.15)) - canyon, 'snow')
    inside = strip([48, -80, 12], [48, -39, 12], 6, ROOM)
    windows = union(box(40, 56, z, z + 6, 12.9, 15.0) for z in (-69.5, -61.5, -53.5, -45.5))
    tube = strip([48, -79, 10.8], [48, -40, 10.8], 7.2, ROOM + 1.8) - inside
    p.lidded('bridge 3', tube - windows, 'ice-east', box(27, 69, -90, -27, 15.2, 20))
    p.add('thin ice', tube ^ windows, 'pane')
    p.add('bridge floor', strip([48, -79, 12], [48, -40, 12], 6, 0.12), 'floor')
    outer = strip([48, -79, 10.3], [48, -40, 10.3], 8.2, ROOM + 2.8) - strip([48, -79.5, 10.8], [48, -39.5, 10.8], 7.2, ROOM + 1.8)
    arches = outer ^ union(box(30, 66, z, z + 0.8, 0, 30) for z in (-79, -71.5, -63.5, -55.5, -47.5, -40.8))
    p.lidded('resin', arches, 'resin', box(27, 69, -90, -27, 15.2, 20))
    p.add('eggs', union([eggs(53.5, -82, 12, 5, R), eggs(42.5, -37.5, 12, 5, R), eggs(44.2, -78, 15, 3, R)]), 'egg')
    for s in (-1, 1):  # veins that hold it to the walls
        p.add('veins', union([chain([[48 + s * 3.8, -72, 11], [48 + s * 7, -75.5, 8], [48 + s * 9, -77, 3]], 0.5), chain([[48 + s * 3.8, -46, 11], [48 + s * 6, -42, 8], [48 + s * 8, -40, 3]], 0.5)]), 'resin')
    p.add('figures', union([figure(47.2, -58.5, 12.12), figure(49, -50.5, 12.12), figure(50, -84, 12.15)]), 'figure')
    return p


def piece3():  # the west ramp into the labyrinth, its first junctions, a pane overhead and one in a wall
    p = Piece(box(-90, -12, 26, 68, -12, 4))
    ramp, tunnels, canyon = way('west mouth', ROOM), ways('labyrinth', ROOM), way('south canyon', SKY)
    shaft, window = box(-29, -25, 42, 48, -7, 0.1), box(-40, -28.5, 48.6, 51.4, -9.2, -7.4)
    block = box(-90, -12, 26, 68, -12, 4) - ramp - tunnels - canyon - shaft - window - way('crouch tunnel 1', LOW)
    lid = box(-90, -12, 26, 68, -6.6, 5) - box(-90, -62, 26, 68, -12, 5)
    p.lidded('ice', block, 'ice', lid)
    p.lidded('canyon floor', way('south canyon', 0.15) - ramp - shaft, 'snow', lid)
    p.add('ramp', way('west mouth', 0.12), 'floor')
    p.add('labyrinth floor', ways('labyrinth', 0.12), 'floor')
    p.add('thin ice', union([box(-29, -25, 42, 48, -0.5, 0), box(-34.9, -34.4, 48.6, 51.4, -9.2, -7.4)]), 'pane')
    p.add('figures', union([figure(-76, 53, 0.15), figure(-54, 42.4, -7.5), figure(-46, 40, -9.88), figure(-27, 45, -9.88), figure(-26.3, 46, 0.02), figure(-38.9, 50, -9.88)]), 'figure')
    return p


def piece4():  # the cavern with both bridges and both nests, half glacier, half nest
    c = plan['cavern']
    p = Piece(box(-36, 48, -37, 37, -18, 19))
    hole = disc(0, 0, -30, 1, 34, 64).scale((c['rx'], c['rz'], 1)).translate((c['x'], 0, 0)) 
    dome = Manifold.sphere(1, 64).scale((c['rx'], c['rz'], c['roof'] - 4)).translate((c['x'], 0, 4))
    air = hole + dome
    doors = union([way('west approach', 5), way('east approach', 5), sweep(WAY['labyrinth'][0][1][:2], 4, ROOM), way('north stair', ROOM), box(-1, 5, -36, -20, 1, 4), way('north canyon', SKY), way('crouch tunnel 2', LOW)])
    block = box(-36, 48, -37, 37, -18, 19) - air - doors
    lid = box(-40, 50, -40, 40, 5.2, 20)
    west, east = box(-40, c['x'], -40, 40, -30, 30), box(c['x'], 50, -40, 40, -30, 30)
    p.lidded('ice west', block ^ west, 'ice', lid)
    p.lidded('ice east', block ^ east, 'ice-east', lid)
    p.add('thin ice', box(-1, 5, -29.6, -29.1, 1, 4), 'pane')
    big, low = strip([-28, 0, -1.5], [40, 0, -1.5], 10, 1.5), strip([6, -29, -11.3], [6, 29, -11.3], 8, 1.3)
    haunch = [strip([-28, 0, -6], [-20, 0, -2], 7, 1.5), strip([40, 0, -6], [32, 0, -2], 7, 1.5)]
    p.add('big bridge', big + union(haunch), 'ice')
    p.add('big bridge floor', strip([-36, 0, 0], [48, 0, 0], 10, 0.12), 'snow')
    p.add('lower bridge', low, 'ice')
    p.add('lower bridge floor', strip([6, -29, -10], [6, 29, -10], 8, 0.12), 'floor')
    for n in plan['nests']:
        (x, z, y), (w, d) = n['p'], n['size']
        s = 1 if z > 0 else -1
        shelf = box(x - w / 2, x + w / 2, min(z - s * d / 2, z + s * 6), max(z - s * d / 2, z + s * 6), y - 0.8, y)
        foot = strip([x, z + s * 6, y - 4.5], [x, z, y - 1.2], 2.4, 0.9)
        p.add(n['name'], (shelf + foot), 'fallen')
    rng = random.Random(4)
    veins, glow = [], []
    for k in range(15):  # up the wall of the east half
        t = -1.45 + 2.9 * k / 14 + rng.uniform(-0.05, 0.05)
        pts = []
        for j in range(7):
            y = -17 + j * 3.6
            t += rng.uniform(-0.07, 0.07)
            pts.append([c['x'] + (c['rx'] - 0.1) * math.cos(t), (c['rz'] - 0.1) * math.sin(t), y])
        (glow if k % 4 == 2 else veins).append(chain([q for q in pts if q[2] < 5], 0.45 if k % 4 != 2 else 0.25))
    keep = union([way('east approach', 5, 0), sweep(WAY['labyrinth'][0][1][:2], 4, ROOM), way('north stair', ROOM)])
    p.add('veins', (union(veins) ^ east) - keep, 'resin')
    p.add('glowing veins', (union(glow) ^ east) - keep, 'amber')
    door = (strip([35, 0, -0.6], [38.5, 0, -0.6], 14, 6.6) - strip([30, 0, 0], [45, 0, 0], 12, 5))
    p.lidded('resin arch', door, 'resin', lid)
    p.add('eggs', union([eggs(33, 5.8, -1, 5, R), eggs(33.5, -6, -1, 5, R), eggs(9, 25.5, -10.6, 4, R)]), 'egg')
    p.add('figures', union([figure(6, 0, 0.12), figure(-20, 2, 0.12), figure(6, 14, -9.88), figure(24, -20.4, 2), figure(-12, 20.4, -4)]), 'figure')
    return p


def piece5():  # crouch tunnel 1, cut open along its middle
    wide, line, _ = WAY['crouch tunnel 1'][0]
    (ax, az, _), (bx, bz, _) = line[0], line[-1]
    flat = math.hypot(line[1][0] - ax, line[1][1] - az), math.hypot(line[2][0] - ax, line[2][1] - az)  # the slope lies between
    l = ((bx - ax) ** 2 + (bz - az) ** 2) ** 0.5
    ux, uz = (bx - ax) / l, (bz - az) / l
    at = lambda d, y=0, off=0: [ax + ux * d - uz * off, az + uz * d + ux * off, y]
    p = Piece(strip(at(-7, -13), at(l + 4, -13), 13, 19.5))
    tunnel = way('crouch tunnel 1', LOW)
    air = union([tunnel, way('west approach', 5), ways('labyrinth', ROOM)])
    block = strip(at(-7, -13), at(l + 4, -13), 13, 19.5) - air
    front = strip(at(-20, -20, 10), at(l + 20, -20, 10), 20, 40)  # the half nearer to whoever looks from the south-west
    p.lidded('ice', block, 'ice', front)
    p.add('approach floor', way('west approach', 0.12), 'snow')
    p.add('labyrinth floor', ways('labyrinth', 0.12), 'floor')
    p.add('tunnel floor', sweep(line, wide, 0.06), 'floor')
    f = lambda d: (lambda q: figure(q[0], q[1], -10 * (d - flat[0]) / (flat[1] - flat[0]) + 0.06, 1.0))(at(d))
    p.add('figures', union([figure(*at(-3.5)[:2], 0.12), f(11), f(20), f(30), figure(bx + 1.0, bz + 1.5, -9.88)]), 'figure')
    return p


def piece6():  # the west base: a shelf under the open sky
    p = Piece(box(-115, -68, -34, 46, -2, 15))
    r = 11
    leg = lambda name, wide, high: sweep(begins(WAY[name][0][1], r - 1.5), wide or WAY[name][0][0], high)
    cuts = [disc(W[0], W[1], 6, r, SKY), leg('north canyon', 0, SKY), leg('south canyon', 0, SKY), leg('north shelf', 0, SKY), leg('west approach', 0, 5)]
    shelf = disc(W[0], W[1], -2, r - 1.5, 8)
    p.add('ice', (box(-115, -68, -34, 46, -2, 12) - union(cuts)) + shelf, 'ice')
    grown = union([disc(W[0], W[1], 6, r + 1.5, SKY), sweep(WAY['north canyon'][0][1], 23, SKY), sweep(WAY['south canyon'][0][1], 23, SKY), sweep(WAY['north shelf'][0][1], 8, SKY)])
    p.add('ridges', box(-115, -68, -34, 46, 12, 15) - grown, 'ice')
    p.add('ways down', union([leg('north canyon', 0, 0.15), leg('south canyon', 0, 0.15), leg('west approach', 0, 0.15), leg('north shelf', 0, 0.15)]) - disc(W[0], W[1], -2, r - 1.5, 8.16), 'snow')
    p.add('shelf', disc(W[0], W[1], 6, r - 1.5, 0.16), 'floor')
    p.add('low walls', union([turned(-90.5, 3.5, 6.6, 0.8, 5, 1.3, 30), turned(-91, 15.5, 6.6, 0.8, 5, 1.3, -35), turned(-103, 1.5, 7.2, 3, 2.5, 2.4, 20), turned(-102, 18, 7.0, 2.5, 2.5, 2, 50)]), 'fallen')
    p.add('flag stand', disc(W[0], W[1], 6, 1.2, 0.5) + disc(W[0], W[1], 6, 0.12, 4.5), 'pink')
    p.add('figures', union([figure(-95, 12, 6.16), figure(-88, -30, 0.3), figure(-78, 6.5, 3.15), figure(-105, -22, 8.9)]), 'figure')
    return p


def piece7():  # the east base: a hall in the ice, in the nest's half
    p = Piece(box(68, 115, -38, 32, -2, 15))
    hall, r = disc(E[0], E[1], 0, 12.5, 6.5), 12.5
    over = disc(E[0], E[1], 6.5, r + 1, 8.5)
    cuts = union([way('north canyon', SKY), way('south canyon', SKY), way('south shelf', SKY)]) - over - (disc(E[0], E[1], 0, r + 1, 20) - hall)
    doors = union([way('north canyon', 5), way('south canyon', 5), way('east approach', 5), sweep(begins(WAY['south shelf'][0][1][-3:][::-1], 5), 5, 3.4)])
    block = (box(68, 115, -38, 32, -2, 12) - union([cuts, hall, doors])) + (over ^ box(68, 115, -38, 32, 0, 12))
    top = begins(WAY['south shelf'][0][1][-3:][::-1], 5)
    legs = []
    for (x0, z0, y0), (x1, z1, y1) in zip(top, top[1:]):
        legs.append(Manifold.batch_hull([disc(x0, z0, -2, 2.5, y0 + 2), disc(x1, z1, -2, 2.5, y1 + 2)]))
    ramp = union(legs) - disc(E[0], E[1], -2, 5, 30)
    block = block + ramp
    p.add('ramp floor', sweep(top[1:], 5, 0.12) - disc(E[0], E[1], -2, 5, 30), 'snow')
    lid = box(60, 120, -40, 40, 5.2, 20) ^ disc(E[0], E[1], 0, r + 2.5, 30)
    p.lidded('ice', block, 'ice-east', lid)
    p.add('hall floor', disc(E[0], E[1], 0, r, 0.14) - ramp, 'floor')
    p.add('ways', union([way('north canyon', 0.12), way('south canyon', 0.12), way('east approach', 0.12)]) - disc(E[0], E[1], -1, r, 3) - ramp, 'snow')
    ring = (disc(E[0], E[1], 0, r + 0.3, 6.5) - disc(E[0], E[1], -1, r - 0.5, 9)) - doors
    spokes = union(turned(E[0], E[1], 3, 0.9, 40, 8, a) for a in range(0, 180, 20))
    p.lidded('resin', ring ^ spokes, 'resin', box(60, 120, -40, 40, 5.2, 20))
    p.add('eggs', union([eggs(92.5, -2.5, 0, 6, R), eggs(108.5, -18, 0, 6, R), eggs(98, -33, 0, 4, R)]), 'egg')
    p.add('cover', union([turned(95, -14, 0.9, 3, 1.2, 1.8, 20), turned(104, -5.5, 0.7, 1.2, 3, 1.4, 10)]), 'fallen')
    p.add('flag stand', disc(E[0], E[1], 0, 1.2, 0.5) + disc(E[0], E[1], 0, 0.12, 4.5), 'cyan')
    p.add('figures', union([figure(98, -10, 0.14), figure(90, -27, 0.12), figure(77, -13, 0.12), figure(109, 13.5, 6.0), figure(96, 12, 0.12)]), 'figure')
    return p


NAMES = {'canyon': piece1, 'tunnel-bridge': piece2, 'labyrinth-entrance': piece3, 'cavern': piece4, 'crouch-tunnel': piece5, 'west-base': piece6, 'east-base': piece7}
if __name__ == '__main__':
    data = {}
    for name, make in NAMES.items():
        R = random.Random(7)
        p = make()
        (HERE / name).mkdir(exist_ok=True)
        whole = union(m for _, m, _, lid in p.parts if not lid)
        n = write_stl(HERE / name / f'{name}.stl', whole)
        glb = write_glb(HERE / name / f'{name}.glb', p.parts)
        x0, y0, z0, x1, y1, z1 = whole.bounding_box()
        data[name] = {'glb': base64.b64encode(glb).decode(), 'min': [x0, z0, -y1], 'max': [x1, z1, -y0]}
        print(f'{name:20} {n:6} triangles, {x1 - x0:.0f} by {y1 - y0:.0f} by {z1 - z0:.0f} m, {len(glb) // 1024} KB, status {whole.status()}')
    # the page holds its models and its script itself, because the dashboard shows it where it can load no file beside it
    page = (HERE / 'index.html').read_text()
    for slot, text in (('<script id="data">', 'window.PIECES = ' + json.dumps(data) + ';'), ('<script id="view" type="module">', (HERE / 'view.js').read_text().split('@scry.entry.end\n', 1)[1])):
        at = page.index(slot) + len(slot)
        page = page[:at] + '\n' + text + '\n' + page[page.index('</script>', at):]
    (HERE / 'index.html').write_text(page)
