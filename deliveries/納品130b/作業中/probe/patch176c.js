// 納品130b 3 回目：選手の数の条件に、今季の成績（出た試合あたり）を事前の見込みとして混ぜる（版 2 だけ）。argv[2]=headless-campaign.js、argv[3]=LAM の倍率（176d 用、省略で 1）
const fs = require('fs'); const f = process.argv[2]; let s = fs.readFileSync(f, 'utf8'); const lm = process.argv[3] ? Number(process.argv[3]) : 1;
const rep = (a, b) => { const n = s.split(a).length - 1; if (n !== 1) { process.stdout.write('NOMATCH ' + n + ' ' + a.slice(0, 80) + '\n'); process.exit(1); } s = s.replace(a, () => b); };
// 1) pmfOf2 に事前の平均（mu0）を足す
rep(`const pmfOf2 = (vals, cmax) => {
    const n = vals.length; let mu = 0; for (const v of vals) mu += v; mu = n ? mu / n : 0;`,
`const A0 = 8; /* 版 2：今季の成績の重み（試合の数に換算） */
  const pmfOf2 = (vals, cmax, mu0) => {
    const n = vals.length; let mu = 0; for (const v of vals) mu += v; const sum = mu; mu = n ? mu / n : 0; const pri = mu0 != null && isFinite(mu0) && mu0 >= 0;`);
rep(`if (cmax === 1) { let k = 0; for (const v of vals) if (v >= 1) k++; const p1 = (k + 0.5) / (n + 1); return new Float64Array([1 - p1, p1]); }`,
`if (cmax === 1) { let k = 0; for (const v of vals) if (v >= 1) k++; const p1 = pri ? (k + A0 * Math.min(0.95, mu0)) / (n + A0) : (k + 0.5) / (n + 1); return new Float64Array([1 - p1, p1]); }`);
rep(`const q = new Float64Array(L + 1), m2 = Math.max(mu, 0.05);`, `const q = new Float64Array(L + 1), m2 = Math.max(pri ? (sum + A0 * mu0) / (n + A0) : mu, 0.05);`);
rep(`let tq = 0; for (let k = 0; k <= L; k++) tq += q[k]; const a = 2, p = new Float64Array(L + 1);`, `let tq = 0; for (let k = 0; k <= L; k++) tq += q[k]; const a = pri ? A0 : 2, p = new Float64Array(L + 1);`);
// pri のときは裾の長さも事前の平均で広げる
rep(`const sd = Math.sqrt(Math.max(va, mu, 0.25)); const L = Math.max(1, Math.min(200, cmax || 200, Math.max(Math.round(mx) + 2, Math.ceil(mu + 6 * sd + 2))));`,
`const mE = pri ? Math.max(mu, mu0) : mu, sd = Math.sqrt(Math.max(va, mE, 0.25)); const L = Math.max(1, Math.min(200, cmax || 200, Math.max(Math.round(mx) + 2, Math.ceil(mE + 6 * sd + 2))));`);
// 2) 数の条件で mu0 を渡す
rep(`const p = SV(C) >= 2 ? pmfOf2(part ? P1 : recs.map(num), c.max) : pmfOf(part ? P1 : recs.map(num));`,
`const p = SV(C) >= 2 ? pmfOf2(part ? P1 : recs.map(num), c.max, C.cur && C.cur.mu0 ? C.cur.mu0[i] : null) : pmfOf(part ? P1 : recs.map(num));`);
// 3) 試合の始めに mu0 を出す
rep(`if (SV(C) >= 2) C.cur.pg = this._cmpCC.map((c, i) => this._cmpPg(C, i)); }`,
`if (SV(C) >= 2) { C.cur.pg = this._cmpCC.map((c, i) => this._cmpPg(C, i)); C.cur.mu0 = this._cmpCC.map((c, i) => this._cmpMu0(C, i)); } }`);
// 4) _cmpMu0：選手の今季の「出た試合あたり」の値（打者・投手の数の条件だけ。今季 5 試合未満・派生の数・チームは null）
rep(`  P._cmpPg = function (C, i) {`,
`  P._cmpMu0 = function (C, i) { const c = this._cmpCC[i]; if (c.kind !== 'count' || !c.player || c.type === 'usage') return null; try { const S = this._N().S, B = this._cmpB || (this._cmpB = this.ev('B')), Pp = this._cmpPp || (this._cmpPp = this.ev('Pp'));
    if (c.type === 'batter') { const e = BAT[c.stat]; if (!e) return null; const r = S.bs[c.player] || [], g = num(r[B.G]), k = B[e[0]]; if (!(g >= 5) || k == null) return null; return num(r[k]) / g; }
    if (c.type === 'pitcher') { const e = PIT[c.stat]; if (!e) return null; const r = S.ps[c.player] || [], g = num(r[Pp.G]), k = Pp[e[0]]; if (!(g >= 3) || k == null) return null; return num(r[k]) / g; } return null; } catch (e) { return null; } };
  P._cmpPg = function (C, i) {`);
if (lm !== 1) rep(`const TAU = [1e-4, 1e-3, 1e-2], LAM = [5e-4, 2e-3, 5e-3, 1e-2];`, `const TAU = [1e-4, 1e-3, 1e-2], LAM = [5e-4, 2e-3 * ${lm}, 5e-3 * ${lm}, 1e-2 * ${lm}];`);
fs.writeFileSync(f, s); process.stdout.write('OK ' + s.length + '\n'); process.exit(0);
