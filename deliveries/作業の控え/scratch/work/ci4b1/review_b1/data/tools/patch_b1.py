# CI4 本体B-1（計画 deliveries/CI4/本体B/CI4_BODY_B_PLAN.md §1・§7）を tm_O53_99_zzci4b.js に当てる。python3 -I patch_b1.py <tm_O53_99_zzci4b.js> [K の JSON（無ければ v0 の値）] [model の名前（無ければ ci4s-v0）]
# B1-1：実投球の予測（着いた所の反応の6区分 react.act・合意した狙いの6区分 react.agr・着いた球の値 cAct）を記録に足す（評価のあと、実投球で行を選ぶだけ）。
# B1-3：係数を1つの凍った入れ物 CI4SH_K にまとめる（既定は v0 の値。式の形は変えない）。_test.evaluate に係数を渡せる。
# 書いた時刻はファイルの保存の時刻を見ること。
import sys, json
f = sys.argv[1]; Kjson = sys.argv[2] if len(sys.argv) > 2 and sys.argv[2] != '-' else None; MODEL = sys.argv[3] if len(sys.argv) > 3 else 'ci4s-v0'
s = open(f, encoding='utf-8').read()
def one(old, new):
    global s
    assert s.count(old) == 1, (s.count(old), old[:90]); s = s.replace(old, new)
K0 = {"wb": 200, "wp": 300, "chase": 0.245, "whiffOut": 0.05, "whiffIn": -0.014, "swingSlope": 0.015, "foulOut": 0.033, "foulIn": -0.008, "calledOut": 0.012, "obsW": 0.06, "sd0": 0.145, "sdCtl": 0.0015, "sdFat": 0.12, "sdSense": 0.040}
K = dict(K0)
if Kjson:
    k = json.load(open(Kjson)); assert set(k) <= set(K0), set(k) - set(K0); K.update(k)
js = lambda d: '{ ' + ', '.join(f'{a}: {json.dumps(d[a])}' for a in K0) + ' }'
# 頭の注
one("// 本体A-3（直しの版。", "// 本体B-1（計画 deliveries/CI4/本体B/CI4_BODY_B_PLAN.md §1・§7）：記録に実投球の予測（着いた所の反応の6区分 react.act・合意した狙いの6区分 react.agr・着いた球の値 cAct）を足す。\n"
    "//   係数を1つの凍った入れ物 CI4SH_K にまとめる（式の形は v0 と同じ。CI4SH_K0 が v0 の値）。評価は実投球・結果を使わない（実投球は評価のあとで記録の行を選ぶのに読むだけ）。\n// 本体A-3（直しの版。")
one("const CI4SH_VER = Object.freeze({ model: 'ci4s-v0', depth: 2, cap: 20000, plan: 'CI4_BODY_A_PLAN §6・CI4_BODY_A2_PLAN' });",
    f"const CI4SH_VER = Object.freeze({{ model: '{MODEL}', depth: 2, cap: 20000, plan: 'CI4_BODY_A_PLAN §6・CI4_BODY_A2_PLAN・CI4_BODY_B_PLAN §1・§7' }});")
one("const CI4SH_LG = Object.freeze({ bb: 0.085, k: 0.175, hbp: 0.008, hr: 0.024, babip: 0.295, wb: 200, wp: 300 });\n",
    "const CI4SH_LG = Object.freeze({ bb: 0.085, k: 0.175, hbp: 0.008, hr: 0.024, babip: 0.295, wb: 200, wp: 300 });\n"
    "// 本体B-1（§7.3）：係数の入れ物。CI4SH_K0＝v0 の値（縮める重み wb・wp は CI4SH_LG と同じ値）。CI4SH_K＝評価に使う値（校正の種で合わせた値。合わせる前は v0 と同じ）\n"
    f"const CI4SH_K0 = Object.freeze({js(K0)});\n"
    f"const CI4SH_K = Object.freeze({js(K)});\n")
