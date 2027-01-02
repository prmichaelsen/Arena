// Hands requests for /replay to a thread of its own (worker.js), so that unpacking a recording never costs the running game a frame.
import { Worker } from 'node:worker_threads';

export function door(dir, root) {
  const open = new Map(); let n = 0, worker = null;
  const begin = () => {
    worker = new Worker(new URL('./worker.js', import.meta.url), { workerData: { dir, root }, resourceLimits: { maxOldGenerationSizeMb: 768 } });
    worker.unref();
    worker.on('message', ({ id, ...answer }) => { open.get(id)?.(answer); open.delete(id); });
    const gone = (e) => { if (e) console.error(`replays: ${e.stack || e}`); worker = null; for (const f of open.values()) f({ status: 503, body: 'the replays have stopped; try again' }); open.clear(); };
    worker.on('error', gone); worker.on('exit', () => { if (worker) gone(); });
  };
  begin(); // at once, as it makes the key the first time
  return async (req, res) => {
    const say = (status, type, body, cache = 'no-store') => { res.writeHead(status, { 'content-type': type, 'cache-control': cache, 'referrer-policy': 'no-referrer', 'x-robots-tag': 'noindex' }); res.end(body); };
    if (req.method !== 'GET') return say(405, 'text/plain', 'only GET');
    if (open.size > 200) return say(503, 'text/plain', 'too much at once');
    if (!worker) begin(); // it stopped
    const id = ++n, got = await new Promise((done) => { open.set(id, done); worker.postMessage({ id, url: req.url, key: req.headers['x-replay-key'] }); });
    say(got.status, got.type ?? 'text/plain', got.body, got.cache);
  };
}
