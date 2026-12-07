// CI4 第1段 P-3 の測りなおし（2026-12-07）。ci4_quick.js / ci4_real.js の P-3 は Date.now() で測っていたが、ヘッドレスは決まった結果のために
// Date と performance.now を試験用の時計に替える（headless-env.js の det）。そのため時間が 0 ms と記録され、測り方が無効だった。
// この道具は替えられていない process.hrtime.bigint() で測る。基準は計画のまま：1シーズン分の記録で、新しい命令が 1 回 1 秒以下。
// 各命令を3回ずつ呼ぶ（1回目はメモが空。2・3回目はメモあり）。判定は全部の回が 1000 ms 以下。
// node ci4_p3.js <headlessDir> <save.json> <out.json>
const fs = require('fs'), path = require('path');
const [hd, save, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const now = () => Number(process.hrtime.bigint()) / 1e6;
(async () => {
  const R = { checks: [], hd, save: path.basename(save), clock: 'process.hrtime.bigint' };
  const H = new DotHeadless({ seed: 41, quiet: true });
  const tl = now(); const r0 = await H.run({ command: 'loadSave', args: { path: path.resolve(save) } }); R.loadMs = +(now() - tl).toFixed(1); R.loadOk = r0.ok !== false;
  const rows = [];
  for (const [c, a] of [['getLeadDictionary', {}], ['getReasonAudit', {}], ['getCenterStats', { by: 'team' }], ['getCountTable', {}], ['getBatteryTable', { kind: 'C' }], ['getBatteryTable', { kind: 'X' }]]) {
    const ms = []; let ok = true;
    for (let i = 0; i < 3; i++) { const t0 = now(); const r = await H.run({ command: c, args: a }); ms.push(+(now() - t0).toFixed(1)); if (!r.ok) ok = false; }
    rows.push([c + (a.kind ? ':' + a.kind : ''), ms, ok]); console.log(c, a.kind || '', ms.join(' / ') + ' ms', ok);
  }
  R.rows = rows;
  const pass = R.loadOk && rows.every(([, ms, ok]) => ok && ms.every(t => t <= 1000));
  R.checks.push({ id: 'P-3', d: 'ヘッドレスの新しい命令（1シーズン分の記録）1回 1 秒以下（替えられていない時計で測る）', st: pass ? 'PASS' : 'FAIL', v: { loadMs: R.loadMs, rows } });
  fs.writeFileSync(outF, JSON.stringify(R, null, 1)); console.log((pass ? 'PASS' : 'FAIL') + ' P-3'); console.log('SUMMARY pass ' + (pass ? 1 : 0) + ' fail ' + (pass ? 0 : 1)); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
