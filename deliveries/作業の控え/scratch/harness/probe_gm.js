const { boot, days } = require('./lib'); const fs = require('fs');
(async () => {
  const [file, st] = process.argv.slice(2); const B = await boot(file, { seed: 14 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  for (let i = 0; i < 12; i++) { const s = await B.ev(`(CUR_N||window.__game.state.npb).S.curMd`); if (s >= 108) break; await days(B.p, 1); }
  const r = await B.ev(`(()=>{ const N=CUR_N, my=N.mgr.team, L=offRenList(N), cy=L[0].cy; const b=offBudget(N,my,cy).amt, cm=offCommitted(N,my,cy); const out=[]; for (const r of L) { const before=offCommitted(N,my,cy,r.pid).sum; const x=offRenAuto(N,r.id); out.push({ n:tmName(N,r.pid), basis:offRenBasis(r), acc:r.W&&r.W.acc, room:b-before, meets:r.meet.map(m=>[m.sal,m.res.k,m.res.ctr||0]), cst:r.cst }); } return { b, cm, left:out.filter(o=>o.cst!=='署名').slice(0,8) }; })()`);
  console.log(JSON.stringify(r, null, 0).slice(0, 4000)); await B.b.close();
})();
