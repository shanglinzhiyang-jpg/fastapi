# CI4 第2段.2a E-T9：分析タブの写真（<版>_ci4_<欄>_<追加>_<幅>.png）の前（BEF。既定 O57ze1）と後（AFT。既定 O57ze2）を左右に並べた1枚を作る（work/ci4d/ba.py の写し。名前の形だけ変えた）。
# 写真の中身は変えない（並べて、上に版の名前を英字で書くだけ）。書いた時刻はファイルの保存の時刻を見ること。
# BEF=… AFT=… python3 -I ba22.py <写真のフォルダ> <出力フォルダ>
import sys, os, re
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]
BEF = os.environ.get('BEF', 'O57ze1'); AFT = os.environ.get('AFT', 'O57ze2')
os.makedirs(out, exist_ok=True); n = 0
for f in sorted(os.listdir(src)):
    m = re.match(BEF + r'_(ci4_.+)\.png$', f)
    if not m: continue
    g = AFT + '_' + m.group(1) + '.png'
    if not os.path.exists(os.path.join(src, g)): print('no after', g); continue
    a, b = Image.open(os.path.join(src, f)).convert('RGB'), Image.open(os.path.join(src, g)).convert('RGB')
    gap, top = 16, 28
    w, h = a.width + b.width + gap, max(a.height, b.height) + top
    im = Image.new('RGB', (w, h), (24, 24, 24)); im.paste(a, (0, top)); im.paste(b, (a.width + gap, top))
    d = ImageDraw.Draw(im); d.text((8, 8), 'before: ' + BEF, fill=(230, 230, 230)); d.text((a.width + gap + 8, 8), 'after: ' + AFT, fill=(255, 220, 120))
    im.save(os.path.join(out, 'ba_' + m.group(1) + '.png'), optimize=True); n += 1
print('ba22', n)
