# Compares the old and the new bomb inside the running game, in a copy of it under /tmp. Run it under bin/reflect-chrome-slot:
#   uv run --with playwright --with pillow python3 match.py <out folder> [port] [look]     `look` leaves the timing out
# In a Bomb match on Orbit with bots: the same view with the old case and with the model, lamp bright and dark, and the time a frame takes
# with each in turn. looks.jpg puts the pictures side by side.
import base64, io, json, math, os, shutil, subprocess, sys, time, urllib.request
from PIL import Image
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *['..'] * 5)); OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 4663; T = f'/tmp/bomb-match-{PORT}'; os.makedirs(OUT, exist_ok=True)
shutil.rmtree(T, ignore_errors=True); shutil.copytree(ROOT, T, ignore=shutil.ignore_patterns('node_modules', '.git', '.hot', 'agent', 'docs')); os.symlink(ROOT + '/node_modules', T + '/node_modules')
def patch(file, *pairs):
    s = open(f'{T}/public/{file}').read()
    for a, b in pairs: assert a in s, a; s = s.replace(a, b, 1)
    open(f'{T}/public/{file}', 'w').write(s)
patch('game.js', ('  function frame(now) {', '''  window.__g = { THREE, bombModel, S, me, people, scene, camera, renderer, composer, gun, look(y, p) { yaw = y; pitch = p; }, get alive() { return alive; }, get gm() { return gm; }, get mode() { return mode; }, tell, connect: (n) => keep.connect(n), free() { loose = true; } };
  function frame(now) {'''), ("import * as S from './shared.js';", "import * as S from './shared.js';\nimport { bombModel } from './bomb-model.js';"))
SETUP = """async (spots) => { const { THREE, scene, bombModel } = __g, all = { old: [], new: [] };
  function charge() { const g = new THREE.Group(), lamp = new THREE.MeshBasicMaterial({ color: 0xffa030 }); // the case the game had until 2026-12-31
    g.add(new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.5).translate(0, 0.21, 0), new THREE.MeshPhongMaterial({ color: 0x2b303c, emissive: 0x15181f, shininess: 40 })), new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.07, 0.54).translate(0, 0.3, 0), lamp), new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 8).translate(0, 0.5, 0), lamp)); g.userData = { lamp }; return g; }
  for (const p of spots) for (const [k, make] of [['old', charge], ['new', bombModel]]) { const g = make(); g.position.set(...p); g.visible = false; scene.add(g); all[k].push(g); await g.userData.ready; }
  window.__b = { show(which, n, hot) { for (const k of ['old', 'new']) all[k].forEach((g, i) => { g.visible = k === which && i === n; g.userData.lamp.color.set(hot ? 0xffe2b0 : 0xff5a14); }); } }; }"""
srv = subprocess.Popen(['node', 'server.js'], cwd=T, env={**os.environ, 'PORT': str(PORT), 'FILL': '6', 'ARENA_TTS': '/dev/null/none'}, stdout=open(f'/tmp/bomb-match-{PORT}.log', 'w'), stderr=subprocess.STDOUT)
for _ in range(120):
    try: urllib.request.urlopen(f'http://127.0.0.1:{PORT}/health', timeout=2); break
    except Exception: time.sleep(.5)
