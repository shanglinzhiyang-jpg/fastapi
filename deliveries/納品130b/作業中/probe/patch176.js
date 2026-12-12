// 納品130b：headless176/headless-campaign.js に探索の版 2 を入れる。置きかえる文字列が 1 回だけあることを確かめる
const fs = require('fs'); const F = process.argv[2]; let s = fs.readFileSync(F, 'utf8'); const orig = s;
const rep = (a, b, n = 1) => { const k = s.split(a).length - 1; if (k !== n) { process.stdout.write(`NG count=${k} for: ${a.slice(0, 120)}\n`); process.exit(1); } s = s.split(a).join(b); };

// 1) spec に searchVersion（新しいキャンペーンは 2。130a までの campaign.json には無い → 1）
rep(`const onBudget = spec.onBudget || 'pause';`,
  `const searchVersion = spec.searchVersion == null ? 2 : Math.floor(num(spec.searchVersion)); if (![1, 2].includes(searchVersion)) throw bad('BAD_ARGS', 'searchVersion は 1（納品130a までの探索）か 2（既定：出場の見こみ・段の許容幅・期待される改善量で止める）');
    const onBudget = spec.onBudget || 'pause';`);
rep(`{ spec: { period: pr, conditions: conds, strategy, onBudget,`, `{ spec: { period: pr, conditions: conds, strategy, searchVersion, onBudget,`);

// 2) モデル：数の条件で、選手の出場を選べない事として見こむ（版 2）
rep(`      if (c.kind === 'count') { const p = pmfOf(recs.map(num)); const [mu] = meanVar(p); let dir = 0; if (c.hi === INF && c.lo !== -INF) dir = 1; else if (c.lo === -INF && c.hi !== INF) dir = -1; else { const exp = C.st[i].sum + mu * c.restFrom[gi]; dir = exp < c.lo ? 1 : exp > c.hi ? -1 : 0; } const q = selPmf(p, kc, dir); m.dir = dir;`,
  `      if (c.kind === 'count') { const pg = SV(C) >= 2 && C.cur && C.cur.pg ? C.cur.pg[i] : null, P1 = pg != null ? pool.filter(r => r.pt && r.pt[i] === 1 && r.f[i] != null).map(r => num(r.f[i])) : null, part = !!(P1 && P1.length);
        /* 版 2：選手の数の条件は「出る確率 × 出たときの値（選ぶ力をかける）＋ 出ない確率 × 0」。出るかどうかは種では選べない（ローテーション・休養） */
        const p = pmfOf(part ? P1 : recs.map(num)); let [mu] = meanVar(p); if (part) mu *= pg; let dir = 0; if (c.hi === INF && c.lo !== -INF) dir = 1; else if (c.lo === -INF && c.hi !== INF) dir = -1; else { const exp = C.st[i].sum + mu * c.restFrom[gi]; dir = exp < c.lo ? 1 : exp > c.hi ? -1 : 0; } let q = selPmf(p, kc, dir); m.dir = dir;
        if (part) { const q2 = new Float64Array(q.length); for (let k = 0; k < q.length; k++) q2[k] = pg * q[k]; q2[0] += 1 - pg; q = q2; m.pg = pg; m.n1 = P1.length; }`);

// 3) 比べ：版 2 は段ごとに許容幅で丸めて比べる
rep(`  const better = (a, b) => { if (!b) return true; if (a.adm !== b.adm) return a.adm; if (!a.adm && a.vH !== b.vH) return a.vH < b.vH; return scal(a) > scal(b) + 1e-9; };`,
  `  const better = (a, b) => { if (!b) return true; if (a.adm !== b.adm) return a.adm; if (!a.adm && a.vH !== b.vH) return a.vH < b.vH; return scal(a) > scal(b) + 1e-9; };
  /* 版 2（納品130b）：段ごとの log Φ の和を幅 TAU で丸め、上の段から比べる（同じなら下の段で決める。SOFT は丸めない）。
     上の段に意味のある差（幅より大きい）があれば上の段で決める。幅より小さい差のために、下の段の大きい差を捨てない */
  const SV = C => (C && C.spec && C.spec.searchVersion) || 1;
  const TAU = [1e-4, 1e-3, 1e-2], LAM = [5e-4, 2e-3, 5e-3, 1e-2];
  const better2 = (a, b) => { if (!b) return true; if (a.adm !== b.adm) return a.adm; if (!a.adm && a.vH !== b.vH) return a.vH < b.vH; for (let t = 0; t < 3; t++) { const qa = Math.round(a.sums[t] / TAU[t]), qb = Math.round(b.sums[t] / TAU[t]); if (qa !== qb) return qa > qb; } return a.sums[3] > b.sums[3] + 1e-12; };
  const betterV = C => (SV(C) >= 2 ? better2 : better);`);

