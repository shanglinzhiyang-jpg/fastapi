// 納品131：設計 4 章の採用の決め方を、調整用の結果（r5）に当てる。使い方: node adopt4.js <dir> [out.json]
const fs = require('fs'), d = process.argv[2];
const heavy = ['B_T2000_2001', 'B_T2000_2002', 'BL_D2007_2101', 'CL_H2011_3101', 'LT50_H2011open_2501'];
const short = fs.readdirSync(d).filter(f => /^[XY]_.*_C\.json$/.test(f)).map(f => f.replace(/_C\.json$/, '')).sort();
const rd = (s, m) => { try { return JSON.parse(fs.readFileSync(`${d}/${s}_${m}.json`)); } catch (e) { return null; } };
const ach = r => { const b = r.start.final.byTier; return { hard: b[0].met === b[0].total ? 1 : 0, hh: b[0].met === b[0].total && b[1].met === b[1].total ? 1 : 0, all: r.start.final.result === 'achieved' ? 1 : 0 }; };
const agg = (sets, m) => { let E = 0, n = 0, hard = 0, hh = 0, all = 0, miss = []; for (const s of sets) { const r = rd(s, m); if (!r) { miss.push(s); continue; } n++; E += r.E; const a = ach(r); hard += a.hard; hh += a.hh; all += a.all; } return { n, E, meanE: n ? E / n : null, hard, hh, all, miss }; };
const out = { heavy: {}, short: {}, verdict: {} };
for (const m of ['C', 'B3', 'D', 'E', 'F', 'S', 'G', 'Gnl']) { out.heavy[m] = agg(heavy, m); out.short[m] = agg(short, m); }
const b = out.heavy.B3, bs = out.short.B3;
for (const m of ['D', 'E', 'F', 'S']) { const h = out.heavy[m], s = out.short[m];
  const c1E = h.meanE <= 0.95 * b.meanE, c1A = h.hh > b.hh, c1 = c1E || c1A;
  const c2E = s.E <= 1.1 * bs.E, c2A = s.hard >= bs.hard && s.hh >= bs.hh && s.all >= bs.all, c2 = c2E && c2A;
  out.verdict[m] = { heavyMeanRatio: +(h.meanE / b.meanE).toFixed(4), heavyHH: [h.hh, b.hh], c1E, c1A, c1, shortRatio: +(s.E / bs.E).toFixed(4), shortAch: [[s.hard, s.hh, s.all], [bs.hard, bs.hh, bs.all]], c2E, c2A, c2, adopt: c1 && c2 }; }
console.log(JSON.stringify(out.verdict, null, 1));
for (const k of ['heavy', 'short']) { console.log(k); for (const m in out[k]) { const x = out[k][m]; console.log('  ' + m.padEnd(4), 'n' + x.n, 'E' + x.E, 'mean' + (x.meanE && x.meanE.toFixed(1)), 'HARD' + x.hard, 'HH' + x.hh, 'all' + x.all, x.miss.length ? 'missing ' + x.miss.join(',') : ''); } }
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
process.exit(0);
