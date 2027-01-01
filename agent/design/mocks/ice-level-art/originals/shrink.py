# Makes the pictures the page shows out of the full ones, 1600 wide. Run: uv run --no-project --with pillow python3 -I shrink.py <this folder>
import glob, os, sys
from PIL import Image
here = sys.argv[1]
for f in glob.glob(here + '/*.full.jpg'):
    to = os.path.join(os.path.dirname(here), os.path.basename(f).replace('.full', ''))
    if os.path.exists(to) and os.path.getmtime(to) > os.path.getmtime(f): continue
    im = Image.open(f).convert('RGB'); im.thumbnail((1600, 1600), Image.LANCZOS); im.save(to, quality=82, optimize=True, progressive=True); print(to, os.path.getsize(to) // 1024, 'kB')
