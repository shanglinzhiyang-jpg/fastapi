// 集計：CM-11（比べる試験）と CM-04/06（E の続け・止め・再開・毎試合作りなおし）
// 使い方: node agg.js <resDir> <out.json>
'use strict';
const fs = require('fs'), path = require('path'); const [R, OUT] = process.argv.slice(2);
const rd = f => { try { return JSON.parse(fs.readFileSync(path.join(R, f), 'utf8')); } catch (e) { return null; } };
const out = {};
// ---- CM-11
const runs = fs.readdirSync(R).filter(f => /^cmp_.*\.json$/.test(f)).map(f => rd(f)).filter(Boolean);
const key = o => `${o.save}|${o.set}|${o.seed}`; const by = {};
for (const o of runs) (by[key(o)] = by[key(o)] || {})[o.strategy] = o;
const pairs = Object.entries(by).filter(([k, v]) => v.smart && v.naive).map(([k, v]) => ({ k, smart: { result: v.smart.result, tries: v.smart.tries, verify: v.smart.verify, byTier: v.smart.byTier }, naive: { result: v.naive.result, tries: v.naive.tries, verify: v.naive.verify, byTier: v.naive.byTier } }));
const all = r => r === 'achieved';
const sA = pairs.filter(p => all(p.smart.result)).length, nA = pairs.filter(p => all(p.naive.result)).length;
const both = pairs.filter(p => all(p.smart.result) && all(p.naive.result));
const mean = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
const sT = mean(both.map(p => p.smart.tries)), nT = mean(both.map(p => p.naive.tries));
const tierMet = (p, s) => (p[s].byTier || []).reduce((x, t) => x + t.met, 0);
out.cm11 = { pairs: pairs.length, expected: 24, smartAchieved: sA, naiveAchieved: nA, bothAchieved: both.length, smartMeanTriesBoth: sT, naiveMeanTriesBoth: nT, ratio: sT != null && nT ? +(sT / nT).toFixed(3) : null,
  hardHighSmart: pairs.filter(p => ['achieved', 'achievedHardHigh'].includes(p.smart.result)).length, hardHighNaive: pairs.filter(p => ['achieved', 'achievedHardHigh'].includes(p.naive.result)).length,
  condMetSmart: pairs.reduce((x, p) => x + tierMet(p, 'smart'), 0), condMetNaive: pairs.reduce((x, p) => x + tierMet(p, 'naive'), 0),
  verifyAll: runs.every(o => o.verify === true) };
out.cm11.pass = out.cm11.pairs === 24 && sA >= nA && (sA > nA || (out.cm11.ratio != null && out.cm11.ratio <= 0.8));
out.cm11.rows = pairs.map(p => [p.k, p.smart.result, p.smart.tries, p.naive.result, p.naive.tries]);
// ---- CM-04 / CM-06（E）
const E = { E0: rd('E0.json'), E1b: rd('E1b.json'), E2b: rd('E2b.json'), E3b: rd('E3b.json'), Ealw: rd('E_always.json') };
const sig = o => o && JSON.stringify((o.seeds || []).map(s => [s[0], s[1], s[2], s[3], s[6]]));
const base = E.E0;
out.cm04 = {}; for (const [k, o] of Object.entries(E)) { if (!o) { out.cm04[k] = 'missing'; continue; }
  out.cm04[k] = { status: o.status, tries: o.tries, games: o.games, result: o.final && o.final.result, stateSha: o.stateSha && o.stateSha.slice(0, 16), sameSeedsAsE0: sig(o) === sig(base), sameShaAsE0: o.stateSha === (base && base.stateSha), sameCondsAsE0: JSON.stringify(o.final && o.final.conds) === JSON.stringify(base && base.final && base.final.conds), verify: o.verify, rebuilt: (o.seeds || []).filter(s => s[5]).length }; }
out.cm04.pass = ['E1b', 'E2b'].every(k => out.cm04[k] && out.cm04[k].sameSeedsAsE0 && out.cm04[k].sameShaAsE0 && out.cm04[k].sameCondsAsE0) && !!base;
out.cm06 = E.Ealw ? { sameSeedsAsE0: out.cm04.Ealw.sameSeedsAsE0, sameShaAsE0: out.cm04.Ealw.sameShaAsE0, rebuiltGames: out.cm04.Ealw.rebuilt, games: E.Ealw.games, verify: E.Ealw.verify } : 'missing';
fs.writeFileSync(OUT, JSON.stringify(out, null, 1)); process.stdout.write(JSON.stringify({ cm11: { ...out.cm11, rows: undefined }, cm04pass: out.cm04.pass, cm06: out.cm06 }) + '\n'); process.exit(0);
