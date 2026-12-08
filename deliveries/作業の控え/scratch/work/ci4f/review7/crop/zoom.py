import sys, os
from PIL import Image
# usage: zoom.py <src> <x0> <y0> <x1> <y1> <scale> <out>
src = sys.argv[1]; x0, y0, x1, y1 = map(int, sys.argv[2:6]); sc = float(sys.argv[6]); out = sys.argv[7]
im = Image.open(src).crop((x0, y0, x1, y1))
im = im.resize((int(im.width * sc), int(im.height * sc)), Image.NEAREST)
os.makedirs(os.path.dirname(out), exist_ok=True)
im.save(out); print(out, im.size)
