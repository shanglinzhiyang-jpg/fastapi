# 修正28-2 の W-T4：before（左）と after（右）の写真を幅ごとに並べた1枚を作る。python3 -I compose_shot.py <beforeDir> <afterDir> <out.png>
# 各幅（390・360・320）の inj_<幅>.png の下半分（故障の記録のある所）を並べる。切り取りの位置は両方で同じ。書いた時刻はファイルの保存の時刻を見ること。
import sys, os
from PIL import Image, ImageDraw
bd, ad, out = sys.argv[1:4]
rows = []
for w in (390, 360, 320):
    fb, fa = os.path.join(bd, f'inj_{w}.png'), os.path.join(ad, f'inj_{w}.png')
    if not (os.path.exists(fb) and os.path.exists(fa)): print('MISSING', w, os.path.exists(fb), os.path.exists(fa)); continue
    B, A = Image.open(fb).convert('RGB'), Image.open(fa).convert('RGB')
    h = B.size[1]; top = h // 3
    rows.append((w, B.crop((0, top, B.size[0], h)), A.crop((0, top, A.size[0], h))))
if not rows: print('NOTHING'); sys.exit(1)
gap, lab = 16, 28
W = max(b.size[0] + a.size[0] for _, b, a in rows) + gap * 3
H = sum(lab + max(b.size[1], a.size[1]) + gap for _, b, a in rows) + gap
im = Image.new('RGB', (W, H), (24, 24, 28)); d = ImageDraw.Draw(im); y = gap
for w, b, a in rows:
    d.text((gap, y + 6), f'{w}  before (O57zf6)', fill=(230, 230, 230)); d.text((gap * 2 + b.size[0], y + 6), f'{w}  after (O57zf7)', fill=(230, 230, 230))
    y += lab; im.paste(b, (gap, y)); im.paste(a, (gap * 2 + b.size[0], y)); y += max(b.size[1], a.size[1]) + gap
im.save(out); print('OK', out, im.size)
