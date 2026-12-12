# 納品131：headless-campaign.js に版 3 を入れる（版 1・版 2 の処理は変えない）
import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def rep(old, new, cnt=1):
    global s
    n = s.count(old)
    if n != cnt:
        raise SystemExit(f'count {n} != {cnt} for: {old[:120]!r}')
    s = s.replace(old, new)

# 0. 説明
rep(""" * 試合の記録の読み方：""", """ * 納品131：版 3（searchVersion: 3）＝版 2 に、見本の重み（試合ごとの差＝級内相関で重みをつける・いまの試合の見本を重く見る）・予算の配り方（先に残す価値と比べて止める・
 *   HARD・HIGH の予算を守る）・先読み（決める前に、上位の候補から次の試合を本物のエンジンで作って比べる。先読みの試合も予算に数える）・選手の状態の見こみ（けがで休む試合を日程から数える）を足したもの。
 *   searchOptions で一つずつ切れる（比べの試験のため）。連続記録の「ほしい」の直しと、エンジンの試合の数え方は、版 3 のどの組み合わせにも入る。版 1・版 2 の処理は変えない。
 * 試合の記録の読み方：""")

# 1. 入力
rep("""const searchVersion = spec.searchVersion == null ? 2 : Math.floor(num(spec.searchVersion)); if (![1, 2].includes(searchVersion)) throw bad('BAD_ARGS', 'searchVersion は 1（納品130a までの探索）か 2（既定：出場の見こみ・段の許容幅・期待される改善量で止める）');""",
"""const searchVersion = spec.searchVersion == null ? 2 : Math.floor(num(spec.searchVersion)); if (![1, 2, 3].includes(searchVersion)) throw bad('BAD_ARGS', 'searchVersion は 1（納品130a までの探索）・2（既定：出場の見こみ・段の許容幅・期待される改善量で止める）・3（納品131：見本の重み・予算の配り方・先読み・状態の見こみ）');
    if (spec.searchOptions != null && searchVersion < 3) throw bad('BAD_ARGS', 'searchOptions は searchVersion 3 のときだけ使えます');
    const SO = spec.searchOptions || {}; if (spec.searchOptions != null && (typeof SO !== 'object' || Array.isArray(SO))) throw bad('BAD_ARGS', 'searchOptions はオブジェクト');
    const searchOptions = searchVersion >= 3 ? { sample: SO.sample !== false, budget: SO.budget !== false, lookahead: SO.lookahead !== false, state: SO.state !== false, laK: Math.max(2, Math.min(6, Math.floor(num(SO.laK, 3)))), laM: Math.max(2, Math.min(32, Math.floor(num(SO.laM, 8)))), laDepth: Math.max(1, Math.min(3, Math.floor(num(SO.laDepth, 1)))), laM2: Math.max(1, Math.min(16, Math.floor(num(SO.laM2, 3)))), laVerify: SO.laVerify === true } : null;""")
rep("""blowoutMargin: Math.max(1, Math.floor(num(spec.blowoutMargin, 5))), applySettings: spec.applySettings !== false },""",
    """blowoutMargin: Math.max(1, Math.floor(num(spec.blowoutMargin, 5))), applySettings: spec.applySettings !== false, ...(searchOptions ? { searchOptions } : {}) },""")

# 2. 試合の記録：版 3 の状態の見こみ（けがで休む試合）
rep("""if (m > 0) { inj[c.player] = m; any = true; } } if (any) GR.injG = inj; }""",
    """if (m > 0) { inj[c.player] = m; any = true; } } if (any) GR.injG = inj; }
    /* 版 3（state）：条件の選手がけがをしている：休む試合の見こみ＝これからの ceil(けがの日数 / 2) 節の中の自分の試合の数（けがの日数は節ごとに 2 減る〔納品131 の調べ〕）。
       雨天中止などでずれるので、確かな値としては使わない（見こみの Φ だけに使う。HARD を破ったとする判定は上の安全な下の値のまま） */
    if (SV(Z) >= 3 && OPT(Z, 'state') && this._cmpCC) { const inj = {}; let any = false; for (const c of this._cmpCC) { if (!c.player || inj[c.player] != null) continue; const p = N.L.players[c.player], v = p ? num(p.inj) : 0; if (!(v > 0)) continue; inj[c.player] = this._cmpInjGames(N, my, Math.ceil(v / 2)); any = true; } if (any) GR.injR = inj; }""")

