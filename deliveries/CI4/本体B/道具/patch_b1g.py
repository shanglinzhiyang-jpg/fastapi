# CI4 本体B-1 B1-4（計画 deliveries/CI4/本体B/CI4_BODY_B_PLAN.md §7.9）：CI4SH_API に、1つの試合の記録だけを写して返す game(gk, lim) を足す（読むだけ）。
# patch_b1.py のあとに当てる。python3 -I patch_b1g.py <tm_O53_99_zzci4b.js>。書いた時刻はファイルの保存の時刻を見ること。
#  ・gk は recentGames の gk（試合の鍵）。その試合の生きている記録を古い順に、最初の lim 件だけ写す（lim は 1〜1000 の整数、無ければ 1000）。
#  ・ゲームの状態・記録・要約にさわらない（写しを返すだけ）。
import sys
f = sys.argv[1]
s = open(f, encoding='utf-8').read()
def one(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:90]); s = s.replace(old, new)
one("    reset: () => { reset(); return { ok: true }; },\n",
    "    // 本体B-1 B1-4：1つの試合の記録（古い順・最初の lim 件の写し）。画面の「1球の記録」の表が使う\n"
    "    game: (gk, lim) => {\n"
    "      const n = lim == null ? 1000 : Number(lim); if (!Number.isInteger(n) || n < 1 || n > 1000) return { ok: false, code: 'BAD_ARGS', err: 'lim は 1〜1000 の整数' };\n"
    "      if (gk == null || gk === '') return { ok: false, code: 'BAD_ARGS', err: 'gk（recentGames の試合の鍵）が無い' };\n"
    "      const L = liveRecs().filter(e => e.gk === gk); return { ok: true, gk, total: L.length, limit: n, records: cp(L.slice(0, n).map(e => e.rec)) };\n"
    "    },\n"
    "    reset: () => { reset(); return { ok: true }; },\n")
open(f, 'w', encoding='utf-8').write(s); print('ok game')
