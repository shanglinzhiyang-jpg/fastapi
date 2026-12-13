// 納品131 設計 2.5（続き）：独立の積と、同時の割合（結びつきを入れたモデル）の、先の試合での当たり方（対数損失）をくらべる。
// 使い方: node corr2.js <キャンペーンのフォルダ...>。よい出来事の決め方は corr.js と同じ。
// 試合 g の試行で「i と j が両方よい」が起きるかを、g より前の試合の見本だけで見こむ：独立＝p_i·p_j、同時＝p_ij（どちらも (数+0.5)/(n+1) でならす）。g の試行ごとの対数損失の平均。
const fs = require('fs'), path = require('path'); const res = [];
const STRK = new Set(['winStreak', 'loseStreak', 'shutoutLStreak', 'shutoutWStreak', 'hitlessPA', 'hitlessAB', 'hitsAB', 'hrPA', 'kPA', 'hitGames', 'playedGames', 'consecK', 'scorelessOuts']);
const good = (c, f) => { if (f == null) return null; if (c.type === 'usage') return f ? 1 : 0; if (STRK.has(c.stat)) { if (c.op === 'avoid' || c.avoid) return null; if (!f.n) return null; return f.r.length === 1 ? 1 : 0; } if (typeof f !== 'number') return null; if (c.op === 'none') return f === 0 ? 1 : 0; if (c.op === 'ge' || c.op === 'range') return f >= 1 ? 1 : 0; return null; };
for (const d of process.argv.slice(2)) { const C = JSON.parse(fs.readFileSync(path.join(d, 'campaign.json'), 'utf8')), CC = C.spec.conditions;
  for (let i = 0; i < CC.length; i++) for (let j = i + 1; j < CC.length; j++) { let ci = 0, cj = 0, cij = 0, n = 0; const games = [...new Set(C.pool.map(r => r.g))].sort((a, b) => a - b); let lI = 0, lJ = 0, nt = 0;
    for (const g of games) { const v = C.pool.filter(r => r.g === g).map(r => [good(CC[i], r.f[i]), good(CC[j], r.f[j])]).filter(x => x[0] != null && x[1] != null); if (!v.length) continue;
      if (n >= 20) { const pi = (ci + 0.5) / (n + 1), pj = (cj + 0.5) / (n + 1), pI = Math.min(1 - 1e-6, Math.max(1e-6, pi * pj)), pJ = Math.min(1 - 1e-6, Math.max(1e-6, (cij + 0.5) / (n + 1)));
        for (const x of v) { const y = x[0] && x[1] ? 1 : 0; lI -= y ? Math.log(pI) : Math.log(1 - pI); lJ -= y ? Math.log(pJ) : Math.log(1 - pJ); nt++; } }
      for (const x of v) { n++; ci += x[0]; cj += x[1]; cij += x[0] && x[1] ? 1 : 0; } }
    if (nt) res.push({ camp: path.basename(d), a: CC[i].id + ' ' + CC[i].stat + (CC[i].player ? ' ' + CC[i].player : ''), b: CC[j].id + ' ' + CC[j].stat + (CC[j].player ? ' ' + CC[j].player : ''), trials: nt, llIndep: +(lI / nt).toFixed(4), llJoint: +(lJ / nt).toFixed(4), better: lJ < lI ? 'joint' : lJ > lI ? 'indep' : 'same' }); } }
const s = { pairs: res.length, jointBetter: res.filter(r => r.better === 'joint').length, indepBetter: res.filter(r => r.better === 'indep').length, sumIndep: +res.reduce((a, r) => a + r.llIndep * r.trials, 0).toFixed(1), sumJoint: +res.reduce((a, r) => a + r.llJoint * r.trials, 0).toFixed(1) };
console.log(JSON.stringify({ summary: s, pairs: res.filter(r => r.better !== 'same') }, null, 0).replace(/},{/g, '},\n{')); process.exit(0);
