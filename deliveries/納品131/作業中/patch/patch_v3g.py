# 納品131 版 3 の直し 7（開発用データ B）
#  a) budget：探しつづける下限を λ_t×max(0.05, P_t) から λ_t×P_t にする（改善の割合で見る）。見こみがほぼ 0 の段（B の HIGH）を 1 試合目からあきらめていた。
#     先に回す価値 V_t との比べはそのまま（同じ単位の絶対の値）
#  b) lookahead：先読みのきっかけを、候補で次の試合が変わりうるもの（選手の状態）に絞る：連続記録の長さの違い・けが・期間の中の試合の数・起用の条件の値の違い。
#     B では、チームの成績の条件（hardLow・conflict・endgame）で 6 回・153 試合を使い、決定を 1 回も変えなかった。事前の調べ（nat：候補で次の試合が変わるのは起用・出場の値だけ）とも合う
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    if n != cnt: print('count', n, '!=', cnt, 'for', old[:120]); sys.exit(1)
    s = s.replace(old, new)
rep("""if (ei[t] > LAM[t] * Math.max(0.05, Pt) && ei[t] > V[t] && (cur.t < cur.kBase || t <= 1)) { go = true; break; }""",
    """if (ei[t] > LAM[t] * Pt && ei[t] > V[t] && (cur.t < cur.kBase || t <= 1)) { go = true; break; }""")
rep("""    if (Grem <= 3 && CC.some((c, i) => c.tier <= 1 && pend(i))) why.push('endgame');
    if (b.sc.sums[0] < Math.log(0.5)) why.push('hardLow');
    if (cur.t >= 3 * cur.kBase) why.push('massTry');
    const Brem = C.spec.maxTries - C.used.tries; if (Brem / Grem < 3) why.push('budgetShort');
    if (cands.some(x => x.sc.sums[1] > b.sc.sums[1] + 1e-9 && x.sc.sums[0] < b.sc.sums[0] - 1e-9)) why.push('conflict');""",
    """    for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (c.tier > 1 || c.type !== 'usage' || !c.inW[gi] || !pend(i)) continue; const vs = new Set(cands.map(x => JSON.stringify(x.f[i]))); if (vs.size > 1) { why.push('usage'); break; } }
    const Brem = C.spec.maxTries - C.used.tries;""")
rep("""     HARD・HIGH の連続記録が途中で候補の長さが違う・条件の選手がけが・残り 3 試合以内で HARD・HIGH が途中・HARD の見こみ＜0.5・この試合の試行が割り当ての 3 倍以上・残りの予算が 1 試合 3 回より少ない・
     HARD と HIGH の見こみが候補で逆になる */""",
    """     HARD・HIGH の連続記録が途中で候補の長さが違う・条件の選手がけが・期間の中でできなくなる試合がある・HARD・HIGH の起用の条件の値が候補で違う（直し 7：候補で次の試合が変わりうるものだけ） */""")
rep(""" *   state：期間の中でまだできる試合の数が計画より少なくなる試行""",
    """ *   budget：探しつづける下限は λ_t×P_t（改善の割合）。lookahead：きっかけは選手の状態（連続記録・けが・期間の試合の数・起用）だけ（直し 7）。
 *   state：期間の中でまだできる試合の数が計画より少なくなる試行""")
open(p, 'w', encoding='utf-8').write(s); print('ok', len(s))
