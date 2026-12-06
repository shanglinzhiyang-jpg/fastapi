// P6：シーズンの試験をまとめて4つずつ走らせる。node bp7_batch.js <headless> <outdir> '<[[name, job], ...] json>'
const path = require('path'), fs = require('fs'), { spawn } = require('child_process');
const [hd, outD, listJ] = process.argv.slice(2); const list = JSON.parse(listJ); fs.mkdirSync(outD, { recursive: true });
let i = 0, live = 0;
const next = () => { while (live < 4 && i < list.length) { const [nm, job] = list[i++]; live++;
  const lf = fs.openSync(path.join(outD, nm + '.log'), 'w');
  const p = spawn(process.execPath, [path.join(__dirname, 'bp7_job.js'), hd, path.join(outD, nm + '.json'), JSON.stringify(job)], { stdio: ['ignore', lf, lf] });
  p.on('close', c => { live--; console.log('done', nm, c); if (i >= list.length && !live) console.log('ALLDONE'); else next(); }); } };
next();
