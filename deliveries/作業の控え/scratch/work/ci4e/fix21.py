# CI4 第2段.1（O57ze1・headless152n）：深い事実性の検査（候補1）と、分析タブの軽い指摘8。
# 変えるのは work/ci4e/mods_e1/tm_O53_99_zzci4a.js だけ。どの置きかえも「ちょうど1回」あることを確かめる。
# 計画：work/ci4e/CI4_S2_PLAN.md §1。使い方：python3 -I fix21.py <モジュールのパス>
import sys
P = sys.argv[1]
s = open(P, encoding='utf-8').read()
def rep(old, new, n=1):
    global s
    c = s.count(old)
    assert c == n, ('count', c, old[:120])
    s = s.replace(old, new)

# ---- 1. 版と、はじめの説明 ----
rep("const CI4_V = 'ci4-s1-2b';", "const CI4_V = 'ci4-s2-1'; // CI4 第2段.1 O57ze1：深い事実性の検査（判断のときの事実）・分析タブの指摘8 // 前：'ci4-s1-2b'")
rep("//  ・切りかえ：window.__CI4_OFF が真なら、生中継の表示と AI戦略の監査の欄は元のまま（集計の関数・ヘッドレスの命令は読むだけなので残る）。\n",
    "//  ・切りかえ：window.__CI4_OFF が真なら、生中継の表示と AI戦略の監査の欄は元のまま（集計の関数・ヘッドレスの命令は読むだけなので残る）。\n"
    "//  ・第2段.1（2026-12-07）：finalEvidence（1035 の区間）も「元を先に呼んでから読む」形で包む。記録が詳しく残る試合（st.g.final.detail）だけ、\n"
    "//    返った理由ごとに、その瞬間の判断の事実（r.f）で規則の条件の真偽と {finishPitch} の球種を写し、WeakMap（理由の物→写し）に置く。保存しない。\n"
    "//    理由の構造の検査は、記録で決まらない条件をこの写しで確かめる。切りかえ：window.__CI4DEEP_OFF か ci4DeepCtl({ off: true })。\n")

# ---- 2. 深い検査の入れ物（はじめのほうに置く。検査の関数が呼ばれる前に必ずできている） ----
rep("const CI4_OFF = () => { try { return typeof window !== 'undefined' && !!window.__CI4_OFF; } catch (e) { return false; } };\n",
    "const CI4_OFF = () => { try { return typeof window !== 'undefined' && !!window.__CI4_OFF; } catch (e) { return false; } };\n"
    "// CI4 第2段.1：判断のときの事実の写し（理由の物→{ c: [[条件の名前, 真偽]…], fin: {finishPitch} の球種, ph: 段階 }）。WeakMap なので、記録が消えれば消える。\n"
    "//   セーブに入れない（読み込みなおすと理由は新しい物になり、写しは無い）。乱数・時計を使わない。数はモジュールの変数（ヘッドレスの試験用）。\n"
    "const CI4_DEEP = new WeakMap(), CI4_DEEPS = { off: false, calls: 0, reasons: 0, err: 0 };\n"
    "const ci4DeepOff = () => { if (CI4_DEEPS.off) return true; try { return typeof window !== 'undefined' && !!window.__CI4DEEP_OFF; } catch (e) { return false; } };\n"
    "const ci4DeepKey = () => ci4DeepOff() ? 'deep-off' : 'deep' + CI4_DEEPS.reasons;\n"
    "function ci4DeepCtl(o) { const a = o || {}; if ('off' in a) CI4_DEEPS.off = !!a.off; return { off: ci4DeepOff(), calls: CI4_DEEPS.calls, reasons: CI4_DEEPS.reasons, err: CI4_DEEPS.err }; }\n")

# ---- 3. 検査の行 ----
rep(" 'CI-265'], label: '規則の条件のうち記録で決まるものが成り立つ' } };",
    " 'CI-265'], label: '規則の条件のうち記録で決まるものが成り立つ' },\n"
    "  // CI4 第2段.1：判断のときの事実（この起動のあいだに進めた、記録が詳しく残る試合だけ。保存しない）\n"
    "  'cond.deep': { ci: ['CI-208', 'CI-236', 'CI-237', 'CI-238', 'CI-239', 'CI-240', 'CI-241', 'CI-243', 'CI-244', 'CI-249', 'CI-252', 'CI-259', 'CI-260', 'CI-261', 'CI-265'], label: '判断のときの事実で、規則の条件がすべて成り立っていた' },\n"
    "  'cond.recon': { ci: ['CI-237', 'CI-239', 'CI-249', 'CI-259', 'CI-260', 'CI-261', 'CI-265'], label: '記録から作りなおした条件が、判断のときの事実と同じ' } };")

