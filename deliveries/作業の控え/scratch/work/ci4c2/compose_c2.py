# CI4 第2段.2c-2 の L-T8（compose_c3.py の写し。名前だけ変えた）：before（O57zf3）と after（O57zf4）の写真を並べる。python3 -I compose_c3.py <beforeShots> <afterShots> <outDir>
# (1) L-T8_scr.png：横に動く表を右の端まで動かした写真（scr_*、ui8 の最後の幅＝縦 320）を、左 before・右 after で縦に並べる（縮めない）。
# (2) L-T8_an.png：分析タブの全体（an_<幅>_<全試合/保存中の試合>）を 0.4 倍に縮めて、画面ごとに before・after を横に並べる。
# 書いた時刻はファイルの保存の時刻を見ること。
import sys, os
from PIL import Image, ImageDraw
bd, ad, od = sys.argv[1:4]; os.makedirs(od, exist_ok=True)
BG, FG, gap, lab = (24, 24, 28), (230, 230, 230), 16, 28
def pair_rows(names, scale):
    rows = []
    for n in names:
        fb, fa = os.path.join(bd, n + '.png'), os.path.join(ad, n + '.png')
        if not (os.path.exists(fb) and os.path.exists(fa)): print('MISSING', n, os.path.exists(fb), os.path.exists(fa)); continue
        B, A = Image.open(fb).convert('RGB'), Image.open(fa).convert('RGB')
        if scale != 1: B = B.resize((round(B.size[0] * scale), round(B.size[1] * scale))); A = A.resize((round(A.size[0] * scale), round(A.size[1] * scale)))
        rows.append((n, B, A))
    return rows
# (1)
rows = pair_rows(['scr_ai_bat_0', 'scr_all_plog_0', 'scr_all_plog_1'], 1)
if rows:
    W = max(b.size[0] + a.size[0] for _, b, a in rows) + gap * 3; H = sum(lab + max(b.size[1], a.size[1]) + gap for _, b, a in rows) + gap
    im = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(im); y = gap
    for n, b, a in rows:
        d.text((gap, y + 6), f'{n}  before (O57zf3)', fill=FG); d.text((gap * 2 + b.size[0], y + 6), f'{n}  after (O57zf4)', fill=FG)
        y += lab; im.paste(b, (gap, y)); im.paste(a, (gap * 2 + b.size[0], y)); y += max(b.size[1], a.size[1]) + gap
    im.save(os.path.join(od, 'L-T8_scr.png')); print('OK scr', im.size)
# (2)
rows = pair_rows(['an_390_all', 'an_390_ai', 'an_320_all', 'an_320_ai'], 0.4)
if rows:
    W = sum(b.size[0] + a.size[0] + gap * 2 for _, b, a in rows) + gap * 2; H = lab + max(max(b.size[1], a.size[1]) for _, b, a in rows) + gap * 2
    im = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(im); x = gap
    for n, b, a in rows:
        d.text((x, 8), f'{n} before', fill=FG); d.text((x + b.size[0] + gap, 8), 'after', fill=FG)
        im.paste(b, (x, lab)); im.paste(a, (x + b.size[0] + gap, lab)); x += b.size[0] + a.size[0] + gap * 3
    im.save(os.path.join(od, 'L-T8_an.png')); print('OK an', im.size)
