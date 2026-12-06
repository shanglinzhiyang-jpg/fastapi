const { boot, days } = require('./lib'); const fs = require('fs');
(async () => {
  const [file, st, md] = process.argv.slice(2); const B = await boot(file, { seed: 21 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  const snap = async (lab) => console.log(lab, JSON.stringify(await B.ev(`(()=>{ const N=CUR_N||window.__game.state.npb, S=N.S, y=S.y, F=offFaY(N,y), o=offFaStore(N); const el=Object.entries(F.elig); return { md:S.curMd, st:F.st, elig:el.length, byRank:el.reduce((m,[,e])=>(m[e.rank]=(m[e.rank]||0)+1,m),{}), ex:el.slice(0,4).map(([id,e])=>[tmName(N,id),TEAM[e.team].short,e.rank,e.yrs,e.conf,e.est,e.route]), decl:Object.entries(F.decl).map(([id,d])=>[tmName(N,id),TEAM[d.team].short,F.elig[id].rank,Math.round(d.mkt/1e4),Math.round(d.stay/1e4),d.dem]), offers:Object.entries(F.offers).map(([id,O])=>[tmName(N,id),Object.entries(O).map(([t,x])=>t+':'+Math.round(x.sal/1e4)+'x'+x.yrs)]), res:Object.entries(F.res).filter(([,r])=>r.how!=='残留（宣言せず）').map(([id,r])=>[tmName(N,id),r.how,r.to,r.sal&&Math.round(r.sal/1e4),r.yrs]), comp:F.comp.map(k=>{const c=offCompCases(N)[k]; return [tmName(N,c.pid),c.to+'->'+c.from,c.rank,c.st,c.prot&&c.prot.length,c.sel&&[c.sel.kind,c.sel.pid&&tmName(N,c.sel.pid),c.sel.amt]];}), svcY:o.svcY, svcN:Object.keys(o.svc).length, audit:offAudit(N), base:F.baseSkipped||null }; })()`)).slice(0, 3500));
  await snap('start');
  for (let i = 0; i < 40; i++) { const s = await B.ev(`(CUR_N||window.__game.state.npb).S.curMd`); if (s >= +md) break; await days(B.p, 1); if ([104,105,106,107,108,110].includes(s)) {} }
  await snap('end');
  console.log('errs', B.errs.slice(0, 5)); await B.b.close();
})();
