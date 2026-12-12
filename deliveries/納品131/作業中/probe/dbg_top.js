// 開発用：モデルを作った直後の候補の点数を出す。使い方: node dbg_top.js <HD> <save> <spec.json> <dir> <game>
const path = require('path'), fs = require('fs'); const HD = process.argv[2]; const { DotHeadless } = require(path.join(HD, 'headless-api.js'));
const P = DotHeadless.prototype, top0 = P._cmpTop, G = +process.argv[6]; let n = 0;
P._cmpTop = function (C, c) { if (C.gi + 1 > G) process.exit(0); if (C.gi + 1 === G && n < 40) { n++; process.stdout.write(JSON.stringify({ t: c.t, f: JSON.stringify(c.f).slice(0, 80), GR: !!c.GR, adm: c.sc.adm, ph: c.sc.ph.map(v => v == null ? v : +v.toPrecision(3)), sums: c.sc.sums.map(v => +Math.exp(v).toPrecision(3)), best: C.cur.best === c }) + '\n'); } return top0.call(this, C, c); };
(async () => { const h = new DotHeadless({ seed: 1, quiet: true }); h.loadSave(process.argv[3]); const spec = JSON.parse(fs.readFileSync(process.argv[4], 'utf8')); 
  const r = await h.run({ command: 'campaignStart', args: { ...spec, dir: process.argv[5], overwrite: true } }); process.stdout.write(JSON.stringify({ tries: r.tries, status: r.status, err: r.error }) + "\n"); process.exit(0); })().catch(e => { process.stdout.write('ERR ' + e.stack + '\n'); process.exit(1); });
