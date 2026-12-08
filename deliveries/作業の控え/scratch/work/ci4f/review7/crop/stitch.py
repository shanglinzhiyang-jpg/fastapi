import sys, os
from PIL import Image
import numpy as np

# usage: stitch.py <photo_dir> <prefix> <out_dir>
pdir, prefix, outdir = sys.argv[1], sys.argv[2], sys.argv[3]
ims = [Image.open(os.path.join(pdir, f"{prefix}_{i}.png")).convert("RGB") for i in range(5)]
W, H = ims[0].size
arrs = [np.asarray(im).astype(np.int16) for im in ims]
d = np.abs(arrs[0] - arrs[1]).sum(axis=(1, 2))
rows = np.where(d > 0)[0]
top, bot = int(rows.min()), int(rows.max()) + 1
h = bot - top
offs = []
for i in range(4):
    a = arrs[i][top:bot]; b = arrs[i + 1][top:bot]
    def df(s):
        return np.abs(a[s:] - b[:h - s]).mean()
    s = 350
    v = df(s)
    if v > 10:
        # maybe clamped at end; search smaller offsets
        cands = [(df(t), t) for t in range(1, h - 3)]
        cands.sort()
        v, s = cands[0]
    offs.append(s)
    print(prefix, "win", top, bot, "off", i, s, round(float(v), 2))
total = h + sum(offs)
out = Image.new("RGB", (W, total))
out.paste(ims[0].crop((0, top, W, bot)), (0, 0))
y = 0
for i in range(4):
    y += offs[i]
    ov = h - offs[i]
    cut = ov // 2
    out.paste(ims[i + 1].crop((0, top + cut, W, bot)), (0, y + cut))
os.makedirs(outdir, exist_ok=True)
p = os.path.join(outdir, f"{prefix}_stitch.png")
out.save(p)
print(p, out.size)
