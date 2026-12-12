// 納品131：run3.js の結果を組ごとに並べる。使い方: node agg3.js <dir> <tagA> <tagB> [prefix]
// ファイル名 <名前>_<tag>.json を組にして、段ごとの満たした数・E・時間を比べる
const fs = require('fs'), path = require('path'); const [D, A, B, PF] = process.argv.slice(2);
const files = fs.readdirSync(D).filter(f => f.endsWith('_' + A + '.json') && (!PF || f.startsWith(PF)));
const met = r => { const bt = (r.start && r.start.final && r.start.final.byTier) || []; const g = t => (bt.find(x => x.tier === t) || { met: 0, total: 0 }); return { H: g('HARD'), Hi: g('HIGH'), N: g('NORMAL'), S: g('SOFT') }; };
const rows = []; const tot = { [A]: { E: 0, hard: 0, hh: 0, all: 0, sec: 0, n: 0, pm: 0, eng: 0 }, [B]: { E: 0, hard: 0, hh: 0, all: 0, sec: 0, n: 0, pm: 0, eng: 0 } };
for (const f of files.sort()) {
  const base = f.slice(0, -(A.length + 6)); const fb = path.join(D, base + '_' + B + '.json'); if (!fs.existsSync(fb)) continue;
  const ra = JSON.parse(fs.readFileSync(path.join(D, f))), rb = JSON.parse(fs.readFileSync(fb)); const row = [base];
  for (const [tag, r] of [[A, ra], [B, rb]]) { const m = met(r); const hard = m.H.met === m.H.total, hh = hard && m.Hi.met === m.Hi.total, all = hh && m.N.met === m.N.total && m.S.met === m.S.total; const T = tot[tag]; T.n++; T.E += r.E; T.hard += hard; T.hh += hh; T.all += all; T.sec += r.ms / 1000; T.pm += (r.used && r.used.planMs) || 0; T.eng += r.harnessEq ? 1 : 0; row.push(`${tag}:${all ? 'ALL' : hh ? 'HH' : hard ? 'H' : 'x'} E${r.E}${r.harnessEq ? '' : '!'}`); }
  rows.push(row.join('  '));
}
console.log(rows.join('\n'));
for (const t of [A, B]) { const T = tot[t]; console.log(`${t}: n${T.n} HARD全${T.hard} HARD+HIGH${T.hh} 全部${T.all} E計${T.E} 秒計${Math.round(T.sec)} 探索ms/E${(T.pm / Math.max(1, T.E)).toFixed(1)} 数え一致${T.eng}/${T.n}`); }
process.exit(0);
