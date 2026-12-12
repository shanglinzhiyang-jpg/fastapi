// 納品131 事前の調べ（開発用のデータだけ）：見本の重みのつけ方を、先の試合の本当の試行の分布にどれだけ当たるか（対数損失）で比べる。
// 使い方: node est.js <out.json> <データ...>   データ = nat.js の出力（.json）か、キャンペーンのフォルダ（campaign.json）
// 1) 先の試合：試合 g までの見本から、g+1 以降の試合の 1 試合の値の分布を見こむ。正解は先の試合ごとの試行の分布（試合ごとに同じ重み）。
// 2) いまの試合：過去の見本（重み κ0）と、いまの試合の最初の j 回から、いまの試合の残りの試行の分布を見こむ。
const fs = require('fs'), path = require('path');
const OUT = process.argv[2], SRC = process.argv.slice(3);
const BIN = new Set(['W', 'L', 'D', 'shutoutW', 'shutoutL', 'comebackW', 'comebackL', 'walkoffW', 'walkoffL', 'blowoutW', 'blowoutL', 'G', 'GS', 'SV', 'HLD', 'CG', 'SHO', 'QS', 'hitGame', 'multiHit', 'multiHR', 'games']);
const lgam = x => { const c = [0.99999999999980993, 676.5203681218851, -1259.1392167224028, 771.32342877765313, -176.61502916214059, 12.507343278686905, -0.13857109526572012, 9.9843695780195716e-6, 1.5056327351493116e-7]; if (x < 0.5) return Math.log(Math.PI / Math.abs(Math.sin(Math.PI * x))) - lgam(1 - x); x -= 1; let a = c[0]; const t = x + 7.5; for (let i = 1; i < 9; i++) a += c[i] / (x + i); return 0.5 * Math.log(2 * Math.PI) + (x + 0.5) * Math.log(t) - t + Math.log(a); };
/* 重みつきの pmfOf2（版 2 と同じ形。neff は見本の数として扱う重さ） */
const wpmf = (vals, ws, bin, neff, a = 2) => {
  let W = 0, mu = 0; for (let i = 0; i < vals.length; i++) { W += ws[i]; mu += ws[i] * vals[i]; } if (!(W > 0)) return bin ? [0.5, 0.5] : [0.5, 0.5]; mu /= W;
  if (bin) { let k = 0; for (let i = 0; i < vals.length; i++) if (vals[i] >= 1) k += ws[i]; const p1 = (k / W * neff + 0.5) / (neff + 1); return [1 - p1, p1]; }
  let va = 0; for (let i = 0; i < vals.length; i++) va += ws[i] * (vals[i] - mu) ** 2; va = neff > 1 ? va / W * neff / (neff - 1) : mu;
  let mx = 0; for (const v of vals) if (v > mx) mx = v; const sd = Math.sqrt(Math.max(va, mu, 0.25)); const L = Math.max(1, Math.min(200, Math.max(Math.round(mx) + 2, Math.ceil(mu + 6 * sd + 2))));
  const q = new Float64Array(L + 1), m2 = Math.max(mu, 0.05);
  if (va > m2 * 1.05) { const r = m2 * m2 / (va - m2), pp = r / (r + m2); for (let k = 0; k <= L; k++) q[k] = Math.exp(lgam(k + r) - lgam(r) - lgam(k + 1) + r * Math.log(pp) + k * Math.log(1 - pp)); }
  else for (let k = 0; k <= L; k++) q[k] = Math.exp(-m2 + k * Math.log(m2) - lgam(k + 1));
  let tq = 0; for (let k = 0; k <= L; k++) tq += q[k]; const p = new Float64Array(L + 1); for (let i = 0; i < vals.length; i++) p[Math.max(0, Math.min(L, Math.round(vals[i])))] += ws[i] / W; for (let k = 0; k <= L; k++) p[k] = (neff * p[k] + a * q[k] / tq) / (neff + a); return p; };
