# 物理 P7：canvas_qa の写真（before／after・同じ幅・同じ状態）を、左右に並べた1枚にする
# python3 p7_compose.py <beforeDir> <afterDir> <outDir> <tag> [<tag> ...]
#   tag は canvas_qa の写真の名前（例 menu_412x915）。before に無い画面（新しい画面）は「before には無い画面」と書いた空の枠にする
import sys, os
from PIL import Image, ImageDraw, ImageFont

bdir, adir, odir, tags = sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4:]
os.makedirs(odir, exist_ok=True)
FONT = None
for f in ['/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/truetype/noto/NotoSansCJK-Bold.ttc', '/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc']:
    if os.path.exists(f):
        FONT = f; break
def font(sz):
    return ImageFont.truetype(FONT, sz) if FONT else ImageFont.load_default()

for tag in tags:
    a = Image.open(os.path.join(adir, tag + '.png')).convert('RGB')
    bp = os.path.join(bdir, tag + '.png')
    b = Image.open(bp).convert('RGB') if os.path.exists(bp) else None
    W, H = a.size; pad = 24; head = 72
    out = Image.new('RGB', (W * 2 + pad * 3, H + head + pad), (16, 18, 24))
    d = ImageDraw.Draw(out)
    d.text((pad, 18), 'before（O57v0：P7 の画面なし）', fill=(200, 205, 215), font=font(30))
    d.text((W + pad * 2, 18), 'after（O57v：P7）', fill=(255, 200, 120), font=font(30))
    if b is not None:
        out.paste(b.resize((W, H)) if b.size != (W, H) else b, (pad, head))
    else:
        d.rectangle([pad, head, pad + W, head + H], outline=(90, 95, 110), width=3)
        d.text((pad + 40, head + H // 2 - 20), 'before には無い画面（P7 で足した画面）', fill=(150, 155, 170), font=font(28))
    out.paste(a, (W + pad * 2, head))
    out.save(os.path.join(odir, tag + '_ba.png'))
    print('ok', tag, out.size)
