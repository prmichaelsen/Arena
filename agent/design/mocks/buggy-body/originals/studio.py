# Pictures of the buggy with nothing else about, drawn by the game's own files: exact flat views, or from any side.
# Several pictures in one run, with + between them, take one turn of the box's two Chromes.
#   uv run --with pillow --with playwright --with pyyaml python studio.py <what, a list with commas: body, gun, wheels, rider> <out.png> <view> [view ...] [-w <checkout>] [-s <pixels>]
# view: left, front, back, top, under, or x:y:z of the camera in metres (it looks at the middle). Several views make one picture, two across.
import io, os, sys, mimetypes
sys.path.insert(0, '/mnt/ext/reflection')
from agent.lib import chrome_slots; chrome_slots.install()
from playwright.sync_api import sync_playwright
from PIL import Image
HERE = os.path.dirname(os.path.abspath(__file__)); a = sys.argv[1:]; ROOT = os.path.abspath(HERE + '/../../../../..'); SIZE = 1024
if '-w' in a: i = a.index('-w'); ROOT = a[i + 1]; del a[i:i + 2]
if '-s' in a: i = a.index('-s'); SIZE = int(a[i + 1]); del a[i:i + 2]
jobs = [[]]; [jobs.append([]) if x == '+' else jobs[-1].append(x) for x in a]
PAGE = '''<!doctype html><body style="margin:0"><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js","three/addons/":"/node_modules/three/examples/jsm/"}}</script><script type="module">
import * as THREE from 'three'; import * as G from '/public/garage.js'; import * as V from '/public/vehicles.js'; import { fetchModel } from '/public/stands.js'; import * as M from '/public/soldier.js';
const r = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(); r.setSize(%d, %d); document.body.append(r.domElement); r.setClearColor(0xd6d8dc);
scene.add(new THREE.HemisphereLight(0xffffff, 0x9a9da6, 2.2)); const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-4, 9, -6); scene.add(sun);
const look = G.model('buggy'); scene.add(look.g); look.glow.color.set(0x37e0ff);
let rider; { const gltf = await fetchModel('soldier'); const p = rider = new THREE.Group(), at = V.KINDS.buggy.seats[0]; p.position.set(...at); scene.add(p); const s = M.soldier(gltf, p, new THREE.Color(0x37e0ff), {}); s.show('rocket', null, true); for (let i = 0; i < 40; i++) s.update(0.05, at, 0, 0, 1, false); }
await new Promise((f) => setTimeout(f, 2500)); look.block?.frame(9);
window.shot = (v, what) => { look.gun.visible = what.includes('gun'); look.wheels.forEach((w) => (w.hub.visible = what.includes('wheels'))); rider.visible = what.includes('rider'); look.frame.children.forEach((x) => { if (x !== look.gun) x.visible = what.includes('body'); });
  const at = { left: [-9, 1.2, 0], front: [0, 1.2, -9], back: [0, 1.2, 9], top: [0, 9, 0], under: [0, -7, 0] }[v], flat = !!at, p = at ?? v.split(':').map(Number);
  const c = flat ? new THREE.OrthographicCamera(-2.6, 2.6, 2.6, -2.6, 0.1, 30) : new THREE.PerspectiveCamera(30, 1, 0.1, 60); if (v === 'top' || v === 'under') c.up.set(1, 0, 0); c.position.set(...p); c.lookAt(0, flat ? (v === 'top' || v === 'under' ? 0 : 1.2) : 0.95, 0); r.render(scene, c); }; window.ready = true;
</script>''' % (SIZE, SIZE)
def serve(route):
    path = route.request.url.split('http://studio.test')[1].split('?')[0]
    if path == '/': return route.fulfill(body=PAGE, content_type='text/html')
    f = ROOT + path
    if not os.path.isfile(f): f = '/mnt/ext/worktrees/arenacraft-worker-buggy-body' + path if path.startswith('/node_modules') else f
    if not os.path.isfile(f): return route.fulfill(status=404)
    b = open(f, 'rb').read()
    if path == '/public/garage.js': b = b.replace(b'\nfunction model(kind)', b'\nexport function model(kind)')
    route.fulfill(body=b, content_type='text/javascript' if f.endswith('.js') else mimetypes.guess_type(f)[0] or 'application/octet-stream')
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); p = b.new_page(viewport={'width': SIZE, 'height': SIZE})
    p.on('pageerror', lambda e: print('PAGE', e)); p.on('console', lambda m: print('CON', m.text[:300]) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None); p.route('http://studio.test/**', serve)
    p.goto('http://studio.test/'); p.wait_for_function('window.ready', timeout=60000)
    for what, out, *views in jobs:
        ims = []
        for v in views: p.evaluate('([v, w]) => shot(v, w)', [v, what.split(',')]); ims.append(Image.open(io.BytesIO(p.screenshot())).convert('RGB'))
        across = 1 if len(ims) == 1 else 2; sheet = Image.new('RGB', (SIZE * across, SIZE * ((len(ims) + across - 1) // across)), (214, 216, 220)); [sheet.paste(im, (i % across * SIZE, i // across * SIZE)) for i, im in enumerate(ims)]; sheet.save(out, quality=92); print(out, sheet.size)
    b.close()
