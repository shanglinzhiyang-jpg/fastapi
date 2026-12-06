// P6：決まった打球の組の上で、係数の組をいくつも試す（4つずつ並べて走らせる）
// node bp7_sweep.js <base headless> <ballset.json> <outdir> '<base over json>' '<[ [label, {表:{係数:値}}], ... ] json>' ['<case json>']
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const L = require('./bp7_lib.js');
const [base, setF, outD, baseJ, listJ, caseJ] = process.argv.slice(2);
const B = JSON.parse(baseJ), list = JSON.parse(listJ), C0 = JSON.parse(caseJ || '{"diag":true}');
const merge = (a, b) => { const o = JSON.parse(JSON.stringify(a)); for (const [t, kv] of Object.entries(b || {})) o[t] = Object.assign(o[t] || {}, kv); return o; };
fs.mkdirSync(outD, { recursive: true });
const root = path.resolve(__dirname, '..', 'work', 'bp7', 'v');
const jobs = list.map(([lb, over]) => ({ lb, dir: L.variant(base, merge(B, over), root) }));
let i = 0, live = 0; const res = [];
const next = () => {
  while (live < 4 && i < jobs.length) {
    const j = jobs[i++]; live++;
    const p = spawn(process.execPath, [path.join(__dirname, 'bp7_fixed.js'), 'run', j.dir, setF, path.join(outD, j.lb + '.json'), JSON.stringify(Object.assign({}, C0, { label: j.lb }))]);
    let o = ''; p.stdout.on('data', d => o += d); p.stderr.on('data', d => o += d);
    p.on('close', () => { res.push(o.trim()); live--; if (i >= jobs.length && !live) { console.log(res.sort().join('\n')); } else next(); });
  }
};
next();
