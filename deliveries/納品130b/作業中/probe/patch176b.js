// 納品130b 開発 2 回目：版 2 の 1 試合の分布に裾を足し（負の二項・ポアソン・0/1 は (k+0.5)/(n+1)）、数の条件は期待される改善量をモデルの分布からも計算する
const fs = require('fs'); const F = process.argv[2]; let s = fs.readFileSync(F, 'utf8'); const orig = s;
const rep = (a, b, n = 1) => { const k = s.split(a).length - 1; if (k !== n) { process.stdout.write(`NG count=${k} for: ${a.slice(0, 120)}\n`); process.exit(1); } s = s.split(a).join(b); };
if (/\blgam\b|pmfOf2/.test(s)) { process.stdout.write('NG already patched / name clash\n'); process.exit(1); }

rep(`  const selPmf = (p, k, dir) => {`,
  `  /* 版 2（納品130b）：1 試合の値の分布。見た値（経験分布）に、平均・分散を合わせた負の二項（分散が平均以下ならポアソン）を、試行 2 回ぶんの重みでまぜる。
     見たことのない大きい値（12 奪三振など）や、まだ出ていない出来事にも小さい確率を残す。1 試合に 1 回までの数（勝ち・完封勝ちなど）は、出た割合を (k+0.5)/(n+1) にする */
  const lgam = x => { const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgam(1 - x); x -= 1; let a = c[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i); return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a); };
  const pmfOf2 = (vals, cmax) => {
    const n = vals.length; let mu = 0; for (const v of vals) mu += v; mu = n ? mu / n : 0; let va = 0; for (const v of vals) va += (v - mu) * (v - mu); va = n > 1 ? va / (n - 1) : mu;
    if (cmax === 1) { let k = 0; for (const v of vals) if (v >= 1) k++; const p1 = (k + 0.5) / (n + 1); return new Float64Array([1 - p1, p1]); }
    let mx = 0; for (const v of vals) if (v > mx) mx = v; const sd = Math.sqrt(Math.max(va, mu, 0.25)); const L = Math.max(1, Math.min(200, cmax || 200, Math.max(Math.round(mx) + 2, Math.ceil(mu + 6 * sd + 2))));
    const q = new Float64Array(L + 1), m2 = Math.max(mu, 0.05);
    if (va > m2 * 1.05) { const r = m2 * m2 / (va - m2), pp = r / (r + m2); for (let k = 0; k <= L; k++) q[k] = Math.exp(lgam(k + r) - lgam(r) - lgam(k + 1) + r * Math.log(pp) + k * Math.log(1 - pp)); }
    else { for (let k = 0; k <= L; k++) q[k] = Math.exp(-m2 + k * Math.log(m2) - lgam(k + 1)); }
    let tq = 0; for (let k = 0; k <= L; k++) tq += q[k]; const a = 2, p = new Float64Array(L + 1); for (const v of vals) p[Math.max(0, Math.min(L, Math.round(v)))] += 1; for (let k = 0; k <= L; k++) p[k] = (p[k] + a * q[k] / tq) / (n + a); return p; };
  const selPmf = (p, k, dir) => {`);

rep(`        const p = pmfOf(part ? P1 : recs.map(num)); let [mu] = meanVar(p);`,
  `        const p = SV(C) >= 2 ? pmfOf2(part ? P1 : recs.map(num), c.max) : pmfOf(part ? P1 : recs.map(num)); if (SV(C) >= 2) m.p1 = p; let [mu] = meanVar(p);`);

rep(`  P._cmpEI = function (C, b) {
    const S0 = this._cmpSamp(C, this._cmpMD, C.gi), bq = [0, 1, 2].map(t => Math.round(b.sc.sums[t] / TAU[t])), bp = b.sc.sums.map(Math.exp), ei = [0, 0, 0, 0]; let n = 0;
    const add = x => { n++; if (!x.adm) return; for (let t = 0; t < 4; t++) { const g = Math.exp(x.s[t]) - bp[t]; if (g > 0) ei[t] += g; if (t < 3 && Math.round(x.s[t] / TAU[t]) < bq[t]) break; } };
    for (const x of S0.list) add(x); for (const x of S0.cur.values()) add(x);
    return n ? ei.map(v => v / n) : ei;
  };`,
  `  P._cmpEI = function (C, b) {
    const S0 = this._cmpSamp(C, this._cmpMD, C.gi), bq = [0, 1, 2].map(t => Math.round(b.sc.sums[t] / TAU[t])), bp = b.sc.sums.map(Math.exp), ei = [0, 0, 0, 0], comp = [0, 0, 0, 0]; let n = 0;
    const add = x => { n++; if (!x.adm) return; for (let t = 0; t < 4; t++) { comp[t]++; const g = Math.exp(x.s[t]) - bp[t]; if (g > 0) ei[t] += g; if (t < 3 && Math.round(x.s[t] / TAU[t]) < bq[t]) break; } };
    for (const x of S0.list) add(x); for (const x of S0.cur.values()) add(x);
    const eiS = n ? ei.map(v => v / n) : ei;
    /* 数の条件は、モデルの 1 試合の分布（裾をふくむ）からも計算する：その条件だけがよくなったときの段の見こみの上がり方の期待値 × 上の段をこわさない試行の割合。
       見本にまだ出ていない出来事（完封勝ちなど）も数えるため。見本からの値と大きいほうを使う */
    const MD = this._cmpMD, CC = this._cmpCC, gi = C.gi, pn = C.cur.pn || [], eiA = [0, 0, 0, 0];
    for (let i = 0; i < CC.length; i++) { const c = CC[i], m = MD && MD.M[i]; if (c.kind !== 'count' || !c.inW[gi] || !m || !m.p1) continue;
      if (m.pg != null && pn[i] && !(pn[i][0] > 0 && pn[i][0] >= pn[i][1])) continue; /* その選手がこの試合に出ていない：この試合では選べない */
      const t = c.tier, st = C.st[i], R = c.restAfter[gi], base = b.sc.ph[i]; let oth = 1; for (let j = 0; j < CC.length; j++) if (j !== i && CC[j].tier === t) oth *= b.sc.ph[j];
      let e = 0; for (let v = 0; v < m.p1.length; v++) { const pv = m.p1[v]; if (pv < 1e-12) continue; const st1 = this._cmpStep(c, st, v, null), s2 = this._cmpCheck(c, st1, R); const ph = s2 === 'violated' ? 0 : s2 === 'met' ? 1 : this._cmpPhi(c, m, st1, i); if (ph > base) e += pv * (ph - base); }
      eiA[t] += e * oth; }
    return eiS.map((v, t) => Math.max(v, eiA[t] * (comp[t] + 0.5) / (n + 1)));
  };`);

fs.writeFileSync(F, s); process.stdout.write(`PATCHED ${orig.length} -> ${s.length}\n`); process.exit(0);
