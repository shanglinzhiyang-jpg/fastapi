const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const B = await boot(process.argv[2], { seed: 3 }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(process.argv[3], 'utf8')); await B.p.waitForTimeout(300);
  await days(B.p, 1); await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team; offT3Set(N,my,true,'試験'); const T=N.L.teams[my]; for (const id of [...T.fb.slice(-3),...T.fp.slice(-3)]) offT3Move(N,my,id,true,'試験'); return 1; })()`);
  for (let i = 0; i < 3; i++) await days(B.p, 1);
  console.log(JSON.stringify(await B.ev(`(()=>{ const N=CUR_N,S=N.S,K=offT3(N),my=N.mgr.team; const t=offT3Tab(N); return { md:S.curMd, mine:offT3Ids(N,my).length, H:offT3Ids(N,'H').length, G:offT3Ids(N,'G').length, days:Object.keys(K.t3app).length, farmG:Object.values(S.farm||{}).reduce((s,F)=>s+(F.b?F.b[0]:0),0), dup:(K.t3dup||[]).length, st:Object.keys(K.t3st[String(S.y)]||{}).length, tab:t.blocks.length, audit:(offAudit(N).err||[]).length }; })()`)), B.errs.slice(0, 3));
  process.exit(0); })();
