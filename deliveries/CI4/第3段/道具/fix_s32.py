# CI4 第3段.2 の直し（計画 deliveries/CI4/第3段/CI4_S3_2_PLAN.md §3）。S3-T11 の審査の指摘5（R4 の守り）と指摘7（PLOG_CACHE の鍵）を
# tm_O53_99_zplog.js に当てる。ほかのモジュールは変えない。書いた時刻はファイルの保存の時刻を見ること。
# python3 -I fix_s32.py <tm_O53_99_zplog.js>   （写したフォルダのファイルを書きかえる。もとの版のフォルダには当てない）
import sys
p = sys.argv[1]; t = open(p, encoding='utf-8').read()
def rep(old, new):
    global t
    n = t.count(old)
    if n != 1: sys.exit(f'STOP 当てる所が {n} か所: {old[:80]!r}')
    t = t.replace(old, new)

# (A) 頭の説明に第3段.2 を足す
rep("//    長さ（G.x＝4×(G.n−G.xo)、G.s＝G.xs）がずれた試合は、書かずに G.xb を付け、読むときも足した値を使わない（前の版で進めた試合の足した値を読まない）。Y.xv＝足した値の版。\n",
    "//    長さ（G.x＝4×(G.n−G.xo)、G.s＝G.xs）がずれた試合は、書かずに G.xb を付け、読むときも足した値を使わない（前の版で進めた試合の足した値を読まない）。Y.xv＝足した値の版。\n"
    "//  ・CI4 第3段.2（計画 deliveries/CI4/第3段/CI4_S3_2_PLAN.md）：(1) やり直しで途中まで消す前にも、長さのずれ（G.x＝4×(G.n−G.xo)・G.xs＝G.s の長さ）を見る。\n"
    "//    ずれていたら G.xb を付ける（消したあとの長さが合ってしまい、前の版が書きなおした球に、この版の古い値が付くのを防ぐ）。全部消すときは、これまでどおり空にして書きなおす。\n"
    "//    (2) 列のキャッシュの鍵に、その年の記録に書いた回数（セーブしない。WeakMap）を足す。同じ数の打席と球で投げなおしたとき、古い列を返さない。\n")

# (B) R4：消す前のずれを見る（指摘5）
rep("        const segs = plogSegs(G.s), k = segs.findIndex(v => v[1] >= pa);\n"
    "        if (k >= 0) { const nSeg",
    "        const segs = plogSegs(G.s), k = segs.findIndex(v => v[1] >= pa);\n"
    "        const xOk = typeof G.x === 'string' && !G.xb && G.x.length === 4 * (G.n - num(G.xo)) && (G.xs == null ? G.x === '' : G.xs === G.s.length);   // 第3段.2：消す前の長さが合うか\n"
    "        if (k >= 0) { const nSeg")
rep("          if (typeof G.x === 'string' && !G.xb) { const keep = G.n - num(G.xo); if (keep >= 0) G.x = G.x.slice(0, 4 * keep); else { G.x = ''; G.xo = G.n; } G.xs = G.s.length; } }   // 第3段.1 R4\n",
    "          if (typeof G.x === 'string' && !G.xb) { if (!xOk && !(G.n === 0 && G.s === '')) { G.xb = 1; G.x = ''; delete G.xs; }   // 第3段.2：ずれていたら（全部消すときを除く）G.xb\n"
    "            else { const keep = G.n - num(G.xo); if (keep >= 0) G.x = G.x.slice(0, 4 * keep); else { G.x = ''; G.xo = G.n; } G.xs = G.s.length; } } }   // 第3段.1 R4\n")

# (C) 書いた回数を数える（指摘7）。Y.full のあと、記録を変える前に1つ増やす
rep("      if (Y.full) return ret;\n",
    "      if (Y.full) return ret;\n"
    "      PLOG_WV.set(Y, (PLOG_WV.get(Y) || 0) + 1);   // 第3段.2：列のキャッシュの鍵（セーブしない）\n")
rep("const PLOG_CACHE = new Map();\n",
    "const PLOG_CACHE = new Map();\n"
    "const PLOG_WV = new WeakMap();   // 第3段.2：年の記録（Y）ごとの書いた回数\n")
rep("  const key = String(y), c0 = PLOG_CACHE.get(key); if (c0 && c0.Y === Y && c0.len === len && c0.xl === xl && c0.ng === Y.g.length) return c0;\n",
    "  const key = String(y), wv = PLOG_WV.get(Y) || 0, c0 = PLOG_CACHE.get(key); if (c0 && c0.Y === Y && c0.wv === wv && c0.len === len && c0.xl === xl && c0.ng === Y.g.length) return c0;   // 第3段.2：wv\n")
rep("  const C = { Y, len, xl, ng: Y.g.length, y: +y,",
    "  const C = { Y, wv, len, xl, ng: Y.g.length, y: +y,")
open(p, 'w', encoding='utf-8').write(t); print('FIX_S32 OK', p)