// 4) ほしい出来事（版 2）：選手の数の条件は、この試合＋この先で出る見こみの試合数で割る
rep(`  // ---------------------------------------------------------------------------------------------
  //  チェックポイント（原子的に書く`,
  `  /* 版 2（納品130b）：ほしい出来事。選手の数の条件で、その選手がこの試合に出ていないなら、この試合では選べないので数えない。
     出ているなら、1 試合あたりの必要な数を「残りに必要な数 ÷（この試合＋この先で出る見こみの試合数）」にする */
  P._cmpWanted2 = function (C, gi, f, GR, pt) {
    const CC = this._cmpCC, pg = C.cur && C.cur.pg; let have = 0, want = 0;
    for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (!c.inW[gi]) continue; const st = C.st[i], st1 = this._cmpStep(c, st, f[i], GR), R1 = c.restFrom[gi]; let ok = true;
      if (this._cmpCheck(c, st, R1) === 'met' && !(c.kind === 'count' && c.hi !== INF) && !(c.kind === 'streak' && c.avoid)) continue;
      let R1e = R1; if (c.kind === 'count' && pt && pt[i] != null && pg && pg[i] != null) { if (pt[i] === 0 && c.lo !== -INF) continue; R1e = 1 + pg[i] * Math.max(0, R1 - 1); }
      want++; if (dMiss(c, gi, GR)) continue;
      if (c.kind === 'count') { const v = num(f[i]), lo = c.lo === -INF ? -INF : (c.lo - st.sum) / R1e, hi = c.hi === INF ? INF : (c.hi - st.sum) / R1e; ok = v >= Math.min(lo, c.max) - 1e-9 && v <= Math.max(0, hi) + 1e-9; if (c.hi !== INF && st.sum + v > c.hi) ok = false; }
      else if (c.kind === 'rate') { let n = 0, d = 0, v = 0; for (let j = 0; j < c.parts.length; j++) { n = num(f[i][2 * j]); d = num(f[i][2 * j + 1]); if (!(d > 0)) { v = NaN; break; } v += c.parts[j][2] * n / d; } ok = !Number.isFinite(v) || (v >= c.lo && v <= c.hi); }
      else if (c.kind === 'streak') { const x = f[i]; if (c.avoid) ok = st1.best < c.M; else ok = !x.n || x.r.length === 1; }
      else if (c.kind === 'rank') { const wantW = st.rank == null || st.rank > c.hi; const wantL = st.rank != null && st.rank < c.lo; ok = wantW ? GR.res === 'W' : wantL ? GR.res === 'L' : true; }
      if (ok) have++; }
    return { have, want };
  };
  /* 版 2：試行ごとの、条件の選手がその試合に出たか（打者は打席 1 以上・投手は登板 1。選手のない条件・起用の条件は null） */
  P._cmpPart = function (GR) { const B = GR.B, Pp = GR.Pp; return this._cmpCC.map(c => { if (!c.player || c.type === 'usage') return null; if (c.type === 'pitcher') { const d = GR.pit[c.player]; return d && num(d[Pp.G]) > 0 ? 1 : 0; } const d = GR.bat[c.player]; return d && num(d[B.PA]) > 0 ? 1 : 0; }); };
  /* 版 2：この先の 1 試合に出る確率。いまのシーズンの記録（確定した状態の、その選手の試合数 ÷ チームの試合数）。試合を始めるときに 1 回だけ計算して C.cur.pg に残す（再開しても同じ） */
  P._cmpPg = function (C, i) { const c = this._cmpCC[i]; if (!c.player || c.type === 'usage') return null; try { const S = this._N().S, st = S.st[C.my] || [], tg = num(st[0]) + num(st[1]) + num(st[2]); if (!(tg >= 1)) return null; const B = this._cmpB || (this._cmpB = this.ev('B')), Pp = this._cmpPp || (this._cmpPp = this.ev('Pp')); const g = c.type === 'pitcher' ? num((S.ps[c.player] || [])[Pp.G]) : num((S.bs[c.player] || [])[B.G]); return Math.max(0.02, Math.min(0.98, g / tg)); } catch (e) { return null; } };
  /* 版 2：この試合で出うる候補の分布。これまでの試合の試行の記録（最大 600）をいまの状態に当てはめ、選手の出場は、この試合の試行の多数に合わせて入れかえる
     （出ていない試合なら 0、出ている試合なら出た試行の値）。この試合の試行はそのまま。キャッシュは campaign.json に入れない（再開したら同じ記録から作りなおす） */
  P._cmpSamp = function (C, MD, gi) {
    const cur = C.cur, CC = this._cmpCC, pn = cur.pn || [], maj = CC.map((c, i) => c.kind !== 'count' || !pn[i] ? null : pn[i][0] > pn[i][1] ? 1 : pn[i][1] > pn[i][0] ? 0 : null);
    const key = gi + '|' + MD.seq + '|' + maj.join(','); let S0 = this._cmpSampC;
    if (!S0 || S0.key !== key) {
      const past = C.pool.filter(r => r.g < gi), R = past.length > 600 ? past.slice(past.length - 600) : past;
      const P1 = CC.map((c, i) => maj[i] === 1 ? C.pool.filter(r => r.pt && r.pt[i] === 1).map(r => r.f[i]) : null);
      const list = R.map(r => { let f = r.f; for (let i = 0; i < CC.length; i++) { if (maj[i] == null || !r.pt || r.pt[i] == null) continue; if (maj[i] === 0 && r.pt[i] === 1) { if (f === r.f) f = f.slice(); f[i] = 0; } else if (maj[i] === 1 && r.pt[i] === 0 && P1[i].length) { if (f === r.f) f = f.slice(); f[i] = P1[i][r.s % P1[i].length]; } }
        const sc = this._cmpScore(C, MD, gi, f, null); return { adm: sc.adm, s: sc.sums.slice() }; });
      S0 = this._cmpSampC = { key, list, cur: new Map() }; }
    for (const r of C.pool) { if (r.g !== gi || S0.cur.has(r.s)) continue; const sc = this._cmpScore(C, MD, gi, r.f, null); S0.cur.set(r.s, { adm: sc.adm, s: sc.sums.slice() }); }
    return S0;
  };
  /* 版 2：もう 1 回試したときに、段ごとの達成の見こみ（段の Φ の積）がどれだけ上がりそうか（期待される改善量）。上の段を幅 TAU より悪くしない試行だけを数える */
  P._cmpEI = function (C, b) {
    const S0 = this._cmpSamp(C, this._cmpMD, C.gi), bq = [0, 1, 2].map(t => Math.round(b.sc.sums[t] / TAU[t])), bp = b.sc.sums.map(Math.exp), ei = [0, 0, 0, 0]; let n = 0;
    const add = x => { n++; if (!x.adm) return; for (let t = 0; t < 4; t++) { const g = Math.exp(x.s[t]) - bp[t]; if (g > 0) ei[t] += g; if (t < 3 && Math.round(x.s[t] / TAU[t]) < bq[t]) break; } };
    for (const x of S0.list) add(x); for (const x of S0.cur.values()) add(x);
    return n ? ei.map(v => v / n) : ei;
  };
  /* 版 2：HARD を守れないのが、選手がこの試合のどの試行にも出ていないためだけか（休養・ベンチ）。そうなら、その選手の名前を残す */
  P._cmpAbsent = function (C, b) { const cur = C.cur, pn = cur.pn; if (!pn) return false; const ids = []; for (let i = 0; i < this._cmpCC.length; i++) { const c = this._cmpCC[i]; if (c.tier !== 0 || b.sc.stat[i] !== 'violated') continue; if (!c.player || !pn[i] || pn[i][0] !== 0) return false; ids.push(c.player); } if (!ids.length) return false; cur.absent = [...new Set(ids)]; return true; };

  // ---------------------------------------------------------------------------------------------
  //  チェックポイント（原子的に書く`);

