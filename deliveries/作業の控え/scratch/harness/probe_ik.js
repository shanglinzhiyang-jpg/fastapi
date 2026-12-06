const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const B = await boot(process.argv[2], { seed: 3 }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(process.argv[3], 'utf8')); await B.p.waitForTimeout(300);
  for (let i = 0; i < 3; i++) await days(B.p, 1);
  console.log(JSON.stringify(await B.ev(`(()=>{ const N=CUR_N,S=N.S; const t=offIkTab(N); return { y:S.y, md:S.curMd, done:S.done, N:S.N, on:offIkOn(N), rules:offIkRules(N,S.y).why, tab:t.blocks.length, roster:offRosterN(N,N.mgr.team), audit:(offAudit(N).err||[]).length }; })()`)), B.errs.slice(0, 3));
  process.exit(0); })();
