# CI4 第1段.3（work/ci4b/ba.py の写し）：前（BEF。既定 O57zd3）と後（AFT。既定 O57zd4）の写真を左右に並べた1枚を作る。書いた時刻はファイルの保存の時刻を見ること。
# 写真の中身は変えない（並べて、上に版の名前を英字で書くだけ。日本語の書体は足さない）。
# BEF=… AFT=… python3 -I ba.py <写真のフォルダ> <出力フォルダ> [場面 例 A,B,C] [番号 例 0,1,2]
import sys, os, re
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
scn = (sys.argv[3] if len(sys.argv) > 3 else 'A,B,C,D,F,G').split(',')
ks = (sys.argv[4] if len(sys.argv) > 4 else '0,1,2,3,4').split(',')
BEF = os.environ.get('BEF', 'O57zd3'); AFT = os.environ.get('AFT', 'O57zd4')
os.makedirs(out, exist_ok=True)
n = 0
for f in sorted(os.listdir(src)):
    m = re.match(BEF + r'_([A-Z])_(\d+x\d+)_(\d)\.png$', f)
    if not m or m.group(1) not in scn or m.group(3) not in ks: continue
    g = f.replace(BEF + '_', AFT + '_', 1)
    if not os.path.exists(os.path.join(src, g)): print('no after', g); continue
    a, b = Image.open(os.path.join(src, f)).convert('RGB'), Image.open(os.path.join(src, g)).convert('RGB')
    gap, top = 16, 28
    w, h = a.width + b.width + gap, max(a.height, b.height) + top
    im = Image.new('RGB', (w, h), (24, 24, 24)); im.paste(a, (0, top)); im.paste(b, (a.width + gap, top))
    d = ImageDraw.Draw(im); d.text((8, 8), 'before: ' + BEF, fill=(230, 230, 230)); d.text((a.width + gap + 8, 8), 'after: ' + AFT, fill=(255, 220, 120))
    o = os.path.join(out, f'ba_{m.group(1)}_{m.group(2)}_{m.group(3)}.png'); im.save(o, optimize=True); n += 1
print('ba', n)
