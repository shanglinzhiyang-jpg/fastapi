# CI4 本体B-1-3（計画 deliveries/CI4/本体B/CI4_BODY_B13_PLAN.md §1 の M1・M2）を tm_O53_99_zzci4b.js（本体B-1-2 の O57zg3 の物）に当てる。
# python3 -I patch_b13.py <tm_O53_99_zzci4b.js> [model の名前（既定 ci4s-v3）]
#  M1：lg を「成績の入れ物 S と回 S.done の組」で最初に評価する時の S.bs から作り、同じ組の全部の試合で同じ値を使う（WeakMap。鍵は S、中身は回と値）。
#      回の番号が数でない入れ物（回を持たない試合）は、B-1-2 と同じく試合の入れ物 st.g を鍵にする。式（W・前の値・範囲）は変えない。
#  M2：型の名前、CI4SH_LG の使わない wb・wp を消す、コメントと根拠の文を直す。係数（CI4SH_K）は変えない。
# どの置きかえも、ファイルにちょうど1か所でなければ止まる。書いた時刻はファイルの保存の時刻を見ること。
import sys
f = sys.argv[1]; MODEL = sys.argv[2] if len(sys.argv) > 2 else 'ci4s-v3'
s = open(f, encoding='utf-8').read()
def one(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:90]); s = s.replace(old, new)
one("const CI4SH_VER = Object.freeze({ model: 'ci4s-v2', depth: 2, cap: 20000, plan: 'CI4_BODY_A_PLAN §6・CI4_BODY_A2_PLAN・CI4_BODY_B_PLAN §1・§7・CI4_BODY_B12_PLAN' });",
    "const CI4SH_VER = Object.freeze({ model: '%s', depth: 2, cap: 20000, plan: 'CI4_BODY_A_PLAN §6・CI4_BODY_A2_PLAN・CI4_BODY_B_PLAN §1・§7・CI4_BODY_B12_PLAN・CI4_BODY_B13_PLAN' });" % MODEL)
one("// リーグの値（縮める先）と縮める重み。校正していない（第B段で校正する）\nconst CI4SH_LG = Object.freeze({ bb: 0.085, k: 0.175, hbp: 0.008, hr: 0.024, babip: 0.295, wb: 200, wp: 300,\n",
    "// リーグの値：lg（その回の初めのリーグの成績から作る値）が無いときの値と、開幕すぐの前の値（使用球の倍率をかける）。縮める重みは CI4SH_K の wb・wp（本体B-1-3 で使わない wb・wp を消した）\nconst CI4SH_LG = Object.freeze({ bb: 0.085, k: 0.175, hbp: 0.008, hr: 0.024, babip: 0.295,\n")
one("  // ---- 本体B-1-2（L1・L2）：試合ごとのリーグの値。その試合の最初の評価の時（試合の最初の球の前）の S.bs（全部の打者の行）の合計から出す。\n",
    "  // ---- 本体B-1-2（L1）・本体B-1-3（M1）：リーグの値。成績の入れ物 S と回 S.done の組で最初に評価する時（その回のどの試合も終わっていない時）の S.bs（全部の打者の行）の合計から出し、同じ回の全部の試合で同じ値を使う。\n")
one("  //   開幕すぐは CI4SH_LG に使用球の倍率（ballOf：本塁打は掛ける・四球は足す）をかけた値に寄せる（重み lgw 打席）。WeakMap（鍵は試合の入れ物）で持ち、セーブに入らない。\n",
    "  //   開幕すぐは CI4SH_LG に使用球の倍率（ballOf：本塁打は掛ける・四球は足す）をかけた値に寄せる（重み lgw 打席）。WeakMap（鍵は成績の入れ物。回を持たない入れ物は試合の入れ物）で持ち、セーブに入らない。\n")
one("  //   どちらもだれでも見られる値（リーグの成績・シーズンの初めにニュースで知らせる使用球）。真値・次の乱数は読まない\n",
    "  //   どちらもだれでも見られる値（済んだ回までのリーグの公式の成績・その年の使用球の決まり〔使用球の設定の画面に出る。選手の真値ではない〕）。真値・次の乱数・同じ回のほかの試合の成績は読まない\n")
one("  const LGM = new WeakMap();\n", "  const LGM = new WeakMap(), LGG = new WeakMap();\n")
one("  const lgOf = st => { const g = st && st.g, S = st && st.ctx && st.ctx.S; if (!g || typeof g !== 'object') return lgCalc(S); let v = LGM.get(g); if (!v) { v = lgCalc(S); LGM.set(g, v); } return v; };",
    "  const lgOf = st => { const g = st && st.g, S = st && st.ctx && st.ctx.S, r = S && typeof S === 'object' ? Number(S.done) : NaN;\n"
    "    if (Number.isFinite(r)) { let e = LGM.get(S); if (!e || e.r !== r) { e = { r, v: lgCalc(S) }; LGM.set(S, e); } return e.v; }\n"
    "    if (!g || typeof g !== 'object') return lgCalc(S); let v = LGG.get(g); if (!v) { v = lgCalc(S); LGG.set(g, v); } return v; };")
open(f, 'w', encoding='utf-8').write(s); print('PATCH_B13_OK', MODEL)
