import sys, os
from PIL import Image
# usage: anchunk.py <src> <chunk_h_orig> <scale> <outdir>
src, ch, sc, od = sys.argv[1], int(sys.argv[2]), float(sys.argv[3]), sys.argv[4]
im = Image.open(src); W, H = im.size
os.makedirs(od, exist_ok=True)
b = os.path.splitext(os.path.basename(src))[0]
i = 0; y = 0
while y < H:
    c = im.crop((0, y, W, min(H, y + ch)))
    c = c.resize((int(c.width * sc), int(c.height * sc)), Image.LANCZOS)
    p = os.path.join(od, f"{b}_k{i:02d}_y{y}.png"); c.save(p); print(p)
    i += 1; y += ch - 60
