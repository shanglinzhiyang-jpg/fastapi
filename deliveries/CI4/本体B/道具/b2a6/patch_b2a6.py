#!/usr/bin/env python3
# CI4 本体B-2a-6 の直し（計画 CI4_BODY_B2a6_PLAN.md §1 G1〜G3）。mods のフォルダの zzci4b・zzci4d を置きかえる。各置きかえがちょうど1回当たることを確かめる。
# python3 -I patch_b2a6.py <mods dir>
import sys, os
M = sys.argv[1]
def rep(fn, pairs):
    p = os.path.join(M, fn); s = open(p, encoding='utf-8').read()
    for a, b in pairs:
        n = s.count(a)
        if n != 1: sys.exit(f'STOP {fn}: 当たりが {n} 回：{a[:60]}')
        s = s.replace(a, b)
    open(p, 'w', encoding='utf-8').write(s); print('patched', fn, len(pairs))
rep('tm_O53_99_zzci4b.js', [
    ("前の版のセーブ（モードの欄が無いセーブ）はこれ", "モードを選んでいない前の版のセーブはこれ"),
    ("失投の中央は起こる。試合の結果が変わる'", "失投の中央は起こる。legacy とくらべて試合の結果が変わる'"),
    ("const j = await pick.call(sc, 'CI4（捕手の新しい評価）のモード', its, { note: ",
     "const j = await pick.call(sc, 'CI4（捕手の新しい評価）のモード', its, { idx: Math.max(0, CI4M_MODES.indexOf(m0.ok ? m0.mode : 'legacy')), note: "),
])
rep('tm_O53_99_zzci4d.js', [
    ("const okN = N => !!(N && typeof N === 'object' && N.L && typeof N.L === 'object' && N.L.players && typeof N.L.players === 'object' && N.L.teams && typeof N.L.teams === 'object');",
     "const isO = v => !!v && typeof v === 'object' && !Array.isArray(v); // 元の getN の isObj と同じ判定（配列を除く。B-2a-6 G3）\n  const okN = N => isO(N) && isO(N.L) && isO(N.L.players) && isO(N.L.teams);"),
])
