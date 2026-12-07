# ci4k_ui8.js（版2）から ci4k_ui9.js を作る（2.2c-3 の M-T4・M-T5 の道具。試験の前に作る）。python3 -I mk_ui9.py <ci4k_ui8.js> <ci4k_ui9.js>
# 足すのは、表ごとの止める列の本文のセルの背景の色（bgFirst：出てきた色の一覧、bgOdd：1行目、bgEven：2行目）と、全部が不透明か（opaque）だけ。ほかは ui8 と同じ。書いた時刻はファイルの保存の時刻を見ること。
import sys
src, dst = sys.argv[1:3]; s = open(src, encoding='utf-8').read()
def one(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:80]); s = s.replace(old, new)
one("        out.push({ id, table: ti, hint, sticky, thSticky, hold, cls,",
    "        const bgs = bodyFirst.map(td => getComputedStyle(td).backgroundColor), alphaOf = x => { const m = /rgba?\\(([^)]+)\\)/.exec(x); if (!m) return null; const q = m[1].split(',').map(z => parseFloat(z)); return q.length > 3 ? q[3] : 1; };\n"
    "        const bgFirst = [...new Set(bgs)], opaque = bgs.length > 0 && bgs.every(x => alphaOf(x) === 1), bgOdd = bgs[0] || null, bgEven = bgs[1] || null;\n"
    "        out.push({ id, table: ti, hint, sticky, thSticky, hold, cls, bgFirst, opaque, bgOdd, bgEven,")
s = "// ci4k_ui9.js：CI4 第2段.2c-3 の M-T4・M-T5 の道具。ci4k_ui8.js（版2）の写しに、表ごとの止める列の本文のセルの背景の色（bgFirst・bgOdd・bgEven）と、全部が不透明か（opaque）を足しただけ（mk_ui9.py で作った）。\n" + s
open(dst, 'w', encoding='utf-8').write(s); print('ok')
