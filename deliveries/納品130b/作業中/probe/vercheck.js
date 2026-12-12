// 納品130b CMB-04：列 4 の流し（CMB-05・06・07）の campaignVerify の確かめを数える
// 使い方：node probe/vercheck.js res14 A1v1 A2v1 ...（名前を指定しないときは main_ 以外の .json 全部）
const fs = require('fs'); const d = process.argv[2] || 'res14';
let names = process.argv.slice(3); if (!names.length) names = fs.readdirSync(d).filter(f => f.endsWith('.json') && !f.startsWith('main_') && !f.startsWith('cm15') && !f.startsWith('m8') && !f.startsWith('D3k')).map(f => f.replace(/\.json$/, ''));
let n = 0, ok = 0; const out = [];
for (const nm of names) {
  const f = `${d}/${nm}.json`; if (!fs.existsSync(f)) { out.push(`${nm}: ファイルなし`); continue; }
  const r = JSON.parse(fs.readFileSync(f, 'utf8'));
  // 形 1（e_run.js）：verify が [[名前, true/false], ...]。形 2（run.js）：verify が { ok, checks / fails } など
  let pairs = null, allOk = null, note = '';
  if (Array.isArray(r.verify)) { pairs = r.verify; allOk = pairs.length > 0 && pairs.every(p => p[1] === true); note = pairs.map(p => p[0] + '=' + p[1]).join(' '); }
  else if (r.verify && typeof r.verify === 'object') {
    const v = r.verify; const fails = v.fails || v.verifyFails || (v.checks ? Object.entries(v.checks).filter(([k, x]) => x !== true && !(x && x.ok === true)).map(([k]) => k) : null);
    allOk = v.ok === true && (!fails || fails.length === 0); note = `ok=${v.ok} fails=${JSON.stringify(fails)} n=${v.checks ? Object.keys(v.checks).length : (v.n || '')}`;
  } else if (r.verifyFails) { allOk = r.verifyFails.length === 0; note = 'verifyFails=' + JSON.stringify(r.verifyFails); }
  else { note = 'verify が無い（' + Object.keys(r).slice(0, 12).join(',') + '）'; }
  if (allOk !== null) { n++; if (allOk) ok++; }
  out.push(`${nm}: ${allOk === null ? '?' : allOk ? '全部 true' : '違うものあり'}  ${note.slice(0, 220)}`);
}
out.push(`合計：全部 true ${ok} / ${n}`);
process.stdout.write(out.join('\n') + '\n'); process.exit(0);