# 3. 重みつきの分布
rep("""  const selPmf = (p, k, dir) =>""", """  /* 版 3：重みつきの pmfOf2（重みの合計を見本の数 neff として扱う。重みが全部 1 なら pmfOf2 と同じ形） */
  const pmfOfW = (vals, ws, cmax, n) => {
    let W = 0, mu = 0; for (let k = 0; k < vals.length; k++) { W += ws[k]; mu += ws[k] * vals[k]; } mu = W > 0 ? mu / W : 0;
    if (cmax === 1) { let k1 = 0; for (let k = 0; k < vals.length; k++) if (vals[k] >= 1) k1 += ws[k]; const p1 = ((W > 0 ? k1 / W : 0) * n + 0.5) / (n + 1); return new Float64Array([1 - p1, p1]); }
    let va = 0; for (let k = 0; k < vals.length; k++) va += ws[k] * (vals[k] - mu) * (vals[k] - mu); va = n > 1 && W > 0 ? va / W * n / (n - 1) : mu;
    let mx = 0; for (const v of vals) if (v > mx) mx = v; const sd = Math.sqrt(Math.max(va, mu, 0.25)); const L = Math.max(1, Math.min(200, cmax || 200, Math.max(Math.round(mx) + 2, Math.ceil(mu + 6 * sd + 2))));
    const q = new Float64Array(L + 1), m2 = Math.max(mu, 0.05);
    if (va > m2 * 1.05) { const r = m2 * m2 / (va - m2), pp = r / (r + m2); for (let k = 0; k <= L; k++) q[k] = Math.exp(lgam(k + r) - lgam(r) - lgam(k + 1) + r * Math.log(pp) + k * Math.log(1 - pp)); }
    else { for (let k = 0; k <= L; k++) q[k] = Math.exp(-m2 + k * Math.log(m2) - lgam(k + 1)); }
    let tq = 0; for (let k = 0; k <= L; k++) tq += q[k]; const a = 2, p = new Float64Array(L + 1); if (W > 0) for (let k = 0; k < vals.length; k++) p[Math.max(0, Math.min(L, Math.round(vals[k])))] += ws[k] / W * n; for (let k = 0; k <= L; k++) p[k] = (p[k] + a * q[k] / tq) / (n + a); return p; };
  /* 版 3：級内相関 ρ（一元配置の分散分析）。値のちらばりのうち、試合ごとの差の割合（0〜1）。試合が 2 つより少なければ 0（全部を同じ重み） */
  const iccOf = (gs, xs) => { const by = new Map(); for (let k = 0; k < xs.length; k++) { let a = by.get(gs[k]); if (!a) by.set(gs[k], a = []); a.push(xs[k]); } const L = [...by.values()], N = xs.length, A = L.length; if (A < 2 || N - A < 1) return 0;
    let gm = 0; for (const x of xs) gm += x; gm /= N; let ssb = 0, ssw = 0, s2 = 0; for (const v of L) { let m = 0; for (const x of v) m += x; m /= v.length; ssb += v.length * (m - gm) * (m - gm); for (const x of v) ssw += (x - m) * (x - m); s2 += v.length * v.length; }
    const msb = ssb / (A - 1), msw = ssw / (N - A), n0 = (N - s2 / N) / (A - 1), sb = Math.max(0, (msb - msw) / Math.max(1e-9, n0)), t = sb + msw; return t > 0 ? Math.min(1, Math.max(0, sb / t)) : 0; };
  /* 版 3：試行の重み 1/(1+(n_g−1)ρ)（n_g はその試合の試行の数）。ρ=0 なら全部 1、ρ=1 なら試合ごとに合計 1 */
  const iccW = (gs, rho) => { const n = new Map(); for (const g of gs) n.set(g, (n.get(g) || 0) + 1); return gs.map(g => 1 / (1 + (n.get(g) - 1) * rho)); };
  const scal1 = (c, f) => { if (f == null) return 0; if (c.kind === 'count') return num(f); if (c.kind === 'rate') return num(f[0]); if (c.kind === 'streak') return f.n && f.r.length === 1 ? 1 : 0; if (c.kind === 'rank') return num(f[0]); return 0; };
  const kapOf = (rho, W) => (W > 0 ? Math.min(W, Math.max(0.5, rho > 0 ? (1 - rho) / rho : W)) : 0);
  const liteGR = GR => (GR ? { rank: GR.rank, std: GR.std, ...(GR.injG ? { injG: GR.injG } : {}), ...(GR.injR ? { injR: GR.injR } : {}), date: GR.date, oop: !!GR.oop, res: GR.res, sig: GR.sig } : null);
  const selPmf = (p, k, dir) =>""")

# 4. モデル
rep("""  P._cmpModel = function (C, gi, Brem) {
    const CC = this._cmpCC, pool = C.pool, M = [], Grem = C.G - gi;
    const kfut = kfutOf(C, Brem, Grem);""", """  P._cmpModel = function (C, gi, Brem, kfutO) {
    const CC = this._cmpCC, pool = C.pool, M = [], Grem = C.G - gi;
    const kfut = kfutO != null ? kfutO : kfutOf(C, Brem, Grem);""")
rep("""recs = pool.map(r => r.f[i]).filter(x => x != null), m = { R, kc, n: recs.length };""",
    """recs = pool.map(r => r.f[i]).filter(x => x != null), m = { R, kc, n: recs.length }, W3 = OPT(C, 'sample') ? this._cmpW3(c, pool, i) : null;""")
rep("""const p = SV(C) >= 2 ? pmfOf2(part ? P1 : recs.map(num), c.max) : pmfOf(part ? P1 : recs.map(num)); if (SV(C) >= 2) m.p1 = p;""",
    """const p = W3 ? pmfOfW(part ? P1 : recs.map(num), part ? W3.w1 : W3.w, c.max, part ? W3.n1 : W3.n) : SV(C) >= 2 ? pmfOf2(part ? P1 : recs.map(num), c.max) : pmfOf(part ? P1 : recs.map(num)); if (SV(C) >= 2) m.p1 = p; if (W3) { m.rho = part ? W3.rho1 : W3.rho; m.wsum = part ? W3.n1 : W3.n; }""")
rep("""        if (part) { const q2 = new Float64Array(q.length); for (let k = 0; k < q.length; k++) q2[k] = pg * q[k]; q2[0] += 1 - pg; q = q2; m.pg = pg; m.n1 = P1.length; }""",
    """        if (part) { const q2 = new Float64Array(q.length); for (let k = 0; k < q.length; k++) q2[k] = pg * q[k]; q2[0] += 1 - pg; q = q2; m.pg = pg; m.n1 = P1.length; }
        if (SV(C) >= 3) m.q = q;""")
