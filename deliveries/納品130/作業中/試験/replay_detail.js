// 終わったキャンペーンの区切りを読み、作りなおし（replay）の中身（合わない試合・最後の状態）を出す（調べるためだけ）
const path = require('path'), fs = require('fs'); const [HD, SAVE, DIR, OUT] = process.argv.slice(2);
const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(SAVE); const r = await h.run({ command: 'campaignResume', args: { dir: DIR } });
  const v = await h.run({ command: 'campaignVerify', args: { replay: true } }); const rp = (v.checks || []).find(c => c.name === 'replay');
  const C = h._camp; const o = { dir: DIR, resumed: r.ok, replay: rp, settings: C && C.settings ? { applied: C.settings.applied, restored: C.settings.restored } : null, rebuilt: C ? C.ledger.map(g => g.rebuilt ? 1 : 0).join('') : null };
  fs.writeFileSync(OUT, JSON.stringify(o, null, 1)); process.stdout.write(JSON.stringify(o).slice(0, 2500) + '\n'); process.exit(0);
})().catch(e => { process.stdout.write('ERR ' + (e && e.stack || e) + '\n'); process.exit(1); });
