# Turn one white-on-black mark into a stencil: brightness becomes opacity, mirrored so it is exactly even, and flattened. Run:
#   uv run --with pillow python cut.py one-visor.png /path/to/assets/reach-mark-1.png
from PIL import Image, ImageOps
import sys
src, out = sys.argv[1:3]
im = Image.open(src).convert('L').point(lambda v: 0 if v < 70 else min(255, int((v - 70) * 1.6)))
im = im.crop(im.getbbox()); half = im.crop((0, 0, im.width // 2, im.height))
full = Image.new('L', (half.width * 2, im.height)); full.paste(half, (0, 0)); full.paste(ImageOps.mirror(half), (half.width, 0))
full = full.resize((192, 116), Image.LANCZOS)
Image.merge('LA', (Image.new('L', full.size, 255), full)).save(out, optimize=True); print(full.size)