rep("""      else if (c.kind === 'rate') { const dim = c.parts.length * 2, mu = new Array(dim).fill(0); for (const f of recs) for (let j = 0; j < dim; j++) mu[j] += num(f[j]) / Math.max(1, recs.length); m.mu = mu;""",
    """      else if (c.kind === 'rate' && W3) { /* 版 3：重みつき */ const dim = c.parts.length * 2, mu = new Array(dim).fill(0), w = W3.w; let Ws = 0; for (const x of w) Ws += x; recs.forEach((f, k) => { for (let j = 0; j < dim; j++) mu[j] += w[k] * num(f[j]) / Math.max(1e-12, Ws); }); m.mu = mu; m.rho = W3.rho; m.wsum = W3.n;
        const T = []; for (let j = 0; j < dim; j++) T.push((j % 2 === 0 ? C.st[i].n[j >> 1] : C.st[i].d[j >> 1]) + mu[j] * c.restFrom[gi]); const g = new Array(dim).fill(0); let ok = true; for (let j = 0; j < c.parts.length; j++) { const s = c.parts[j][2], n = T[2 * j], d = T[2 * j + 1]; if (!(d > 0)) { ok = false; break; } g[2 * j] = s / d; g[2 * j + 1] = -s * n / (d * d); }
        m.ok = ok && recs.length > 1 && W3.n > 1; if (m.ok) { const z = recs.map(f => g.reduce((a, gj, j) => a + gj * num(f[j]), 0)); let mz = 0; z.forEach((x, k) => { mz += w[k] * x; }); mz /= Ws; let vz = 0; z.forEach((x, k) => { vz += w[k] * (x - mz) * (x - mz); }); vz = vz / Ws * W3.n / (W3.n - 1); const fT = rateVal(c, T.filter((_, j) => j % 2 === 0), T.filter((_, j) => j % 2 === 1)); const dir = c.hi === INF ? 1 : c.lo === -INF ? -1 : (fT < c.lo ? 1 : fT > c.hi ? -1 : 0); const [ek, vk] = ekv(kc); m.dz = dir * Math.sqrt(Math.max(0, vz)) * ek; m.vz = Math.max(1e-12, vz * (dir ? vk : 1)); m.dir = dir; } }
      else if (c.kind === 'streak' && W3) { /* 版 3：重みつき */ let n0 = 0, nS = 0, nF = 0, su = 0, sp = 0, so = 0; recs.forEach((f, k) => { const w = W3.w[k]; if (!f || !f.n) { n0 += w; return; } if (f.r.length === 1) { nS += w; su += w * f.r[0]; } else { nF += w; sp += w * f.r[0]; so += w * f.r[f.r.length - 1]; } });
        const tot = W3.n || 1, p0 = (n0 + 0.5) / (tot + 1), q = (nS + 0.5) / (nS + nF + 1), u = nS ? su / nS : (c.gameLevel ? 1 : 3), pre = nF ? sp / nF : 0, post = nF ? so / nF : 0;
        const qs = c.avoid ? Math.pow(q, kc) : 1 - Math.pow(1 - q, kc); Object.assign(m, { p0, q, qs, u, pre, post, rho: W3.rho, wsum: W3.n }); m.V = this._cmpStreakDP(c, m, R, C.st[i]); }
      else if (c.kind === 'rank' && W3) { let w = 0, l = 0; recs.forEach((f, k) => { w += W3.w[k] * num(f[0]); l += W3.w[k] * num(f[1]); }); const pw = (w + 1) / (w + l + 2); m.pw = pw; m.kc = kc; m.rho = W3.rho; m.wsum = W3.n; }
      else if (c.kind === 'rate') { const dim = c.parts.length * 2, mu = new Array(dim).fill(0); for (const f of recs) for (let j = 0; j < dim; j++) mu[j] += num(f[j]) / Math.max(1, recs.length); m.mu = mu;""")
rep("""  /* 連続記録の見こみ（残り R 試合）""", """  /* 版 3：条件 i の見本の重み（級内相関）。recs（値のある試行）と、出た試行（pt=1）の 2 つ */
  P._cmpW3 = function (c, pool, i) {
    const R = pool.filter(r => r.f[i] != null), gs = R.map(r => r.g), rho = iccOf(gs, R.map(r => scal1(c, r.f[i]))), w = iccW(gs, rho); let n = 0; for (const x of w) n += x;
    const R1 = pool.filter(r => r.pt && r.pt[i] === 1 && r.f[i] != null); let w1 = null, n1 = 0, rho1 = rho; if (R1.length) { const g1 = R1.map(r => r.g); rho1 = iccOf(g1, R1.map(r => scal1(c, r.f[i]))); w1 = iccW(g1, rho1); for (const x of w1) n1 += x; }
    return { rho, w, n, rho1, w1, n1 };
  };
  /* 版 3（state）：これから nr 節の中の自分の試合の数 */
  P._cmpInjGames = function (N, my, nr) { const S = N.S, rp = this._cmpRp || (this._cmpRp = this.ev('roundPairs')); let k = 0; for (let r = num(S.done); r < Math.min(num(S.N), num(S.done) + nr); r++) { let pr = []; try { pr = rp(S, r) || []; } catch (e) { } if (pr.some(x => x && (x[0] === my || x[1] === my))) k++; } return k; };
  /* 版 3（state）：残りの試合を R2 にしたときの見こみ（けがで休む試合を引く） */
  P._cmpPhiR = function (c, m, st, i, R2) {
    if (!m) return 0.5; if (!(R2 < m.R)) return this._cmpPhi(c, m, st, i); const ck = m.cR || (m.cR = new Map()), key = c.kind === 'streak' ? R2 + '|' + st.occ : String(R2); let m2 = ck.get(key);
    if (!m2) { m2 = Object.assign({}, m, { R: R2 }); if (c.kind === 'count' && m.q) { if (R2 * (m.q.length - 1) <= 4000) m2.cdf = convPow(m.q, R2); else { const [mq, vq] = meanVar(m.q); m2.cdf = null; m2.mean = mq * R2; m2.sd = Math.sqrt(Math.max(1e-9, vq * R2)); } } else if (c.kind === 'streak') m2.V = this._cmpStreakDP(c, m, R2, st); ck.set(key, m2); }
    return this._cmpPhi(c, m2, st, i);
  };
  /* 連続記録の見こみ（残り R 試合）""")

# 5. 点数：版 3 の状態の見こみ
rep("""      let p = s === 'violated' ? 0 : s === 'met' ? 1 : MD ? this._cmpPhi(c, MD.M[i], st1, i) : 0.5; if (s === 'violated') { vAny++; if (c.tier === 0) vH++; }""",
    """      let p; if (SV(C) >= 3 && s === 'pending' && MD && GR && GR.injR && c.player && GR.injR[c.player] > 0 && R > 0) { let mw = 0; for (let g = gi + 1; g <= Math.min(c.inW.length - 1, gi + GR.injR[c.player]); g++) if (c.inW[g]) mw++; p = mw > 0 ? Math.max(1e-6, this._cmpPhiR(c, MD.M[i], st1, i, Math.max(0, R - mw))) : this._cmpPhi(c, MD.M[i], st1, i); } /* 版 3（state）：休む見こみの試合を引いた見こみ（確かではないので破ったとはしない） */
      else p = s === 'violated' ? 0 : s === 'met' ? 1 : MD ? this._cmpPhi(c, MD.M[i], st1, i) : 0.5; if (s === 'violated') { vAny++; if (c.tier === 0) vH++; }""")

