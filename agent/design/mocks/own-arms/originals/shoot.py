# Pictures of your own view with every gun, out of the running game.  uv run --with pillow --with pyyaml --with playwright python shoot.py <out folder> [-g rocket,rail] [-t 0,1,n] [-s 1440x900] [-l sandbox] [-w <checkout>] [-z]
# --time 24: no pictures, but how long one frame takes with the arms and without them, the very same moment in turn, from that many starts of the map (with -l sunder and 10 fighters)
# -t: the team, magenta 0 or cyan 1, and n for free-for-all; -z: with the gun's zoom. Starts its own server from a copy of the checkout, with a door into the game.
import argparse, base64, os, shutil, subprocess, sys, time, urllib.request
sys.path.insert(0, '/mnt/ext/reflection')
from agent.lib import chrome_slots; chrome_slots.install()
from playwright.sync_api import sync_playwright
a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('-g', default='rocket,rail,shotgun,grenade,gravity,rifle,sniper,plasma,cone,laser,pulse,dash'); a.add_argument('-t', default='0,1,n'); a.add_argument('-s', default='1440x900'); a.add_argument('-l', default='sandbox'); a.add_argument('-w', default=os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../../../..')); a.add_argument('-z', action='store_true'); a.add_argument('-p', type=int, default=3979); a.add_argument('--time', type=int, default=0); a = a.parse_args()
os.makedirs(a.out, exist_ok=True); T = f'/tmp/own-arms-{a.p}'; shutil.rmtree(T, ignore_errors=True); shutil.copytree(a.w, T, ignore=shutil.ignore_patterns('node_modules', '.git', '.hot', 'agent', 'docs')); os.symlink(a.w + '/node_modules', T + '/node_modules')
g = open(T + '/public/game.js').read(); at = '  function frame(now) {'; assert at in g
door = '''  window.__g = { S, me, people, camera, scene, renderer, composer, gun, arms, look(y, p) { yaw = y; pitch = p; }, hold(w) { weapon = w; }, zoomed(n) { zooming = n; }, get alive() { return alive; }, tell, connect: (n) => keep.connect(n), free() { loose = true; } };\n'''
mine = 'armColour(people.get(myId)?.team, TEAMS)'; assert mine in g
open(T + '/public/game.js', 'w').write(g.replace(at, door + at, 1).replace(mine, 'armColour(window.__team, TEAMS)', 1)) # only the arms: a change of team in the list would put the first gun in your hands
srv = subprocess.Popen(['node', 'server.js'], cwd=T, env={**os.environ, 'PORT': str(a.p), 'FILL': '10' if a.time else '0', 'ARENA_TTS': '/dev/null/none'}, stdout=open(T + '.log', 'w'), stderr=subprocess.STDOUT)
try:
    for _ in range(120):
        try: urllib.request.urlopen(f'http://127.0.0.1:{a.p}/health', timeout=2); break
        except Exception: time.sleep(.5)
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist']); sizes = [tuple(map(int, s.split('x'))) for s in a.s.split(',')]
        c = b.new_context(viewport=dict(zip(('width', 'height'), sizes[0]))); c.add_init_script("try{localStorage.setItem('arena-muted','1')}catch(e){}"); p = c.new_page(); p.set_default_timeout(240000)
        p.on('pageerror', lambda e: print('PAGE', str(e)[:500], flush=True)); p.on('console', lambda m: print('CON', m.text[:300], flush=True) if m.type in ('error', 'warning') and 'GPU stall' not in m.text else None)
        p.goto(f'http://127.0.0.1:{a.p}/r/ownarms1'); p.wait_for_function('window.__g'); p.evaluate("__g.connect('Wanderer')"); p.wait_for_function('window.__g && __g.alive')
        p.evaluate("(l) => __g.tell({ t: 'choose', id: l })", a.l); p.wait_for_timeout(7000); p.wait_for_function('window.__g && __g.alive')
        p.evaluate("() => { __g.free(); document.querySelectorAll('#menu,#ui>form').forEach((e) => e.style.display = 'none'); }"); p.wait_for_timeout(4000)
        if a.time:
            import json, statistics; rows = []; p.wait_for_timeout(8000); guns = a.g.split(',')
            for k in range(a.time):
                p.evaluate("([k, id]) => { const g = __g, s = g.S.spawns[k * 5 % g.S.spawns.length]; g.free(); g.hold(id); window.__team = k % 2; g.me.p = [s[0], s[1] + 0.05, s[2]]; g.me.v = [0, 0, 0]; g.look(Math.atan2(s[0], s[2]), 0); }", [k, guns[k % len(guns)]]); p.wait_for_timeout(1200)
                rows.append(p.evaluate('''() => { const g = __g, gl = g.renderer.getContext(), px = new Uint8Array(4), arms = g.arms, info = g.renderer.info, r = { arms: arms.visible && g.gun.visible, without: [], with: [] }; info.autoReset = false;
                  const one = () => { info.reset(); const t = performance.now(); g.composer.render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); return performance.now() - t; };
                  for (let n = 0; n < 8; n++) for (const w of n % 2 ? ['with', 'without'] : ['without', 'with']) { arms.visible = w === 'with'; if (!n) one(); r[w].push(one()); r[w + 'Draws'] = info.render.calls; r[w + 'Triangles'] = info.render.triangles; }
                  arms.visible = true; info.autoReset = true; r.people = g.people.size; const mid = (a) => a.sort((x, y) => x - y)[a.length >> 1]; r.with = mid(r.with); r.without = mid(r.without); return r; }''')); print(rows[-1], flush=True)
            rows = [r for r in rows if r['arms'] and r['withTriangles'] - r['withoutTriangles'] >= 8000]; print(len(rows), 'moments with the arms in view')
            for q in ('without', 'with', 'withoutDraws', 'withDraws', 'withoutTriangles', 'withTriangles'): print(q, 'median', round(statistics.median(r[q] for r in rows), 2), 'mean', round(statistics.mean(r[q] for r in rows), 2))
            print('with against without, moment by moment: median', round(statistics.median(r['with'] / r['without'] for r in rows), 4)); json.dump(rows, open(a.out + '/time.json', 'w'), indent=1); sizes = []
        for size in sizes:
            p.set_viewport_size(dict(zip(('width', 'height'), size))); p.wait_for_timeout(1500)
            for gun in a.g.split(','):
                for t in a.t.split(','):
                    p.evaluate("([gun, t, z]) => { const g = __g; g.free(); g.hold(gun); window.__team = t === 'n' ? undefined : +t; g.me.v = [0, 0, 0]; g.look(0, -0.02); g.zoomed(z ? 1 : 0); }", [gun, t, a.z]); p.wait_for_timeout(1300 if a.z else 700)
                    p.screenshot(path=f"{a.out}/{gun}-{ {'0': 'magenta', '1': 'cyan', 'n': 'alone'}[t] }{'-zoom' if a.z else ''}{'' if size == sizes[0] else '-%dx%d' % size}.jpg", quality=88, type='jpeg')
        b.close()
finally: srv.terminate()
