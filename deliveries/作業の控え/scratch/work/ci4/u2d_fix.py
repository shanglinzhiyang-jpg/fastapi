# 2026-12-07 08:03 u2d の data_c2.md（u2_data.py の出力）の「写真：」の行を、u2d に入れた写真に合わせて書きかえる。
# u2_data.py は比べる相手を O57z4 と書くが、u2d に入れた比べる相手は直す前の版 O57zc8（同じセーブ・同じ場面。場面の元のデータは 3つの幅と O57zc8 で同じことを確かめた）。縦 360 の写真も足す。値の表は変えない。
import re, sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read(); n = 0
def rep(m):
    global n; n += 1; k = m.group(1)
    return (f"- 写真：`photos_c2/O57zc9_{k}_390x844_0〜4.png`（上から 350 ずつ下へ）、`photos_c2/O57zc9_{k}_320x640_0〜4.png`、`photos_c2/O57zc9_{k}_360x780_0〜4.png`"
            f"（3つの幅で場面の元のデータは同じ）。直す前の版（O57zc8、同じセーブ・同じ場面）は `photos_c2/O57zc8_{k}_390x844_0〜4.png`・`O57zc8_{k}_320x640_0〜4.png`・`O57zc8_{k}_360x780_0〜4.png`")
s = re.sub(r"- 写真：`photos_c2/O57zc9_([ABC])_390x844_0〜4\.png`.*", rep, s)
assert n == 3, n
open(p, 'w', encoding='utf-8').write(s); print('fixed', n)