// 5) 試合の始め：版 2 は出る確率を残し、見本は 8 回、次の試合のモデルも 8 回の記録から作る
rep(`      C.cur.w0 = Math.min(20, C.cur.kBase, C.cur.cap); }`,
  `      C.cur.w0 = Math.min(SV(C) >= 2 ? 8 : 20, C.cur.kBase, C.cur.cap); if (SV(C) >= 2) C.cur.pg = this._cmpCC.map((c, i) => this._cmpPg(C, i)); }`);
rep(`if (C.cur.mseq != null || recs.length >= 20) {`, `if (C.cur.mseq != null || recs.length >= (SV(C) >= 2 ? 8 : 20)) {`);
rep(`P._cmpBuildModel = function (C, gi, recs) { const save = C.pool; C.pool = recs; try { const MD = this._cmpModel(C, gi, C.cur.mBrem); MD.star = this._cmpStar(C, MD, gi); MD.thr = this._cmpThr(C, MD, gi, recs, C.cur.kBase); return MD; } finally { C.pool = save; } };`,
  `P._cmpBuildModel = function (C, gi, recs) { const t0 = process.hrtime.bigint(), save = C.pool; C.pool = recs; try { const MD = this._cmpModel(C, gi, C.cur.mBrem); MD.star = this._cmpStar(C, MD, gi); MD.thr = SV(C) >= 2 ? null : this._cmpThr(C, MD, gi, recs, C.cur.kBase); return MD; } finally { C.pool = save; C.used.planMs = (C.used.planMs || 0) + Number(process.hrtime.bigint() - t0) / 1e6; } };`);

