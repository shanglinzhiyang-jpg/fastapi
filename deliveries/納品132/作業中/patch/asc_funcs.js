  /* ===== 版 4（納品132）：探索方式自動選択 ASC ===== */
  /* dep：同じ試合の中で、条件 j の「ほしい出来事」が起きると、条件 i も必ず進む（または守られる）関係。条件の型と期間だけから決める（相関は使わない）。
     d[i] は i をふくむ条件 j の番号。期間（窓）が同じで、自チームのものだけ */
  P._ascDep = function () {
    const CC = this._cmpCC; if (this._ascDepC && this._ascDepC.cc === CC) return this._ascDepC.d;
    const imp = (j, i) => { const a = CC[j], b = CC[i]; if (a.winKey !== b.winKey || a.kind !== 'count' || a.lo === -INF || a.hi !== INF || a.usage) return false; /* j：「この出来事を n 回以上」 */
      if (b.kind !== 'count' || b.usage) return false; const ge = b.lo !== -INF && b.hi === INF, up = b.lo === -INF && b.hi !== INF; /* i：「n 回以上」か「n 回以下（なし）」 */
      if (a.type === 'team' && a.stat === 'shutoutL') { /* 完封負け ⇒ 負け・得点 0・本塁打 0・勝ち 0 */
        if (b.type === 'team' && ge && b.stat === 'L') return true;
        if (up && b.type === 'team' && ['RS', 'HR', 'H', 'grandSlam', 'W', 'shutoutW', 'comebackW', 'walkoffW', 'blowoutW'].includes(b.stat)) return true;
        if (up && b.type === 'batter' && ['HR', 'RBI', 'R'].includes(b.stat)) return true; }
      if (a.type === 'team' && a.stat === 'shutoutW') { /* 完封勝ち ⇒ 勝ち・失点 0・負け 0 */
        if (b.type === 'team' && ge && b.stat === 'W') return true;
        if (up && b.type === 'team' && ['RA', 'L', 'shutoutL', 'comebackL', 'walkoffL', 'blowoutL'].includes(b.stat)) return true; }
      if (a.type === 'team' && ['comebackW', 'walkoffW', 'blowoutW'].includes(a.stat) && b.type === 'team' && ((ge && b.stat === 'W') || (up && b.stat === 'L'))) return true;
      if (a.type === 'team' && ['comebackL', 'walkoffL', 'blowoutL'].includes(a.stat) && b.type === 'team' && ((ge && b.stat === 'L') || (up && b.stat === 'W'))) return true;
      if (a.type === 'pitcher' && a.stat === 'SV' && b.type === 'team' && ((ge && b.stat === 'W') || (up && b.stat === 'L'))) return true; /* セーブ ⇒ チームの勝ち */
      return false; };
    const d = CC.map(() => []); for (let i = 0; i < CC.length; i++) for (let j = 0; j < CC.length; j++) if (i !== j && imp(j, i)) d[i].push(j);
    this._ascDepC = { cc: CC, d }; return d;
  };
  /* 危険度（試合の始め）：L＝SAFE・WATCH・RISK・CRITICAL・IMPOSSIBLE。phi＝前の試合のあとの見こみ、A＝見本の違う試合の数、lowConf＝確かさが低い、
     slack＝余裕（数の条件：残りの試合で取れる最大 − 必要な量）、short＝予算が足りない（残りの試合 1 つあたり 2 回より少ない）、blk＝数学的には残るが見こみ 0（けがで出られないなど）。
     見こみが低いだけでは CRITICAL にしない（余裕が 1 以下か予算が足りないときだけ。確かさが低いときもしない） */
  P._ascRisk = function (C) {
    const CC = this._cmpCC, gi = C.gi, MD = this._cmpMD, Brem = C.spec.maxTries - C.used.tries, Grem = C.G - gi; const gs = new Set(); for (const r of C.pool) if (r.g < gi) gs.add(r.g); const A = gs.size;
    return CC.map((c, i) => { const R = c.restFrom[gi], s = this._cmpCheck(c, C.st[i], R); if (s === 'met') return { L: 'SAFE', s }; if (s === 'violated') return { L: 'IMPOSSIBLE', s };
      const phi = C.lastPhi && C.lastPhi[i] != null ? C.lastPhi[i] : null; let slack = null;
      if (c.kind === 'count' && c.lo !== -INF) { const m = MD && MD.M[i]; const vmax = Math.max(1, m && m.vmax != null ? m.vmax : (c.max || 1)); slack = R * vmax - (c.lo - C.st[i].sum); }
      const lowConf = A < 3 || (A < 10 && R > 3 * A), short = Brem < 2 * Grem, blk = phi != null && phi <= 1e-9;
      let L = phi == null ? 'WATCH' : phi >= 0.9 ? 'SAFE' : phi >= 0.6 ? 'WATCH' : 'RISK'; if (L === 'RISK' && !lowConf && ((slack != null && slack <= 1) || short)) L = 'CRITICAL';
      return { L, phi: phi == null ? null : r4(phi), A, lowConf, slack: slack == null ? null : r4(slack), short, blk }; });
  };
  /* 試合の始めのモード。ENDGAME：残りが少ない。ECONOMY：HARD・HIGH が全部 SAFE か不可能で、NORMAL・SOFT が残る。ほかは STANDARD */
  P._ascBegin = function (C) {
    if (!C.asc) C.asc = { v: 1, hist: [], nHist: 0, mg: {}, laSkip: {}, laNo: {}, laRun: 0, laChg: 0, iw: { holds: 0, cands: 0, improved: 0, extra: 0, worse: 0 }, wh: this._cmpCC.map(() => [0, 0]), sw: 0, last: null };
    const cur = C.cur; if (!cur || cur.mode) return; const CC = this._cmpCC, G = C.G, Grem = G - C.gi; cur.risk = this._ascRisk(C);
    let m = 'STANDARD', why = 'default';
    if (ASC(C, 'modes')) { const ok = r => r.L === 'SAFE' || r.L === 'IMPOSSIBLE' || r.blk;
      if (Grem <= Math.max(3, Math.ceil(0.1 * G))) { m = 'ENDGAME'; why = 'rest' + Grem; }
      else if (CC.every((c, i) => c.tier > 1 || ok(cur.risk[i])) && CC.some((c, i) => c.tier >= 2 && !ok(cur.risk[i]))) { m = 'ECONOMY'; why = 'upperSafe'; } }
    cur.mode = m; cur.mode0 = m; cur.mwhy = why; cur.mwhy0 = why; cur.msw = [];
  };
  /* モードを変える（1 試合の中で 3 回まで。こえた分は数だけ） */
  P._ascSwitch = function (C, to, why) { const cur = C.cur; if (!cur || !cur.msw || cur.mode === to) return; if (cur.msw.length >= 3) { cur.mswOver = (cur.mswOver || 0) + 1; return; } cur.msw.push([cur.t, cur.mode, to, why]); cur.mode = to; cur.mwhy = why; };
  /* injWait で保留する条件の番号（_cmpInjHold と同じ規則） */
  P._ascHoldIds = function (C, GR) { const out = []; if (!OPT(C, 'injWait') || !GR || !GR.injN) return out; const CC = this._cmpCC, gi = C.gi;
    for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (c.tier > 1 || !c.player || !GR.injN[c.player]) continue; if (c.kind === 'rank' || (c.kind === 'count' && c.lo === -INF) || (c.kind === 'streak' && c.avoid)) continue;
      let later = false; for (let g = gi + 1; g < c.inW.length; g++) if (c.inW[g]) { later = true; break; } if (!later) continue; if (this._cmpCheck(c, C.st[i], c.restFrom[gi]) === 'met') continue; out.push(i); }
    return out; };
  /* 試行を見たあと（判断は変えない）：条件ごとに「ほしい出来事」を数えた試行と、出た試行。injWait で保留した候補 */
  P._ascSeen = function (C, cand, hold) { const cur = C.cur, w = cand.w; if (!C.asc || !cur || !w) return;
    if (w.wl) { const wh = cur.wh || (cur.wh = this._cmpCC.map(() => [0, 0])); const ms = new Set(w.miss || []); for (const i of w.wl) { wh[i][0]++; if (!ms.has(i)) wh[i][1]++; } }
    if (hold && cand.sc && cand.sc.adm && w.have === w.want && !(cand.GR && cand.GR.capS > 0)) { const iw = cur.iw || (cur.iw = { n: 0, first: cand.t, sums: cand.sc.sums.slice(), ids: [] }); iw.n++; for (const i of this._ascHoldIds(C, cand.GR)) if (!iw.ids.includes(i)) iw.ids.push(i);
      this._ascSwitch(C, 'STATE_GUARD', 'injHold:' + iw.ids.map(i => this._cmpCC[i].id).join(',')); } };
  /* この試合がどうしても要るか：期間の残りが無い・連続（途切れると届かない）・率で残り 1 試合以下・数で余裕が 1 以下 */
  P._ascNeed = function (C, i, r) { const c = this._cmpCC[i], Ra = c.restAfter[C.gi]; if (Ra <= 0) return true; if (c.kind === 'streak') return true; if (c.kind === 'rate') return Ra <= 1; if (r && r.slack != null && r.slack <= 1) return true; if (c.kind === 'rank') return true; return false; };
  /* defer：続ける規則（hm）の条件のうち、この試合で続ける値打ちのあるものだけを返す。外した理由は cur.dfr に残す */
  P._ascDefer = function (C, b, hm) { const cur = C.cur, CC = this._cmpCC, rk = cur.risk || [], ph = b.sc.ph, out = [], dr = [];
    for (const i of hm) { const c = CC[i], r = rk[i] || {}; let why = null;
      if (r.L === 'IMPOSSIBLE' || r.blk) why = 'impossible'; /* 試合の前からもう満たせない（数学的、または見こみ 0） */
      else if (ph[i] != null && ph[i] >= 0.9) why = 'safe'; /* この候補でも見こみ 0.9 以上 */
      else if (c.kind !== 'rate' && c.kind !== 'streak' && r.lowConf) why = 'lowConf'; /* 見こみ<0.5 が理由だが、見本の試合が少なく先までのばした見こみなので確かでない */
      else if (!this._ascNeed(C, i, r)) { const h = (cur.wh && cur.wh[i]) || [0, 0], P0 = (C.asc && C.asc.wh && C.asc.wh[i]) || [0, 0];
        if (P0[0] > 0 && P0[1] > 0) { const pP = P0[1] / P0[0], pN = (h[1] + 10 * pP) / (h[0] + 10); if (h[0] >= Math.max(cur.w0 || 8, Math.ceil(2 / pP)) && pN < 0.5 * pP) why = 'rare'; } } /* この試合ではほしい出来事が出にくい（前の試合の割合の半分より下）。先の試合に回せる */
      if (why) dr.push(c.id + ':' + why); else out.push(i); }
    cur.dfr = dr.length ? dr : null; return out; };
  /* 先読みをするか（laGate）。版 3 の理由のうち、達成が変わりうるものだけ。やめた理由は数える */
  P._ascLaNeed = function (C) {
    if (!ASC(C, 'laGate')) return this._cmpLaNeed(C);
    const cur = C.cur, gi = C.gi, CC = this._cmpCC, O = C.spec.searchOptions, b = cur.best; if (!this._cmpMD || !b || !b.sc || !b.sc.adm) return null;
    const Grem = C.G - gi; if (Grem < 2) return null;
    const P01 = sc => sc.sums[0] + sc.sums[1], near = (cur.top || []).filter(x => x.sig !== b.sig && x.sc.adm && P01(x.sc) >= P01(b.sc) + Math.log(0.5)); if (!near.length) return null;
    const cands = [{ t: b.t, seed: b.seed, f: b.f, pt: b.pt || null, sig: b.sig, sc: b.sc, GR: liteGR(b.GR) }, ...near].slice(0, O.laK), why = [], skip = [];
    const pend = i => this._cmpCheck(CC[i], C.st[i], CC[i].restFrom[gi]) === 'pending', rk = cur.risk || [];
    const open = i => { const r = rk[i]; if (r && (r.L === 'IMPOSSIBLE' || r.blk)) return false; const ps = cands.map(x => (x.sc && x.sc.ph ? x.sc.ph[i] : null)).filter(v => v != null); if (ps.length && (ps.every(v => v >= 0.9) || ps.every(v => v <= 1e-9))) return false; return true; }; /* 候補のどれでも、その条件の見こみが 0.9 以上か 0：先読みしても達成は変わらない */
    let s0 = false; for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (c.tier > 1 || c.kind !== 'streak' || !c.inW[gi] || !pend(i)) continue; const ss = new Set(cands.map(x => this._cmpStep(c, C.st[i], x.f[i], x.GR).s)); if (ss.size > 1) { s0 = true; if (open(i)) { why.push('streak'); break; } } }
    if (s0 && !why.includes('streak')) skip.push('streak:settled');
    const inj0 = cands.some(x => x.GR && (x.GR.injG || x.GR.injR)); let injOk = false;
    if (inj0) for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (c.tier > 1 || !c.player || !pend(i) || !open(i)) continue; const vs = new Set(cands.map(x => ((x.GR && x.GR.injG && x.GR.injG[c.player]) || 0) + '/' + ((x.GR && x.GR.injR && x.GR.injR[c.player]) || 0))); if (vs.size > 1) { injOk = true; break; } }
    if (injOk) why.push('injury'); else if (inj0) skip.push('injury:noDiff'); /* けがの選手が決まっていない HARD・HIGH の条件の選手でない、または候補でけがが同じ */
    if (cands.some(x => x.GR && x.GR.capS)) { if (CC.some((c, i) => c.tier <= 1 && pend(i) && c.inW[c.inW.length - 1] && open(i))) why.push('schedule'); else skip.push('schedule:settled'); }
    let u0 = false; for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (c.tier > 1 || c.type !== 'usage' || !c.inW[gi] || !pend(i)) continue; const vs = new Set(cands.map(x => JSON.stringify(x.f[i]))); if (vs.size > 1) { u0 = true; if (open(i)) { why.push('usage'); break; } } }
    if (u0 && !why.includes('usage')) skip.push('usage:settled');
    if (why.length && why.every(w => ((C.asc && C.asc.laNo[w]) || 0) >= 3)) { skip.push('noValue:' + why.join('+')); why.length = 0; } /* 同じ理由の先読みが 3 回続けて決定を変えなかった：このキャンペーンではその理由の先読みをやめる */
    const note = k => { cur.laSkip = cur.laSkip ? cur.laSkip + ',' + k : k; if (C.asc) { const key = k.split(':')[0] + ':' + (k.split(':')[1] || ''); C.asc.laSkip[key] = (C.asc.laSkip[key] || 0) + 1; } };
    if (!why.length) { for (const k of skip) note(k); return null; }
    const Brem = C.spec.maxTries - C.used.tries;
    const per = M => 1 + M * (1 + (O.laDepth >= 2 ? O.laM2 * (1 + (O.laDepth >= 3 ? O.laM2 : 0)) : 0)), avail = Brem - (Grem - 1); let M = Math.min(O.laM, Math.max(2, cur.kBase)); while (M >= 2 && per(M) * cands.length > avail) M--; if (M < 2) { note('budget:' + why.join('+')); return null; }
    const mu = process.memoryUsage(); if (C.spec.rssLimitMB && mu.rss > 0.8 * C.spec.rssLimitMB * 1048576) { note('memory:rss'); return null; } try { const hs = require('v8').getHeapStatistics(); if (mu.heapUsed > 0.7 * hs.heap_size_limit) { note('memory:heap'); return null; } } catch (e) { }
    return { cands, M, why };
  };
  /* 確定した試合の説明の行（判断に使った値だけから作る）。あわせて、この試合の数をキャンペーンの数に足す */
  P._ascRow = function (C, how, best, GR, rebuilt) {
    const cur = C.cur, A = C.asc, CC = this._cmpCC; if (!A || !cur) return null;
    if (cur.wh) cur.wh.forEach((h, i) => { A.wh[i][0] += h[0]; A.wh[i][1] += h[1]; });
    if (rebuilt) A.mg.COMMIT = (A.mg.COMMIT || 0) + 1;
    let iw = null; if (cur.iw) { const injNow = new Set(GR && GR.injN ? CC.map((c, i) => i).filter(i => CC[i].player && GR.injN[CC[i].player]) : []); const imp = cur.iw.ids.filter(i => !injNow.has(i)).map(i => CC[i].id);
      const worse = !!(best && best.sc && better2({ adm: true, vH: 0, sums: cur.iw.sums }, best.sc)); const extra = Math.max(0, cur.t - cur.iw.first);
      A.iw.holds++; A.iw.cands += cur.iw.n; A.iw.extra += extra; if (imp.length) A.iw.improved++; if (worse) A.iw.worse++; iw = { n: cur.iw.n, first: cur.iw.first, extra, imp, worse }; }
    const prev = A.last, sw = cur.msw || []; const p = sw.length ? sw[sw.length - 1][1] : prev && prev !== cur.mode ? prev : null;
    if (prev !== cur.mode0 || sw.length) { const e = [C.gi + 1, prev, cur.mode0, cur.mwhy0 || null, ...sw.map(x => x.join('/'))]; A.hist.push(e); A.nHist++; if (A.hist.length > 400) A.hist.shift(); }
    A.sw += sw.length; A.last = cur.mode;
    const code = { SAFE: 'S', WATCH: 'W', RISK: 'R', CRITICAL: 'C', IMPOSSIBLE: 'I' };
    const risk = (cur.risk || []).map((r, i) => CC[i].id + ':' + (code[r.L] || '?') + (r.phi != null ? r.phi : '') + (r.lowConf ? '~' : '') + (r.blk ? '!' : ''));
    const la = cur.la ? `run:${cur.la.why.join('+')}/${cur.la.games}/${cur.la.changed ? 1 : 0}${cur.la.stage ? '/s' + cur.la.stage : ''}` : cur.laSkip ? 'skip:' + cur.laSkip : null;
    return { m: cur.mode, m0: cur.mode0, p, why: cur.mwhy, ...(sw.length ? { sw } : {}), ...(cur.mswOver ? { swOver: cur.mswOver } : {}), la, b: C.spec.maxTries - C.used.tries, cw: how + (cur.cwhy ? ':' + cur.cwhy : ''), ...(cur.dfr ? { dfr: cur.dfr } : {}), risk, ...(iw ? { iw } : {}) };
  };
  P._ascSummary = function (C) { const A = C.asc, cur = C.cur, CC = this._cmpCC; const last = C.ledger.length ? C.ledger[C.ledger.length - 1].asc : null;
    return { mode: cur && cur.mode ? cur.mode : (A.last || null), modeReason: cur && cur.mwhy ? cur.mwhy : (last ? last.why : null), switches: A.sw, modeEngineGames: A.mg,
      lookahead: { runs: A.laRun, changed: A.laChg, skipped: A.laSkip, noChangeStreak: A.laNo }, injWait: A.iw,
      risk: cur && cur.risk ? cur.risk.map((r, i) => ({ id: CC[i].id, level: r.L, phi: r.phi == null ? null : r.phi, effGames: r.A == null ? null : r.A, lowConfidence: !!r.lowConf, slack: r.slack == null ? null : r.slack, budgetShort: !!r.short, stateBlocked: !!r.blk })) : (last ? last.risk : null),
      recentModeChanges: A.hist.slice(-10), modeChangesTotal: A.nHist }; };
  P._ascReport = function (C) { const rows = C.ledger.filter(g => g.asc).map(g => ({ 試合番号: g.g, 探索モード: g.asc.m, 変更前: g.asc.p, 理由: g.asc.why, 先読み: g.asc.la, 残り試行予算: g.asc.b, 候補確定理由: g.asc.cw, 試行: g.tried }));
    return { summary: this._ascSummary(C), table: rows }; };