const pr = (p, v) => { const k = Math.round(v); return Math.max(1e-6, k < p.length ? p[k] : 0); };
const meanOf = p => { let m = 0; for (let k = 0; k < p.length; k++) m += k * p[k]; return m; };
/* データを読む：recs = [{ g, t, f:[...] }]、conds = [{ id, bin }]（数の条件だけ。連続記録は「その試合を全部続けたか」の 0/1） */
const load = src => {
  if (fs.statSync(src).isDirectory()) { const C = JSON.parse(fs.readFileSync(path.join(src, 'campaign.json'), 'utf8')); const cs = C.spec.conditions; const conds = [], idx = []; cs.forEach((c, i) => { const st = c.stat || c.usage; if (c.usage || ['slot', 'pos', 'start', 'appear', 'sub', 'ph', 'closer', 'rotation', 'firstTeam', 'farm'].includes(c.stat) || (c.op === 'every')) { conds.push({ id: c.id, bin: true, i, kind: 'u' }); return; }
      const f0 = C.pool.find(r => r.f[i] != null); if (!f0) return; const v = f0.f[i]; if (typeof v === 'number') conds.push({ id: c.id, bin: BIN.has(st), i, kind: 'c' }); else if (v && typeof v === 'object' && !Array.isArray(v) && 'r' in v) conds.push({ id: c.id, bin: true, i, kind: 's' }); });
    const per = {}; const recs = C.pool.map(r => { per[r.g] = (per[r.g] || 0) + 1; return { g: r.g, t: per[r.g] - 1, s: r.s, f: r.f }; }); return { name: path.basename(path.dirname(src)) + '/' + path.basename(src), conds, recs, G: C.gi };
  }
  const D = JSON.parse(fs.readFileSync(src, 'utf8')); const conds = D.condIds.map((id, i) => ({ id, i, bin: /W$|L$|SOL$|SOW$|G$|SV$/.test(id) && !/tH$/.test(id), kind: id === 'sHit' ? 's' : 'c' })); conds.forEach(c => { if (c.kind === 's') c.bin = true; });
  return { name: path.basename(src, '.json'), conds, recs: D.recs.map((r, k) => ({ g: r.g, t: r.t, s: k, f: r.f })), G: D.games };
};
const val = (c, f) => { const v = f[c.i]; if (v == null) return null; if (c.kind === 's') return v.n > 0 && v.r.length === 1 ? 1 : 0; if (typeof v === 'number') return v; return null; };
/* 見こみ方（過去の試合 g' < g の見本の重み） */
const EST = {
  v2_last600: (P, g) => { const L = P.length > 600 ? P.slice(P.length - 600) : P; return { w: P.map((r, k) => (k >= P.length - L.length ? 1 : 0)), neff: L.length }; },
  all: (P) => ({ w: P.map(() => 1), neff: P.length }),
  eqg_kish: (P, g, ng) => { const w = P.map(r => 1 / ng[r.g]); return { w, neff: kish(w) }; },
  eqg_games: (P, g, ng) => { const w = P.map(r => 1 / ng[r.g]); return { w, neff: Object.keys(ng).filter(x => +x < g).length }; },
  cap5: (P, g) => { const w = P.map(r => (r.t < 5 ? 1 : 0)); return { w, neff: w.reduce((a, b) => a + b, 0) }; },
  cap20: (P, g) => { const w = P.map(r => (r.t < 20 ? 1 : 0)); return { w, neff: w.reduce((a, b) => a + b, 0) }; },
  cap50: (P, g) => { const w = P.map(r => (r.t < 50 ? 1 : 0)); return { w, neff: w.reduce((a, b) => a + b, 0) }; },
  ema70: (P, g, ng) => ema(P, g, ng, 0.7), ema85: (P, g, ng) => ema(P, g, ng, 0.85), ema95: (P, g, ng) => ema(P, g, ng, 0.95),
  win5: (P, g, ng) => { const w = P.map(r => (r.g >= g - 5 ? 1 / ng[r.g] : 0)); return { w, neff: kish(w) }; },
  win10: (P, g, ng) => { const w = P.map(r => (r.g >= g - 10 ? 1 / ng[r.g] : 0)); return { w, neff: kish(w) }; },
  sqrtg: (P, g, ng) => { const w = P.map(r => 1 / Math.sqrt(ng[r.g])); return { w, neff: kish(w) }; },
  capw20: (P, g, ng) => { const w = P.map(r => Math.min(1, 20 / ng[r.g])); return { w, neff: w.reduce((a, b) => a + b, 0) }; },
  /* 試合ごとの差（級内相関 ρ）から重みを決める：1 試合の重さ n/(1+(n-1)ρ)。ρ=0 なら全部を同じ重み、ρ=1 なら試合ごとに同じ重み */
  icc: (P, g, ng, vals) => { const rho = iccOf(P, vals); const w = P.map(r => 1 / (1 + (ng[r.g] - 1) * rho)); return { w, neff: w.reduce((a, b) => a + b, 0), rho }; },
  icc_ema95: (P, g, ng, vals) => { const rho = iccOf(P, vals); const w = P.map(r => Math.pow(0.95, g - 1 - r.g) / (1 + (ng[r.g] - 1) * rho)); return { w, neff: w.reduce((a, b) => a + b, 0), rho }; },
};
/* 級内相関（一元配置の分散分析の推定）。試合ごとの見本の数が違ってもよい形。0〜1 に切る */
const iccOf = (P, vals) => { const by = new Map(); P.forEach((r, k) => { if (!by.has(r.g)) by.set(r.g, []); by.get(r.g).push(vals[k]); }); const gs = [...by.values()]; const N = vals.length, a = gs.length; if (a < 2 || N - a < 1) return 0.5;
  const gm = vals.reduce((x, y) => x + y, 0) / N; let ssb = 0, ssw = 0; for (const L of gs) { const m = L.reduce((x, y) => x + y, 0) / L.length; ssb += L.length * (m - gm) ** 2; for (const v of L) ssw += (v - m) ** 2; }
  const msb = ssb / (a - 1), msw = ssw / (N - a), n0 = (N - gs.reduce((x, L) => x + L.length * L.length, 0) / N) / (a - 1); const sb = Math.max(0, (msb - msw) / n0); const t = sb + msw; return t > 0 ? Math.min(1, Math.max(0, sb / t)) : 0; };
