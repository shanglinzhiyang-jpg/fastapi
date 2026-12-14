# 納品132：再開の直し（版 1〜4 共通）。patch_v4.py の後に当てる。
# 最初の試合でモデルを作る前（試行が w0 回より前）に止めて再開すると、保存から読み直した cur.best が cur.cands の中の同じ候補と別の物になり、
# モデルを作って候補を点数にし直すときに cur.best だけ古い点数（モデルなし・見こみ 0.5）のまま残る。止めない場合と判断が変わることがある（納品130 からある不具合）。
# 再開のとき cur.best を cur.cands の同じ試行（t と seed が同じもの）につなぎ直す。止めないときの動きは変わらない。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
a = "    if (pinf) C.cur.pinf = pinf;\n"
b = ("    if (pinf) C.cur.pinf = pinf;\n"
     "    { const cu = C.cur; if (cu.best && cu.cands && cu.cands.length && !cu.cands.includes(cu.best)) { const k = cu.cands.find(c => c.t === cu.best.t && c.seed === cu.best.seed); if (k) cu.best = k; } } /* 納品132：再開で読み直した一番よい候補を、候補の一覧の同じ試行につなぎ直す（止めないときと同じ物にする） */\n")
n = s.count(a)
if n != 1: raise SystemExit(f'置きかえ元が {n} 個')
s = s.replace(a, b); open(p, 'w', encoding='utf-8').write(s); print('ok 1')
