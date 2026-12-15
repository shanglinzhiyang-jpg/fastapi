# 納品133：版 5（searchVersion 5）。headless180（版 4 まで）の headless-campaign.js に当てる。
# 版 1〜4 の判断は変えない（新しい規則は SV(C) >= 5 のときだけ）。版 5 は版 4 の ASC の土台を使い、次を直す：
#  defer：確かさが低い（lowConf）だけでは先に回さない。この試合が要る条件（_ascNeed）は先に回さない（連続の条件をふくむ）。
#         safe（φ≧0.9）で先に回すのは、確かさが低くなく、数の条件か、率の条件でいまの値が目標の中にあるときだけ。
#  dep：条件 i を「選ぶ力を分ける数」から丸ごと引かず、j が i の要る数のどれだけを受けもつか（0〜1）だけ引く。
#  説明の記録：defer で先に回さなかった理由（kp）と、dep で引いたあとの数（dep）を台帳の asc に残す。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
reps = [
 # 版の受けつけ
 ("if (![1, 2, 3, 4].includes(searchVersion)) throw bad('BAD_ARGS', 'searchVersion は 1（納品130a までの探索）・2（既定：出場の見こみ・段の許容幅・期待される改善量で止める）・3（納品131：見本の重み・予算の配り方・先読み・状態の見こみ）・4（納品132：探索方式の自動選択 ASC）');",
  "if (![1, 2, 3, 4, 5].includes(searchVersion)) throw bad('BAD_ARGS', 'searchVersion は 1（納品130a までの探索）・2（既定：出場の見こみ・段の許容幅・期待される改善量で止める）・3（納品131：見本の重み・予算の配り方・先読み・状態の見こみ）・4（納品132：探索方式の自動選択 ASC）・5（納品133：ASC の直し）');"),
 ("throw bad('BAD_ARGS', 'searchOptions は searchVersion 3・4 のときだけ使えます');",
  "throw bad('BAD_ARGS', 'searchOptions は searchVersion 3・4・5 のときだけ使えます');"),
 ("throw bad('BAD_ARGS', 'searchOptions.asc は searchVersion 4 のときだけ使えます');",
  "throw bad('BAD_ARGS', 'searchOptions.asc は searchVersion 4・5 のときだけ使えます');"),
 ("injWait: SO.injWait !== false, asc: ascOpts(SO.asc) }",
  "injWait: SO.injWait !== false, asc: ascOpts(SO.asc, searchVersion) }"),
 # 部品の既定（版 5 は別の表。採否は patch_v5e で決める）
 ("  const ascOpts = a => { const o = {}; for (const k of ASCK) o[k] = a && typeof a[k] === 'boolean' ? a[k] : ASCD[k]; return o; };",
  "  const ASCD5 = { laGate: true, defer: true, dep: true, modes: true, stage: true }; /* 版 5 の既定（納品133 の採用の決め方 5. の結果。patch_v5e で決める） */\n"
  "  const ascOpts = (a, v) => { const D = v >= 5 ? ASCD5 : ASCD; const o = {}; for (const k of ASCK) o[k] = a && typeof a[k] === 'boolean' ? a[k] : D[k]; return o; };"),
 # defer（版 5）
 ("    for (const i of hm) { const c = CC[i], r = rk[i] || {}; let why = null;\n"
  "      if (r.L === 'IMPOSSIBLE' || r.blk) why = 'impossible'; /* 試合の前からもう満たせない（数学的、または見こみ 0） */",
  "    const kp = SV(C) >= 5 ? [] : null;\n"
  "    for (const i of hm) { const c = CC[i], r = rk[i] || {}; let why = null;\n"
  "      if (kp) { /* 版 5（納品133）：確かさの低い見こみだけでは先に回さない。この試合が要る条件は先に回さない。safe は確かさが低くなく、数の条件か、率の条件でいまの値が目標の中にあるときだけ */\n"
  "        if (r.L === 'IMPOSSIBLE' || r.blk) why = 'impossible';\n"
  "        else if (this._ascNeed(C, i, r)) kp.push(c.id + ':need');\n"
  "        else { const hi = ph[i] != null && ph[i] >= 0.9, onT = c.kind === 'count' || (c.kind === 'rate' && ascOnT(c, C.st[i]));\n"
  "          if (hi && !r.lowConf && onT) why = 'safe';\n"
  "          else { const h = (cur.wh && cur.wh[i]) || [0, 0], P0 = (C.asc && C.asc.wh && C.asc.wh[i]) || [0, 0];\n"
  "            if (P0[0] > 0 && P0[1] > 0) { const pP = P0[1] / P0[0], pN = (h[1] + 10 * pP) / (h[0] + 10); if (h[0] >= Math.max(cur.w0 || 8, Math.ceil(2 / pP)) && pN < 0.5 * pP) why = 'rare'; }\n"
  "            if (!why) kp.push(c.id + ':' + (hi ? (r.lowConf ? 'safeLowConf' : 'offTarget') : r.lowConf ? 'lowConf' : 'keep')); } }\n"
  "        if (why) dr.push(c.id + ':' + why); else out.push(i); continue; }\n"
  "      if (r.L === 'IMPOSSIBLE' || r.blk) why = 'impossible'; /* 試合の前からもう満たせない（数学的、または見こみ 0） */"),
 ("      if (why) dr.push(c.id + ':' + why); else out.push(i); }\n"
  "    cur.dfr = dr.length ? dr : null; return out; };",
  "      if (why) dr.push(c.id + ':' + why); else out.push(i); }\n"
  "    cur.dfr = dr.length ? dr : null; if (kp) cur.dkp = kp.length ? kp : null; return out; };\n"
  "  /* 版 5：率の条件のいまの値が目標の中にあるか（まだ数が無ければ中にない） */\n"
  "  const ascOnT = (c, st) => { const v = rateVal(c, st.n, st.d); return Number.isFinite(v) && v >= c.lo && v <= c.hi; };"),
 # dep（版 5：割合）
 ("    if (ASC(C, 'dep')) { const D = this._ascDep(), out = new Set(); for (let i = 0; i < CC.length; i++) if (pendI[i] && D[i].some(j => pendI[j] && !out.has(j))) out.add(i); active = Math.max(1, active - out.size); }",
  "    if (ASC(C, 'dep') && SV(C) >= 5) { /* 版 5（納品133・dep の割合）：i の要る数（試合）のうち、j の要る数が受けもつ割合だけ引く。i を丸ごと引くと、j で満たしきれない分まで選ぶ力を見こんでしまう */\n"
  "      const D = this._ascDep(), ng = i => { const c = CC[i], st = C.st[i], R = c.restFrom[gi]; if (c.lo !== -INF && c.hi === INF) return Math.max(0, c.lo - st.sum); return Math.max(0, Math.min(R, R - (c.hi - st.sum))); }, cov = CC.map(() => 0);\n"
  "      for (let i = 0; i < CC.length; i++) { if (!pendI[i]) continue; const ni = ng(i); for (const j of D[i]) if (pendI[j] && cov[j] < 1) cov[i] = Math.max(cov[i], ni <= 0 ? 1 : Math.min(1, ng(j) / ni)); }\n"
  "      active = Math.max(1, active - cov.reduce((a, v) => a + v, 0)); if (C.cur && gi === C.gi) C.cur.depA = Math.round(active * 1000) / 1000; }\n"
  "    else if (ASC(C, 'dep')) { const D = this._ascDep(), out = new Set(); for (let i = 0; i < CC.length; i++) if (pendI[i] && D[i].some(j => pendI[j] && !out.has(j))) out.add(i); active = Math.max(1, active - out.size); }"),
 # 説明の記録
 ("...(cur.dfr ? { dfr: cur.dfr } : {}), risk, ...(iw ? { iw } : {}) };",
  "...(cur.dfr ? { dfr: cur.dfr } : {}), ...(cur.dkp ? { kp: cur.dkp } : {}), ...(cur.depA != null ? { dep: cur.depA } : {}), risk, ...(iw ? { iw } : {}) };"),
]
for a, b in reps:
    n = s.count(a)
    if n != 1: raise SystemExit(f'置きかえ元が {n} 個：{a[:100]}')
    s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('ok', len(reps))
