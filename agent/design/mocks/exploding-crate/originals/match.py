# Compares the old and the new exploding crates inside the running game, in a copy of it under /tmp. Run it under bin/reflect-chrome-slot:
#   python3 match.py <out folder> [port] [look]     `look` leaves the timing out
# On Sunder: the same view with the old crate and with each look, and the time a frame takes with the old and the new one in turn.
# In the Sandbox: the three looks side by side.
import base64, json, os, shutil, subprocess, sys, time, urllib.request
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *['..'] * 5)); OUT = sys.argv[1]; PORT = int(sys.argv[2]) if len(sys.argv) > 2 else 4263; T = f'/tmp/crate-match-{PORT}'; os.makedirs(OUT, exist_ok=True)
shutil.rmtree(T, ignore_errors=True); shutil.copytree(ROOT, T, ignore=shutil.ignore_patterns('node_modules', '.git', '.hot', 'agent', 'docs')); os.symlink(ROOT + '/node_modules', T + '/node_modules')
def patch(file, *pairs):
    s = open(f'{T}/public/{file}').read()
    for a, b in pairs: assert a in s, a; s = s.replace(a, b, 1)
    open(f'{T}/public/{file}', 'w').write(s)
patch('game.js', ('  function frame(now) {', '''  window.__g = { S, me, people, scene, camera, renderer, composer, gun, look(y, p) { yaw = y; pitch = p; }, get alive() { return alive; }, tell, connect: (n) => keep.connect(n), free() { loose = true; } };
  function frame(now) {'''))
patch('crates.js', ('  crateModel(world, S.crates', '''  const feet = S.crates.map((b) => new THREE.Vector3((b.min[0] + b.max[0]) / 2, b.min[1], (b.min[2] + b.max[2]) / 2));
  window.__c = { looks: {}, ready: false, show(which, camera) { const o = which === 'old'; for (const x of meshes) x.visible = o; for (const [k, l] of Object.entries(this.looks)) { if (k === which) l.model.frame(camera, size); else for (const x of l.group.children) x.visible = false; } if (!o) return this.looks[which].group.children.map((x) => x.visible ? x.count : 0); } };
  Promise.all(['chevron', 'shard', 'cradle'].map(async (k) => { const group = new THREE.Group(); world.add(group); __c.looks[k] = { group, model: await crateModel(group, feet, k) }; })).then(() => { __c.ready = true; });
  crateModel(world, S.crates'''), ('model?.frame(camera, size);', 'if (!window.__still) model?.frame(camera, size);'), ('model = made;', 'model = made; __c.mine = made;'))
patch('crate-model.js', ('  return { frame(camera, size) {', '  return { kinds, frame(camera, size) {'))
srv = subprocess.Popen(['node', 'server.js'], cwd=T, env={**os.environ, 'PORT': str(PORT), 'FILL': '6', 'ARENA_TTS': '/dev/null/none'}, stdout=open(f'/tmp/crate-match-{PORT}.log', 'w'), stderr=subprocess.STDOUT)
for _ in range(120):
    try: urllib.request.urlopen(f'http://127.0.0.1:{PORT}/health', timeout=2); break
    except Exception: time.sleep(.5)
