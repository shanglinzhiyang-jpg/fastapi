const { boot, newMgrGame, days } = require('./lib');
(async () => {
  const [a, bfile] = [process.argv[2], process.argv[3] || process.argv[2]]; const out = [];
  for (const f of [a, bfile]) { const { b, p, ev } = await boot(f, { seed: 'det1', det: 1 }); await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await days(p, +(process.argv[4] || 8)); out.push(await ev(`JSON.stringify([CUR_N.S.st, CUR_N.S.done])`)); await b.close(); }
  console.log(out[0] === out[1] ? 'IDENTICAL' : 'DIFF', out[0].slice(0, 100), '|', out[1].slice(0, 100));
})();
