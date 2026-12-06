const { boot, days } = require('./lib'); const fs = require('fs');
(async () => {
  const [file, st] = process.argv.slice(2); const B = await boot(file, { seed: 11 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, fs.readFileSync(st, 'utf8')); await B.p.waitForTimeout(300);
  for (let i = 0; i < 12; i++) { const s = await B.ev(`(CUR_N||window.__game.state.npb).S.curMd`); if (s >= 111) break; await days(B.p, 2); }
  const r = await B.ev(`(()=>{ const N=CUR_N, S=N.S, y=S.y, o=offConStore(N); let a=0,b=0,n=0; const rat=[]; const byRole={}; for (const c of Object.values(o.con)) { const x=c.yrs[y], z=c.yrs[y+1]; if (!x||!z||x.sal==null||z.sal==null||z.how!=='更改') continue; a+=x.sal; b+=z.sal; n++; const q=z.sal/x.sal; rat.push(q); const rl=c.rl[y]||'?'; const R=byRole[rl]=byRole[rl]||[0,0,0]; R[0]+=x.sal; R[1]+=z.sal; R[2]++; }
    rat.sort((p,q)=>p-q); const pc=f=>Math.round(rat[Math.floor(rat.length*f)]*1000)/1000; const L=offRenList(N); const gap=L.filter(r=>r.W).map(r=>r.W.acc/r.A.offer).sort((p,q)=>p-q); const pg=f=>Math.round(gap[Math.floor(gap.length*f)]*1000)/1000;
    return { n, ratio:Math.round(b/a*1000)/1000, p10:pc(0.1), p50:pc(0.5), p90:pc(0.9), byRole:Object.fromEntries(Object.entries(byRole).map(([k,v])=>[k,[Math.round(v[1]/v[0]*1000)/1000,v[2]]])), accOverOffer:{ p10:pg(0.1), p50:pg(0.5), p90:pg(0.9), over:gap.filter(x=>x>1).length, n:gap.length } }; })()`);
  console.log(JSON.stringify(r)); await B.b.close();
})();
