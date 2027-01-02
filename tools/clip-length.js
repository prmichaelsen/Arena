// How many seconds an mp3 of one constant bit rate lasts, counted in frames (MPEG 1 layer III, as the announcer's recordings are).
const KBPS = [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320], HZ = [44100, 48000, 32000];
export function clip(b) {
  let at = b.toString('latin1', 0, 3) === 'ID3' ? 10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9]) : 0, secs = 0;
  while (at + 4 <= b.length && b[at] === 0xff && (b[at + 1] & 0xfe) === 0xfa) {
    const hz = HZ[(b[at + 2] >> 2) & 3], size = Math.floor(144000 * KBPS[b[at + 2] >> 4] / hz) + ((b[at + 2] >> 1) & 1); at += size; secs += 1152 / hz;
  }
  return secs;
}