# ---- 4. 条件の名前（92 種）。どれも 1035 の finalFacts の式（work/ci4e/condexpr.txt）から書いた ----
NAMES = [
 ('aged', '打者の個人の記録が前の年のもの'),
 ('approveCenter', '真ん中の候補の損失が最小で、真ん中・高めのフォーク以外の候補より小さい'),
 ('approveFork', '高めのフォークの損失が最小で、真ん中・高めのフォーク以外の候補より小さい'),
 ('armMiss', '前の2球が続けて要求を外れ、投手の腕の側へずれた'),
 ('badBlock', '捕手のブロッキングが低い（46未満）'),
 ('breakLoss', '決め球（直球以外）の調子が落ちている'),
 ('bunting', 'バントの構えか、バントの作戦がある'),
 ('chases', 'ゾーンの外の球をよく振る（3球以上で28%超）'),
 ('confirmed', '観測で打者の弱い所が分かり、この対戦の観測が8球以上'),
 ('conflict', '事前の評価と、観測した反応が大きくちがう'),
 ('contact', '打者がミート型（ミート62以上でパワーより高い）'),
 ('deckDiff', '次の打者が投手か、強打者（ミートとパワーの平均63以上）'),
 ('deepShift', '外野が深い守備'),
 ('defenseChanged', '計画のときから守備の配置か守備の交代が変わった'),
 ('directional', '前の2球が続けて要求を外れ、左右か上下の同じ向きにずれた'),
 ('dpShift', '併殺の守備'),
 ('driftCenter', '前の2球が続けて真ん中に入り、要求を外れた'),
 ('dropWeapon', '決め球が落ちる球（フォーク・シンカー・チェンジアップ）'),
 ('edgeTake', '前の球（ゾーンの端）を見送った'),
 ('edgeTakeTwice', '前の2球（ゾーンの端）を続けて見送った'),
 ('fastRunner', '一塁に足の速い走者（走力65以上・二塁は空き）'),
 ('finishFast', '決め球が直球'),
 ('finishLow', '決め球が落ちる球（フォーク・シンカー・チェンジアップ）'),
 ('finishSlow', '決め球が直球以外'),
 ('firstSwing', '初球をよく振る（初球の観測3球以上で58%超）'),
 ('firstTake', '初球をあまり振らない（初球の観測3球以上で40%未満）'),
 ('flyer', '投手のゴロを打たせる能力が42以下'),
 ('gloveMiss', '前の2球が続けて要求を外れ、投手のグラブの側へずれた'),
 ('goodBlock', '捕手のブロッキングが高い（60以上）'),
 ('goodDefense', '守る球団の守備の値が高い（約64以上）'),
 ('goodFrame', '捕手のフレーミングが高い（60以上）'),
 ('grounder', '投手のゴロを打たせる能力が58以上'),
 ('hasFork', '投手がフォークを持っている'),
 ('hitterPark', '本塁打が出やすい球場'),
 ('hot', '観測で打者の強い所が見つかった'),
 ('hotCenter', '観測で打者が真ん中に強い'),
 ('inShift', '内野が前進守備'),
 ('investigating', '観測が少ない（5球未満か、弱い所が見つからず12球未満）'),
 ('knownWeapon', '投手の持ち球が分かっている'),
 ('lastWild', '前の球が要求を外れた（その球種のこの組の観測2球以上）'),
 ('newPair', '投手と捕手の組の経験が少ない'),
 ('noChase', 'ゾーンの外の球をあまり振らない（3球以上で25%未満）'),
 ('opportunity', '制球が荒れておらず、内角をあまり振っていない'),
 ('orderTurn', '打順が一巡した（2打席目以降）'),
 ('overuse', '決め球を多く使った（5球以上で、この対戦の45%超）'),
 ('pairKnown', '投手と捕手の組の経験がある'),
 ('pinch', '打者が代打で出たばかり'),
 ('platoon', '投手が左投げか、打者が左打席'),
 ('power', '打者のパワーが高い（65以上）'),
 ('prevWeapon', '前の球が決め球'),
 ('prior', 'この打者との前の打席の記録がある'),
 ('priorCount', '前の打席に同じカウントの記録がある'),
 ('priorData', '打者の事前の評価がある'),
 ('priorGoodHit', '前の打席の最後の球は安打だったが、要求どおりで、判断のときの予測の損失が小さかった'),
 ('priorHit', '前の打席の最後の球が安打'),
 ('priorLowTake', '前の打席の最後の球が、低めの直球以外で見送り'),
 ('priorSetup', '前の打席の最後の球が布石'),
 ('priorWhiff', '前の打席の最後の球が空振り'),
 ('recovery', '前の前の球は要求を外れ、前の球は要求どおり'),
 ('rejectedRisk', '首振りのあと、投手の案が選べる候補に入っていなかった'),
 ('reliever', '投手が救援（先発でない）'),
 ('secondWeapon', '投手の球種が3つ以上'),
 ('setup', '布石を置ける（2ストライク前・3ボール前・球種2つ以上）'),
 ('shift', '守備がふつうの配置でない'),
 ('shortcut', '布石を置けるが、最善の候補で弱い打球のアウトの見込みが10%超'),
 ('similarPitcher', '似た投手との対戦の記録がある'),
 ('slowRunner', '一塁に足の遅い走者（走力45未満）'),
 ('stable', '制球が安定（この組の観測4球以上で外れ39%未満）'),
 ('takes', '打者がよく見送る（観測4球以上で振る割合45%未満）'),
 ('thinPen', '控えの投手が残り2人以下'),
 ('tie', '最善と次の候補の損失がほぼ同じ'),
 ('tired', '投手の球数が78球以上'),
 ('tiredCatcher', '捕手が受けた球が95球超'),
 ('umpChanged', '球審の判定の傾向が変わった'),
 ('umpHigh', '球審が高めの際をストライクにしやすい'),
 ('umpLow', '球審が低めの際をストライクにしやすい'),
 ('umpSide', '球審が左右の際をストライクにしやすい'),
 ('umpSparse', '球審の判定の観測が6球未満'),
 ('umpTight', '球審が際をストライクにしにくい（10球以上で30%未満）'),
 ('unsafe', '候補の損失の差が許容の幅を超えた'),
 ('unsafeCenter', '真ん中の候補が最善よりはっきり危険'),
 ('unsafePlan', '計画の決め球の損失が許容の幅を超えた'),
 ('unstable', '制球が荒れているか、決め球の調子が落ちている'),
 ('verticalMiss', '前の球が要求を外れ、前の2球が同じ上下の向きに大きくずれた'),
 ('weakCommand', '打者の弱い所が分かっているが、制球が荒れている'),
 ('weakDefense', '守る球団の守備の値が低い（約58未満）'),
 ('weakSeen', '観測で打者の弱い所が見つかった'),
 ('weaponLoss', '決め球の調子が落ちている（観測3球以上）'),
 ('weaponReady', '決め球の調子がよい（観測2球以上）'),
 ('wild', '制球が荒れている（この組の観測3球以上で外れ57%超）'),
 ('wind', '風で打球の飛びが変わる'),
 ('young', '投手が24歳以下'),
]
assert len(NAMES) == 92 and len({k for k, _ in NAMES}) == 92
body = ''.join(f"  {k}: '{v}',\n" for k, v in NAMES).rstrip(',\n')
rep("  rejectRead: '投手の案に変えた（理由：観測した打者の反応）' };",
    "  rejectRead: '投手の案に変えた（理由：観測した打者の反応）',\n"
    "  // CI4 第2段.1：判断のときの事実で確かめる条件の名前。どれも 1035 の finalFacts の式から書いた（work/ci4e/condexpr.txt）\n" + body + " };")
