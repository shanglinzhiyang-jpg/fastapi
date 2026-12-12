// 納品130b CMB-01〜04 の集計：res11/main_<save>_<set>_<seed>_<naive|smart>.json
const fs = require('fs'), d = process.argv[2] || 'res11'; const R = {};
for (const f of fs.readdirSync(d)) { const m = f.match(/^main_(\w+?)_(\d+)_(X|Y)_(\d+)_(naive|smart)\.json$/); if (!m) continue; const r = JSON.parse(fs.readFileSync(d + '/' + f)); const k = `${m[1][0]} ${m[3]}${m[4]}`; (R[k] = R[k] || { seed: +m[4] })[m[5]] = r; }
const met = (r, tiers) => !!(r && r.conds && r.conds.filter(c => tiers.includes(c[1])).every(c => c[2] === 'met'));
const ach = r => r && r.result === 'achieved'; const ab = r => !r ? '-' : (ach(r) ? 'A' : r.result === 'achievedHardHigh' ? 'HH' : r.result === 'achievedHard' ? 'H' : String(r.result)) + ':' + r.tries;
const out = []; const P = s => out.push(s);
P('組        naive      smart      HARD(n/s) HARD+HIGH(n/s) verify(n/s) sv');
for (const k of Object.keys(R).sort((a, b) => R[a].seed - R[b].seed || a.localeCompare(b))) { const g = R[k]; P(`${k.padEnd(9)} ${ab(g.naive).padEnd(10)} ${ab(g.smart).padEnd(10)} ${met(g.naive, ['HARD']) ? 1 : 0}/${met(g.smart, ['HARD']) ? 1 : 0}       ${met(g.naive, ['HARD', 'HIGH']) ? 1 : 0}/${met(g.smart, ['HARD', 'HIGH']) ? 1 : 0}            ${g.naive ? g.naive.verify : '-'}/${g.smart ? g.smart.verify : '-'}  ${g.smart ? g.smart.sv : '-'}`); }
const judge = (name, lo, hi) => { let n = 0, an = 0, as = 0, tn = 0, ts = 0, both = 0, miss = 0; for (const k in R) { const g = R[k]; if (g.seed < lo || g.seed > hi) continue; if (!g.naive || !g.smart) { miss++; continue; } n++; if (ach(g.naive)) an++; if (ach(g.smart)) as++; if (ach(g.naive) && ach(g.smart)) { both++; tn += g.naive.tries; ts += g.smart.tries; } }
  const ratio = tn ? ts / tn : null; const pass = miss === 0 && n === 24 && as >= an && (as > an || (ratio != null && ratio <= 0.8));
  P(`${name}（種 ${lo}〜${hi}）：組 ${n}（足りない ${miss}）・全達成 naive ${an} / smart ${as}・両方達成 ${both} 組の試行 naive ${tn} / smart ${ts}・比 ${ratio == null ? '-' : ratio.toFixed(3)}（平均 ${both ? (tn / both).toFixed(1) : '-'} / ${both ? (ts / both).toFixed(1) : '-'}）→ ${pass ? '合格' : '不合格'}`); return pass; };
judge('CMB-01', 1, 4); judge('CMB-02', 5, 8);
{ let hn = 0, hs = 0, hhn = 0, hhs = 0, n = 0; for (const k in R) { const g = R[k]; if (!g.naive || !g.smart) continue; n++; if (met(g.naive, ['HARD'])) hn++; if (met(g.smart, ['HARD'])) hs++; if (met(g.naive, ['HARD', 'HIGH'])) hhn++; if (met(g.smart, ['HARD', 'HIGH'])) hhs++; }
  P(`CMB-03（${n} 組）：HARD をすべて満たした naive ${hn} / smart ${hs}・HARD と HIGH をすべて満たした naive ${hhn} / smart ${hhs} → ${n === 48 && hs >= hn && hhs >= hhn ? '合格' : '不合格'}`); }
{ let n = 0, ok = 0; const bad = []; for (const k in R) for (const st of ['naive', 'smart']) { const r = R[k][st]; if (!r) continue; n++; if (r.verify === true) ok++; else bad.push(k + ' ' + st); } P(`CMB-04：campaignVerify がすべて true ${ok} / ${n}${bad.length ? '（違う：' + bad.join('・') + '）' : ''} → ${n === 96 && ok === 96 ? '合格' : '不合格'}`); }
{ let tn = 0, ts = 0; for (const k in R) { const g = R[k]; if (g.naive && g.smart) { tn += g.naive.tries; ts += g.smart.tries; } } P(`参考：試行の合計（全組）naive ${tn} / smart ${ts}`); }
process.stdout.write(out.join('\n') + '\n'); process.exit(0);