# 6. 版の補助
rep("""  const betterV = C => (SV(C) >= 2 ? better2 : better);""", """  const betterV = C => (SV(C) >= 2 ? better2 : better);
  /* 版 3：searchOptions の一つ（版 3 だけ。既定は全部 true） */
  const OPT = (C, k) => SV(C) >= 3 && !!(C.spec && C.spec.searchOptions && C.spec.searchOptions[k]);""")

# 7. ほしい出来事：連続記録（版 3）
rep("""ok = dist(v1) === 0 || (Number.isFinite(v0) && dist(v1) < dist(v0) - 1e-12); } }
      else if (c.kind === 'streak') { const x = f[i]; if (c.avoid) ok = st1.best < c.M; else ok = !x.n || x.r.length === 1; }""",
    """ok = dist(v1) === 0 || (Number.isFinite(v0) && dist(v1) < dist(v0) - 1e-12); } }
      else if (c.kind === 'streak') { const x = f[i]; if (c.avoid) ok = st1.best < c.M; else ok = !x.n || x.r.length === 1 || (SV(C) >= 3 && st1.occ > st.occ); } /* 版 3：この試合で回数が増えた（その長さに届いた）なら、そのあとで途切れてもよい */""")

# 8. 見本（EI）：版 3
rep("""  /* 版 2：もう 1 回試したときに、段ごとの達成の見こみ""", """  /* 版 3（sample）：EI の見本。過去の試行は級内相関の重みで、合計の重さ κ=(1−ρ)/ρ にちぢめる（ρ はまだ決まっていない条件の ρ の最大）。いまの試合の試行は 1 回 1 */
  P._cmpSamp3 = function (C, MD, gi) {
    const cur = C.cur, CC = this._cmpCC, pn = cur.pn || [], maj = CC.map((c, i) => c.kind !== 'count' || !pn[i] ? null : pn[i][0] > pn[i][1] ? 1 : pn[i][1] > pn[i][0] ? 0 : null);
    const key = 'v3|' + C.id + '|' + gi + '|' + MD.seq + '|' + maj.join(','); let S0 = this._cmpSampC;
    if (!S0 || S0.key !== key) {
      const past = C.pool.filter(r => r.g < gi); let rho = 0; for (let i = 0; i < CC.length; i++) { const m = MD.M[i]; if (!CC[i].inW[gi] || !m || m.rho == null) continue; if (this._cmpCheck(CC[i], C.st[i], CC[i].restFrom[gi]) !== 'pending') continue; if (m.rho > rho) rho = m.rho; }
      const w0 = iccW(past.map(r => r.g), rho); let W = 0; for (const x of w0) W += x; const kap = kapOf(rho, W);
      const P1 = CC.map((c, i) => maj[i] === 1 ? C.pool.filter(r => r.pt && r.pt[i] === 1).map(r => r.f[i]) : null);
      const list = past.map((r, k) => { let f = r.f; for (let i = 0; i < CC.length; i++) { if (maj[i] == null || !r.pt || r.pt[i] == null) continue; if (maj[i] === 0 && r.pt[i] === 1) { if (f === r.f) f = f.slice(); f[i] = 0; } else if (maj[i] === 1 && r.pt[i] === 0 && P1[i].length) { if (f === r.f) f = f.slice(); f[i] = P1[i][r.s % P1[i].length]; } }
        const sc = this._cmpScore(C, MD, gi, f, null); return { adm: sc.adm, s: sc.sums.slice(), w: W > 0 ? kap * w0[k] / W : 0 }; });
      S0 = this._cmpSampC = { key, list, cur: new Map(), rho, kap }; }
    for (const r of C.pool) { if (r.g !== gi || S0.cur.has(r.s)) continue; const sc = this._cmpScore(C, MD, gi, r.f, null); S0.cur.set(r.s, { adm: sc.adm, s: sc.sums.slice(), w: 1 }); }
    return S0;
  };
  /* 版 2：もう 1 回試したときに、段ごとの達成の見こみ""")
rep("""    const S0 = this._cmpSamp(C, this._cmpMD, C.gi), bq = [0, 1, 2].map(t => Math.round(b.sc.sums[t] / TAU[t])), bp = b.sc.sums.map(Math.exp), ei = [0, 0, 0, 0], comp = [0, 0, 0, 0]; let n = 0;
    const add = x => { n++; if (!x.adm) return; for (let t = 0; t < 4; t++) { comp[t]++; const g = Math.exp(x.s[t]) - bp[t]; if (g > 0) ei[t] += g; if (t < 3 && Math.round(x.s[t] / TAU[t]) < bq[t]) break; } };""",
    """    const S0 = OPT(C, 'sample') ? this._cmpSamp3(C, this._cmpMD, C.gi) : this._cmpSamp(C, this._cmpMD, C.gi), bq = [0, 1, 2].map(t => Math.round(b.sc.sums[t] / TAU[t])), bp = b.sc.sums.map(Math.exp), ei = [0, 0, 0, 0], comp = [0, 0, 0, 0]; let n = 0;
    const add = x => { const w = x.w == null ? 1 : x.w; n += w; if (!x.adm) return; for (let t = 0; t < 4; t++) { comp[t] += w; const g = Math.exp(x.s[t]) - bp[t]; if (g > 0) ei[t] += w * g; if (t < 3 && Math.round(x.s[t] / TAU[t]) < bq[t]) break; } };""")