one("  const CFG_HASH = hashOf(CI4SH_LG, CI4SH_VER);", "  const CFG_HASH = hashOf(Object.assign({}, CI4SH_LG, { K: CI4SH_K }), CI4SH_VER);   // 本体B-1：係数も鍵に入れる")
# 要約の数（B1-1）
one("games: 0, noN: 0, noNKind: {}, byKind: {}, rebuilt: 0, rebuiltDrop: 0, dupKey: 0, dropped: 0 });",
    "games: 0, noN: 0, noNKind: {}, byKind: {}, rebuilt: 0, rebuiltDrop: 0, dupKey: 0, dropped: 0, actN: 0, actNull: 0, actMis: 0, agrNull: 0 });   // 本体B-1：実投球の予測を書いた数・書けなかった数")
one("    if (x.us != null) { S.tUs[Math.min(TB, Math.floor(x.us / 10))] += sg; S.tN += sg; if (sg > 0 && x.us > S.tMax) S.tMax = x.us; }\n  };",
    "    if (x.us != null) { S.tUs[Math.min(TB, Math.floor(x.us / 10))] += sg; S.tN += sg; if (sg > 0 && x.us > S.tMax) S.tMax = x.us; }\n"
    "    if (x.actOk) S.actN += sg; if (x.actNull) S.actNull += sg; if (x.actMis) S.actMis += sg; if (x.agrNull) S.agrNull += sg;   // 本体B-1\n  };")
# 係数を読む（B1-3）
one("  const log5 = (xb, nb, xp, np, lg) => {\n    const pb = cl((xb + lg * CI4SH_LG.wb) / (nb + CI4SH_LG.wb), 0.001, 0.999), pp = cl((xp + lg * CI4SH_LG.wp) / (np + CI4SH_LG.wp), 0.001, 0.999);",
    "  const log5 = (xb, nb, xp, np, lg, K = CI4SH_K) => {\n    const pb = cl((xb + lg * K.wb) / (nb + K.wb), 0.001, 0.999), pp = cl((xp + lg * K.wp) / (np + K.wp), 0.001, 0.999);")
one("  const model = v => {", "  const model = (v, K = CI4SH_K) => {")
one("    const walk = log5(b.bb, b.pa, p.bb, p.bf, L.bb), k = log5(b.k, b.pa, p.k, p.bf, L.k), hbp = log5(b.hbp, b.pa, p.hbp, p.bf, L.hbp), hr = log5(b.hr, b.pa, p.hr, p.bf, L.hr);",
    "    const walk = log5(b.bb, b.pa, p.bb, p.bf, L.bb, K), k = log5(b.k, b.pa, p.k, p.bf, L.k, K), hbp = log5(b.hbp, b.pa, p.hbp, p.bf, L.hbp, K), hr = log5(b.hr, b.pa, p.hr, p.bf, L.hr, K);")
one("    const babip = log5(Math.max(0, b.h - b.hr), bip, Math.max(0, p.h - p.hr), pip, L.babip);", "    const babip = log5(Math.max(0, b.h - b.hr), bip, Math.max(0, p.h - p.hr), pip, L.babip, K);")
one("  const execOf = (v, M, j) => {", "  const execOf = (v, M, j, K = CI4SH_K) => {")
one("    const sd = cl(0.145 - (v.ctl - 50) * 0.0015 + 0.12 * fat - 0.040 * cl(2 * v.sensed[j], -1, 1) + (j ? 0.012 : 0), 0.045, 0.32);",
    "    const sd = cl(K.sd0 - (v.ctl - 50) * K.sdCtl + K.sdFat * fat - K.sdSense * cl(2 * v.sensed[j], -1, 1) + (j ? 0.012 : 0), 0.045, 0.32);")
