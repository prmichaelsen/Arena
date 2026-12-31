# Draws gun models from chosen sides. Run: python3 views.py jobs.json, where jobs.json is a list of
#   {"out": "a.png", "call": "view" or "held", ...arguments of that function in view.html}
# Paths in "url" start at the repo's root. Needs Playwright and `npm ci`.
import base64, functools, http.server, json, os, sys, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(os.path.abspath(__file__)), *['..'] * 5))
class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self): # /old/guns.js: the same guns with the models from before the remake
        if self.path != '/old/guns.js': return super().do_GET()
        d = ''.join(l for l in open(ROOT + '/public/guns.js') if '`${id}-2`' not in l and 'gravity-3' not in l).encode(); self.send_response(200); self.send_header('content-type', 'text/javascript'); self.end_headers(); self.wfile.write(d)
def run(jobs):
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        b = pw.chromium.launch(args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'])
        p = b.new_page(viewport={'width': 1600, 'height': 1000}); p.set_default_timeout(120000)
        p.on('pageerror', lambda e: print('PAGE', str(e)[:500], flush=True)); p.on('console', lambda m: print('CON', m.text[:300], flush=True) if m.type == 'error' else None)
        p.goto(f'http://127.0.0.1:{srv.server_port}/{os.path.relpath(os.path.dirname(os.path.abspath(__file__)), ROOT)}/view.html'); p.wait_for_function('window.ready')
        for j in jobs:
            j = dict(j); out, call = j.pop('out'), j.pop('call', 'view')
            d = p.evaluate(f'(j) => window.{call}(j)', j); os.makedirs(os.path.dirname(os.path.abspath(out)), exist_ok=True); open(out, 'wb').write(base64.b64decode(d.split(',')[1]))
        b.close()
    srv.shutdown()
if __name__ == '__main__': run(json.load(open(sys.argv[1])))
