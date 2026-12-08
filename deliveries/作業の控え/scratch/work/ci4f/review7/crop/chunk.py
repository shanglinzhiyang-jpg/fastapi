import sys, os
from PIL import Image
# usage: chunk.py <stitched.png> <chunk_h> <out_dir> [scale]
p, ch, od = sys.argv[1], int(sys.argv[2]), sys.argv[3]
sc = float(sys.argv[4]) if len(sys.argv) > 4 else 1.0
im = Image.open(p)
W, H = im.size
os.makedirs(od, exist_ok=True)
base = os.path.splitext(os.path.basename(p))[0]
i = 0; y = 0
while y < H:
    c = im.crop((0, y, W, min(H, y + ch)))
    if sc != 1.0:
        c = c.resize((int(c.width * sc), int(c.height * sc)), Image.NEAREST)
    q = os.path.join(od, f"{base}_c{i}.png"); c.save(q); print(q, c.size)
    i += 1; y += ch - 40