rep("const ci4WhyJp = w => String(w || '').replace(/^条件が記録と合わない（(.*)）$/, (_, t) => '条件が記録と合わない（' + t.split('・').map(ci4CondJp).join('・') + '）')",
    "const ci4WhyJp = w => String(w || '').replace(/^(条件が記録と合わない|判断のときに条件が成り立っていない|記録から作りなおした条件が判断のときとちがう)（(.*)）$/, (_, h, t) => h + '（' + t.split('・').map(ci4CondJp).join('・') + '）')")

# ---- 5. 文面の作りなおし：{finishPitch} は、判断のときの値を渡したときだけ照らす（渡さなければ前と同じく、どの球種でもよい） ----
rep("// 文面を記録から作りなおして比べる（finalWords の写し）。{finishPitch} は記録に無いので、どの球種でもよいとする\n",
    "// 文面を記録から作りなおして比べる（finalWords の写し）。{finishPitch} は記録に無いので、どの球種でもよいとする\n"
    "// CI4 第2段.1：labels に finishPitch（判断のときの値）を渡したときだけ、その球種の名前で照らす\n")
rep("re += k === 'finishPitch' || labels[k] === undefined ? any : esc(labels[k]);", "re += labels[k] === undefined ? any : esc(labels[k]);")

# ---- 6. 検査の本体 ----
rep("  const failAt = (k, x, r, why) => { const c = chk[k]; c.fail++; if (c.ex.length < 8) c.ex.push(",
    "  // CI4 第2段.1：通らない例は、ふつう最初の 8 件（ヘッドレスの出力は前と同じ）。画面の「すべて出す」は o.ex で増やす\n"
    "  const exMax = Math.max(8, Math.min(5000, num(o.ex) | 0)), deepOn = !ci4DeepOff(), dp = { on: deepOn, reasons: 0, missing: 0, conds: 0, condOnly: 0, condFail: 0, diff: 0, fin: 0, finFail: 0 };\n"
    "  const failAt = (k, x, r, why) => { const c = chk[k]; c.fail++; if (c.ex.length < exMax) c.ex.push(")