// 6) 試行：版 2 は出場を記録する
rep(`    C.poolSeq++; C.pool.push({ s: C.poolSeq, g: gi, f }); return { t, seed, f, GR };`,
  `    const pt = SV(C) >= 2 ? this._cmpPart(GR) : null; if (pt) { const pn = cur.pn || (cur.pn = pt.map(() => [0, 0])); pt.forEach((v, i) => { if (v === 1) pn[i][0]++; else if (v === 0) pn[i][1]++; }); }
    C.poolSeq++; C.pool.push(pt ? { s: C.poolSeq, g: gi, f, pt } : { s: C.poolSeq, g: gi, f }); return { t, seed, f, GR, pt };`);

// 7) 台帳：版 2 は止めたときの期待される改善量を残す
rep(`paBad: Object.keys(GR.paBad), phi: best.sc ? best.sc.ph.map(r4) : null });`,
  `paBad: Object.keys(GR.paBad), phi: best.sc ? best.sc.ph.map(r4) : null, ...(SV(C) >= 2 && C.cur && C.cur.ei ? { ei: C.cur.ei } : {}) });`);

// 8) 止める判断（版 2）
rep(`    const b = cur.best; if (!b) return Brem <= 0 ? 'blocked' : null; const L = b.sc.loss, MD = this._cmpMD;`,
  `    const b = cur.best; if (!b) return Brem <= 0 ? 'blocked' : null; const L = b.sc.loss, MD = this._cmpMD;
    if (SV(C) >= 2) { /* 版 2：ほしい出来事を全部持つ → すぐ決める。もう 1 回試しても、どの段の見こみも λ より上がりそうにない → 決める（enough）。HARD を守れないのが選手の欠場だけ → 10 回で止める */
      if (cur.allWants) return 'wants';
      if (!b.sc.adm) { if (cur.t >= 10 && this._cmpAbsent(C, b)) return 'blocked'; return cur.t >= cur.cap || Brem <= 0 ? 'blocked' : null; }
      const ei = this._cmpEI(C, b); cur.ei = ei.map(v => +v.toPrecision(4)); if (ei.every((v, t) => v <= LAM[t])) return 'enough';
      if (cur.t >= cur.cap || Brem <= 0) return 'cap'; return null; }`);