const kish = w => { let a = 0, b = 0; for (const x of w) { a += x; b += x * x; } return b > 0 ? a * a / b : 0; };
const ema = (P, g, ng, gm) => { const w = P.map(r => Math.pow(gm, g - 1 - r.g) / ng[r.g]); return { w, neff: kish(w) }; };
const res = { future: {}, future5: {}, current: {}, meanErr: {}, datasets: [] };
const addTo = (o, k, v) => { (o[k] || (o[k] = [])).push(v); };
for (const src of SRC) {
  const D = load(src); const byG = new Map(); for (const r of D.recs) { if (!byG.has(r.g)) byG.set(r.g, []); byG.get(r.g).push(r); } const games = [...byG.keys()].sort((a, b) => a - b);
  res.datasets.push({ name: D.name, recs: D.recs.length, games: games.length, conds: D.conds.map(c => c.id + (c.bin ? '(0/1)' : '')) });
  for (const c of D.conds) {
    const loss = {}, loss5 = {}, mErr = {}, nPts = { n: 0 };
    for (let gi = 1; gi < games.length - 1; gi++) {
      const g = games[gi], P = D.recs.filter(r => r.g < g && val(c, r.f) != null), ng = {}; for (const r of P) ng[r.g] = (ng[r.g] || 0) + 1; if (P.length < 2) continue;
      const vals = P.map(r => val(c, r.f)); const fut = games.slice(gi + 1);
      const futL = fut.map(x => byG.get(x).map(r => val(c, r.f)).filter(v => v != null)).filter(a => a.length);
      if (!futL.length) continue; nPts.n++;
      const futMean = futL.reduce((a, L) => a + L.reduce((s, v) => s + v, 0) / L.length, 0) / futL.length;
      for (const [k, E] of Object.entries(EST)) { const { w, neff } = E(P, g, ng, vals); if (!(w.some(x => x > 0))) continue; const p = wpmf(vals, w, c.bin, Math.max(1, neff));
        let ll = 0; for (const L of futL) { let l = 0; for (const v of L) l -= Math.log(pr(p, v)); ll += l / L.length; } ll /= futL.length; (loss[k] || (loss[k] = [])).push(ll);
        let l5 = 0; const f5 = futL.slice(0, 5); for (const L of f5) { let l = 0; for (const v of L) l -= Math.log(pr(p, v)); l5 += l / L.length; } (loss5[k] || (loss5[k] = [])).push(l5 / f5.length);
        (mErr[k] || (mErr[k] = [])).push(Math.abs(meanOf(p) - futMean)); }
    }
    const avg = a => a.reduce((x, y) => x + y, 0) / a.length; const key = D.name + ':' + c.id;
    if (nPts.n) { res.future[key] = Object.fromEntries(Object.entries(loss).map(([k, a]) => [k, +avg(a).toFixed(5)])); res.future5[key] = Object.fromEntries(Object.entries(loss5).map(([k, a]) => [k, +avg(a).toFixed(5)])); res.meanErr[key] = Object.fromEntries(Object.entries(mErr).map(([k, a]) => [k, +avg(a).toFixed(5)])); }
    /* いまの試合：過去（試合ごとに同じ重み、合計の重さ κ0）＋ いまの試合の最初の j 回（1 回 = 重さ 1）。残りの試行の対数損失 */
    const cur = {};
    for (let gi = 1; gi < games.length; gi++) { const g = games[gi], L = byG.get(g).map(r => val(c, r.f)).filter(v => v != null); if (L.length < 4) continue;
      const P = D.recs.filter(r => r.g < g && val(c, r.f) != null), ng = {}; for (const r of P) ng[r.g] = (ng[r.g] || 0) + 1; if (!P.length) continue; const pv = P.map(r => val(c, r.f)), pw0 = P.map(r => 1 / ng[r.g]); const W0 = pw0.reduce((a, b) => a + b, 0);
      const pl = P.length > 600 ? P.slice(P.length - 600) : P;
      for (const j of [0, 1, 2, 4, 8, 16, 32, 64]) { if (j >= L.length - 1) break; const rest = L.slice(j), cv = L.slice(0, j);
        for (const k0 of [0.5, 1, 2, 4, 8, 16, 32, 'v2', 'icc']) { let vals, ws, neff; if (k0 === 'v2') { vals = pl.map(r => val(c, r.f)).concat(cv); ws = vals.map(() => 1); neff = vals.length; }
          else if (k0 === 'icc') { const rho = iccOf(P, pv), wI = P.map(r => 1 / (1 + (ng[r.g] - 1) * rho)), WI = wI.reduce((a, b) => a + b, 0), kap = Math.min(WI, Math.max(0.5, rho > 0 ? (1 - rho) / rho : 1e9)); vals = pv.concat(cv); ws = wI.map(x => x / WI * kap).concat(cv.map(() => 1)); neff = kap + j; } else { vals = pv.concat(cv); ws = pw0.map(x => x / W0 * k0).concat(cv.map(() => 1)); neff = k0 + j; }
          if (!vals.length) continue; const p = wpmf(vals, ws, c.bin, Math.max(0.5, neff)); let l = 0; for (const v of rest) l -= Math.log(pr(p, v)); addTo(cur, 'j' + j + '|k' + k0, l / rest.length); } } }
    res.current[key] = Object.fromEntries(Object.entries(cur).map(([k, a]) => [k, +avg(a).toFixed(5)]));
  }
}
/* まとめ：条件ごとに、v2 との差（対数損失の差。負がよい）の平均と、いちばんよかった回数 */
const summ = (O) => { const ks = Object.keys(EST), d = {}, win = {}; let n = 0; for (const [key, o] of Object.entries(O)) { if (o.v2_last600 == null) continue; n++; let bk = null; for (const k of ks) { if (o[k] == null) continue; addTo(d, k, o[k] - o.v2_last600); if (bk == null || o[k] < o[bk]) bk = k; } win[bk] = (win[bk] || 0) + 1; } return { n, meanDiffVsV2: Object.fromEntries(Object.entries(d).map(([k, a]) => [k, +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(5)])), best: win }; };
const curS = () => { const d = {}; for (const o of Object.values(res.current)) for (const [k, v] of Object.entries(o)) addTo(d, k, v); return Object.fromEntries(Object.entries(d).map(([k, a]) => [k, +(a.reduce((x, y) => x + y, 0) / a.length).toFixed(5)])); };
res.summary = { future: summ(res.future), future5: summ(res.future5), meanErr: summ(res.meanErr), current: curS() };
fs.writeFileSync(OUT, JSON.stringify(res, null, 1)); console.log(JSON.stringify(res.summary, null, 1)); process.exit(0);