rep("          reasons++; const ri = rulesBy.get(r.code), rule = ri == null ? null : FINAL_RULES[ri];\n",
    "          reasons++; const ri = rulesBy.get(r.code), rule = ri == null ? null : FINAL_RULES[ri];\n"
    "          // CI4 第2段.1：判断のときの事実の写し（この起動のあいだに 1035 が作った理由の物だけ）\n"
    "          const D = deepOn && r && typeof r === 'object' ? CI4_DEEP.get(r) : undefined, dc = D ? new Map(D.c) : null; if (D) dp.reasons++; else dp.missing++;\n")
rep("            else if (!ci4Render(T.text, lab).test(String(r.text))) { failAt('text.slots', x, r, '差し込みが記録と合わない（期待：' + String(T.text).replace(/\\{(\\w+)\\}/g, (_, k) => k === 'finishPitch' ? '（決め球）' : lab[k] || '？') + '）'); bad.add('text.slots'); }\n",
    "            else if (!ci4Render(T.text, lab).test(String(r.text))) { failAt('text.slots', x, r, '差し込みが記録と合わない（期待：' + String(T.text).replace(/\\{(\\w+)\\}/g, (_, k) => k === 'finishPitch' ? '（決め球）' : lab[k] || '？') + '）'); bad.add('text.slots'); }\n"
    "            // CI4 第2段.1：{finishPitch} は、判断のときの値（finalEvidence と同じ決め方の球種）があれば、その名前で照らす\n"
    "            else if (D && /\\{finishPitch\\}/.test(T.text)) { dp.fin++; const fl = D.fin != null ? PT_N[D.fin] : undefined;\n"
    "              if (!fl || !ci4Render(T.text, { ...lab, finishPitch: fl }).test(String(r.text))) { dp.finFail++; failAt('text.slots', x, r, '決め球の差し込みが判断のときの値（' + (fl || '不明') + '）と合わない'); bad.add('text.slots'); } }\n")
rep("            chk.cond.n++; let cf = false;\n"
    "            for (const c of rule[4]) { const st = cond[c] || (cond[c] = { cond: c, ci: CI4_COND_CI[c] || null, n: 0, fail: 0, skip: 0, ex: [] }), val = F ? F[c] : undefined;\n"
    "              if (val === undefined) { st.skip++; continue; } st.n++; if (!val) { st.fail++; cf = true; if (st.ex.length < 4) st.ex.push({ row: x.id, code: r.code, text: r.text }); } }\n"
    "            if (cf) { failAt('cond', x, r, '条件が記録と合わない（' + rule[4].filter(c => F && F[c] === false).join('・') + '）'); bad.add('cond'); }\n"
    "            if (rule[4].some(c => !F || F[c] === undefined)) chk.cond.skip++;\n",
    "            chk.cond.n++; let cf = false, df = false, rf = false, rn = false;\n"
    "            // CI4 第2段.1：記録で決まらない条件は、判断のときの値があればそれで決める（deep）。どちらでも決まらないものだけを skip に残す。\n"
    "            //   記録で決まる条件に判断のときの値もあれば、2つが同じかを数える（diff：記録から作りなおした事実の確かめ）\n"
    "            for (const c of rule[4]) { const st = cond[c] || (cond[c] = { cond: c, ci: CI4_COND_CI[c] || null, n: 0, fail: 0, skip: 0, deep: 0, deepFail: 0, diff: 0, ex: [] }), val = F ? F[c] : undefined, dv = dc && dc.has(c) ? dc.get(c) : undefined;\n"
    "              if (dv !== undefined) { dp.conds++; if (dv === false) { st.deepFail++; dp.condFail++; df = true; if (st.ex.length < 4) st.ex.push({ row: x.id, code: r.code, text: r.text, deep: true }); } }\n"
    "              if (val === undefined) { if (dv === undefined) st.skip++; else { st.deep++; dp.condOnly++; } continue; }\n"
    "              st.n++; if (!val) { st.fail++; cf = true; if (st.ex.length < 4) st.ex.push({ row: x.id, code: r.code, text: r.text }); }\n"
    "              if (dv !== undefined) { rn = true; if (dv !== !!val) { st.diff++; dp.diff++; rf = true; } } }\n"
    "            if (cf) { failAt('cond', x, r, '条件が記録と合わない（' + rule[4].filter(c => F && F[c] === false).join('・') + '）'); bad.add('cond'); }\n"
    "            if (rule[4].some(c => (!F || F[c] === undefined) && !(dc && dc.has(c)))) chk.cond.skip++;\n"
    "            if (D) { chk['cond.deep'].n++; if (df) { failAt('cond.deep', x, r, '判断のときに条件が成り立っていない（' + rule[4].filter(c => dc.get(c) === false).join('・') + '）'); bad.add('cond.deep'); } } else chk['cond.deep'].skip++;\n"
    "            if (D && rn) { chk['cond.recon'].n++; if (rf) { failAt('cond.recon', x, r, '記録から作りなおした条件が判断のときとちがう（' + rule[4].filter(c => F && F[c] !== undefined && dc.has(c) && dc.get(c) !== !!F[c]).join('・') + '）'); bad.add('cond.recon'); } } else if (!D) chk['cond.recon'].skip++;\n")
