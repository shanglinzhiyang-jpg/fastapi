// A08 detail: star-for-prospects refused; but some reasonable package (2–3 of our players) can still acquire stars.
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
(async () => {
  const [file, outJson] = process.argv.slice(2);
  const { b, p, errs, ev } = await boot(file);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await days(p, 12);
  const r = await ev(`(()=>{ const N=CUR_N, me=N.mgr.team, MT=N.L.teams[me], ours=[...MT.bat,...MT.pit].map(id=>N.L.players[id]).filter(p=>p&&p.id!=='ME'&&!(p.inj>0)).sort((a,b)=>ovrOf(b)-ovrOf(a)).slice(0,9);
    const out=[]; for (const ot of ['G','D','YB','C','S']) { const OT=N.L.teams[ot]; const star=[...OT.bat,...OT.pit].map(id=>N.L.players[id]).filter(p=>p&&!(p.inj>0)).sort((a,b)=>ovrOf(b)-ovrOf(a))[0]; if(!star) continue;
      const pros=[...MT.bat,...MT.pit,...MT.fb,...MT.fp].map(id=>N.L.players[id]).filter(p=>p&&p.id!=='ME'&&num(p.age)<=25).sort((a,b)=>kmTV(b)-kmTV(a)).slice(0,2);
      const cheap=trEval(N,me,ot,pros,[star]), orig=_tmTrEval0(N,me,ot,pros,[star]);
      let found=null, tries=0; for (let i=0;i<ours.length&&!found;i++) for (let j=i+1;j<ours.length&&!found;j++) { tries++; const g=[ours[i],ours[j]]; const e=trEval(N,me,ot,g,[star]); if(e.ok) found={give:g.map(shortName), ratio:e.tm&&e.tm.ratio, need:e.tm&&e.tm.need}; for (let k=j+1;k<ours.length&&!found;k++) { tries++; const g3=[ours[i],ours[j],ours[k]]; const e3=trEval(N,me,ot,g3,[star]); if(e3.ok) found={give:g3.map(shortName), ratio:e3.tm&&e3.tm.ratio, need:e3.tm&&e3.tm.need}; } }
      out.push({ star: shortName(star), team: ot, cheapRefused: !cheap.ok, cheapWhy: cheap.why, origAcceptedCheap: orig.ok, acquirableWith: found, tries }); }
    const refused=out.filter(x=>x.cheapRefused).length, orig=out.filter(x=>x.origAcceptedCheap).length, acq=out.filter(x=>x.acquirableWith).length;
    return { status: refused>=Math.ceil(out.length*0.8) && acq>=1 && orig>=out.length-1 ? 'PASS' : 'FAIL', refused, origAccepted: orig, acquirable: acq, n: out.length, cases: out }; })()`);
  fs.writeFileSync(outJson, JSON.stringify({ ...r, pageErrors: errs.slice(0, 3) }, null, 1)); console.log(JSON.stringify(r, null, 1).slice(0, 3000));
  await b.close();
})();