one("  const rowsAt = (v, M, T, b, s) => {\n    const rates = leadRates(M, b, s), chase = 0.245,", "  const rowsAt = (v, M, T, b, s, K = CI4SH_K) => {\n    const rates = leadRates(M, b, s), chase = K.chase,")
one("    const inp = out => { const sw = cl((out ? chase : swingZone) + (s - 1) * 0.015, 0.03, 0.98),", "    const inp = out => { const sw = cl((out ? chase : swingZone) + (s - 1) * K.swingSlope, 0.03, 0.98),")
one("foul: cl(fq + (out ? 0.033 : -0.008), 0.12, 0.80), called: v.abs ? (out ? 0 : 1) : out ? 0.012 + (v.frame - 50) * 0.00008 : 0.99 }; };",
    "foul: cl(fq + (out ? K.foulOut : K.foulIn), 0.12, 0.80), called: v.abs ? (out ? 0 : 1) : out ? K.calledOut + (v.frame - 50) * 0.00008 : 0.99 }; };")
one("      const miss = cl(whiff + (o ? 0.05 : -0.014) - 0.06 * obs - v.roleMiss, 0.016, 0.70),", "      const miss = cl(whiff + (o ? K.whiffOut : K.whiffIn) - K.obsW * obs - v.roleMiss, 0.016, 0.70),")
# evaluate：係数・根の行 R0・続きの値 cont
one("  const evaluate = v => {\n    const M = model(v), T = term(v, M), leaf = leafOf(M, T), nT = v.types.length, N = nT * 13, E = [];\n    for (let j = 0; j < nT; j++) E.push(execOf(v, M, j));",
    "  const evaluate = (v, K = CI4SH_K) => {\n    const M = model(v, K), T = term(v, M), leaf = leafOf(M, T), nT = v.types.length, N = nT * 13, E = [];\n    for (let j = 0; j < nT; j++) E.push(execOf(v, M, j, K));\n    let R0 = null;   // 本体B-1：根のカウントの反応の行（混ぜる前）")
one("    const agg = (b, s) => { const key = b * 3 + s; let A = aggM.get(key); if (!A) { A = aggOf(v, rowsAt(v, M, T, b, s), E); aggM.set(key, A); } return A; };",
    "    const agg = (b, s) => { const key = b * 3 + s; let A = aggM.get(key); if (!A) { const Rw = rowsAt(v, M, T, b, s, K); if (b === v.b && s === v.s) R0 = Rw; A = aggOf(v, Rw, E); aggM.set(key, A); } return A; };")
one("    const A0 = agg(v.b, v.s), q2 = Q(v.b, v.s, 2, A0, new Float64Array(N)), q1 = Q(v.b, v.s, 1, A0, new Float64Array(N));\n    return { M, T, E, A0, q2, q1, best: argmin(q2), best1: argmin(q1), nodes, N, re0: T.re0 };",
    "    const A0 = agg(v.b, v.s), q2 = Q(v.b, v.s, 2, A0, new Float64Array(N)), q1 = Q(v.b, v.s, 1, A0, new Float64Array(N));\n"
    "    // 本体B-1：深さ2の根の続きの値（深さ1。Q(…,2) の中で計算して覚えた値を読むだけなので、節の数 nodes は変わらない）\n"
    "    const n0 = nodes, cvb = v.b === 3 ? T.walk : V(v.b + 1, v.s, 1), cvs = v.s === 2 ? T.afterOut : V(v.b, v.s + 1, 1), cont = { vb: cvb, vs: cvs, vf: v.s === 2 ? V(v.b, v.s, 1) : cvs }; nodes = n0;\n"
    "    return { M, T, E, A0, R0, cont, q2, q1, best: argmin(q2), best1: argmin(q1), nodes, N, re0: T.re0 };")
# before：合意した狙いの予測（A0。実投球を使わない）と、after で使う評価の値
one("        react: { best: reactOf(R.A0, R.best).map(r5), req: req >= 0 ? reactOf(R.A0, req).map(r5) : null },",
    "        react: { best: reactOf(R.A0, R.best).map(r5), req: req >= 0 ? reactOf(R.A0, req).map(r5) : null, agr: agr >= 0 ? reactOf(R.A0, agr) : null, act: null },   // 本体B-1：agr・act は丸めない（6区分の和を 1 に保つ）")