rep("  const conds = Object.values(cond).sort((a, b) => b.fail - a.fail || b.n - a.n || (a.cond < b.cond ? -1 : 1));\n"
    "  return { v: CI4_V, games: gcount, rows, reasons, team: o.team || null, checks: Object.values(chk), conds, flagged, scope: '捕手リードAIの詳細な記録（直近3試合・各600球まで）。判断のときの事実（打者の読み・疲れの内訳など）は記録に残らないので、記録で決まる条件だけを検査する' };",
    "  const conds = Object.values(cond).sort((a, b) => (b.fail + b.deepFail) - (a.fail + a.deepFail) || (b.n + b.deep) - (a.n + a.deep) || (a.cond < b.cond ? -1 : 1));\n"
    "  return { v: CI4_V, games: gcount, rows, reasons, team: o.team || null, checks: Object.values(chk), conds, flagged, deep: dp,\n"
    "    scope: '捕手リードAIの詳細な記録（直近3試合・各600球まで）。規則の条件は、記録で決まるものを記録で確かめ、記録で決まらないもの（打者の読み・疲れの内訳など）は、判断のときの事実があればそれで確かめる。判断のときの事実は保存しないので、この起動のあいだに進めた自分の球団の試合（記録が詳しく残る試合）だけ' };")

# ---- 7. 印の表とメモの鍵：判断のときの事実の数が変われば、前の値を使わない ----
rep("const sig = (book.recent || []).map(g => g.key + ':' + (g.rows || []).length).join('|');",
    "const sig = (book.recent || []).map(g => g.key + ':' + (g.rows || []).length).join('|') + '|' + ci4DeepKey();")
rep("return ci4MemoRec('audit', ci4MemoRecKey(N, rec), 'audit\\u0004' + ko, () => _au.call(this, N, opt)); };",
    "return ci4MemoRec('audit', ci4MemoRecKey(N, rec), 'audit\\u0004' + ko + '\\u0004' + ci4DeepKey(), () => _au.call(this, N, opt)); };")

