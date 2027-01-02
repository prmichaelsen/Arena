// The match recorder, as server.js sees it. Everything sent to a room's players also goes to writer.js, which runs
// on a thread of its own and does all the work: packing, disk writes, deleting. The game only hands over text it had
// already made, so a slow or full disk costs the recording and never the game.
// Off unless ARENA_RECORD names a folder. See "Recording matches" in README.md.
import { Worker } from 'node:worker_threads';

const BEHIND = 3000; // messages the writer may be behind before new ones are dropped, about 50 s of one room

// `about(room)` gives { level, code, v }: what is being played there, and by which version of the game.
export function recorder(dir, about, limits) {
  const gate = new Int32Array(new SharedArrayBuffer(8)); // [messages the writer has finished, whether it has flushed]
  const known = new WeakSet();
  let sent = 0, dropped = 0, alive = true;
  const stop = (why) => { if (alive) console.error(`match recording stopped: ${why}`); alive = false; };
  const worker = new Worker(new URL('./writer.js', import.meta.url), { workerData: { dir, gate, limits }, resourceLimits: { maxOldGenerationSizeMb: 128 } });
  worker.on('error', (e) => stop(e.stack || e)); worker.on('exit', () => stop('its thread ended'));
  worker.unref();
  const pass = (m) => { worker.postMessage(m); sent = (sent + 1) | 0; };
  return {
    // `m` was sent to everyone in the room, and `s` is the same thing as text
    cast(room, m, s) {
      if (!alive || m.t === 'chat') return; // what people say to each other is not kept
      if (((sent - Atomics.load(gate, 0)) | 0) > BEHIND) { if (!dropped++) console.error('match recording is behind; leaving out what does not fit'); return; }
      if (dropped) { console.error(`match recording left out ${dropped} messages`); dropped = 0; }
      try {
        const at = Date.now(), first = !known.has(room);
        // the level goes along whenever it can have changed: a new match may have another mode, and `dials` changes its speeds and sizes
        if (first || ['level', 'code', 'start', 'dials'].includes(m.t)) { known.add(room); pass({ room: room.code, at, about: JSON.stringify(about(room)), first, restored: first ? room.restored : undefined }); }
        if (m.t !== 'level' && m.t !== 'code') pass({ room: room.code, at, s });
      } catch (e) { stop(e.stack); }
    },
    // Puts what is still in memory on disk, for when the server is about to exit. Waits for it, at most `ms`; false if the
    // writer does not answer by then, stuck on a disk that hangs. A normal exit would wait for it for ever.
    flush(ms = 1500) {
      if (!alive) return true;
      Atomics.store(gate, 1, 0); pass({ flush: true });
      return Atomics.wait(gate, 1, 0, ms) !== 'timed-out';
    },
  };
}
