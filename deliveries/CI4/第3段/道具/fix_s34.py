# CI4 第3段.4 の直し（S32-T11 の指摘6：列のキャッシュ PLOG_CACHE が、kmDaily で消した年の列と年の記録を持ちつづける）。
# 当てる所が1か所でなければ止まる（何も書かない）。ゲームの進み方・乱数・成績・セーブの形は変えない（キャッシュから取りのぞくだけ。読む結果は同じ）。
# python3 -I fix_s34.py <tm_O53_99_zplog.js>   書いた時刻はファイルの保存の時刻を見ること。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
R = [
    # (A) kmDaily で前の年より古い年の記録を消すとき、その年の列のキャッシュも消す
    ("for (const k of Object.keys(L.y)) if (+k < y0 - 1) delete L.y[k]; }",
     "for (const k of Object.keys(L.y)) if (+k < y0 - 1) { delete L.y[k]; PLOG_CACHE.delete(k); } }"),
    # (B) 列を作ってキャッシュに入れるとき、いまの記録に無い年・いまの記録と別の年の記録（別のセーブを読んだあとなど）の列を取りのぞく
    ("  PLOG_CACHE.set(key, C); return C;\n",
     "  for (const [k2, c2] of PLOG_CACHE) if (k2 !== key && (!c2 || L.y[k2] !== c2.Y)) PLOG_CACHE.delete(k2);   // 第3段.4：いまの記録に無い年の列を持ちつづけない\n  PLOG_CACHE.set(key, C); return C;\n"),
]
for a, b in R:
    n = s.count(a)
    if n != 1: print('FIX_S34_STOP 当てる所の数', n, repr(a[:60])); sys.exit(1)
for a, b in R: s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('FIX_S34_OK', len(R))
