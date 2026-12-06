const { boot, days } = require('./lib'); const fs = require('fs');
(async () => { const B = await boot(process.argv[2], { seed: 61 }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(process.argv[3], 'utf8')); await B.p.waitForTimeout(300);
  for (let i = 0; i < 6; i++) await days(B.p, 1);
  console.log(JSON.stringify(await B.ev(`(()=>{ const N=CUR_N,S=N.S; const R=hrpRecs(N,S.y).filter(r=>r[20]); const out=[]; for (const r of R) { const c=N.L.players[r[20]]; if (c&&c.pos!=='C') { const G=S.tm&&S.tm.games[r[0]]; const tid=N.L.players[r[7]].team; const X=G&&G.x&&G.x[tid]; out.push({ c:tmName(N,r[20]), pos:c.pos, team:c.team===tid, c0:X&&X.c0&&tmName(N,X.c0), cs:X&&X.cs&&X.cs.map(id=>tmName(N,id)), subs:X&&X.subs&&X.subs.filter(s=>s[1]==='C').map(s=>tmName(N,s[0])), inn:r[2] }); } } return out.slice(0,6); })()`)));
  process.exit(0); })();
