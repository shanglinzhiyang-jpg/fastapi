// 納品131 直し 12：FS2（予備のデータ）と回帰のデータの集計。IW-3：H（G＋injWait）と G の HARD 達成・全部達成・E。
// 使い方: node fs2sum.js <dir> <out.json>
const fs = require('fs'), path = require('path'); const [DIR, OUT] = process.argv.slice(2);
const rows = {}; for (const f of fs.readdirSync(DIR).filter(f => /_[A-Z]\.json$/.test(f))) { const m = f.match(/^(.*)_([A-Z])\.json$/); const r = JSON.parse(fs.readFileSync(path.join(DIR, f), 'utf8'));
  const fin = r.start && r.start.final, bt = fin ? fin.byTier : []; const tierMet = t => { const x = bt.find(y => y.tier === t); return x ? x.met === x.total : null; };
  (rows[m[1]] = rows[m[1]] || {})[m[2]] = { status: r.start && r.start.status, result: fin && fin.result, hard: tierMet('HARD'), high: tierMet('HIGH'), all: fin && fin.result === 'achieved', E: r.E, tries: r.used && r.used.tries, la: (r.used && r.used.la) || 0, verify: !!(r.verify && r.verify.ok), blocked: r.start && r.start.status === "blocked" ? "blocked" : null, sec: r.ms ? +(r.ms / 1000).toFixed(1) : null }; }
const meths = [...new Set(Object.values(rows).flatMap(o => Object.keys(o)))].sort(); const tot = {};
for (const k of meths) { const v = Object.values(rows).map(o => o[k]).filter(Boolean); tot[k] = { n: v.length, hard: v.filter(x => x.hard).length, hardHigh: v.filter(x => x.hard && x.high).length, all: v.filter(x => x.all).length, E: v.reduce((a, x) => a + (x.E || 0), 0), sec: +v.reduce((a, x) => a + (x.sec || 0), 0).toFixed(1), blocked: v.filter(x => x.blocked).length, verifyBad: v.filter(x => !x.verify).length }; }
const complete = Object.values(rows).every(o => o.G && o.H); let iw3 = null;
if (tot.G && tot.H && complete) iw3 = { hard: tot.H.hard >= tot.G.hard, all: tot.H.all >= tot.G.all, E: tot.H.E <= 1.10 * tot.G.E, ratioE: +(tot.H.E / tot.G.E).toFixed(4) }; if (iw3) iw3.pass = iw3.hard && iw3.all && iw3.E;
const diffs = Object.entries(rows).filter(([k, o]) => o.G && o.H && (o.G.E !== o.H.E || o.G.result !== o.H.result)).map(([k, o]) => ({ key: k, G: [o.G.result, o.G.E, o.G.blocked], H: [o.H.result, o.H.E, o.H.blocked] }));
fs.writeFileSync(OUT, JSON.stringify({ sets: Object.keys(rows).length, complete, tot, iw3, diffs, rows }, null, 1)); console.log(JSON.stringify({ sets: Object.keys(rows).length, complete, tot, iw3, diffs }, null, 1)); process.exit(0);
