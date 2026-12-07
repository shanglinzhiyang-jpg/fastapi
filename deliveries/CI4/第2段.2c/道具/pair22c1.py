# CI4 第2段.2c-1 H-T12：O57ze5（前）と O57ze6（後）の写真を左右に並べる。写真そのものは変えない（縮小して並べるだけ）。
# python3 -I pair22c1.py <out/ci4f1/s> <out/ci4f1/b> <出力のフォルダ>
import os, sys
from PIL import Image, ImageDraw
SD, BD, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
def dhit(root, vp, k):
    f = os.path.join(root, 'dhit_%s_try%d.txt' % (vp, k)); return os.path.exists(f) and 'HIT' in open(f, encoding='utf-8').read()
def ddir(root, vp):
    for k in (1, 2, 3):
        if dhit(root, vp, k): return 'c2shotD_try1' if k == 1 else 'c2shotD_%s_try%d' % (vp, k)
    return 'c2shotD_try1'
def sub_of(B, sc, vp):
    if sc == 'D': return ddir(os.path.join(SD, B), vp)
    if sc in 'FG': return 'c2shotF'
    return {'360x780': 'c2shot2_360', '412x915': 'c2shot2_412'}.get(vp, 'c2shot2')
SETS = [(sc, vp) for vp in ['390x844', '320x640'] for sc in 'ABCDFG'] + [(sc, '360x780') for sc in 'ABC'] + [(sc, '412x915') for sc in 'AC']
def pair(imgs_l, imgs_r, title, out, scale=0.5):
    L = [Image.open(f).convert('RGB') if f and os.path.exists(f) else None for f in imgs_l]; R = [Image.open(f).convert('RGB') if f and os.path.exists(f) else None for f in imgs_r]
    w = max([i.width for i in L + R if i] or [100]); hs = [max(a.height if a else 0, b.height if b else 0) for a, b in zip(L, R)]
    sw = int(w * scale); H = 40 + sum(int(h * scale) + 8 for h in hs)
    can = Image.new('RGB', (sw * 2 + 24, H), (20, 20, 28)); d = ImageDraw.Draw(can)
    d.text((8, 8), title + '   left: O57ze5 (before)   right: O57ze6 (after)', fill=(255, 255, 255))
    y = 40
    for a, b, h in zip(L, R, hs):
        for x, im in ((8, a), (sw + 16, b)):
            if im: can.paste(im.resize((int(im.width * scale), int(im.height * scale))), (x, y))
            else: d.text((x + 8, y + 8), 'no photo', fill=(255, 120, 120))
        y += int(h * scale) + 8
    can.save(out); return [bool(a) for a in L], [bool(b) for b in R]
log = []
for sc, vp in SETS:
    fl = [os.path.join(SD, 'O57ze5', sub_of('O57ze5', sc, vp), 'O57ze5_%s_%s_%d.png' % (sc, vp, k)) for k in range(5)]
    fr = [os.path.join(SD, 'O57ze6', sub_of('O57ze6', sc, vp), 'O57ze6_%s_%s_%d.png' % (sc, vp, k)) for k in range(5)]
    a, b = pair(fl, fr, 'scene %s %s (scroll 0-4)' % (sc, vp), os.path.join(OUT, 'pair_%s_%s.png' % (sc, vp)), 0.4)
    log.append('%s %s 前 %s 後 %s' % (sc, vp, a, b))
for w in ('390', '320'):
    for v in ('all', 'ai'):
        fl = [os.path.join(BD, 'shots_ui5_O57ze5', 'an_%s_%s.png' % (w, v))]; fr = [os.path.join(BD, 'shots_ui5_O57ze6', 'an_%s_%s.png' % (w, v))]
        a, b = pair(fl, fr, 'analysis tab %s %s' % (w, v), os.path.join(OUT, 'pair_an_%s_%s.png' % (w, v)), 0.5)
        log.append('an %s %s 前 %s 後 %s' % (w, v, a, b))
print('\n'.join(log))
