const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const B = await boot(process.argv[2], { seed: 3 }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(process.argv[3], 'utf8')); await B.p.waitForTimeout(300);
  for (let i = 0; i < 2; i++) await days(B.p, 1);
  console.log(JSON.stringify(await B.ev(`(()=>{ const N=CUR_N,S=N.S; const C=kmFrCands(N); const t=offFmTab(N); return { md:S.curMd, n:C.length, rows:C.map(c=>[c.n,c.fm&&c.fm.mk,c.fm&&c.fm.st,c.fm&&c.fm.asked,tmFrCost(c)]), nan:/NaN|undefined/.test(JSON.stringify(t)), audit:(offAudit(N).err||[]).length }; })()`)), B.errs.slice(0, 3));
  process.exit(0); })();
