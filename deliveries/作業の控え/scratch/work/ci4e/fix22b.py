# CI4 第2段.2b（O57ze3・headless152p）：自分の球団だけのサインの履歴（候補9）。hlCi4 に読むだけの枝 own を足す。
# 変えるのは work/ci4e/mods_e3/tm_O53_99_zzci4a.js だけ。どの置きかえも「ちょうど1回」あることを確かめる。
# 計画：work/ci4e/CI4_S2_2b_PLAN.md §1。使い方：python3 -I fix22b.py <モジュールのパス>
# 書いた時刻はファイルの保存の時刻を見ること。理由の検査の版 CI4_V は ci4-s2-1 のまま（既存の命令の答えを変えない）。乱数・保存・1035 の区間・画面にはさわらない。
import sys
P = sys.argv[1]
s = open(P, encoding='utf-8').read()
def rep(old, new, n=1):
    global s
    c = s.count(old)
    assert c == n, ('count', c, old[:120])
    s = s.replace(old, new)

assert "const CI4_V = 'ci4-s2-1';" in s
assert 'ci4OwnSigns' not in s, 'ALREADY'

# ---- 見出しの注 ----
rep("//  ・第2段.2a（2026-12-07）：画面だけの直し。",
    "//  ・第2段.2b（2026-12-07）：ヘッドレスの読むだけの命令 getOwnSignHistory のための枝 hlCi4(N,'own')。S.ai1035.recent から、自分の球団が守った球の行だけを\n"
    "//    独立した写しで返す（自分の球団＝N.mgr.team、無ければ N.me.team。呼び出し側の team は自分の球団と同じときだけ受ける）。画面・検査・既存の答えは同じ。\n"
    "//  ・第2段.2a（2026-12-07）：画面だけの直し。")

# ---- 枝 own ----
rep("  if (what === 'audit') { const r = ci4Clone(ci4Audit(N, { team: A.team || null }));",
    "  if (what === 'own') return ci4OwnSigns(N, A);   // 第2段.2b（候補9）：自分の球団だけのサインの履歴\n"
    "  if (what === 'audit') { const r = ci4Clone(ci4Audit(N, { team: A.team || null }));")

# ---- 関数 ----
rep("// ============================ ヘッドレス：読むだけの入口（独立した写しを返す） ============================\nfunction hlCi4(N, what, a) {",
    "// ============================ 第2段.2b（候補9）：自分の球団だけのサインの履歴（読むだけ） ============================\n"
    "// 仕様 第118章：自分の球団かどうかは、試合の守備の球団（行の team）と監督の操作する球団を比べて決める。第126章：呼び出し側の teamId の申告だけで権限を与えない。\n"
    "// 第127章：所有の球団が確定できない行は保留（返さず数だけ）。元は S.ai1035.recent（直近3試合・記録が詳しく残る試合・各600球まで）。行は記録のまま写す（欄を作らない）。\n"
    "// 試合の欄は key・y・round・day・home・away・score だけ（その試合の両球団の集計 calls・flags・stat・pitches は返さない）。\n"
    "function ci4MyTeam(N) { return (N && N.mgr && N.mgr.team) || (N && N.me && N.me.team) || null; }\n"
    "function ci4OwnSigns(N, A) {\n"
    "  const my = ci4MyTeam(N), S = N && N.S;\n"
    "  if (A.team != null && A.team !== my) return { code: 'NOT_MY_TEAM', error: 'サインの履歴を読めるのは自分の球団だけ' };\n"
    "  const rec = S && S.ai1035 && Array.isArray(S.ai1035.recent) ? S.ai1035.recent : [];\n"
    "  const out = { v: CI4_V, team: my, source: 'S.ai1035.recent（直近3試合・記録が詳しく残る試合・各600球まで）', games: [], total: 0, excluded: { opponent: 0, otherGames: 0 }, held: { noTeam: 0 } };\n"
    "  if (my == null) return out;   // 自分の球団が無い（相手の情報を返さない）\n"
    "  for (const g of rec) {\n"
    "    if (!g || (A.game != null && g.key !== A.game)) continue;\n"
    "    if (g.home !== my && g.away !== my) { out.excluded.otherGames++; continue; }\n"
    "    const rows = [];\n"
    "    for (const r of (Array.isArray(g.rows) ? g.rows : [])) {\n"
    "      if (!r || r.team == null) { out.held.noTeam++; continue; }\n"
    "      if (r.team !== my) { out.excluded.opponent++; continue; }\n"
    "      rows.push(r);\n"
    "    }\n"
    "    out.games.push({ key: g.key, y: g.y, round: g.round, day: g.day, home: g.home, away: g.away, score: g.score, n: rows.length, rows });\n"
    "    out.total += rows.length;\n"
    "  }\n"
    "  return ci4Clone(out);   // 独立した写し（CI-323）\n"
    "}\n\n"
    "// ============================ ヘッドレス：読むだけの入口（独立した写しを返す） ============================\nfunction hlCi4(N, what, a) {")

open(P, 'w', encoding='utf-8').write(s)
print('OK fix22b', P)
