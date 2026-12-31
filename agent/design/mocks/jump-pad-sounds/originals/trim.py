# Cut the lead-in, fade the end and match loudness; writes ../<name>.wav for each name given (default: the first five). Uses Chromium to decode mp3.
import base64, os, sys
from playwright.sync_api import sync_playwright
HERE = os.path.dirname(os.path.abspath(__file__))
JS = r"""async b64 => {
  const raw = Uint8Array.from(atob(b64), c => c.charCodeAt(0));
  const a = await new OfflineAudioContext(2, 1, 44100).decodeAudioData(raw.buffer);
  const ch = [a.getChannelData(0), a.getChannelData(a.numberOfChannels > 1 ? 1 : 0)];
  let peak = 0; for (const c of ch) for (const v of c) peak = Math.max(peak, Math.abs(v));
  const W = 441, env = [];
  for (let i = 0; i + W <= a.length; i += W) { let s = 0; for (let j = i; j < i + W; j++) s += (ch[0][j] ** 2 + ch[1][j] ** 2) / 2; env.push(Math.sqrt(s / W)); }
  const top = Math.max(...env);
  const first = Math.max(0, env.findIndex(e => e > top * 0.15) - 1);
  let last = env.length - 1; while (last > first && env[last] < top * 0.03) last--;
  const from = first * W, len = Math.min((last - first + 1) * W, 66150);
  // loudness: RMS of the loudest 300 ms, held under a peak ceiling
  let loud = 0; for (let i = first; i < first + len / W; i++) { const s = env.slice(i, i + 30); loud = Math.max(loud, Math.sqrt(s.reduce((t, e) => t + e * e, 0) / 30)); }
  const gain = Math.min(0.2 / loud, 0.95 / peak);
  const out = new DataView(new ArrayBuffer(44 + len * 4));
  const str = (o, s) => [...s].forEach((c, i) => out.setUint8(o + i, c.charCodeAt(0)));
  str(0, 'RIFF'); out.setUint32(4, 36 + len * 4, true); str(8, 'WAVEfmt '); out.setUint32(16, 16, true); out.setUint16(20, 1, true); out.setUint16(22, 2, true);
  out.setUint32(24, 44100, true); out.setUint32(28, 176400, true); out.setUint16(32, 4, true); out.setUint16(34, 16, true); str(36, 'data'); out.setUint32(40, len * 4, true);
  const fade = Math.min(len >> 1, 15435);
  for (let i = 0; i < len; i++) { const f = Math.min(1, i / 88, (len - i) / fade); for (let c = 0; c < 2; c++) out.setInt16(44 + i * 4 + c * 2, Math.max(-1, Math.min(1, ch[c][from + i] * gain * f)) * 32767, true); }
  let bin = ''; const u = new Uint8Array(out.buffer); for (let i = 0; i < u.length; i += 32768) bin += String.fromCharCode(...u.subarray(i, i + 32768));
  const step = Math.max(1, Math.round(len / W / 20));
  const shape = []; for (let i = first; i < first + len / W; i += step) shape.push(Math.round(env[i] / top * 9));
  return { wav: btoa(bin), stats: { raw_s: +a.duration.toFixed(2), cut_s: +(from / 44100).toFixed(2), len_s: +(len / 44100).toFixed(2), peak: +peak.toFixed(2), gain: +gain.toFixed(2), shape: shape.join('') } };
}"""
with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/root/.cache/ms-playwright/chromium_headless_shell-1260/chrome-headless-shell-linux64/chrome-headless-shell', args=['--no-sandbox'])
    page = b.new_page()
    for n in sys.argv[1:] or ['spring', 'antigrav', 'aircannon', 'electric', 'thoom']:
        r = page.evaluate(JS, base64.b64encode(open(os.path.join(HERE, n + '.mp3'), 'rb').read()).decode())
        open(os.path.join(HERE, '..', n + '.wav'), 'wb').write(base64.b64decode(r['wav']))
        print(n, r['stats'])
    b.close()
