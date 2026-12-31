# Pictures of Vantage V2 and of the same views of Vantage, out of the running game, in a copy of it under /tmp. Run it under bin/reflect-chrome-slot:
#   python3 shoot.py <out folder> <port> [level,level] [view ...]
import base64, os, shutil, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *['..'] * 5)); OUT, PORT = sys.argv[1], int(sys.argv[2]); T = f'/tmp/v2-shoot-{PORT}'; os.makedirs(OUT, exist_ok=True)
LEVELS = sys.argv[3].split(',') if len(sys.argv) > 3 else ['vantage2', 'vantage']; W, H = (int(v) for v in os.environ.get('SIZE', '1440x900').split('x'))
VIEWS = { # name: where the eye is, what it looks at, field of view
  'overview': ((150, 95, 175), (0, -8, 10), 60), 'whole': ((262, 18, 118), (0, -30, 0), 62), 'below': ((190, -70, 190), (0, -20, 0), 60), 'bridge': ((34, 1.7, 66), (4, 7, 50), 90), 'walkway': ((72, 12.9, 95), (0, 9, 95), 90), 'square': ((95, 13.4, 84), (95, 11, 40), 90),
  'lounge': ((42, 1.7, 80), (57, -1.5, 66), 90), 'lounge2': ((108, 1.7, 131), (88, -1, 116), 90), 'under': ((108, 1.7, 24), (92, 6, -4), 90), 'edge': ((30, 0.8, 134.5), (75, -11, 140), 90), 'edge2': ((132, 1.7, 100), (138, -4, 60), 90), 'corner': ((120, 1.7, 128), (98, 9, 92), 90),
  'claw': ((48.5, 0.8, 135.6), (58.5, -3, 140.5), 95), 'fromclaw': ((56.9, 0.7, 138.7), (36, -9, 140), 95),
  'down': ((60, 0.8, 135.6), (80, -9, 143), 95), 'out': ((96, 14, 60), (150, -12, 90), 80), 'inlounge': ((54, 0.8, 74), (30, 3.5, 60), 90), 'plaza': ((20, 1.7, 16), (60, 6, 6), 90),
  'tower': ((-15.5, 9.7, -4), (2, 13.5, 4), 90), 'base': ((0, 1.7, 72), (0, 6, 95), 90), 'nest': ((84, 13.7, 88), (103, 17, 103), 90), 'fromnest': ((104, 19.7, 106), (0, 6, 40), 90), 'hill': ((-28, 1.7, 66), (-50, 4, 48), 90), 'court': ((-6, 1.7, 30), (-20, -4, 42), 90), 'stairs': ((56, 1.7, 98), (30, 5, 85), 90),
}
shutil.rmtree(T, ignore_errors=True); shutil.copytree(ROOT, T, ignore=shutil.ignore_patterns('node_modules', '.git', '.hot', 'agent', 'docs')); os.symlink(ROOT + '/node_modules', T + '/node_modules')
s = open(f'{T}/public/game.js').read(); a = '  function frame(now) {'; assert a in s
open(f'{T}/public/game.js', 'w').write(s.replace(a, '''  window.__g = { S, scene, camera, renderer, composer, space, gun, bloom, get alive() { return alive; }, tell, connect: (n) => keep.connect(n) };
''' + a, 1))
srv = subprocess.Popen(['node', 'server.js'], cwd=T, env={**os.environ, 'PORT': str(PORT), 'FILL': '0', 'ARENA_TTS': '/dev/null/none'}, stdout=open(f'{T}.log', 'w'), stderr=subprocess.STDOUT)
for _ in range(120):
    try: urllib.request.urlopen(f'http://127.0.0.1:{PORT}/health', timeout=2); break
    except Exception: time.sleep(.5)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        c = b.new_context(viewport={'width': W, 'height': H}); c.add_init_script("try{localStorage.setItem('arena-muted','1')}catch(e){}"); p = c.new_page(); p.set_default_timeout(180000)
        p.on('pageerror', lambda e: print('PAGE', str(e)[:500], flush=True)); p.on('console', lambda m: print('CON', m.text[:400], flush=True) if m.type in ('error', 'warning') and 'GL Driver' not in m.text else None)
        p.goto(f'http://127.0.0.1:{PORT}/r/v2look'); p.wait_for_function('window.__g'); p.evaluate("__g.connect('Wanderer')"); p.wait_for_function('window.__g && __g.alive')
        for level in LEVELS:
            p.evaluate("(l) => __g.tell({ t: 'choose', id: l })", level); p.wait_for_timeout(9000); p.wait_for_function('window.__g && __g.alive')
            for name in sys.argv[4:] or VIEWS:
                eye, at, fov = VIEWS[name]
                d = p.evaluate("""([eye, at, fov]) => { const g = __g, cam = g.camera, info = g.renderer.info; g.gun.visible = false; const was = cam.fov; cam.fov = fov; cam.position.set(...eye); cam.lookAt(...at); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); g.space.position.copy(cam.position); info.autoReset = false; info.reset();
                  const t = performance.now(); g.composer.render(); const u = g.renderer.domElement.toDataURL('image/jpeg', 0.92), ms = performance.now() - t; info.autoReset = true; g.gun.visible = true; cam.fov = was; cam.updateProjectionMatrix(); return [u, info.render.calls, info.render.triangles, Math.round(ms)]; }""", [eye, at, fov])
                open(f'{OUT}/{name}-{level}.jpg', 'wb').write(base64.b64decode(d[0].split(',')[1])); print(level, name, 'draws', d[1], 'triangles', d[2], 'ms', d[3], flush=True)
        b.close()
finally: srv.terminate()
