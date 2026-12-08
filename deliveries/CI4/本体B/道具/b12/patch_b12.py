# CI4 本体B-1-2（計画 deliveries/CI4/本体B/CI4_BODY_B12_PLAN.md §1 の L1〜L4）を tm_O53_99_zzci4b.js（第3段.2 の O57zg2 の物）に当てる。
# python3 -I patch_b12.py <tm_O53_99_zzci4b.js> [K の JSON（- なら今の CI4SH_K のまま）] [model の名前（既定 ci4s-v2）]
#  L1・L2：試合ごとのリーグの値 lg（その試合の最初の評価の時の S.bs の合計。開幕すぐは CI4SH_LG に使用球の倍率をかけた値に寄せる。W＝3000 打席）。WeakMap（鍵は試合の入れ物）
#  L3：model は v.lg があればそのリーグの値を使う。L4：型の名前・W・値の範囲を鍵に入れる。
# どの置きかえも、ファイルにちょうど1か所でなければ止まる。書いた時刻はファイルの保存の時刻を見ること。
import sys, json
f = sys.argv[1]; Kjson = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != '-' else None; MODEL = sys.argv[3] if len(sys.argv) > 3 else 'ci4s-v2'
s = open(f, encoding='utf-8').read()
def one(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:90]); s = s.replace(old, new)
one("const CI4SH_VER = Object.freeze({ model: 'ci4s-v1', depth: 2, cap: 20000, plan: 'CI4_BODY_A_PLAN §6・CI4_BODY_A2_PLAN・CI4_BODY_B_PLAN §1・§7' });",
    "const CI4SH_VER = Object.freeze({ model: '%s', depth: 2, cap: 20000, plan: 'CI4_BODY_A_PLAN §6・CI4_BODY_A2_PLAN・CI4_BODY_B_PLAN §1・§7・CI4_BODY_B12_PLAN' });" % MODEL)
one("const CI4SH_LG = Object.freeze({ bb: 0.085, k: 0.175, hbp: 0.008, hr: 0.024, babip: 0.295, wb: 200, wp: 300 });",
    "const CI4SH_LG = Object.freeze({ bb: 0.085, k: 0.175, hbp: 0.008, hr: 0.024, babip: 0.295, wb: 200, wp: 300,\n"
    "  // 本体B-1-2（L1・L4）：試合ごとのリーグの値を、その年の成績の合計へ寄せる重み（打席。固定・合わせない）と、値の範囲\n"
    "  lgw: 3000, lgR: Object.freeze({ bb: Object.freeze([0.03, 0.15]), k: Object.freeze([0.08, 0.30]), hbp: Object.freeze([0.002, 0.02]), hr: Object.freeze([0.004, 0.05]), babip: Object.freeze([0.24, 0.35]) }) });")
if Kjson:
    K = json.load(open(Kjson, encoding='utf-8')); K = K.get('K', K)
    keys = ['wb', 'wp', 'chase', 'whiffOut', 'whiffIn', 'swingSlope', 'foulOut', 'foulIn', 'calledOut', 'obsW', 'sd0', 'sdCtl', 'sdFat', 'sdSense']
    assert set(K) >= set(keys), sorted(set(keys) - set(K))
    i = s.index('const CI4SH_K = Object.freeze({'); j = s.index('});', i) + 3
    s = s[:i] + 'const CI4SH_K = Object.freeze({ ' + ', '.join('%s: %s' % (k, json.dumps(K[k])) for k in keys) + ' });' + s[j:]
one("  const SC = new Map();\n",
    "  const SC = new Map();\n"
    "  // ---- 本体B-1-2（L1・L2）：試合ごとのリーグの値。その試合の最初の評価の時（試合の最初の球の前）の S.bs（全部の打者の行）の合計から出す。\n"
    "  //   開幕すぐは CI4SH_LG に使用球の倍率（ballOf：本塁打は掛ける・四球は足す）をかけた値に寄せる（重み lgw 打席）。WeakMap（鍵は試合の入れ物）で持ち、セーブに入らない。\n"
    "  //   どちらもだれでも見られる値（リーグの成績・シーズンの初めにニュースで知らせる使用球）。真値・次の乱数は読まない\n"
    "  const LGM = new WeakMap();\n"
    "  const lgPrior = y => { let bo = null; try { bo = typeof ballOf === 'function' && y != null ? ballOf(y) : null; } catch (e) { bo = null; } const L = CI4SH_LG;\n"
    "    return { bb: L.bb + nm(bo && bo.bb, 0), k: L.k, hbp: L.hbp, hr: L.hr * nm(bo && bo.hr, 1), babip: L.babip }; };\n"
    "  const lgCalc = S => {\n"
    "    const L = CI4SH_LG, W = L.lgw, R = L.lgR, P = lgPrior(S ? nm(S.y, null) : null), T = S && S.bs && typeof S.bs === 'object' ? S.bs : null;\n"
    "    let pa = 0, ab = 0, h = 0, hr = 0, bb = 0, k = 0, hbp = 0, sf = 0;\n"
    "    if (T) for (const id of Object.keys(T)) { const r = T[id]; if (!Array.isArray(r)) continue; pa += nm(r[B.PA], 0); ab += nm(r[B.AB], 0); h += nm(r[B.H], 0); hr += nm(r[B.HR], 0); bb += nm(r[B.BB], 0); k += nm(r[B.K], 0); hbp += nm(r[B.HBP], 0); sf += nm(r[B.SF], 0); }\n"
    "    const f = (x, p) => (x + p * W) / (pa + W), bip = Math.max(0, ab - k - hr + sf);\n"
    "    return Object.freeze({ bb: cl(f(bb, P.bb), R.bb[0], R.bb[1]), k: cl(f(k, P.k), R.k[0], R.k[1]), hbp: cl(f(hbp, P.hbp), R.hbp[0], R.hbp[1]), hr: cl(f(hr, P.hr), R.hr[0], R.hr[1]),\n"
    "      babip: cl((Math.max(0, h - hr) + P.babip * W) / (bip + W), R.babip[0], R.babip[1]), pa });\n"
    "  };\n"
    "  const lgOf = st => { const g = st && st.g, S = st && st.ctx && st.ctx.S; if (!g || typeof g !== 'object') return lgCalc(S); let v = LGM.get(g); if (!v) { v = lgCalc(S); LGM.set(g, v); } return v; };\n")
one("est, bat, pit,\n      frame:", "est, bat, pit, lg: lgOf(st),\n      frame:")
one("p = v.pit || { bf: 0, h: 0, hr: 0, bb: 0, k: 0, hbp: 0 }, L = CI4SH_LG;", "p = v.pit || { bf: 0, h: 0, hr: 0, bb: 0, k: 0, hbp: 0 }, L = v.lg || CI4SH_LG;   // 本体B-1-2 L3")
open(f, 'w', encoding='utf-8').write(s)
print('PATCH_B12_OK', MODEL, 'K' if Kjson else 'K=今のまま')
