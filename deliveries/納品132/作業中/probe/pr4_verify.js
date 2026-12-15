// 納品132 CMD-03（再開の分）：再開の試験（pr4_run.js）で終わったキャンペーンの区切りのフォルダに campaignVerify をかける。
// pr4_run.js は verify をかけないので、終わったあとで別にかける。元のフォルダは書きかえない（写しで読む）。
// 使い方: node pr4_verify.js <HD> <save> <campaignDir> <out.json>
// 出力は run3.js と同じ形（start・verify）にして、cmd03all.js で数えられるようにする。
const path = require('path'), fs = require('fs'); const [HD, SAVE, DIR, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => {
  const tmp = OUT + '.d'; fs.rmSync(tmp, { recursive: true, force: true }); fs.cpSync(DIR, tmp, { recursive: true });
  const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const errors = [];
  let r = null, v = null;
  try { r = await h.run({ command: 'campaignResume', args: { dir: tmp } }); } catch (e) { errors.push(String(e && e.message || e)); }
  if (r && r.ok) { try { v = await h.run({ command: 'campaignVerify', args: {} }); } catch (e) { errors.push(String(e && e.message || e)); } }
  if (r && !r.alreadyFinished) errors.push('not finished: ' + r.status);
  const o = { src: DIR, start: r ? { status: r.status, final: r.final, alreadyFinished: !!r.alreadyFinished } : null, verify: v, errors };
  fs.writeFileSync(OUT, JSON.stringify(o)); fs.rmSync(tmp, { recursive: true, force: true });
  process.stdout.write(JSON.stringify({ src: path.basename(path.dirname(DIR)) + '/' + path.basename(DIR), status: o.start && o.start.status, result: r && r.final && r.final.result, verify: v && v.ok && (v.checks || []).every(c => c.ok), checks: v && (v.checks || []).length, errors }) + '\n');
  process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
