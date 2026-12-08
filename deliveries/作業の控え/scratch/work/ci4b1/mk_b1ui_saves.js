// B1-T8 の入力：2004 巨人 種 21 で、shadow のセーブ（setCi4Mode shadow のあと advanceGames 3）と legacy のセーブ（同じく3試合、モードは変えない）を書く。
// node mk_b1ui_saves.js <headlessDir> <outDir>。書いた時刻はファイルの保存の時刻を見ること。
const path = require('path'), fs = require('fs');
const [hd, od] = process.argv.slice(2); fs.mkdirSync(od, { recursive: true });
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const must = (r, w) => { if (!r || r.ok === false) throw new Error(w + ' ' + JSON.stringify(r).slice(0, 300)); return r; };
(async () => {
  for (const mode of ['shadow', 'legacy']) {
    const H = new DotHeadless({ seed: 21, quiet: true }); must(await H.run({ command: 'newSeason', args: { team: 'G' } }), 'newSeason');
    if (mode === 'shadow') must(await H.run({ command: 'setCi4Mode', args: { mode: 'shadow' } }), 'setCi4Mode');
    must(await H.run({ command: 'advanceGames', args: { n: 3 } }), 'advance');
    const f = path.resolve(od, `b1ui_${mode}.json`); must(await H.run({ command: 'exportSave', args: { path: f } }), 'export');
    const j = JSON.parse(fs.readFileSync(f, 'utf8')), N = (j.state || j).npb; console.log('SAVE', mode, 'ci4Mode', N.ci4Mode, 'bytes', fs.statSync(f).size);
  }
  console.log('MK_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