rep("""      const t = c.tier, st = C.st[i], R = c.restAfter[gi], base = b.sc.ph[i]; let oth = 1; for (let j = 0; j < CC.length; j++) if (j !== i && CC[j].tier === t) oth *= b.sc.ph[j];
      let e = 0; for (let v = 0; v < m.p1.length; v++) { const pv = m.p1[v];""",
    """      const t = c.tier, st = C.st[i], R = c.restAfter[gi], base = b.sc.ph[i]; let oth = 1; for (let j = 0; j < CC.length; j++) if (j !== i && CC[j].tier === t) oth *= b.sc.ph[j];
      let p1 = m.p1; if (OPT(C, 'sample')) { /* 版 3：いまの試合の値（その選手が出た試行）を、過去の分布（重さ κ）とまぜる */ const vs = []; for (const r of C.pool) { if (r.g !== gi || r.f[i] == null) continue; if (m.pg != null && !(r.pt && r.pt[i] === 1)) continue; vs.push(Math.max(0, Math.round(num(r.f[i])))); }
        if (vs.length) { const kap = kapOf(m.rho || 0, m.wsum || 0); let L = p1.length; for (const v of vs) if (v + 1 > L) L = v + 1; const q = new Float64Array(L); for (let v = 0; v < p1.length; v++) q[v] = kap * p1[v]; for (const v of vs) q[v] += 1; const tq = kap + vs.length; for (let v = 0; v < L; v++) q[v] /= tq; p1 = q; } }
      let e = 0; for (let v = 0; v < p1.length; v++) { const pv = p1[v];""")

# 9. 予算：先に残す価値（版 3 budget）
rep("""  P._cmpBuildModel = function (C, gi, recs) {""", """  /* 版 3（budget）：先の試合の 1 試合あたりの試行を 1/(残り試合−1) 増やしたモデル（いまの試合の 1 回を先に回したとき） */
  P._cmpBuildModelV = function (C, gi, recs) { const Grem = C.G - gi; if (Grem < 2) return null; const t0 = process.hrtime.bigint(), save = C.pool; C.pool = recs; try { const Brem = C.cur.mBrem; return this._cmpModel(C, gi, Brem, kfutOf(C, Brem, Grem) + 1 / (Grem - 1)); } finally { C.pool = save; C.used.planMs = (C.used.planMs || 0) + Number(process.hrtime.bigint() - t0) / 1e6; } };
  /* 版 3（budget）：一番よい候補で決めたとして、1 回を先に回したときの段ごとの見こみの上がり方 */
  P._cmpVfut = function (C, b) { const MDv = this._cmpMDv; if (!MDv || !b || !b.sc) return [0, 0, 0, 0]; const scv = this._cmpScore(C, MDv, C.gi, b.f, b.GR); return scv.sums.map((v, t) => Math.max(0, Math.exp(v) - Math.exp(b.sc.sums[t]))); };
  P._cmpBuildModel = function (C, gi, recs) {""")
rep("""if (C.cur.mseq == null) C.cur.mseq = recs.length ? recs[recs.length - 1].s : 0; this._cmpMD = this._cmpBuildModel(C, gi, recs); } }""",
    """if (C.cur.mseq == null) C.cur.mseq = recs.length ? recs[recs.length - 1].s : 0; this._cmpMD = this._cmpBuildModel(C, gi, recs); if (OPT(C, 'budget')) this._cmpMDv = this._cmpBuildModelV(C, gi, recs); } }""")
rep("""    this._cmpMD = null; if (C.spec.strategy !== 'naive') {""", """    this._cmpMD = null; this._cmpMDv = null; if (C.spec.strategy !== 'naive') {""")
rep("""const gi = C.gi; C.cur.mseq = C.poolSeq; C.cur.mBrem = C.spec.maxTries - C.used.tries; this._cmpMD = this._cmpBuildModel(C, gi, C.pool);""",
    """const gi = C.gi; C.cur.mseq = C.poolSeq; C.cur.mBrem = C.spec.maxTries - C.used.tries; this._cmpMD = this._cmpBuildModel(C, gi, C.pool); if (OPT(C, 'budget')) this._cmpMDv = this._cmpBuildModelV(C, gi, C.pool);""")
rep("""if (betterV(C)(c2.sc, cur.best && cur.best.sc)) cur.best = c2; } for (const c2 of cur.cands) if (c2 !== cur.best) c2.GR = null; cur.cands = [];""",
    """if (betterV(C)(c2.sc, cur.best && cur.best.sc)) cur.best = c2; } if (SV(C) >= 3) { cur.top = []; for (const c2 of cur.cands) this._cmpTop(C, c2); } for (const c2 of cur.cands) if (c2 !== cur.best) c2.GR = null; cur.cands = [];""")
rep("""      const ei = this._cmpEI(C, b); cur.ei = ei.map(v => +v.toPrecision(4));""",
    """      const ei = this._cmpEI(C, b); cur.ei = ei.map(v => +v.toPrecision(4));
      if (OPT(C, 'budget')) { /* 版 3：上の段から、EI が「1 回を先に回す価値」と λ（いまの段の見こみに比べた割合）の両方より大きい段があるあいだだけ探す。割り当てをこえて探すのは HARD・HIGH のときだけ */
        const V = this._cmpVfut(C, b); cur.vf = V.map(v => +v.toPrecision(4)); let go = false; for (let t = 0; t < 4; t++) { const Pt = Math.exp(b.sc.sums[t]); if (ei[t] > LAM[t] * Math.max(0.05, Pt) && ei[t] > V[t] && (cur.t < cur.kBase || t <= 1)) { go = true; break; } }
        if (!go) return 'enough'; if (cur.t >= cur.cap || Brem <= 0) return 'cap'; return null; }""")

# 10. 候補：版 3 の上位の候補（先読みに使う）
rep("""    else if (!this._cmpMD) { cand.w = SV(C) >= 2 ? this._cmpWanted2(C, C.gi, x.f, x.GR, x.pt) : this._cmpWanted(C, C.gi, x.f, x.GR); cur.cands.push(cand); if (betterV(C)(sc, cur.best && cur.best.sc)) cur.best = cand; return; }
    else { cand.w = SV(C) >= 2 ? this._cmpWanted2(C, C.gi, x.f, x.GR, x.pt) : this._cmpWanted(C, C.gi, x.f, x.GR); if (cand.sc.adm && cand.w.have === cand.w.want) { cur.best = cand; cur.allWants = true; } else if (betterV(C)(sc, cur.best && cur.best.sc) && !cur.allWants) cur.best = cand; }""",
    """    else if (!this._cmpMD) { if (SV(C) >= 3) cand.pt = x.pt || null; cand.w = SV(C) >= 2 ? this._cmpWanted2(C, C.gi, x.f, x.GR, x.pt) : this._cmpWanted(C, C.gi, x.f, x.GR); cur.cands.push(cand); if (betterV(C)(sc, cur.best && cur.best.sc)) cur.best = cand; return; }
    else { if (SV(C) >= 3) cand.pt = x.pt || null; cand.w = SV(C) >= 2 ? this._cmpWanted2(C, C.gi, x.f, x.GR, x.pt) : this._cmpWanted(C, C.gi, x.f, x.GR); if (cand.sc.adm && cand.w.have === cand.w.want) { cur.best = cand; cur.allWants = true; } else if (betterV(C)(sc, cur.best && cur.best.sc) && !cur.allWants) cur.best = cand; if (SV(C) >= 3) this._cmpTop(C, cand); }""")