# ---- 8. finalEvidence の包み（finalNegotiate の包みのすぐあと） ----
rep("      CI4_AUD.set(a, { req: pz(a.requested), first: pz(a.initial), pitcher: pz(a.pitcher), agreed: pz(a.agreed), rc: (a.reason || []).map(x => pz(x.candidate)), gc: (a.agreement || []).map(x => pz(x.candidate)) }); } } catch (e) { }\n"
    "    return a;\n"
    "  };\n"
    "}\n",
    "      CI4_AUD.set(a, { req: pz(a.requested), first: pz(a.initial), pitcher: pz(a.pitcher), agreed: pz(a.agreed), rc: (a.reason || []).map(x => pz(x.candidate)), gc: (a.agreement || []).map(x => pz(x.candidate)) }); } } catch (e) { }\n"
    "    return a;\n"
    "  };\n"
    "}\n"
    "// CI4 第2段.1（深い事実性の検査・候補1）：finalEvidence（1035 の区間）は、元を先に呼んでから読むだけ。返り値・引数・r を書きかえない。例外を外に出さない。\n"
    "//   記録が詳しく残る試合（st.g.final.detail：自分の球団の試合・生中継など。finalCommit が理由を S.ai1035 に残す試合）だけ、返った理由ごとに\n"
    "//   その瞬間の r.f で、規則の rule[4] の各条件の真偽（finalApplicable と同じく真か偽か）と、{finishPitch} の球種（finalEvidence と同じ決め方：\n"
    "//   future ? future.t : r.f.weapon。future は r.work.continuations と finalNextId から）を写す。finalNextId は読むだけの関数。\n"
    "{\n"
    "  let ruleBy = null;\n"
    "  const _fe = finalEvidence; finalEvidence = function (r, ids, chosen, other, phase) {\n"
    "    const out = _fe.apply(this, arguments);\n"
    "    try {\n"
    "      if (Array.isArray(out) && out.length && !ci4DeepOff() && r && r.f && r.st && r.st.g && r.st.g.final && r.st.g.final.detail) {\n"
    "        if (!ruleBy) ruleBy = new Map(FINAL_RULES.map(x => [x[0], x]));\n"
    "        const f = r.f, w = r.work, fu = w && w.continuations && r.source && r.source.targets ? r.source.targets[finalNextId(w, chosen)] : null, fin = fu ? fu.t : f.weapon;\n"
    "        for (const x of out) { const rule = x && typeof x === 'object' ? ruleBy.get(x.code) : null; if (!rule) continue; CI4_DEEP.set(x, { c: rule[4].map(c => [c, !!f[c]]), fin, ph: phase }); CI4_DEEPS.reasons++; }\n"
    "        CI4_DEEPS.calls++;\n"
    "      }\n"
    "    } catch (e) { CI4_DEEPS.err++; }\n"
    "    return out;\n"
    "  };\n"
    "}\n")

# ---- 9. 分析タブ（指摘8）：その場で残りの行を開ける。形成中の印を左の列にも ----
rep("const CI4_MORE = '（ほかの行は、AI専用ヘッドレスモード（画面を出さずに記録を読むモード）で読めます）';\n",
    "// CI4 第2段.1（U-2 の見なおし4回目 指摘8）：ふつうの利用者が使えないモードへの案内（CI4_MORE）をやめ、その場で残りの行を開けるようにした\n")
rep("const CI4_UI = { open: {}, by: 'team', kind: 'C' };",
    "const CI4_UI = { open: {}, by: 'team', kind: 'C', more: {} };   // more：「ほかのN行も出す」で開いた表（モジュールの変数。セーブに入れない）")
rep("const ci4Form = (on, why) => on ? `<span class=\"ci4-form\">形成中</span><small class=\"ci4-ci\">${ci4Esc(why)}</small>` : '';\n",
    "const ci4Form = (on, why) => on ? `<span class=\"ci4-form\">形成中</span><small class=\"ci4-ci\">${ci4Esc(why)}</small>` : '';\n"
    "// CI4 第2段.1（指摘8）：形成中の印を、表の左の列（止まる列）の名前の横にも付ける（右の列の印と理由は残す）\n"
    "const ci4FormS = on => on ? ' <span class=\"ci4-form ci4-form-s\">形成中</span>' : '';\n"
    "// 「ほかのN行も出す」のボタン（開いた状態は CI4_UI.more。押したら欄を描きなおす）\n"
    "function ci4MoreBtn(parent, key, label, run) { const b = aiuiE('button', 'ci4-more', parent, label); b.type = 'button'; b.onclick = () => { CI4_UI.more[key] = !CI4_UI.more[key]; run(); }; return b; }\n"
    "function ci4MoreRows(parent, key, total, lim, run) { if (total <= lim) return; const on = !!CI4_UI.more[key];\n"
    "  aiuiE('p', 'aiui-note', parent, on ? `球数の多い順に、全 ${total}行を出しています。` : `球数の多い順に ${lim}行を出しています。ほかに ${total - lim}行あります。`);\n"
    "  ci4MoreBtn(parent, key, on ? `最初の${lim}行だけにする` : `ほかの${total - lim}行も出す`, run); }\n")
rep("#npb-ai-strategy .ci4-def li{margin:.1rem 0}",
    "#npb-ai-strategy .ci4-def li{margin:.1rem 0}\n"
    "#npb-ai-strategy .ci4-more{display:block;min-height:40px;margin:.2rem 0 .5rem;padding:.3rem .8rem;border-radius:9px;border:1px solid var(--edge,#2a3d66);background:#13234a;color:#dfe8ff;font-weight:700;font-size:.8rem}\n"
    "#npb-ai-strategy .ci4-form-s{margin-left:.25em;vertical-align:1px}")