// 9) 候補を見る（版 2 は比べ方とほしい出来事を変える）
rep(`    else if (!this._cmpMD) { cand.w = this._cmpWanted(C, C.gi, x.f, x.GR); cur.cands.push(cand); if (better(sc, cur.best && cur.best.sc)) cur.best = cand; return; }
    else { cand.w = this._cmpWanted(C, C.gi, x.f, x.GR); if (cand.sc.adm && cand.w.have === cand.w.want) { cur.best = cand; cur.allWants = true; } else if (better(sc, cur.best && cur.best.sc) && !`,
  `    else if (!this._cmpMD) { cand.w = SV(C) >= 2 ? this._cmpWanted2(C, C.gi, x.f, x.GR, x.pt) : this._cmpWanted(C, C.gi, x.f, x.GR); cur.cands.push(cand); if (betterV(C)(sc, cur.best && cur.best.sc)) cur.best = cand; return; }
    else { cand.w = SV(C) >= 2 ? this._cmpWanted2(C, C.gi, x.f, x.GR, x.pt) : this._cmpWanted(C, C.gi, x.f, x.GR); if (cand.sc.adm && cand.w.have === cand.w.want) { cur.best = cand; cur.allWants = true; } else if (betterV(C)(sc, cur.best && cur.best.sc) && !`);
rep(`for (const c2 of cur.cands) { c2.sc = this._cmpScore(C, this._cmpMD, gi, c2.f, c2.GR); if (better(c2.sc, cur.best && cur.best.sc)) cur.best = c2; }`,
  `for (const c2 of cur.cands) { c2.sc = this._cmpScore(C, this._cmpMD, gi, c2.f, c2.GR); if (betterV(C)(c2.sc, cur.best && cur.best.sc)) cur.best = c2; }`);

// 10) 計画の計算の時間（版によらず数える。結果には効かない）
rep(`        if (x) this._cmpConsider(C, x);
        let d = this._cmpDecide(C, x);`,
  `        const tp0 = process.hrtime.bigint(); if (x) this._cmpConsider(C, x);
        let d = this._cmpDecide(C, x);`);
rep(`          d = this._cmpDecide(C, null); }`, `          d = this._cmpDecide(C, null); }
        C.used.planMs = (C.used.planMs || 0) + Number(process.hrtime.bigint() - tp0) / 1e6;`);

// 11) 止めた記録：欠場の理由
rep(`if (d === 'blocked') { C.blocked = { game: C.gi + 1, tries: cur.t, nearest:`, `if (d === 'blocked') { C.blocked = { game: C.gi + 1, tries: cur.t, ...(cur.absent ? { reason: 'PLAYER_ABSENT', absent: cur.absent } : {}), nearest:`);

// 12) 進み：探索の版
rep(`return { id: C.id, status: C.status, strategy: C.spec.strategy, period:`, `return { id: C.id, status: C.status, strategy: C.spec.strategy, searchVersion: SV(C), period:`);

// 13) 見本の分布のキャッシュは、ループを始めるたびに消す（別のキャンペーンの値を使わない）。鍵にもキャンペーンの id を入れる
rep(`const t0 = nowMs(), startTries = C.used.tries, startGames = C.gi; let stop = null;`, `const t0 = nowMs(), startTries = C.used.tries, startGames = C.gi; let stop = null; this._cmpSampC = null;`);
rep(`const key = gi + '|' + MD.seq + '|' + maj.join(',');`, `const key = C.id + '|' + gi + '|' + MD.seq + '|' + maj.join(',');`);

fs.writeFileSync(F, s); process.stdout.write(`PATCHED ${orig.length} -> ${s.length}\n`); process.exit(0);