rep("""  P._cmpBetterNaive = (a, b) =>""", """  /* 版 3：記録の違う上位の候補を laK 個まで（HARD を守れるものだけ。試合の記録は小さい形だけ残す） */
  P._cmpTop = function (C, cand) { const cur = C.cur, K = (C.spec.searchOptions && C.spec.searchOptions.laK) || 3; if (!cand || !cand.sc || !cand.sc.adm) return; const top = cur.top || (cur.top = []); if (top.some(x => x.sig === cand.sig)) return;
    const e = { t: cand.t, seed: cand.seed, f: cand.f, pt: cand.pt || null, sig: cand.sig, sc: cand.sc, GR: liteGR(cand.GR) }; let k = top.length; while (k > 0 && betterV(C)(e.sc, top[k - 1].sc)) k--; if (k >= K) return; top.splice(k, 0, e); if (top.length > K) top.length = K; };
  /* 版 3（lookahead）：先読みをするか。一番よい候補と、HARD・HIGH の見こみがその半分以上の別の候補があり、次のどれかのとき：
     HARD・HIGH の連続記録が途中で候補の長さが違う・条件の選手がけが・残り 3 試合以内で HARD・HIGH が途中・HARD の見こみ＜0.5・この試合の試行が割り当ての 3 倍以上・残りの予算が 1 試合 3 回より少ない・
     HARD と HIGH の見こみが候補で逆になる */
  P._cmpLaNeed = function (C) {
    const cur = C.cur, gi = C.gi, CC = this._cmpCC, O = C.spec.searchOptions, b = cur.best; if (!this._cmpMD || !b || !b.sc || !b.sc.adm) return null;
    const Grem = C.G - gi; if (Grem < 2) return null;
    const P01 = sc => sc.sums[0] + sc.sums[1], near = (cur.top || []).filter(x => x.sig !== b.sig && x.sc.adm && P01(x.sc) >= P01(b.sc) + Math.log(0.5)); if (!near.length) return null;
    const cands = [{ t: b.t, seed: b.seed, f: b.f, pt: b.pt || null, sig: b.sig, sc: b.sc, GR: liteGR(b.GR) }, ...near].slice(0, O.laK), why = [];
    const pend = i => this._cmpCheck(CC[i], C.st[i], CC[i].restFrom[gi]) === 'pending';
    for (let i = 0; i < CC.length; i++) { const c = CC[i]; if (c.tier > 1 || c.kind !== 'streak' || !c.inW[gi] || !pend(i)) continue; const ss = new Set(cands.map(x => this._cmpStep(c, C.st[i], x.f[i], x.GR).s)); if (ss.size > 1) { why.push('streak'); break; } }
    if (cands.some(x => x.GR && (x.GR.injG || x.GR.injR))) why.push('injury');
    if (Grem <= 3 && CC.some((c, i) => c.tier <= 1 && pend(i))) why.push('endgame');
    if (b.sc.sums[0] < Math.log(0.5)) why.push('hardLow');
    if (cur.t >= 3 * cur.kBase) why.push('massTry');
    const Brem = C.spec.maxTries - C.used.tries; if (Brem / Grem < 3) why.push('budgetShort');
    if (cands.some(x => x.sc.sums[1] > b.sc.sums[1] + 1e-9 && x.sc.sums[0] < b.sc.sums[0] - 1e-9)) why.push('conflict');
    if (!why.length) return null;
    /* 予算：先読み（候補の作りなおし＋次の試合 M 回〔深さ 2 以上は、その先も〕）を使っても、先の試合に 1 回ずつ残る */
    const per = M => 1 + M * (1 + (O.laDepth >= 2 ? O.laM2 * (1 + (O.laDepth >= 3 ? O.laM2 : 0)) : 0)), avail = Brem - (Grem - 1); let M = Math.min(O.laM, Math.max(2, cur.kBase)); while (M >= 2 && per(M) * cands.length > avail) M--; if (M < 2) return null;
    const mu = process.memoryUsage(); if (C.spec.rssLimitMB && mu.rss > 0.8 * C.spec.rssLimitMB * 1048576) return null; try { const hs = require('v8').getHeapStatistics(); if (mu.heapUsed > 0.7 * hs.heap_size_limit) return null; } catch (e) { }
    return { cands, M, why };
  };
  /* 版 3（lookahead）：先読みの 1 段。いまの状態（snap）から試合 g を M 回、本物のエンジンで作る（次の試合の本当の試行と同じ種）。深さが残れば、それぞれの結果からさらに先の試合を laM2 回。
     値は一番よい結果の段ごとの見こみ。作った試合はすべて予算（used.tries）と先読みの数（used.la）に入れる。確定した状態・セーブ・乱数には、試行の写しの外ではさわらない */
  P._cmpLaLevel = async function (C, g, st, snap, depth, M, keep) {
    const Tr = this._trial, CC = this._cmpCC, O = C.spec.searchOptions, outer = Tr.undo; Tr.undo = new Map(); const hold = C.st; let val = null; const samples = [];
    try { const base = this._cmpBase(C); C.st = st; const MDg = this._cmpModel(C, g, Math.max(1, C.spec.maxTries - C.used.tries)); const Zg = Object.assign({}, C, { gi: g });
      for (let m = 1; m <= M; m++) {
        this._restoreAll(snap); this._trialLogUndo(); this._cmpLoadLike();
        const sd = this._cmpSeed(C, g, m); this._cmpBufNew(C.my); this._trialApplySeed(sd); let GR = null;
        try { await this._trialExec([{ command: 'advanceExactGames', args: { n: 1 } }]); GR = this._cmpGR(Zg, base); } catch (e) { }
        this._cmpBuf = null; C.used.tries++; C.used.la = (C.used.la || 0) + 1; if (!GR) continue;
        const f = this._cmpFeats(GR), pt = this._cmpPart(GR); let v = null;
        if (depth > 1 && g + 1 < C.G) { const st2 = CC.map((c, i) => (c.inW[g] ? this._cmpStep(c, st[i], f[i], GR) : st[i])); const snap2 = this._snapAll({ compact: 'ext' }); const r2 = await this._cmpLaLevel(C, g + 1, st2, snap2, depth - 1, O.laM2, false); v = r2.val; C.st = st; }
        else { const sc = this._cmpScore(C, MDg, g, f, GR); v = { adm: sc.adm, vH: sc.vH, sums: sc.sums.slice() }; }
        if (keep) samples.push({ t: m, seed: sd, f, pt, sig: GR.sig, GR: liteGR(GR) });
        if (v && (!val || betterV(C)(v, val))) val = v;
      }
    } finally { C.st = hold; for (const [k, x] of Tr.undo) if (!outer.has(k)) outer.set(k, x); Tr.undo = outer; Tr.dirty = true; }
    return { val, samples };
  };
  /* 版 3（lookahead）：候補 1 つ。写しから同じ種で作りなおし（記録が同じかを確かめる）、そのあとの状態から次の試合を見る */
  P._cmpLaCand = async function (C, cand, M) {
    const Tr = this._trial, gi = C.gi, CC = this._cmpCC, O = C.spec.searchOptions, out = { ok: false, val: null, samples: [] };
    this._cmpFresh(C); this._cmpBufNew(C.my); Tr.dirty = true; this._trialApplySeed(cand.seed); let GRc = null;
    try { await this._trialExec([{ command: 'advanceExactGames', args: { n: 1 } }]); GRc = this._cmpGR(C, this._cmpBase0); } catch (e) { }
    this._cmpBuf = null; C.used.tries++; C.used.la = (C.used.la || 0) + 1;
    if (!GRc || GRc.sig !== cand.sig) { C.used.laMismatch = (C.used.laMismatch || 0) + 1; return out; }
    const st1 = CC.map((c, i) => { if (!c.inW[gi]) return C.st[i]; let s1 = this._cmpStep(c, C.st[i], cand.f[i], GRc); if (dMiss(c, gi, GRc)) s1 = Object.assign({}, s1, { dmiss: (s1.dmiss || []).concat([gi + 1]) }); return s1; });
    const snap1 = this._snapAll({ compact: 'ext' }); const r = await this._cmpLaLevel(C, gi + 1, st1, snap1, O.laDepth, M, true);
    out.val = r.val; out.samples = r.samples; out.ok = r.samples.length === M; return out;
  };
  /* 版 3（lookahead）：この試合を決める前の先読み。候補ごとに次の試合を見て、上の段から比べて一番よい候補で決める（差が TAU の幅の中なら、もとの一番よい候補）。
     止める頼みが来たら、その試合の先読みを捨てて止める（数えた試行も戻す。再開すると同じ先読みをやり直すので、止めずに流したときと同じになる） */
  P._cmpLookahead = async function (C) {
    const need = this._cmpLaNeed(C); if (!need) return null;
    const cur = C.cur, gi = C.gi, Tr = this._trial, t0 = nowMs(), save = { tries: C.used.tries, la: C.used.la || 0 }, res = []; let aborted = false;
    for (let j = 0; j < need.cands.length; j++) { if (this._cmpPauseReq || (C.dir && fs.existsSync(path.join(C.dir, 'PAUSE')))) { aborted = true; break; } res.push(await this._cmpLaCand(C, need.cands[j], need.M)); }
    this._cmpLastSeed = null; if (Tr) Tr.dirty = true;
    if (aborted) { C.used.tries = save.tries; C.used.la = save.la; cur.laPending = true; return { abort: true }; }
    cur.laPending = false;
    let bi = 0; for (let j = 1; j < res.length; j++) if (res[j].val && (!res[bi].val || betterV(C)(res[j].val, res[bi].val))) bi = j;
    const ch = need.cands[bi], changed = bi !== 0;
    if (changed) cur.best = { t: ch.t, seed: ch.seed, f: ch.f, pt: ch.pt, GR: ch.GR, sig: ch.sig, sc: ch.sc, w: null };
    C.laNext = res[bi].ok ? { gi: gi + 1, from: ch.seed, samples: res[bi].samples } : null;
    C.used.laRuns = (C.used.laRuns || 0) + 1; if (changed) C.used.laChanged = (C.used.laChanged || 0) + 1; C.used.laMs = (C.used.laMs || 0) + (nowMs() - t0);
    cur.la = { why: need.why, k: need.cands.length, m: need.M, games: C.used.la - save.la, chosen: ch.t, changed, vals: res.map(r => (r.val ? r.val.sums.map(r4) : null)) };
    return cur.la;
  };
  P._cmpBetterNaive = (a, b) =>""")