# C3 中央
rep("  ci4Lazy(box, 'plog', '配球の監査：中央・12カウント（全試合の一球の記録・読むだけ）', body => {",
    "  ci4Lazy(box, 'plog', '配球の監査：中央・12カウント（全試合の一球の記録・読むだけ）', (body, run) => {")
rep("    const rowOf = (name, r) => [ci4Esc(name), r.n.toLocaleString(), ci4Cell(r.req),",
    "    const rowOf = (name, r) => [ci4Esc(name) + ci4FormS(r.forming), r.n.toLocaleString(), ci4Cell(r.req),")
rep("    const shown = R.rows.slice(0, 40);\n", "    const shown = CI4_UI.more.center ? R.rows : R.rows.slice(0, 40);\n")
rep("    if (R.rows.length > shown.length) aiuiE('p', 'aiui-note', P1, `球数の多い順に ${shown.length}行を出しています。ほかに ${R.rows.length - shown.length}行あります${CI4_MORE}。`);\n",
    "    ci4MoreRows(P1, 'center', R.rows.length, 40, run);\n")
# C4 首振り
rep("    const B = ci4Battery(N, CI4_UI.kind), shown = B.rows.slice(0, 40), K = B.kind;",
    "    const B = ci4Battery(N, CI4_UI.kind), shown = CI4_UI.more.bat ? B.rows : B.rows.slice(0, 40), K = B.kind;")
rep("      ci4Esc(ci4Who(N, K, r.id)), r.n.toLocaleString(), ci4Cell(r.shake),",
    "      ci4Esc(ci4Who(N, K, r.id)) + ci4FormS(r.forming), r.n.toLocaleString(), ci4Cell(r.shake),")
rep("    if (B.rows.length > shown.length) aiuiE('p', 'aiui-note', body, `球数の多い順に ${shown.length}行を出しています。ほかに ${B.rows.length - shown.length}行あります${CI4_MORE}。`);\n",
    "    ci4MoreRows(body, 'bat', B.rows.length, 40, run);\n")
# C6 理由の構造の検査
rep("  ci4Lazy(wrap, 'aud', '配球の監査：理由の構造の検査（読むだけ）', body => {\n    const A = ci4Audit(N, {});\n",
    "  ci4Lazy(wrap, 'aud', '配球の監査：理由の構造の検査（読むだけ）', (body, run) => {\n    const A = ci4Audit(N, CI4_UI.more.ex ? { ex: 5000 } : {}), dp = A.deep || {};\n")
rep("    aiuiTbl(body, ['検査', '対象', '通らない', '記録で決まらない'], A.checks.map(c => [ci4Esc(c.label), c.n.toLocaleString(), c.fail ? `<span class=\"ci4-bad\">${c.fail}</span>` : '<span class=\"ci4-ok\">0</span>', c.skip ? c.skip.toLocaleString() : '—']), true);\n",
    "    // CI4 第2段.1：判断のときの事実で確かめた数（この起動のあいだだけ。保存しない）\n"
    "    aiuiE('p', 'aiui-note', body, dp.on === false ? '判断のときの事実の検査は切ってあります。' : `判断のときの事実がある理由：${num(dp.reasons).toLocaleString()}件（無い理由 ${num(dp.missing).toLocaleString()}件）。判断のときの事実は保存しないので、この起動のあいだに進めた自分の球団の試合の理由だけにあります。読み込みなおした試合・この起動の前の試合の理由には無く、その理由は記録で決まる検査だけをします。`);\n"
    "    aiuiTbl(body, ['検査', '対象', '通らない', '確かめられない'], A.checks.map(c => [ci4Esc(c.label), c.n.toLocaleString(), c.fail ? `<span class=\"ci4-bad\">${c.fail}</span>` : '<span class=\"ci4-ok\">0</span>', c.skip ? c.skip.toLocaleString() : '—']), true);\n"
    "    ci4Defs(body, [['確かめられない（条件）', '記録でも判断のときの事実でも決まらない条件がある理由の数（合否を付けない）'], ['確かめられない（判断のときの事実）', '判断のときの事実が無い理由の数'],\n"
    "      ['判断のときの事実', '捕手リードAIが理由の文を作った瞬間の判断の事実。理由の規則の条件がそのとき成り立っていたかと、文の「決め球」の球種を写す']]);\n")
