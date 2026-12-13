# 納品132：版 4（searchVersion 4、探索方式自動選択 ASC）。headless179 の headless-campaign.js に当てる。
# 版 1・2・3 の動きは変えない（版 4 のときだけ動く行と、版 4 のときだけ書く記録）。searchOptions.asc の部品を全部切り、injWait を切った版 4 は版 3 と同じに動く。
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
reps = [
 # 1. 版 4 を受けつける。asc は版 4 だけ。injWait は版 4 では書かなければ true（採否は 132-3 で決める）
 ("if (![1, 2, 3].includes(searchVersion)) throw bad('BAD_ARGS', 'searchVersion は 1（納品130a までの探索）・2（既定：出場の見こみ・段の許容幅・期待される改善量で止める）・3（納品131：見本の重み・予算の配り方・先読み・状態の見こみ）');",
  "if (![1, 2, 3, 4].includes(searchVersion)) throw bad('BAD_ARGS', 'searchVersion は 1（納品130a までの探索）・2（既定：出場の見こみ・段の許容幅・期待される改善量で止める）・3（納品131：見本の重み・予算の配り方・先読み・状態の見こみ）・4（納品132：探索方式の自動選択 ASC）');"),
 ("if (spec.searchOptions != null && searchVersion < 3) throw bad('BAD_ARGS', 'searchOptions は searchVersion 3 のときだけ使えます');",
  "if (spec.searchOptions != null && searchVersion < 3) throw bad('BAD_ARGS', 'searchOptions は searchVersion 3・4 のときだけ使えます');"),
 ("const SO = spec.searchOptions || {}; if (spec.searchOptions != null && (typeof SO !== 'object' || Array.isArray(SO))) throw bad('BAD_ARGS', 'searchOptions はオブジェクト');",
  "const SO = spec.searchOptions || {}; if (spec.searchOptions != null && (typeof SO !== 'object' || Array.isArray(SO))) throw bad('BAD_ARGS', 'searchOptions はオブジェクト');\n"
  "    if (SO.asc != null && searchVersion < 4) throw bad('BAD_ARGS', 'searchOptions.asc は searchVersion 4 のときだけ使えます'); if (SO.asc != null && (typeof SO.asc !== 'object' || Array.isArray(SO.asc))) throw bad('BAD_ARGS', 'searchOptions.asc はオブジェクト（laGate・defer・dep・modes・stage を false で切れる）');"),
 ("laVerify: SO.laVerify === true, ...(SO.injWait === true ? { injWait: true } : {}) } : null;",
  "laVerify: SO.laVerify === true, ...(searchVersion >= 4 ? { injWait: SO.injWait !== false, asc: ascOpts(SO.asc) } : SO.injWait === true ? { injWait: true } : {}) } : null;"),
 # 2. 部品の切りかえ
 ("  const OPT = (C, k) => SV(C) >= 3 && !!(C.spec && C.spec.searchOptions && C.spec.searchOptions[k]);\n",
  "  const OPT = (C, k) => SV(C) >= 3 && !!(C.spec && C.spec.searchOptions && C.spec.searchOptions[k]);\n"
  "  /* 版 4（納品132・ASC）：searchOptions.asc の部品。書かなければ true、false で切れる（比べ〈ablation〉のため） */\n"
  "  const ASCK = ['laGate', 'defer', 'dep', 'modes', 'stage'];\n"
  "  const ascOpts = a => { const o = {}; for (const k of ASCK) o[k] = !(a && a[k] === false); return o; };\n"
  "  const ASC = (C, k) => SV(C) >= 4 && !!(C.spec && C.spec.searchOptions && C.spec.searchOptions.asc && C.spec.searchOptions.asc[k]);\n"),
 # 3. dep：選ぶ力を分ける数（active）から、論理でふくまれる条件を引く
 ("    const active = CC.filter((c, i) => { const s = this._cmpCheck(c, C.st[i], c.restFrom[gi]); return s === 'pending'; }).length || 1;\n",
  "    const pendI = CC.map((c, i) => this._cmpCheck(c, C.st[i], c.restFrom[gi]) === 'pending'); let active = pendI.filter(Boolean).length || 1;\n"
  "    if (ASC(C, 'dep')) { const D = this._ascDep(), out = new Set(); for (let i = 0; i < CC.length; i++) if (pendI[i] && D[i].some(j => pendI[j] && !out.has(j))) out.add(i); active = Math.max(1, active - out.size); } /* 版 4（dep）：ほかの条件の出来事で必ず一緒に満たす条件（完封負け ⇒ 負け・本塁打 0 など）は、選ぶ力を分ける数に入れない */\n"),
 # 4. ほしい出来事：版 4 は、数えた条件の番号（wl）も返す（この試合で出た割合を数えるため）
 ("const CC = this._cmpCC, pg = C.cur && C.cur.pg; let have = 0, want = 0; const miss = [];",
  "const CC = this._cmpCC, pg = C.cur && C.cur.pg; let have = 0, want = 0; const miss = [], wl = SV(C) >= 4 ? [] : null;"),
 ("want++; if (dMiss(c, gi, GR)) { miss.push(i); continue; }",
  "want++; if (wl) wl.push(i); if (dMiss(c, gi, GR)) { miss.push(i); continue; }"),
 ("    return { have, want, miss };",
  "    return { have, want, miss, ...(wl ? { wl } : {}) };"),
 # 5. 候補を見る：版 4 は、ほしい出来事の数と injWait の保留を数える（判断は変えない）
 ("    else if (!this._cmpMD) { if (SV(C) >= 3) cand.pt = x.pt || null; cand.w = SV(C) >= 2 ? this._cmpWanted2(C, C.gi, x.f, x.GR, x.pt) : this._cmpWanted(C, C.gi, x.f, x.GR); cur.cands.push(cand);",
  "    else if (!this._cmpMD) { if (SV(C) >= 3) cand.pt = x.pt || null; cand.w = SV(C) >= 2 ? this._cmpWanted2(C, C.gi, x.f, x.GR, x.pt) : this._cmpWanted(C, C.gi, x.f, x.GR); if (SV(C) >= 4) this._ascSeen(C, cand, this._cmpInjHold(C, x.GR)); cur.cands.push(cand);"),
 ("cand.w = SV(C) >= 2 ? this._cmpWanted2(C, C.gi, x.f, x.GR, x.pt) : this._cmpWanted(C, C.gi, x.f, x.GR); if (cand.sc.adm && cand.w.have === cand.w.want && !(SV(C) >= 3 && x.GR && x.GR.capS > 0) && !this._cmpInjHold(C, x.GR)) { cur.best = cand; cur.allWants = true; }",
  "cand.w = SV(C) >= 2 ? this._cmpWanted2(C, C.gi, x.f, x.GR, x.pt) : this._cmpWanted(C, C.gi, x.f, x.GR); const hold = this._cmpInjHold(C, x.GR); if (SV(C) >= 4) this._ascSeen(C, cand, hold); if (cand.sc.adm && cand.w.have === cand.w.want && !(SV(C) >= 3 && x.GR && x.GR.capS > 0) && !hold) { cur.best = cand; cur.allWants = true; }"),
 # 6. 判断：版 4 の defer（続ける規則 hm を、この試合で続ける値打ちのある条件だけにする）と ECONOMY
 ("        const CC = this._cmpCC, ph = (b.sc && b.sc.ph) || [], hm = ((b.w && b.w.miss) || []).filter(i => CC[i].tier <= 1 && (CC[i].kind === 'rate' || CC[i].kind === 'streak' || (ph[i] != null && ph[i] < 0.5))); if (!hm.length || cur.t >= cur.cap || Brem <= 0) return 'enough'; }\n"
  "      if (cur.t >= cur.cap || Brem <= 0) return 'cap'; return null; }\n",
  "        const CC = this._cmpCC, ph = (b.sc && b.sc.ph) || []; let hm = ((b.w && b.w.miss) || []).filter(i => CC[i].tier <= 1 && (CC[i].kind === 'rate' || CC[i].kind === 'streak' || (ph[i] != null && ph[i] < 0.5)));\n"
  "        if (ASC(C, 'defer') && hm.length) hm = this._ascDefer(C, b, hm); /* 版 4（defer）：SAFE・不可能・確かさの低い見こみ・この試合では出にくい（先に回せる）条件では続けない */\n"
  "        if (!hm.length || cur.t >= cur.cap || Brem <= 0) { if (SV(C) >= 4) cur.cwhy = !hm.length ? (cur.dfr ? 'defer' : 'ei') : 'cap'; return 'enough'; }\n"
  "        if (SV(C) >= 4) this._ascSwitch(C, 'INTENSIVE', 'hm:' + hm.map(i => CC[i].id).join(',')); }\n"
  "      else if (ASC(C, 'modes') && cur.mode === 'ECONOMY' && cur.t >= cur.kBase && ei.every((v, t) => t >= 2 || v <= LAM[t])) { cur.cwhy = 'econ'; return 'enough'; } /* 版 4（ECONOMY）：HARD・HIGH は安全。NORMAL・SOFT のためには 1 試合の割り当て（kBase）をこえて探さない */\n"
  "      if (cur.t >= cur.cap || Brem <= 0) return 'cap'; return null; }\n"),
 # 7. 試合の始め：版 4 の危険度とモード
 ("if (C.cur.mseq == null) C.cur.mseq = recs.length ? recs[recs.length - 1].s : 0; this._cmpMD = this._cmpBuildModel(C, gi, recs); if (OPT(C, 'budget')) this._cmpMDv = this._cmpBuildModelV(C, gi, recs); } }\n  };\n",
  "if (C.cur.mseq == null) C.cur.mseq = recs.length ? recs[recs.length - 1].s : 0; this._cmpMD = this._cmpBuildModel(C, gi, recs); if (OPT(C, 'budget')) this._cmpMDv = this._cmpBuildModelV(C, gi, recs); } }\n"
  "    if (SV(C) >= 4 && C.spec.strategy !== 'naive') this._ascBegin(C);\n  };\n"),
 # 8. 試行：モードごとのエンジンの試合
 ("cur.t = t; C.used.tries++; this._cmpLastSeed = seed;",
  "cur.t = t; C.used.tries++; this._cmpLastSeed = seed; if (C.asc) { const k = cur.mode || 'STANDARD'; C.asc.mg[k] = (C.asc.mg[k] || 0) + 1; }"),
 # 9. 確定：説明の記録
 ("...(SV(C) >= 3 && C.cur && C.cur.la ? { la: C.cur.la } : {}) });",
  "...(SV(C) >= 3 && C.cur && C.cur.la ? { la: C.cur.la } : {}), ...(C.asc && C.cur ? { asc: this._ascRow(C, how, best, GR, rebuilt) } : {}) });"),
 # 10. 先読み：1 段を途中の番号から（2 段の先読みのため）
 ("  P._cmpLaLevel = async function (C, g, st, snap, depth, M, keep) {",
  "  P._cmpLaLevel = async function (C, g, st, snap, depth, M, keep, m0 = 0) {"),
 ("      for (let m = 1; m <= M; m++) {\n        this._restoreAll(snap); this._trialLogUndo(); this._cmpLoadLike();",
  "      for (let m = m0 + 1; m <= M; m++) {\n        this._restoreAll(snap); this._trialLogUndo(); this._cmpLoadLike();"),
 ("  P._cmpLaCand = async function (C, cand, M) {",
  "  P._cmpLaCand = async function (C, cand, M, m0 = 0) {"),
 ("const snap1 = this._snapAll({ compact: 'ext' }); const r = await this._cmpLaLevel(C, gi + 1, st1, snap1, O.laDepth, M, true);\n    out.val = r.val; out.samples = r.samples; out.ok = r.samples.length === M; return out;",
  "const snap1 = this._snapAll({ compact: 'ext' }); const r = await this._cmpLaLevel(C, gi + 1, st1, snap1, O.laDepth, M, true, m0);\n    out.val = r.val; out.samples = r.samples; out.ok = r.samples.length === M - m0; return out;"),
 # 11. 先読み：版 4 は laGate（する・しないの判断）と stage（2 段）
 ("    const need = this._cmpLaNeed(C); if (!need) return null;\n"
  "    const cur = C.cur, gi = C.gi, Tr = this._trial, t0 = nowMs(), save = { tries: C.used.tries, la: C.used.la || 0 }, res = []; let aborted = false;\n"
  "    for (let j = 0; j < need.cands.length; j++) { if (this._cmpPauseReq || (C.dir && fs.existsSync(path.join(C.dir, 'PAUSE')))) { aborted = true; break; } res.push(await this._cmpLaCand(C, need.cands[j], need.M)); }\n",
  "    const need = SV(C) >= 4 ? this._ascLaNeed(C) : this._cmpLaNeed(C); if (!need) return null;\n"
  "    const cur = C.cur, gi = C.gi, Tr = this._trial, t0 = nowMs(), save = { tries: C.used.tries, la: C.used.la || 0 }, res = []; let aborted = false;\n"
  "    const two = ASC(C, 'stage') && need.M >= 4, M1 = two ? Math.ceil(need.M / 2) : need.M; let stage = 1; if (SV(C) >= 4) this._ascSwitch(C, 'LOOKAHEAD', need.why.join('+'));\n"
  "    for (let j = 0; j < need.cands.length; j++) { if (this._cmpPauseReq || (C.dir && fs.existsSync(path.join(C.dir, 'PAUSE')))) { aborted = true; break; } res.push(await this._cmpLaCand(C, need.cands[j], M1)); }\n"
  "    if (!aborted && two) { /* 版 4（stage）：半分の見本で、いまの 1 番目の候補が勝っていれば終わる。負けていれば残りの半分も試して決める */\n"
  "      let b1 = 0; for (let j = 1; j < res.length; j++) if (res[j].val && (!res[b1].val || betterV(C)(res[j].val, res[b1].val))) b1 = j;\n"
  "      if (b1 !== 0) { stage = 2; for (let j = 0; j < need.cands.length; j++) { if (this._cmpPauseReq || (C.dir && fs.existsSync(path.join(C.dir, 'PAUSE')))) { aborted = true; break; } const r2 = await this._cmpLaCand(C, need.cands[j], need.M, M1); const a = res[j]; a.val = !a.val ? r2.val : r2.val && betterV(C)(r2.val, a.val) ? r2.val : a.val; a.samples = a.samples.concat(r2.samples); a.ok = a.ok && r2.ok; } } }\n"),
 ("    cur.la = { why: need.why, k: need.cands.length, m: need.M, games: C.used.la - save.la, chosen: ch.t, changed, vals: res.map(r => (r.val ? r.val.sums.map(r4) : null)) };\n",
  "    cur.la = { why: need.why, k: need.cands.length, m: need.M, games: C.used.la - save.la, chosen: ch.t, changed, vals: res.map(r => (r.val ? r.val.sums.map(r4) : null)), ...(SV(C) >= 4 ? { stage } : {}) };\n"
  "    if (C.asc) { const A = C.asc; A.mg.LOOKAHEAD = (A.mg.LOOKAHEAD || 0) + cur.la.games; A.laRun++; if (changed) A.laChg++; for (const w of need.why) A.laNo[w] = changed ? 0 : (A.laNo[w] || 0) + 1; }\n"),
 # 12. 進み具合（status）に ASC のまとめ
 ("      avgTryMs: C.used.tries ? Math.round(C.used.tryMs / C.used.tries) : null,",
  "      ...(C.asc ? { asc: this._ascSummary(C) } : {}), avgTryMs: C.used.tries ? Math.round(C.used.tryMs / C.used.tries) : null,"),
 # 13. 報告：試合ごとのモード・理由・先読み・残りの予算・確定の理由
 ("    const games = C.ledger.map(g => ({ g: g.g, date: g.date, opp: g.opp, home: g.home, score: `${g.rs}-${g.ra}`, res: g.res, tried: g.tried, chosenTry: g.try, how: g.how, rebuilt: g.rebuilt }));",
  "    const games = C.ledger.map(g => ({ g: g.g, date: g.date, opp: g.opp, home: g.home, score: `${g.rs}-${g.ra}`, res: g.res, tried: g.tried, chosenTry: g.try, how: g.how, rebuilt: g.rebuilt, ...(g.asc ? { mode: g.asc.m, modeBefore: g.asc.p, reason: g.asc.why, lookahead: g.asc.la, budgetLeft: g.asc.b, commitReason: g.asc.cw, risk: g.asc.risk } : {}) }));"),
 ("unmet: (C.final ? C.final.conditions : this._cmpCC.map((c, i) => this._cmpCondView(C, i))).filter(x => x.status !== 'met').map(x => ({ id: x.id, tier: x.tier, value: x.value, target: x.target, status: x.status, reason: x.status === 'violated' ? '届かなかった（上限・下限の計算で確定）' : '期間が終わっていない（途中）' })) } };",
  "unmet: (C.final ? C.final.conditions : this._cmpCC.map((c, i) => this._cmpCondView(C, i))).filter(x => x.status !== 'met').map(x => ({ id: x.id, tier: x.tier, value: x.value, target: x.target, status: x.status, reason: x.status === 'violated' ? '届かなかった（上限・下限の計算で確定）' : '期間が終わっていない（途中）' })), ...(C.asc ? { asc: this._ascReport(C) } : {}) } };"),
 # 14. 版 4 の関数
 ("  /* 候補（1試合の特徴）を点数にする：段ごとの Σ log Φ（HARD から順にくらべる）・HARD を破った数 */\n",
  open(sys.argv[2], encoding='utf-8').read() +
  "  /* 候補（1試合の特徴）を点数にする：段ごとの Σ log Φ（HARD から順にくらべる）・HARD を破った数 */\n"),
]
for a, b in reps:
    n = s.count(a)
    if n != 1: raise SystemExit(f'置きかえ元が {n} 個：{a[:90]}')
    s = s.replace(a, b)
open(p, 'w', encoding='utf-8').write(s); print('ok', len(reps))
