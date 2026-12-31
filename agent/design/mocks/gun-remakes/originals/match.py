# Compares the old and the remade guns inside the running game. Run: python3 match.py <out folder> look|time [port]
#   look: in the Sandbox, each gun in your hands and lying on the map, old and new from the very same spot
#   time: on Sunder with 9 bots, the same frozen moment is drawn with the old and the new guns in turn
import json, os, shutil, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *['..'] * 5)); OUT, WHAT = sys.argv[1:3]; PORT = int(sys.argv[3]) if len(sys.argv) > 3 else 3985; T = f'/tmp/gun-match-{PORT}'
GUNS = ['gravity', 'rail', 'rocket', 'shotgun', 'grenade', 'rifle', 'sniper']; os.makedirs(OUT, exist_ok=True)
shutil.rmtree(T, ignore_errors=True); shutil.copytree(ROOT, T, ignore=shutil.ignore_patterns('node_modules', '.git', '.hot', 'agent', 'docs')); os.symlink(ROOT + '/node_modules', T + '/node_modules')
g = open(T + '/public/game.js').read(); at = '  function frame(now) {'; assert at in g
g = g.replace(at, '''  window.__g = { S, me, people, scene, camera, renderer, composer, guns, gun, itemMeshes: () => itemMeshes, look(y, p) { yaw = y; pitch = p; }, hold(w) { weapon = w; }, get alive() { return alive; }, tell, connect: (n) => keep.connect(n), free() { loose = true; } };
''' + at, 1); open(T + '/public/game.js', 'w').write(g)
SWAP = '''async (ids) => { const { GLTFLoader } = await import('three/addons/loaders/GLTFLoader.js'); const g = __g, pairs = [];
  for (const id of ids) await new Promise((ok, no) => new GLTFLoader().load(`/assets/gun-${id}.glb`, (f) => f.scene.traverse((x) => { if (x.isMesh) { const s = g.guns[id === 'gravity' ? 'gravity-3' : id + '-2']; if (!s?.map) throw Error('not loaded ' + id); pairs.push({ id, a: { shape: x.geometry, map: x.material.map }, b: { shape: s.shape, map: s.map, far: s.far } }); ok(); } }), undefined, no));
  window.__swap = (old) => { let n = 0; g.scene.traverse((x) => { if (!x.isLOD) return; const [u, v] = x.children; for (const p of pairs) if (u.geometry === p.a.shape || u.geometry === p.b.shape) { const q = old ? p.a : p.b; u.geometry = q.shape; v.geometry = q.far ?? q.shape; u.material.map = u.material.emissiveMap = q.map; n++; const held = x.parent.parent, lit = [x.parent.children[1], ...(held.parent?.userData.gun === held ? held.parent.children.filter((r) => r.geometry?.type === 'TorusGeometry') : [])]; for (const { material: m } of lit) { const u = m.userData; if (old) { u.lifted ??= m.color.clone(); m.color.set(g.S.WEAPONS[p.id].colour); } else if (u.lifted) { m.color.copy(u.lifted); u.lifted = null; } } } }); return n; }; }'''
