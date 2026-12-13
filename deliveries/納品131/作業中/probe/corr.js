// 納品131 設計 2.5：条件どうしの結びつき。同じ試合の試行の中で、2 つの条件の「その試合でよい出来事」が同時に起きる割合と、独立の積をくらべる。
// 使い方: node corr.js <キャンペーンのフォルダ...>（campaign.json の見本 pool を使う。開発用・調整用のデータだけ）
// よい出来事：数の条件の「出ない」（none）＝その試合で 0／数の条件（ge・range）＝その試合で 1 以上／連続記録（避けるものでない）＝その試合の終わりまで切れない（出ていない試行は数えない）／起用＝その試合で満たす。率の条件は数えない。
// 試合ごとに P(i)・P(j)・P(i かつ j) を出し、試行の数で重みをつけて合計する：比＝Σ n·P(i かつ j) ÷ Σ n·P(i)P(j)（1 なら独立）。試行が 10 回より少ない試合は使わない。
const fs = require('fs'), path = require('path'); const out = [];
for (const d of process.argv.slice(2)) { const C = JSON.parse(fs.readFileSync(path.join(d, 'campaign.json'), 'utf8')); const CC = C.spec.conditions; const STRK = new Set(['winStreak', 'loseStreak', 'shutoutLStreak', 'shutoutWStreak', 'hitlessPA', 'hitlessAB', 'hitsAB', 'hrPA', 'kPA', 'hitGames', 'playedGames', 'consecK', 'scorelessOuts']);
  const good = (c, f) => { if (f == null) return null; if (c.type === 'usage') return f ? 1 : 0; if (STRK.has(c.stat)) { if (c.op === 'avoid' || c.avoid) return null; if (!f.n) return null; return f.r.length === 1 ? 1 : 0; } if (typeof f !== 'number') return null; if (c.op === 'none') return f === 0 ? 1 : 0; if (c.op === 'ge' || c.op === 'range') return f >= 1 ? 1 : 0; return null; };
  const byG = new Map(); for (const r of C.pool) { if (!byG.has(r.g)) byG.set(r.g, []); byG.get(r.g).push(r); }
  for (let i = 0; i < CC.length; i++) for (let j = i + 1; j < CC.length; j++) { let sJ = 0, sP = 0, nT = 0, ng = 0;
    for (const [g, rs] of byG) { const v = rs.map(r => [good(CC[i], r.f[i]), good(CC[j], r.f[j])]).filter(x => x[0] != null && x[1] != null); if (v.length < 10) continue; const n = v.length, pi = v.filter(x => x[0]).length / n, pj = v.filter(x => x[1]).length / n, pij = v.filter(x => x[0] && x[1]).length / n; sJ += n * pij; sP += n * pi * pj; nT += n; ng++; }
    if (nT && sP > 0) out.push({ camp: path.basename(d), sv: C.spec.searchVersion, a: `${CC[i].id}(${CC[i].tier} ${CC[i].type} ${CC[i].stat} ${CC[i].op}${CC[i].player ? ' ' + CC[i].player : ''})`, b: `${CC[j].id}(${CC[j].tier} ${CC[j].type} ${CC[j].stat} ${CC[j].op}${CC[j].player ? ' ' + CC[j].player : ''})`, games: ng, trials: nT, joint: +(sJ / nT).toFixed(4), indep: +(sP / nT).toFixed(4), lift: +(sJ / sP).toFixed(3) }); } }
out.sort((x, y) => Math.abs(Math.log(y.lift)) - Math.abs(Math.log(x.lift))); console.log(JSON.stringify(out, null, 0).replace(/},{/g, '},\n{')); process.exit(0);