GO = "([x, y, z, yaw, pitch]) => { const g = __g; g.free(); g.me.p = [x, y, z]; g.me.v = [0, 0, 0]; g.look(yaw, pitch); }"
try:
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        c = b.new_context(viewport={'width': 1440, 'height': 900}); c.add_init_script("try{localStorage.setItem('arena-muted','1')}catch(e){}"); p = c.new_page(); p.set_default_timeout(180000)
        p.on('pageerror', lambda e: print('PAGE', str(e)[:500], flush=True)); p.on('console', lambda m: print('CON', m.text[:300], flush=True) if m.type in ('error', 'warning') and 'GL Driver' not in m.text else None)
        p.goto(f'http://127.0.0.1:{PORT}/r/cratelook1'); p.wait_for_function('window.__g'); p.evaluate("__g.connect('Wanderer')"); p.wait_for_function('window.__g && __g.alive')
        def level(l): p.evaluate("(l) => __g.tell({ t: 'choose', id: l })", l); p.wait_for_timeout(7000); p.wait_for_function('window.__g && __g.alive'); p.evaluate("() => { __g.free(); document.querySelectorAll('#menu,#ui>form').forEach((e) => e.style.display = 'none'); }")
        level('sunder'); p.wait_for_function('window.__c?.ready && __c.mine'); p.evaluate("() => { window.__still = true; for (const k of Object.values(__c.mine.kinds)) k.visible = false; }")
        crates = p.evaluate("() => __g.S.crates.map((b) => b.min)"); print('crates', len(crates), flush=True)
        def at(i, off): # from `off` metres away, on whichever side has a free view
            return p.evaluate("""([i, off]) => { const S = __g.S, b = S.crates[i], m = [b.min[0] + .7, b.min[1] + .7, b.min[2] + .7]; let best = null;
              for (let a = 0; a < 16; a++) { const d = [Math.sin(a * Math.PI / 8 + .35), 0, Math.cos(a * Math.PI / 8 + .35)], q = [m[0] + d[0] * off, b.min[1] + .02, m[2] + d[2] * off], eye = [q[0], q[1] + S.EYE, q[2]], v = [m[0] - eye[0], m[1] - eye[1], m[2] - eye[2]], l = Math.hypot(...v), free = S.rayWorld(eye, v.map((x) => x / l)), room = S.rayWorld([q[0], q[1] + .5, q[2]], [0, -1, 0]);
                const score = Math.min(free, l - .9) - (room > .6 ? 50 : 0) + Math.min(S.rayWorld(eye, d), 3) * .2; if (!best || score > best.score) best = { score, spot: [...q, Math.atan2(d[0], d[2]), Math.atan2(v[1], Math.hypot(v[0], v[2]))] }; } return best.spot; }""", [i, off])
        for name, i, off in (('close', 0, 3.2), ('middle', 9, 7), ('far', 0, 16)):
            p.evaluate(GO, at(i, off)); p.wait_for_timeout(2500)
            d = p.evaluate("() => { const g = __g, out = {}; g.gun.visible = false; for (const w of ['old', 'chevron', 'shard', 'cradle']) { __c.show(w, g.camera); g.composer.render(); out[w] = g.renderer.domElement.toDataURL('image/jpeg', 0.93); } __c.show('chevron', g.camera); g.gun.visible = true; return out; }")
            for w, u in d.items(): open(f'{OUT}/{name}-{w}.jpg', 'wb').write(base64.b64decode(u.split(',')[1]))
        rows = []; spots = [] if 'look' in sys.argv else [at(i, 4) for i in range(0, len(crates), 2)] + p.evaluate("() => [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55].map((k) => __g.S.spawns[k % __g.S.spawns.length]).map((s) => [s[0], s[1] + .05, s[2], Math.atan2(s[0], s[2]), 0])")
        for n, s in enumerate(spots):
            p.evaluate(GO, s); p.wait_for_timeout(1000)
            rows.append(p.evaluate("""() => { const g = __g, gl = g.renderer.getContext(), px = new Uint8Array(4), r = { old: [], chevron: [] }, info = g.renderer.info; info.autoReset = false;
              const one = () => { info.reset(); const t = performance.now(); g.composer.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
              for (let n = 0; n < 5; n++) for (const w of n % 2 ? ['chevron', 'old'] : ['old', 'chevron']) { r.drawn = __c.show(w, g.camera) ?? r.drawn; one(); r[w].push(one()); r[w + 'Draws'] = info.render.calls; r[w + 'Triangles'] = info.render.triangles; }
              info.autoReset = true; const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1]; r.old = mid(r.old); r.chevron = mid(r.chevron); return r; }""")); rows[-1]['by a crate'] = n < (len(crates) + 1) // 2; print(rows[-1], flush=True)
        for where in (True, False) if rows else ():
            for q in ('old', 'chevron', 'oldDraws', 'chevronDraws', 'oldTriangles', 'chevronTriangles'): v = sorted(r[q] for r in rows if r['by a crate'] == where); print('by a crate' if where else 'at a start', q, 'mean', round(sum(v) / len(v), 1), 'median', round(v[len(v) // 2], 1), 'most', round(v[-1], 1))
        if rows: json.dump(rows, open(f'{OUT}/time.json', 'w'), indent=1)
        p.evaluate("() => { window.__still = false; }"); level('sandbox')
        for name, w, h in (('desktop', 1440, 900), ('ultrawide', 3440, 1440), ('portrait', 1080, 1920), ('phone', 390, 844)):
            p.set_viewport_size({'width': w, 'height': h}); p.evaluate(GO, [-27, 0.02, 57 if w > h else 60, 0, -0.03]); p.wait_for_timeout(3500); p.screenshot(path=f'{OUT}/sandbox-{name}.jpg', type='jpeg', quality=90)
        b.close()
finally: srv.terminate()