srv = subprocess.Popen(['node', 'server.js'], cwd=T, env={**os.environ, 'PORT': str(PORT), 'FILL': '10' if WHAT == 'time' else '0', 'ARENA_TTS': '/dev/null/none'}, stdout=open(f'/tmp/gun-match-{PORT}.log', 'w'), stderr=subprocess.STDOUT)
for _ in range(120):
    try: urllib.request.urlopen(f'http://127.0.0.1:{PORT}/health', timeout=2); break
    except Exception: time.sleep(.5)
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        c = b.new_context(viewport={'width': 1440, 'height': 900}); c.add_init_script("try{localStorage.setItem('arena-muted','1')}catch(e){}"); p = c.new_page(); p.set_default_timeout(180000)
        p.on('pageerror', lambda e: print('PAGE', str(e)[:500], flush=True)); p.on('console', lambda m: print('CON', m.text[:300], flush=True) if m.type == 'error' else None)
        p.goto(f'http://127.0.0.1:{PORT}/r/gunlook1'); p.wait_for_function('window.__g'); p.evaluate("__g.connect('Wanderer')"); p.wait_for_function('window.__g && __g.alive')
        p.evaluate("(l) => __g.tell({ t: 'choose', id: l })", 'sandbox' if WHAT == 'look' else 'sunder'); p.wait_for_timeout(7000); p.wait_for_function('window.__g && __g.alive')
        p.evaluate(SWAP, GUNS); p.evaluate("() => { __g.free(); document.querySelectorAll('#menu,#ui>form').forEach((e) => e.style.display = 'none'); }")
        if WHAT == 'look':
            for id in GUNS:
                spot = p.evaluate("(id) => { const i = __g.S.items.findIndex((x) => x.gun === id); return i < 0 ? null : __g.S.items[i].p; }", id)
                for how in ('hand', 'map'):
                    if how == 'map' and not spot: print(id, 'does not lie on this map'); continue
                    x, y, z = spot or [0, 0, 44]
                    p.evaluate("([id, x, y, z, how]) => { const g = __g; g.free(); g.hold(how === 'map' ? 'dash' : id); g.me.p = how === 'map' ? [x, y, z - 2.6] : [x, y, z - 14]; g.me.v = [0, 0, 0]; g.look(how === 'map' ? Math.PI : 0, how === 'map' ? -0.32 : 0); }", [id, x, y, z, how]); p.wait_for_timeout(1500)
                    d = p.evaluate("""([id, how]) => { const g = __g, out = []; if (how === 'map') { g.gun.visible = false; const i = g.S.items.findIndex((x) => x.gun === id); g.itemMeshes()[i].rotation.y = 0.9; } g.scene.updateMatrixWorld();
                      for (const old of [true, false]) { __swap(old); g.composer.render(); out.push(g.renderer.domElement.toDataURL('image/jpeg', 0.93)); } return out; }""", [id, how])
                    import base64
                    for k, name in enumerate(('old', 'new')): open(f'{OUT}/{id}-{how}-{name}.jpg', 'wb').write(base64.b64decode(d[k].split(',')[1]))
            p.evaluate("() => __swap(false)"); p.screenshot(path=f'{OUT}/page.png')
        else:
            p.wait_for_timeout(15000); rows = []
            for k in range(24): # each moment from another start of the map, looking to the middle
                p.evaluate("([k, id]) => { const g = __g, s = g.S.spawns[k * 5 % g.S.spawns.length]; g.free(); g.hold(id); g.me.p = [s[0], s[1] + 0.05, s[2]]; g.me.v = [0, 0, 0]; g.look(Math.atan2(s[0], s[2]), 0); }", [k, GUNS[k % 7]]); p.wait_for_timeout(1200)
                rows.append(p.evaluate("""() => { const g = __g, gl = g.renderer.getContext(), px = new Uint8Array(4), r = { old: [], new: [] }, info = g.renderer.info; info.autoReset = false;
                  const one = () => { info.reset(); const t = performance.now(); g.composer.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
                  for (let n = 0; n < 5; n++) for (const w of n % 2 ? ['new', 'old'] : ['old', 'new']) { r.guns = __swap(w === 'old'); one(); r[w].push(one()); r[w + 'Draws'] = info.render.calls; r[w + 'Tris'] = info.render.triangles; }
                  __swap(false); info.autoReset = true; r.people = g.people.size; const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1]; r.old = mid(r.old); r.new = mid(r.new); return r; }""")); print(rows[-1], flush=True)
            for q in ('old', 'new', 'oldDraws', 'newDraws', 'oldTris', 'newTris'): v = sorted(r[q] for r in rows); print(q, 'mean', round(sum(v) / len(v), 2), 'median', round(v[len(v) // 2], 2), 'most', round(v[-1], 2))
            json.dump(rows, open(f'{OUT}/time.json', 'w'), indent=1); p.screenshot(path=f'{OUT}/sunder.png')
        b.close()
finally: srv.terminate()
