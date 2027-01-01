# Cuts the chosen takes to the length of a dash (420 ms and its end) and brings them to one loudness: python3 cut.py [name ...]
# Only comet is in the game; the others were candidates and are cut again by name.
# Loudness is the loudest 400 ms as the ear weighs it (EBU R 128, ffmpeg). At the 0.7 game.js plays it at, LEVEL is -20,
# the middle of the guns' own shots: sniper -13, shotgun -17, rail and rocket -23, plasma -26. The synthesised dash is -30.
import array, os, re, subprocess, sys, wave
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, '../../../../../assets/dash')
RATE, LEVEL = 44100, -17
CUTS = {  # the take, where it starts and how long it is (s), how long it fades out
    'blade': ('blade-2', 0, 0.40, 0.08), 'void': ('void-1', 0.06, 0.34, 0.03), 'crossbow': ('crossbow-2', 0, 0.44, 0.15), 'flare': ('flare-2', 0, 0.46, 0.12),
    'glass': ('glass', 0.02, 0.48, 0.25), 'phase': ('phase', 0.058, 0.48, 0.12), 'rip': ('rip', 0.03, 0.48, 0.15), 'comet': ('comet', 0.14, 0.50, 0.12),
}
def ff(*a, **k): return subprocess.run(['ffmpeg', '-hide_banner', *a], capture_output=True, **k)
def save(path, x):
    w = wave.open(path, 'wb'); w.setparams((1, 2, RATE, 0, 'NONE', '')); w.writeframes(array.array('h', [round(32767 * v) for v in x]).tobytes()); w.close()
def loud(path):
    e = ff('-i', path, '-af', 'adelay=500,apad=pad_dur=1,ebur128', '-f', 'null', '-', text=True).stderr
    return max(float(v) for v in re.findall(r'M:\s*(-?[\d.]+)', e))

os.makedirs(OUT, exist_ok=True)
for name in sys.argv[1:] or ['comet']:
    take, at, long, fade = CUTS[name]
    a = array.array('h'); a.frombytes(ff('-v', 'error', '-i', os.path.join(HERE, take + '.mp3'), '-ac', '1', '-ar', str(RATE), '-f', 's16le', '-').stdout)
    x = [v / 32768 for v in a[int(at * RATE):int((at + long) * RATE)]]; n = len(x); inn, out = int(0.002 * RATE), int(fade * RATE)
    x = [v * min(1, i / inn) * min(1, (n - 1 - i) / out) ** 1.5 for i, v in enumerate(x)]
    path = os.path.join(OUT, name + '.wav'); save(path, x); by = 10 ** ((LEVEL - loud(path)) / 20); top = max(map(abs, x))
    if top * by > 0.99: print(name, 'is held back by its peak'); by = 0.99 / top
    save(path, [v * by for v in x]); print(f'{name:9} {n / RATE:.2f} s, loudness {loud(path):.1f}, peak {top * by:.2f}')