GO = "([x, y, z, yaw, pitch]) => { const g = __g; g.free(); g.me.p = [x, y, z]; g.me.v = [0, 0, 0]; g.look(yaw, pitch); }"
def view(spot, off, turn): x, y, z = spot; d = (math.sin(turn), math.cos(turn)); return [x + d[0] * off, y, z + d[1] * off, turn, -math.atan2(1.35, off)]
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        c = b.new_context(viewport={'width': 1440, 'height': 900}); c.add_init_script("try{localStorage.setItem('arena-muted','1')}catch(e){}"); p = c.new_page(); p.set_default_timeout(120000)
        p.on('pageerror', lambda e: print('PAGE', str(e)[:500], flush=True)); p.on('console', lambda m: print('CON', m.text[:300], flush=True) if m.type in ('error', 'warning') and 'GL Driver' not in m.text else None)
        p.goto(f'http://127.0.0.1:{PORT}/r/bomblook1'); p.wait_for_function('window.__g'); p.evaluate("__g.connect('Wanderer')"); p.wait_for_function('window.__g && __g.alive')
        p.evaluate("__g.tell({ t: 'mode', id: 'bomb' })"); p.wait_for_timeout(6000); p.wait_for_function("window.__g && __g.alive"); print('mode', p.evaluate('[__g.mode, JSON.stringify(__g.gm)]'), flush=True)
        p.evaluate("() => { __g.free(); document.querySelectorAll('#menu,#ui>form').forEach((e) => e.style.display = 'none'); }")
        spots = [[-39, 0, 0], [18, 0, 0], [0, 0, 39], [-24, 0, -15]]; p.evaluate(SETUP, spots); rows = []
        for name, off, turn in (('close', 1.3, .6), ('defuse', 2.2, -.5), ('middle', 5, .9), ('far', 14, .9)):
            p.evaluate(GO, view(spots[0], off, turn)); p.wait_for_timeout(2500)
            d = p.evaluate("""() => { const g = __g, out = []; g.gun.visible = false; for (const [w, hot] of [['old', 1], ['old', 0], ['new', 1], ['new', 0]]) { __b.show(w, 0, hot); g.composer.render(); out.push(g.renderer.domElement.toDataURL('image/jpeg', 0.95)); } g.gun.visible = true; return out; }""")
            ims = [Image.open(io.BytesIO(base64.b64decode(u.split(',')[1]))) for u in d]; w, h = (900, 700) if off < 3 else (640, 500); row = Image.new('RGB', (3600, 700))
            for i, im in enumerate(ims): row.paste(im.crop(((1440 - w) // 2, (900 - h) // 2, (1440 + w) // 2, (900 + h) // 2)).resize((900, 700), Image.LANCZOS), (i * 900, 0))
            row.save(f'{OUT}/{name}.jpg', quality=90); rows.append(row)
        s = Image.new('RGB', (2000, 389 * len(rows))); [s.paste(r.resize((2000, 389), Image.LANCZOS), (0, i * 389)) for i, r in enumerate(rows)]; s.save(f'{OUT}/looks.jpg', quality=88)
        t = []
        for n, spot in enumerate(spots if 'look' not in sys.argv else []):
            for off, turn in ((1.6, .6), (4, 2.2), (9, 4)):
                p.evaluate(GO, view(spot, off, turn)); p.wait_for_timeout(800)
                t.append(p.evaluate("""(n) => { const g = __g, gl = g.renderer.getContext(), px = new Uint8Array(4), r = { old: [], new: [] }, info = g.renderer.info; info.autoReset = false;
                  const one = () => { info.reset(); const t = performance.now(); g.composer.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
                  for (let k = 0; k < 7; k++) for (const w of k % 2 ? ['new', 'old'] : ['old', 'new']) { __b.show(w, n, 1); one(); r[w].push(one()); r[w + 'Draws'] = info.render.calls; r[w + 'Triangles'] = info.render.triangles; }
                  info.autoReset = true; const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1]; r.old = mid(r.old); r.new = mid(r.new); return r; }""", n)); t[-1]['off'] = off; print(t[-1], flush=True)
        for q in ('old', 'new', 'oldDraws', 'newDraws', 'oldTriangles', 'newTriangles') if t else (): v = sorted(r[q] for r in t); print(q, 'mean', round(sum(v) / len(v), 1), 'median', round(v[len(v) // 2], 1), 'most', round(v[-1], 1))
        if t: json.dump(t, open(f'{OUT}/time.json', 'w'), indent=1)
        b.close()
finally: srv.terminate()
