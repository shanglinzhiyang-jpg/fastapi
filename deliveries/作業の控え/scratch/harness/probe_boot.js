const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const B = await boot(process.argv[2], { seed: 3 }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(process.argv[3], 'utf8')); await B.p.waitForTimeout(300);
  for (let i = 0; i < 4; i++) await days(B.p, 1);
  console.log(JSON.stringify(await B.ev(`(()=>{ const N=CUR_N,A=offAdY(N,N.S.y); const t=offAdTab(N); return { md:N.S.curMd, st:A.st, rules:offAdRules(N,N.S.y).ok, tab:t.blocks.length, auto:offAdAuto(N,N.mgr.team,N.S.y) }; })()`)), B.errs.slice(0, 3));
  process.exit(0); })();
