// 納品131 設計 2.5（続き 2）：同じ試合の中での当たり方。試合ごとに試行を偶数番・奇数番に分け、片方で p_i・p_j・p_ij を出して、もう片方の「両方よい」の対数損失をくらべる（両向き）。試合の間の違いを入れない比べ。
const fs = require('fs'), path = require('path'); const res = [];
const STRK = new Set(['winStreak', 'loseStreak', 'shutoutLStreak', 'shutoutWStreak', 'hitlessPA', 'hitlessAB', 'hitsAB', 'hrPA', 'kPA', 'hitGames', 'playedGames', 'consecK', 'scorelessOuts']);
const good = (c, f) => { if (f == null) return null; if (c.type === 'usage') return f ? 1 : 0; if (STRK.has(c.stat)) { if (c.op === 'avoid' || c.avoid) return null; if (!f.n) return null; return f.r.length === 1 ? 1 : 0; } if (typeof f !== 'number') return null; if (c.op === 'none') return f === 0 ? 1 : 0; if (c.op === 'ge' || c.op === 'range') return f >= 1 ? 1 : 0; return null; };
for (const d of process.argv.slice(2)) { const C = JSON.parse(fs.readFileSync(path.join(d, 'campaign.json'), 'utf8')), CC = C.spec.conditions; const games = [...new Set(C.pool.map(r => r.g))];
  for (let i = 0; i < CC.length; i++) for (let j = i + 1; j < CC.length; j++) { let lI = 0, lJ = 0, nt = 0;
    for (const g of games) { const v = C.pool.filter(r => r.g === g).map(r => [good(CC[i], r.f[i]), good(CC[j], r.f[j])]).filter(x => x[0] != null && x[1] != null); if (v.length < 20) continue;
      for (const k of [0, 1]) { const tr = v.filter((x, q) => q % 2 === k), te = v.filter((x, q) => q % 2 !== k), n = tr.length; const ci = tr.filter(x => x[0]).length, cj = tr.filter(x => x[1]).length, cij = tr.filter(x => x[0] && x[1]).length;
        const pI = Math.min(1 - 1e-6, Math.max(1e-6, ((ci + 0.5) / (n + 1)) * ((cj + 0.5) / (n + 1)))), pJ = Math.min(1 - 1e-6, Math.max(1e-6, (cij + 0.5) / (n + 1)));
        for (const x of te) { const y = x[0] && x[1] ? 1 : 0; lI -= y ? Math.log(pI) : Math.log(1 - pI); lJ -= y ? Math.log(pJ) : Math.log(1 - pJ); nt++; } } }
    if (nt) res.push({ camp: path.basename(d), a: CC[i].id + ' ' + CC[i].stat + (CC[i].player ? ' ' + CC[i].player : ''), b: CC[j].id + ' ' + CC[j].stat + (CC[j].player ? ' ' + CC[j].player : ''), trials: nt, llIndep: +(lI / nt).toFixed(4), llJoint: +(lJ / nt).toFixed(4), better: Math.abs(lJ - lI) < 1e-9 ? 'same' : lJ < lI ? 'joint' : 'indep' }); } }
const s = { pairs: res.length, jointBetter: res.filter(r => r.better === 'joint').length, indepBetter: res.filter(r => r.better === 'indep').length, sumIndep: +res.reduce((a, r) => a + r.llIndep * r.trials, 0).toFixed(1), sumJoint: +res.reduce((a, r) => a + r.llJoint * r.trials, 0).toFixed(1) };
console.log(JSON.stringify({ summary: s, pairs: res }, null, 0).replace(/},{/g, '},\n{')); process.exit(0);
