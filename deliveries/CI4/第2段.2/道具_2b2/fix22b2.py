# CI4 第2段.2b-2（O57ze4・headless152q）：自分の球団のサインの履歴の答えの説明と印（F-T12 の軽い指摘 2・3・8）。
# 変えるのは work/ci4e/mods_e4/tm_O53_99_zzci4a.js の ci4OwnSigns だけ。どの置きかえも「ちょうど1回」あることを確かめる。
# 計画：work/ci4e/CI4_S2_2b2_PLAN.md §1.2（M1・M2・M3）。使い方：python3 -I fix22b2.py <モジュールのパス>
# 書いた時刻はファイルの保存の時刻を見ること。CI4_V は ci4-s2-1 のまま（既存の命令の答えを変えない）。行の選び方・写し方・乱数・保存・1035 の区間・画面にはさわらない。
import sys
P = sys.argv[1]
s = open(P, encoding='utf-8').read()
def rep(old, new, n=1):
    global s
    c = s.count(old)
    assert c == n, ('count', c, old[:120])
    s = s.replace(old, new)

assert "const CI4_V = 'ci4-s2-1';" in s
assert 'ci4OwnSigns' in s, '2.2b の枝が無い'
assert 'gameFound' not in s, 'ALREADY'

# ---- 見出しの注 ----
rep("//  ・第2段.2b（2026-12-07）：ヘッドレスの読むだけの命令 getOwnSignHistory のための枝 hlCi4(N,'own')。",
    "//  ・第2段.2b-2（2026-12-07）：own の答えの source の文を正確にし（全球団で共通の直近3試合・確定したサインだけ・試合の途中の球は入らない）、\n"
    "//    試合ごとの印 cut（600球の上限で行が切れた）と、game を渡したときの gameAsked・gameFound を足した。行の選び方・写し方は同じ。\n"
    "//  ・第2段.2b（2026-12-07）：ヘッドレスの読むだけの命令 getOwnSignHistory のための枝 hlCi4(N,'own')。")

# ---- M1：source の文 ----
rep("source: 'S.ai1035.recent（直近3試合・記録が詳しく残る試合・各600球まで）'",
    "source: 'S.ai1035.recent（全球団で共通の直近3試合のうち、記録が詳しく残った試合。各試合600球まで。確定したサインだけで、失効したサインは記録に無い。試合の途中の球は、試合が終わるまで入らない）'")

# ---- M3：game を渡したときの gameAsked・gameFound（自分の球団が無いときも同じ） ----
rep("  if (my == null) return out;   // 自分の球団が無い（相手の情報を返さない）\n",
    "  if (A.game != null) { out.gameAsked = A.game; out.gameFound = rec.some(g => g && g.key === A.game); }   // 第2段.2b-2：key の書き間違いと「recent に無い」を区別できるように（自分の球団が出ない試合でも真）\n"
    "  if (my == null) return ci4Clone(out);   // 自分の球団が無い（相手の情報を返さない）\n")

# ---- M2：試合ごとの cut ----
rep("    const rows = [];\n    for (const r of (Array.isArray(g.rows) ? g.rows : [])) {",
    "    const rows = [], all = Array.isArray(g.rows) ? g.rows : [];\n    for (const r of all) {")
rep("    out.games.push({ key: g.key, y: g.y, round: g.round, day: g.day, home: g.home, away: g.away, score: g.score, n: rows.length, rows });",
    "    out.games.push({ key: g.key, y: g.y, round: g.round, day: g.day, home: g.home, away: g.away, score: g.score, n: rows.length, cut: all.length >= 600 && Number(g.pitches) > all.length, rows });   // cut：600球の上限で行が切れた（第2段.2b-2。pitches そのものは返さない）")

# ---- 注の文 ----
rep("// 第127章：所有の球団が確定できない行は保留（返さず数だけ）。元は S.ai1035.recent（直近3試合・記録が詳しく残る試合・各600球まで）。行は記録のまま写す（欄を作らない）。",
    "// 第127章：所有の球団が確定できない行は保留（返さず数だけ）。元は S.ai1035.recent（全球団で共通の直近3試合・記録が詳しく残った試合・各600球まで・確定したサインだけ）。行は記録のまま写す（欄を作らない）。")

open(P, 'w', encoding='utf-8').write(s)
print('FIXED', P)
