# Draws the old trigger, the one made of cylinders and boxes, flat from four sides with a short straight stub of cable: block.png,
# what paint.py has redrawn. Needs Playwright; run it under a Chrome slot:
#   bin/reflect-chrome-slot run -- .venv/bin/python block.py
import base64, functools, http.server, io, os, threading
from PIL import Image
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.abspath(HERE + '/../../../../..')
VIEW = '''<!doctype html><script type="importmap">{"imports":{"three":"/node_modules/three/build/three.module.js"}}</script><script type="module">
import * as THREE from 'three'; const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), s = new THREE.Scene(); s.background = new THREE.Color(0xd8dade);
s.add(new THREE.HemisphereLight(0xffffff, 0x9098a8, 2.4)); const l = new THREE.DirectionalLight(0xffffff, 1.6); l.position.set(1, 2, 1.5); s.add(l);
const steel = new THREE.MeshLambertMaterial({ color: 0x3a3d45 }), rubber = new THREE.MeshLambertMaterial({ color: 0x24262b }), pink = new THREE.MeshBasicMaterial({ color: 0xff2f8f }), add = (g, m) => s.add(new THREE.Mesh(g, m));
const box = (x, y, z, l, h, w) => new THREE.BoxGeometry(l, h, w).translate(x, y, z), rod = (x, y, z, r, l) => new THREE.CylinderGeometry(r, r, l, 32).rotateX(Math.PI / 2).translate(x, y, z);
add(new THREE.CylinderGeometry(0.03, 0.026, 0.15, 32).translate(0.005, -0.06, 0), rubber); add(box(-0.005, 0.03, 0, 0.1, 0.05, 0.07), steel); add(box(-0.062, -0.055, 0, 0.012, 0.13, 0.02), steel); add(box(-0.03, -0.125, 0, 0.07, 0.012, 0.02), steel);
add(rod(0.01, 0.03, -0.045, 0.024, 0.03), steel); add(rod(0.01, 0.03, -0.105, 0.016, 0.09), rubber); for (let i = 0; i < 9; i++) add(rod(0.01, 0.03, -0.067 - i * 0.01, 0.0175, 0.004), rubber);
add(new THREE.CylinderGeometry(0.024, 0.024, 0.018, 32).translate(-0.005, 0.063, 0), pink); add(box(-0.033, -0.03, 0, 0.016, 0.05, 0.02), pink); for (const z of [1, -1]) add(box(-0.005, 0.03, z * 0.037, 0.085, 0.018, 0.014), pink);
window.draw = (d, up, at) => { const c = new THREE.OrthographicCamera(-0.14, 0.14, 0.14, -0.14, 0.01, 50); c.up.set(...up); c.position.set(...d).multiplyScalar(5).add(new THREE.Vector3(...at)); c.lookAt(...at); gl.setSize(1024, 1024); gl.render(s, c); return gl.domElement.toDataURL('image/png'); }; window.ready = 1;</script>'''
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
web = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); threading.Thread(target=web.serve_forever, daemon=True).start()
sheet = Image.new('RGB', (2048, 2048)); at = [0, -.03, 0]; mid = [0, -.03, -.045]
with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); p = b.new_page(); p.on('pageerror', lambda e: print(e))
    p.route('**/block', lambda r: r.fulfill(body=VIEW, content_type='text/html')); p.goto(f'http://127.0.0.1:{web.server_port}/block'); p.wait_for_function('window.ready')
    for i, a in enumerate((([0, 0, 1], [0, 1, 0], at), ([0, 0, -1], [0, 1, 0], at), ([1, 0, 0], [0, 1, 0], mid), ([0, 1, 0], [-1, 0, 0], mid))): # its left side, its right side, its back, from above with the front up
        sheet.paste(Image.open(io.BytesIO(base64.b64decode(p.evaluate('(a) => draw(...a)', list(a)).split(',')[1]))).convert('RGB'), (i % 2 * 1024, i // 2 * 1024))
    b.close()
sheet.save(f'{HERE}/block.png'); print('drawn')