rep("      if (c.fail > c.ex.length) aiuiE('p', 'aiui-note', body, `「${c.label}」の通らない ${c.fail}件のうち、上に出したのは最初の ${c.ex.length}件です（ほか ${c.fail - c.ex.length}件）${CI4_MORE}。`); }\n",
    "      if (c.fail > c.ex.length) aiuiE('p', 'aiui-note', body, `「${c.label}」の通らない ${c.fail}件のうち、上に出したのは最初の ${c.ex.length}件です（ほか ${c.fail - c.ex.length}件）。`); }\n"
    "    if (CI4_UI.more.ex || A.checks.some(c => c.fail > c.ex.length)) ci4MoreBtn(body, 'ex', CI4_UI.more.ex ? '通らない例を最初の8件だけにする' : '通らない例をすべて出す', run);\n")
rep("    const cs = A.conds.filter(c => c.n + c.skip > 0), bad = cs.filter(c => c.fail), top = cs.filter(c => !c.fail).slice(0, 12);\n"
    "    const P = aiuiPanel(body, '規則の条件（記録で決まるものだけ）', 'list');\n"
    "    aiuiTbl(P, ['条件', '確かめた', '成り立たない', '記録で決まらない'], [...bad, ...top].map(c => [ci4Esc(ci4CondJp(c.cond)), c.n.toLocaleString(), c.fail ? `<span class=\"ci4-bad\">${c.fail}</span>` : '0', c.skip.toLocaleString()]), true);\n"
    "    aiuiE('p', 'aiui-note', P, `使われた条件 ${cs.length}種のうち、成り立たなかったもの ${bad.length}種と、確かめた数の多いもの ${top.length}種を出しています（ほか ${cs.length - bad.length - top.length}種）${CI4_MORE}。判断のときの事実のうち記録に残らないもの（打者の読み・疲れの内訳など）は「記録で決まらない」に数え、合否を付けません。`);\n",
    "    const cs = A.conds.filter(c => c.n + c.skip + num(c.deep) > 0), bad = cs.filter(c => c.fail || c.deepFail), rest = cs.filter(c => !c.fail && !c.deepFail), top = CI4_UI.more.cond ? rest : rest.slice(0, 12);\n"
    "    const P = aiuiPanel(body, '規則の条件（記録と、判断のときの事実で確かめる）', 'list');\n"
    "    const badN = n => n ? `<span class=\"ci4-bad\">${n}</span>` : '0';\n"
    "    aiuiTbl(P, ['条件', '記録で確かめた', '記録で成り立たない', '判断のときの事実だけで確かめた', '判断のときに成り立たない', 'どちらでも決まらない'], [...bad, ...top].map(c => [ci4Esc(ci4CondJp(c.cond)), c.n.toLocaleString(), badN(c.fail), num(c.deep).toLocaleString(), badN(num(c.deepFail)), c.skip.toLocaleString()]), true);\n"
    "    aiuiE('p', 'aiui-note', P, `使われた条件 ${cs.length}種のうち、成り立たなかったもの ${bad.length}種と、確かめた数の多いもの ${top.length}種を出しています${rest.length > top.length ? `（ほか ${rest.length - top.length}種）` : ''}。記録に残らない事実（打者の読み・疲れの内訳など）は、判断のときの事実があればそれで確かめます。どちらでも決まらない条件は合否を付けません。`);\n"
    "    if (rest.length > 12) ci4MoreBtn(P, 'cond', CI4_UI.more.cond ? '確かめた数の多い12種だけにする' : `ほかの${rest.length - 12}種も出す`, run);\n")
# C1 辞書：まだ使われていない規則の一覧を、その場で開ける
rep("  ci4Lazy(wrap, 'dict', '配球の監査：理由の辞書と文面の反復（読むだけ）', body => {",
    "  ci4Lazy(wrap, 'dict', '配球の監査：理由の辞書と文面の反復（読むだけ）', (body, run) => {")
rep("    if (F.unfired.length) aiuiE('p', 'aiui-note', body, `今季まだ使われていない規則：${F.unfired.length}件。どの規則かは、AI専用ヘッドレスモード（画面を出さずに記録を読むモード）で読めます。`);\n",
    "    if (F.unfired.length) { aiuiE('p', 'aiui-note', body, `今季まだ使われていない規則：${F.unfired.length}件。`); ci4MoreBtn(body, 'unfired', CI4_UI.more.unfired ? '一覧を閉じる' : 'まだ使われていない規則の一覧を出す', run);\n"
    "      if (CI4_UI.more.unfired) aiuiTbl(body, ['まだ使われていない規則（辞書の最初の文面）', '使う段階'], F.unfired.map(u => [ci4Esc(ci4RuleJp(u.code)), u.phase === 'agreement' ? '合意' : '要求']), true); }\n")

assert 'CI4_MORE' not in s.replace("（CI4_MORE）", ''), 'CI4_MORE remains'
open(P, 'w', encoding='utf-8').write(s)
print('fix21 ok', len(s))