one("        nodes: R.nodes, us, exc: manual ? 'MANUAL' : null, cons: cons ? 1 : 0, act: null, res: null, end: null, ver: CI4SH_VER.model } };",
    "        nodes: R.nodes, us, exc: manual ? 'MANUAL' : null, cons: cons ? 1 : 0, act: null, res: null, end: null, cAct: null, ver: CI4SH_VER.model },\n"
    "      ev: { R0: R.R0, cont: R.cont, re0: R.re0, types: v.types, agrNull: agr < 0 ? 1 : 0 } };   // 本体B-1：after で実投球の行を選ぶための評価の値（記録には入れない）")
one("    r.act = q ? { t: q.t || null, z: Number.isInteger(q.z) ? q.z : null } : null; r.res = q && q.k ? String(q.k) : null; r.end = ret && ret.r && ret.r.c ? String(ret.r.c) : null;\n",
    "    r.act = q ? { t: q.t || null, z: Number.isInteger(q.z) ? q.z : null } : null; r.res = q && q.k ? String(q.k) : null; r.end = ret && ret.r && ret.r.c ? String(ret.r.c) : null;\n"
    "    // 本体B-1（§7.1）：着いた所（q.j・q.z）の反応の6区分（混ぜる前の行）と、着いた球の値−RE。q.j が球種の表の番号として正しくない・球種の名前が合わないときは null\n"
    "    const ev = x.ev, xs = x.x; x.ev = null; xs.agrNull = ev ? ev.agrNull : 1;   // 要約に足すのは x.x（addE に渡す物）\n"
    "    if (ev && ev.R0) { const j = q && Number.isInteger(q.j) ? q.j : -1, z = q && Number.isInteger(q.z) ? q.z : -1;\n"
    "      if (j >= 0 && j < ev.types.length && z >= 0 && z < 13 && ev.types[j] === String(q.t)) { const k = (j * 13 + z) * 10, R0 = ev.R0, c = ev.cont;\n"
    "        r.react.act = [R0[k], R0[k + 1], R0[k + 2], R0[k + 3], R0[k + 4], R0[k + 5] + R0[k + 6] + R0[k + 7]];\n"
    "        r.cAct = R0[k] * c.vb + (R0[k + 1] + R0[k + 2]) * c.vs + R0[k + 3] * c.vf + R0[k + 9] - ev.re0; xs.actOk = 1; }\n"
    "      else if (j >= 0 && j < ev.types.length && z >= 0 && z < 13) xs.actMis = 1; else xs.actNull = 1; } else xs.actNull = 1;\n")
# 要約と試験の口
one("      records: ST.live, cap: CI4SH_VER.cap, dropped: S.dropped, games: S.games };\n  };",
    "      records: ST.live, cap: CI4SH_VER.cap, dropped: S.dropped, games: S.games,\n"
    "      act: { n: S.actN, nul: S.actNull, typeMismatch: S.actMis, agrNull: S.agrNull, note: '本体B-1：react.act（着いた所の反応の6区分）・cAct を書いた球の数 n。nul＝実投球の球種の番号・区画が正しくない、typeMismatch＝番号の球種の名前が実投球と合わない、agrNull＝合意した狙いが無い（react.agr を書かない）' } };\n  };")
one("    _test: { view, evaluate, model, execOf, distOf, rowsAt, aggOf, term, leafOf, scatter, reactOf, hashOf, kindOf }",
    "    _test: { view, evaluate, model, execOf, distOf, rowsAt, aggOf, term, leafOf, scatter, reactOf, hashOf, kindOf, K: CI4SH_K, K0: CI4SH_K0 }   // 本体B-1：evaluate(v, K) で係数を渡せる")
open(f, 'w', encoding='utf-8').write(s); print('ok', MODEL, 'K=v0' if K == K0 else 'K fitted')
