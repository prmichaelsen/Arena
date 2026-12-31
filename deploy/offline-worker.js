// Cloudflare Worker on arena.us.org/*: passes everything to the server, and answers with the
// offline page when the machine itself cannot be reached (Caddy covers a stopped game process).
const PAGE = `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Arena</title>
<style>body { margin: 0; min-height: 100vh; display: grid; place-content: center; background: #05060d; color: #fff; font: 600 20px/1.3 ui-monospace, Menlo, Consolas, monospace; text-align: center }</style>
<p>The server is offline.</p></html>`;
const DOWN = new Set([502, 503, 504, 520, 521, 522, 523, 524, 525, 526, 530]);
const offline = () => new Response(PAGE, { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });

export default {
  async fetch(request) {
    try {
      const socket = request.headers.get('upgrade') === 'websocket';
      const res = await fetch(request, socket ? {} : { signal: AbortSignal.timeout(10000) });
      return DOWN.has(res.status) ? offline() : res;
    } catch { return offline(); }
  },
};