# 11. 試行：先読みの見本を使う（版 3）
rep("""  P._cmpTry = async function (C) {
    const gi = C.gi, cur = C.cur, t = cur.t + 1, seed = this._cmpSeed(C, gi, t), t0 = process.hrtime.bigint();""",
    """  P._cmpTry = async function (C) {
    const gi = C.gi, cur = C.cur, t = cur.t + 1, seed = this._cmpSeed(C, gi, t), t0 = process.hrtime.bigint();
    /* 版 3：前の試合の先読みで、確定した候補のあとに同じ種で作った試合は、そのまま試行として使う（同じ状態・同じ種なので同じ試合。もう予算に数えてある） */
    if (SV(C) >= 3 && C.laNext && C.laNext.gi === gi) { const L = C.laNext, last = C.ledger[C.ledger.length - 1], smp = last && last.seed === L.from ? L.samples.find(x => x.t === t) : null;
      if (smp && smp.seed === seed) {
        if (C.spec.searchOptions.laVerify) { /* 試験のため：本当に作って比べる（予算・エンジンの試合の数には入れない。laVerify に数える） */ const tv = nowMs(); if (C.fresh >= 1) this._cmpFresh(C); this._cmpBufNew(C.my); const r = await this.trialRun({ games: 1, seed }); const GRr = r.ok ? this._cmpGR(C, this._cmpBase0) : null; this._cmpBuf = null; C.used.laVerify = (C.used.laVerify || 0) + 1; C.used.laVerifyMs = (C.used.laVerifyMs || 0) + (nowMs() - tv); if (!GRr || GRr.sig !== smp.sig) { C.used.laVerifyBad = (C.used.laVerifyBad || 0) + 1; (C.laVerifyBadList || (C.laVerifyBadList = [])).push({ game: gi + 1, try: t }); } }
        cur.t = t; C.used.laReused = (C.used.laReused || 0) + 1; this._cmpLastSeed = null; const pt = smp.pt;
        if (pt) { const pn = cur.pn || (cur.pn = pt.map(() => [0, 0])); pt.forEach((v, i) => { if (v === 1) pn[i][0]++; else if (v === 0) pn[i][1]++; }); }
        C.poolSeq++; C.pool.push(pt ? { s: C.poolSeq, g: gi, f: smp.f, pt } : { s: C.poolSeq, g: gi, f: smp.f }); return { t, seed, f: smp.f, GR: smp.GR, pt, cached: true }; } }""")

