// 試し：2004 巨人 → finishSeason → finishPostseason → advanceTo 次の年の3月末。紅白戦の記録（oop の ks）が次の年にできるかを見る（shadow にはしない）
const path = require('path'); const { DotHeadless } = require(path.resolve(process.argv[2]) + '/headless-api.js');
const run = (H, c, a) => H.run({ command: c, args: a || {} });
(async () => { const H = new DotHeadless({ seed: 31, quiet: true }); const t0 = Date.now();
  for (const [c, a] of [['newSeason', { team: 'G' }], ['finishSeason'], ['finishPostseason'], ['advanceTo', { date: '2005-03-31' }]]) { const r = await run(H, c, a); console.log(c, r.ok === false ? 'ERR ' + JSON.stringify(r.error).slice(0, 200) : 'ok', Math.round((Date.now() - t0) / 1000) + 's', JSON.stringify(r).slice(0, 160)); }
  const N = H._N(); H.w.__YN = N; console.log('S', N.S && N.S.y, 'done', N.S && N.S.done, 'ks years', H.ev('JSON.stringify(Object.keys((oopStore(window.__YN)||{}).ks||{}))'), H.ev('JSON.stringify(Object.keys(((oopStore(window.__YN)||{}).ks||{})["2005"]?.g||{}).length)'));
  process.exit(0); })().catch(e => { console.error(e); process.exit(1); });
