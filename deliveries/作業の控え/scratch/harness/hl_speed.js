// ブラウザでの進み方の速さを版ごとに比べる。node hl_speed.js <html> <days>
const { boot, newMgrGame, days } = require('./lib');
(async () => { const [file, nd] = process.argv.slice(2); const B = await boot(file, { seed: 11 });
  await newMgrGame(B.p, { team: 'D', league: {} }); await B.p.waitForTimeout(500);
  const t0 = Date.now(); const out = [];
  for (let i = 0; i < +nd; i += 5) { await days(B.p, 5); out.push(Date.now() - t0); }
  const done = await B.ev('CUR_N.S.done');
  console.log(JSON.stringify({ file: file.split('/').pop(), ms: Date.now() - t0, done, steps: out }));
  await B.b.close(); process.exit(0); })();