# 12. 確定：先読みの印・古い先読みを捨てる
rep("""phi: best.sc ? best.sc.ph.map(r4) : null, ...(SV(C) >= 2 && C.cur && C.cur.ei ? { ei: C.cur.ei } : {}) });""",
    """phi: best.sc ? best.sc.ph.map(r4) : null, ...(SV(C) >= 2 && C.cur && C.cur.ei ? { ei: C.cur.ei } : {}), ...(SV(C) >= 3 && C.cur && C.cur.vf ? { vf: C.cur.vf } : {}), ...(SV(C) >= 3 && C.cur && C.cur.la ? { la: C.cur.la } : {}) });
    if (SV(C) >= 3 && C.laNext && C.laNext.gi <= gi) C.laNext = null;""")

# 13. ループ：先読み
rep("""        if (d) { await this._cmpCommit(C, cur.best, d); this._cmpMem(C);""",
    """        if (SV(C) >= 3 && cur.laPending && !d) cur.laPending = false;
        if (d && OPT(C, 'lookahead') && this._cmpMD) { const la = await this._cmpLookahead(C); if (la && la.abort) { stop = 'pauseRequest'; break; } }
        if (d) { await this._cmpCommit(C, cur.best, d); this._cmpMem(C);""")
rep("""        let x = null; if (Brem > 0) { x = await this._cmpTry(C); await new Promise(r => setImmediate(r)); }""",
    """        let x = null; if (Brem > 0 && !(SV(C) >= 3 && cur.laPending)) { x = await this._cmpTry(C); await new Promise(r => setImmediate(r)); } /* 版 3：先読みの途中で止めた試合は、試行を足さずに同じ判断からやり直す */""")

# 14. 保存：版 3 の候補（小さい形）
rep("""  P._cmpJson = function (C) { const { dir, ...rest } = C; if (rest.cur) { const strip = c => (c ? { ...c, GR: c.GR ? { rank: c.GR.rank, std: c.GR.std, ...(c.GR.injG ? { injG: c.GR.injG } : {}) } : null } : c); rest.cur = { ...rest.cur, best: strip(rest.cur.best), cands: (rest.cur.cands || []).map(strip) }; } return JSON.stringify(rest); };""",
    """  P._cmpJson = function (C) { const { dir, ...rest } = C; if (rest.cur) { const strip = SV(C) >= 3 ? (c => (c ? { ...c, GR: liteGR(c.GR) } : c)) : (c => (c ? { ...c, GR: c.GR ? { rank: c.GR.rank, std: c.GR.std, ...(c.GR.injG ? { injG: c.GR.injG } : {}) } : null } : c)); rest.cur = { ...rest.cur, best: strip(rest.cur.best), cands: (rest.cur.cands || []).map(strip), ...(rest.cur.top ? { top: rest.cur.top.map(strip) } : {}) }; } return JSON.stringify(rest); };""")

# 15. 進み具合：版 3 のエンジンの試合の数・先読み・目安
rep("""      tries: C.used.tries, accepted: C.gi, rejected: Math.max(0, C.used.tries - C.gi), rebuilds: C.used.rebuilds, errors: C.used.errors, budget: { maxTries: C.spec.maxTries, left: Math.max(0, C.spec.maxTries - C.used.tries) },""",
    """      tries: C.used.tries, accepted: C.gi, rejected: Math.max(0, C.used.tries - C.gi), rebuilds: C.used.rebuilds, errors: C.used.errors, budget: { maxTries: C.spec.maxTries, left: Math.max(0, C.spec.maxTries - C.used.tries) },
      ...(SV(C) >= 3 ? { searchOptions: C.spec.searchOptions, engineGames: C.used.tries + C.used.rebuilds, lookahead: { games: C.used.la || 0, runs: C.used.laRuns || 0, changed: C.used.laChanged || 0, reused: C.used.laReused || 0, mismatch: C.used.laMismatch || 0, ms: Math.round(C.used.laMs || 0), ...(C.used.laVerify ? { verified: C.used.laVerify, verifyBad: C.used.laVerifyBad || 0 } : {}) } } : {}),""")
rep("""    if (extra && extra.phi != null) o.estimate = r4(extra.phi);
    return o;""", """    if (extra && extra.phi != null) o.estimate = r4(extra.phi);
    if (SV(C) >= 3 && c.kind === 'count' && c.lo !== -INF && c.nW > 0) o.pace = { played: c.nW - R, of: c.nW, expectedNow: r4(c.lo * (c.nW - R) / c.nW) }; /* 版 3：この時点の目安（目標 × 消化した割合。表示だけ） */
    return o;""")

open(p, 'w', encoding='utf-8').write(s)
print('ok', len(s))
