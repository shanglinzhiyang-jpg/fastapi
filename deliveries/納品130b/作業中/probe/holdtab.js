// 納品130b 基準の外の確かめ：どの版でも流していない種（13〜16）の 24 組。CMB-01 と同じ数え方で、合わせて数える
// 使い方：node probe/holdtab.js res13h  ／  node probe/holdtab.js <dirA> <dirB> naive   （2 つの版の naive の台帳が同じかを比べる）
const fs = require('fs'), d = process.argv[2] || 'res13h'; const R = {};
const load = dir => { const o = {}; for (const f of fs.readdirSync(dir)) { const m = f.match(/^main_(\w+?)_(\d+)_(X|Y)_(\d+)_(naive|smart)\.json$/); if (!m) continue; const k = `${m[1][0]} ${m[3]}${m[4]}`; (o[k] = o[k] || { seed: +m[4] })[m[5]] = JSON.parse(fs.readFileSync(dir + '/' + f)); } return o; };
if (process.argv[4]) { const A = load(process.argv[2]), B = load(process.argv[3]), st = process.argv[4]; let n = 0, same = 0; const diff = [];
  for (const k in A) { if (!A[k][st] || !B[k] || !B[k][st]) continue; n++; const la = JSON.stringify(A[k][st].ledger.map(g => [g.g, g.seed, g.try, g.tried, g.res, g.rs, g.ra])), lb = JSON.stringify(B[k][st].ledger.map(g => [g.g, g.seed, g.try, g.tried, g.res, g.rs, g.ra])); if (la === lb && JSON.stringify(A[k][st].conds) === JSON.stringify(B[k][st].conds)) same++; else diff.push(k); }
  process.stdout.write(`${st} の台帳と条件の結果：${n} 組のうち同じ ${same}${diff.length ? '（違う：' + diff.join('・') + '）' : ''}\n`); process.exit(0); }
Object.assign(R, load(d));
const met = (r, tiers) => !!(r && r.conds && r.conds.filter(c => tiers.includes(c[1])).every(c => c[2] === 'met'));
const ach = r => r && r.result === 'achieved'; const ab = r => !r ? '-' : (ach(r) ? 'A' : r.result === 'achievedHardHigh' ? 'HH' : r.result === 'achievedHard' ? 'H' : String(r.result)) + ':' + r.tries;
const out = []; const P = s => out.push(s);
P('組        naive      smart      HARD(n/s) HARD+HIGH(n/s) verify(n/s)');
let n = 0, an = 0, as = 0, tn = 0, ts = 0, both = 0, hn = 0, hs = 0, hhn = 0, hhs = 0, vok = 0, vn = 0, Tn = 0, Ts = 0;
for (const k of Object.keys(R).sort((a, b) => R[a].seed - R[b].seed || a.localeCompare(b))) { const g = R[k]; P(`${k.padEnd(9)} ${ab(g.naive).padEnd(10)} ${ab(g.smart).padEnd(10)} ${met(g.naive, ['HARD']) ? 1 : 0}/${met(g.smart, ['HARD']) ? 1 : 0}       ${met(g.naive, ['HARD', 'HIGH']) ? 1 : 0}/${met(g.smart, ['HARD', 'HIGH']) ? 1 : 0}            ${g.naive ? g.naive.verify : '-'}/${g.smart ? g.smart.verify : '-'}`);
  for (const st of ['naive', 'smart']) if (g[st]) { vn++; if (g[st].verify === true) vok++; }
  if (!g.naive || !g.smart) continue; n++; if (ach(g.naive)) an++; if (ach(g.smart)) as++; if (ach(g.naive) && ach(g.smart)) { both++; tn += g.naive.tries; ts += g.smart.tries; } if (met(g.naive, ['HARD'])) hn++; if (met(g.smart, ['HARD'])) hs++; if (met(g.naive, ['HARD', 'HIGH'])) hhn++; if (met(g.smart, ['HARD', 'HIGH'])) hhs++; Tn += g.naive.tries; Ts += g.smart.tries; }
P(`組 ${n}・全達成 naive ${an} / smart ${as}・両方達成 ${both} 組の試行 naive ${tn} / smart ${ts}・比 ${tn ? (ts / tn).toFixed(3) : '-'}・HARD naive ${hn} / smart ${hs}・HARD と HIGH naive ${hhn} / smart ${hhs}・確かめ true ${vok} / ${vn}・試行の合計 naive ${Tn} / smart ${Ts}`);
process.stdout.write(out.join('\n') + '\n'); process.exit(0);
