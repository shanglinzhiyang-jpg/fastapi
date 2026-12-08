// CI4 本体B-1 の作る前の確かめ（計画 §7.3「CI4SH_K を v0 の値にした組み立てで、評価が前の版と同じ」）と B1-T4 の形の確かめ。書いた時刻はファイルの保存の時刻を見ること。
// node b1_ident.js <headlessDir> <out.json> [--games 20]
//   2004 巨人 種 21 で shadow にして n 試合進め、shadow の記録を全部読む（offset で 500 ずつ）。状態のハッシュ・乱数の指紋・記録を書く。
//   比べは b1_ident_cmp.py（前の版と B1 の組み立てで、記録の前からある欄がすべて同じか）。
const fs = require('fs'), path = require('path'), crypto = require('crypto');
const a = process.argv.slice(2), hd = a[0], outF = a[1], opt = k => { const i = a.indexOf('--' + k); return i > 0 ? a[i + 1] : null; };
const { DotHeadless } = require(path.resolve(hd) + '/headless-api.js');
const hh = o => crypto.createHash('sha256').update(typeof o === 'string' ? o : JSON.stringify(o === undefined ? null : o)).digest('hex').slice(0, 16);
const run = (H, command, args) => H.run({ command, args: args || {} });
(async () => {
  const games = Number(opt('games') || 20), H = new DotHeadless({ seed: 21, quiet: true });
  const ns = await run(H, 'newSeason', { team: 'G' }); if (ns.ok === false) throw new Error('newSeason ' + JSON.stringify(ns.error));
  const sm = await run(H, 'setCi4Mode', { mode: 'shadow' }); if (!sm.ok) throw new Error('setCi4Mode ' + JSON.stringify(sm.error));
  const ag = await run(H, 'advanceGames', { n: games }); if (ag.ok === false) throw new Error('advanceGames ' + JSON.stringify(ag.error));
  const N = H._N(), S = N.S || {};
  const first = await run(H, 'getCi4Shadow', { limit: 1, offset: 0 }); if (!first.ok) throw new Error('getCi4Shadow ' + JSON.stringify(first.error || first));
  const total = first.total, recs = [];
  for (let off = 0; off < total; off += 500) { const r = await run(H, 'getCi4Shadow', { limit: 500, offset: off }); recs.push(...r.records); }
  const out = { hd: path.basename(path.resolve(hd)), games, total, got: recs.length, state: hh([S.st, S.bs, S.ps, S.done]), rng: H._rngState(), summary: first.summary, engineErrors: (H.errors || []).length, records: recs };
  fs.writeFileSync(outF, JSON.stringify(out)); console.log('IDENT', out.hd, 'total', total, 'got', recs.length, 'state', out.state, 'err', out.summary.err, 'act', JSON.stringify(out.summary.act || null));
  console.log('B1_IDENT_DONE'); process.exit(0);
})().catch(e => { console.error('ERR', e.stack); process.exit(1); });
