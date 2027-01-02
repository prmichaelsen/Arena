// Plays a recording into a game: gives it, at the right moments, what the players were sent. Knows nothing of the page or of
// three.js, so the tests run it in Node (replay/test.js). A recording is a row of pieces of about 5 s, each complete by itself.
//
//   rec      what the server says is in it: { pieces: [{ at, end, level, commit, code }], kills, who, versions }
//   source   { piece(i), level(hash) }: both give a promise of text
//   stage    { fetch(commit), enter(commit, hash, level), send(message), at(time) }: the game that is being played into
import { decode } from '../../record/decode.js';

const GAP = 1000; // ms without a picture: nobody was playing, and the replay goes straight on
const AHEAD = 3; // pieces fetched before they are needed
const STAYS = ['who', 'left', 'over', 'dials']; // events that still matter when you come in later

export const message = (x) => {
  if (x.event) return x.event;
  const other = {}; for (const k in x.other) if (x.other[k] !== null) other[k] = x.other[k];
  return { t: 's', now: x.at, items: x.items, ps: x.ps, ...other };
};

export class Player {
  constructor(rec, source, stage) {
    Object.assign(this, { rec, source, stage, pos: 0, i: 0, next: 0, state: 'waiting', why: '', frames: [], ready: new Map(), busy: 0, on: -1 });
    let at = 0;
    this.starts = rec.pieces.map((p, i) => { const s = at, q = rec.pieces[i + 1], on = q ? q.at - p.at : 0; at += q && q.at >= p.end && q.at - p.end < GAP ? on : p.end - p.at; return s; });
    this.length = at;
  }
  ends(i) { return this.starts[i + 1] ?? this.length; }
  place(pos) { let i = this.starts.length - 1; while (i > 0 && this.starts[i] > pos) i--; return i; }
  get time() { return this.rec.pieces[this.i].at + this.pos - this.starts[this.i]; } // when it was, on the server
  posOf(time) { const i = this.rec.pieces.findLastIndex((p) => p.at <= time); return i < 0 ? 0 : Math.min(this.ends(i), this.starts[i] + time - this.rec.pieces[i].at); }
  version(i) { const p = this.rec.pieces[i]; return this.rec.versions[`${p.commit} ${p.code}`] ?? { ok: false, why: 'its version of the game is not known' }; }
  plays(from) { for (let i = from; i < this.rec.pieces.length; i++) if (this.version(i).ok) return i; return -1; } // the first piece from here on that can be played

  prepare(i) {
    if (this.ready.has(i)) return this.ready.get(i);
    const p = this.rec.pieces[i], v = this.version(i), slot = { done: null };
    slot.promise = (v.ok ? Promise.all([this.source.piece(i), this.source.level(p.level.hash), this.stage.fetch(p.commit)])
      .then(([text, level]) => ({ items: [...decode(text)], level }), (e) => ({ failed: String(e?.message ?? e) })) : Promise.resolve({ refused: v.why }))
      .then((got) => { slot.done = got; if (got.failed) this.ready.delete(i); return got; });
    this.ready.set(i, slot);
    return slot;
  }
  ahead() {
    for (let i = this.i; i <= Math.min(this.i + AHEAD, this.rec.pieces.length - 1); i++) this.prepare(i);
    for (const k of this.ready.keys()) if (k < this.i - 2 || k > this.i + AHEAD + 2) this.ready.delete(k);
  }
  cannot(got) { this.state = got.refused ? 'refused' : 'failed'; this.why = got.refused ?? got.failed; }

  async seek(pos) {
    const mine = ++this.busy; this.pos = Math.max(0, Math.min(this.length, pos)); this.i = this.place(this.pos); this.state = 'waiting'; this.on = -1; this.frames = [];
    const got = await this.prepare(this.i).promise; if (mine !== this.busy) return;
    if (!got.items) { this.cannot(got); return; }
    const t = this.time, p = this.rec.pieces[this.i];
    this.begin(got, true);
    for (this.next = 0; this.next < got.items.length && got.items[this.next].at <= t; this.next++) { const x = got.items[this.next]; if (x.ps || STAYS.includes(x.event.t)) this.feed(x); }
    this.stage.at(Math.max(t, p.at)); this.state = 'ready'; this.ahead();
  }
  // Into the piece at hand. A game that comes in here, or that has just been started because the version is another, knows nobody yet.
  begin(got, fresh) {
    const p = this.rec.pieces[this.i], other = p.commit !== this.commit; this.on = this.i; this.next = 0; this.commit = p.commit;
    this.stage.at(p.at); this.stage.enter(p.commit, p.level.hash, got.level);
    const key = (fresh || other) && got.items.find((x) => x.ps); if (!key) return;
    this.stage.send({ t: 'hi', id: 0, v: 0, room: key.room, level: JSON.parse(got.level) });
    this.stage.send({ t: 's', now: key.at, items: key.items, ps: [], cars: [] }); // so that nothing is left of a later moment
    this.stage.send({ t: 'who', ps: key.who });
  }
  feed(x) { this.stage.at(x.at); if (x.ps) { this.frames.push(x); if (this.frames.length > 12) this.frames.shift(); } this.stage.send(message(x)); }

  // Goes on by `ms`; gives how far it came, which is less when something is not there yet, cannot be played, or it is over.
  advance(ms) {
    if (this.on < 0 || this.state === 'ended') return 0;
    const from = this.pos, to = Math.min(this.length, from + ms);
    for (;;) {
      if (this.on !== this.i) { // into the next piece
        const got = this.prepare(this.i).done; if (!got) { this.state = 'waiting'; break; }
        if (!got.items) { this.cannot(got); break; }
        this.begin(got); this.ahead();
      }
      this.state = 'ready';
      const { items } = this.ready.get(this.i).done, last = this.i === this.rec.pieces.length - 1;
      this.pos = Math.min(to, this.ends(this.i)); const t = this.time;
      while (this.next < items.length && (items[this.next].at <= t || (!last && this.pos === this.ends(this.i)))) this.feed(items[this.next++]);
      this.stage.at(t);
      if (this.pos < this.ends(this.i)) break;
      if (last) { this.state = 'ended'; break; }
      this.i++; if (this.pos >= to && !this.ready.get(this.i)?.done) break;
    }
    return this.pos - from;
  }

  // Where a fighter is at a time, between the two pictures on either side of it
  where(id, t) {
    let a = null, b = null;
    for (const f of this.frames) { if (f.at <= t || !a) a = f; if (f.at >= t) { b = f; break; } }
    const row = (f) => f?.ps.find((r) => r[0] === id), x = row(a); if (!x) return null;
    const y = row(b) ?? x, far = b && b.at > a.at ? Math.max(0, Math.min(1, (t - a.at) / (b.at - a.at))) : 0, k = Math.hypot(x[1] - y[1], x[2] - y[2], x[3] - y[3]) > 6 || x[9] !== y[9] ? 0 : far; // not across the map to where they start again
    const turn = (p, q) => p + Math.atan2(Math.sin(q - p), Math.cos(q - p)) * k;
    return { p: [1, 2, 3].map((i) => x[i] + (y[i] - x[i]) * k), yaw: turn(x[4], y[4]), pitch: x[5] + (y[5] - x[5]) * k, hp: x[6], frags: x[7], dead: !!x[9], away: !!x[10], low: !!x[12] };
  }
}
