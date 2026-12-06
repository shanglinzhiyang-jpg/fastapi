// CI4 第1段：ヘッドレスの読む命令5つを本物の記録で1回ずつ呼ぶ（動くかの確かめ。合否の試験は ci4_real.js）
// node ci4_quick.js <headlessDir> <save.json> <out.json>
const fs = require('fs'), path = require('path');
const [hd, save, outF] = process.argv.slice(2);
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
(async () => {
  const H = new DotHeadless({ seed: 41, quiet: true }); const r0 = await H.run({ command: 'loadSave', args: { path: path.resolve(save) } });
  const out = { load: { ok: r0.ok !== false, err: r0.error || null } };
  for (const [c, a] of [['getLeadDictionary', {}], ['getReasonAudit', {}], ['getCenterStats', { by: 'team' }], ['getCountTable', {}], ['getBatteryTable', { kind: 'C' }], ['getBatteryTable', { kind: 'X' }]]) {
    const t0 = Date.now(); const r = await H.run({ command: c, args: a }); const ms = Date.now() - t0;
    out[c + (a.kind ? ':' + a.kind : '')] = { ms, ok: r.ok, err: r.error || null, r };
    console.log(c, a.kind || '', ms + 'ms', r.ok, r.error ? JSON.stringify(r.error) : '');
  }
  out.roChanged = H.roChanged || 0;
  fs.writeFileSync(outF, JSON.stringify(out, null, 1)); console.log('roChanged', out.roChanged); process.exit(0);   // 版2：終わったら閉じる
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
