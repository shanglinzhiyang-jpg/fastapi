# CI4 第1段.3（work/ci4b/u2e_fix.py の写し。書いた時刻はファイルの保存の時刻を見ること）：review/data の data_c2.md の「写真：」の行を、入れた写真に合わせて書きかえる。比べる相手は3番目の引数（既定 O57zd3）。
# 比べる相手は直す前の版 BEF（同じセーブ・同じ場面）。縦 360 の写真も足す。値の表は変えない。
import re, sys
# O57zd3 から：審査する版の名前を2番目の引数に（既定 O57zd3）。
V = sys.argv[2] if len(sys.argv) > 2 else 'O57zd4'; BEF = sys.argv[3] if len(sys.argv) > 3 else 'O57zd3'
p = sys.argv[1]; s = open(p, encoding='utf-8').read(); n = 0
def rep(m):
    global n; n += 1; k = m.group(1)
    return (f"- 写真：`photos_c2/{V}_{k}_390x844_0〜4.png`（上から 350 ずつ下へ）、`photos_c2/{V}_{k}_320x640_0〜4.png`、`photos_c2/{V}_{k}_360x780_0〜4.png`"
            f"（3つの幅で場面の元のデータは同じ）。直す前の版（{BEF}、同じセーブ・同じ場面）は `photos_c2/{BEF}_{k}_390x844_0〜4.png`・`{BEF}_{k}_320x640_0〜4.png`・`{BEF}_{k}_360x780_0〜4.png`")
s = re.sub(r"- 写真：`photos_c2/" + V + r"_([ABC])_390x844_0〜4\.png`.*", rep, s)
assert n == 3, n
open(p, 'w', encoding='utf-8').write(s); print('fixed', n)
