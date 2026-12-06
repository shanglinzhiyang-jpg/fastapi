const { boot, newMgrGame, days } = require('./lib');
(async () => { const [file] = process.argv.slice(2); const B = await boot(file); await newMgrGame(B.p, { team: 'T', league: { T: 1987 } }); await days(B.p, 4);
  const src = require('fs').readFileSync(__dirname + '/off_p0.js', 'utf8'); const m = /const sn = await B\.ev\((`[\s\S]*?`)\);/.exec(src); const expr = eval(m[1]);
  const sn = await B.ev(expr); console.log(JSON.stringify(sn)); await B.b.close(); })();
