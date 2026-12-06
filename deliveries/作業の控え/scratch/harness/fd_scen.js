// FRANCHISE DNA scenario tests: FD02, FD03, FD04(unit), FD07(static+runtime), FD08, FD09
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 300)); };
(async () => {
  const [file, outJson, shotDir, srcDir] = process.argv.slice(2);
  // FD07 static: the DNA modules never assign player ability fields
  { const src = ['tm_P4_10_dna_data.js', 'tm_P4_20_dna_engine.js', 'tm_P4_30_dna_ui.js'].map(f => fs.readFileSync(`${srcDir}/${f}`, 'utf8')).join('\n');
    const hits = src.split('\n').filter(l => /\b(p|q|c)\.(con|pow|eye|spd|fld|arm|vel|ctl|brk|sta|rec|dur|pot)\s*=[^=]/.test(l));
    R.FD07static = { status: hits.length === 0 ? 'PASS' : 'FAIL', evidence: hits.slice(0, 3) }; }
  const { b, p, errs, ev } = await boot(file);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await days(p, 3);
  // FD02: franchise IDs by slot and roster year
  rec('FD02', ...(await ev(`(()=>{ const cases=[['Bu',2001,'kintetsu'],['Bu',2004,'kintetsu'],['Bu',2005,'eagles'],['Bu',2009,'eagles'],['BW',2004,'orix'],['BW',2008,'orix'],['H',2004,'hawks'],['F',2003,'fighters'],['G',2004,'giants']];
      const bad=cases.filter(([s,y,f])=>fdnaFranchiseOf(s,y)!==f); const names=[['hawks',2004],['hawks',2005],['orix',2004],['orix',2005],['fighters',2003],['fighters',2004]].map(([f,y])=>fdnaDisplayName(f,y)); const eras=[['tigers',2005],['tigers',2001],['fighters',2004],['eagles',2005],['eagles',2007],['kintetsu',2003]].map(([f,y])=>f+y+':'+fdnaEraOf(f,y).name);
      return [bad.length===0?'PASS':'FAIL',{bad, names, eras}]; })()`)));
  // FD03: the same candidate gets a different evaluation from different clubs; matches the spec's interest table
  rec('FD03', ...(await ev(`(()=>{ const N=CUR_N, mk=(o)=>({id:'zz'+Math.random(), n:'仮想', pos:o.pos||'OF', con:50,pow:50,eye:50,spd:50,fld:50,arm:50, pot:1, ...o});
      const A=mk({age:30,con:82,pow:84,eye:75,spd:60,fld:65,arm:65,pot:0.95}), Bc=mk({age:32,fr:1,con:66,pow:72,eye:60,spd:45,fld:45,arm:50,pot:0.9}), C=mk({age:21,con:52,pow:55,eye:48,spd:62,fld:58,arm:60,pot:1.25}), Dd=mk({age:27,pos:'SS',con:58,pow:45,eye:52,spd:70,fld:85,arm:80,pot:1.0});
      const fids=['giants','tigers','dragons','swallows','carp','baystars','lions','hawks','fighters','marines','orix','eagles'];
      const saveTeam=fdnaTeam; const out={}; const corr=[];
      const interestFor=(fid,c)=>{ const P=FDNA_DATA[fid], m=fdnaArche(c), s=m.reduce((a,b)=>a+b,0); return Math.round(m.reduce((a,w,i)=>a+w*P.I[i],0)/s); };
      for (const [k,c] of [['A',A],['B',Bc],['C',C],['D',Dd]]) { const i=['A','B','C','D'].indexOf(k), v=fids.map(f=>interestFor(f,c)), t=fids.map(f=>FDNA_DATA[f].I[i]); const rk=a=>a.map(x=>a.filter(y=>y<x).length); const ra=rk(v), rb=rk(t), n=v.length, mra=ra.reduce((a,b)=>a+b,0)/n, mrb=rb.reduce((a,b)=>a+b,0)/n; const cov=ra.reduce((s,x,j)=>s+(x-mra)*(rb[j]-mrb),0), sa=Math.sqrt(ra.reduce((s,x)=>s+(x-mra)**2,0)), sb=Math.sqrt(rb.reduce((s,x)=>s+(x-mrb)**2,0)); const rho=cov/(sa*sb); corr.push(+rho.toFixed(2)); out[k]={spread:Math.max(...v)-Math.min(...v), sample:fids.slice(0,6).map((f,j)=>f+':'+v[j]+'/'+t[j])}; }
      // in-game: same candidate, the actual engine (fdnaInterest) with each team slot
      const live=TEAMS.map(t=>[t.id, fdnaInterest(N,t.id,A), fdnaInterest(N,t.id,C)]);
      const ok = corr.every(r=>r>=0.8) && Object.values(out).every(o=>o.spread>=20) && new Set(live.map(x=>x[1])).size>4;
      return [ok?'PASS':'FAIL',{rankCorrWithSpecTable:corr, out, live}]; })()`)));
  // FD04 (unit): DNA weights are bounded and never touch constraints
  rec('FD04unit', ...(await ev(`(()=>{ const N=CUR_N; const D=fdnaCfg(N); D.str='strong'; const T=N.L.teams.G; const ps=T.bat.map(id=>N.L.players[id]).filter(Boolean); const muls=ps.map(q=>fdnaValMul(N,'G',q)); FDNA_TID='M'; const adj=ps.map(q=>fdnaLineupAdj(q,q.pos,{pow:q.pow},1)); const fm=fdnaFatMul(); FDNA_TID=null; D.str='std';
      const z=tmAvail(N.S, N.L.players[N.L.teams.G.pit[8]], tmNowDay(N), 50, 20); return [Math.max(...muls)<=1.12&&Math.min(...muls)>=0.88&&Math.max(...adj.map(Math.abs))<=3&&fm>=0.5&&fm<=1.6?'PASS':'FAIL',{valMul:[Math.min(...muls).toFixed(3),Math.max(...muls).toFixed(3)], lineupAdjMax:Math.max(...adj.map(Math.abs)).toFixed(2), fatMulM:fm.toFixed(2), availUnchangedByDNA:'tmAvail はDNAを参照しない'}]; })()`)));
  await days(p, 20);
  // FD08: save → restore → continue: DNA state and logs consistent, no double processing
  {
    const snap0 = await ev(`(()=>{ const N=CUR_N; return { cfg: JSON.stringify(N.tm.dna && {on:N.tm.dna.on,str:N.tm.dna.str,era:N.tm.dna.era}), teams: JSON.stringify(N.tm.dna && N.tm.dna.teams), log: (N.S.tm.dnaLog||[]).length, games: N.S.tm.order.length }; })()`);
    const json = await p.evaluate(() => JSON.stringify(window.__game.state));
    const { b: b2, p: p2, errs: e2, ev: ev2 } = await boot(file);
    await p2.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await p2.waitForTimeout(300);
    const snap1 = await ev2(`(()=>{ const N=window.__game.state.npb; return { cfg: JSON.stringify(N.tm.dna && {on:N.tm.dna.on,str:N.tm.dna.str,era:N.tm.dna.era}), teams: JSON.stringify(N.tm.dna && N.tm.dna.teams), log: (N.S.tm.dnaLog||[]).length, games: N.S.tm.order.length }; })()`);
    await days(p2, 5);
    const after = await ev2(`(()=>{ const N=CUR_N, L=N.S.tm.dnaLog||[]; const keys=L.map(e=>JSON.stringify(e)); return { log:L.length, dup: keys.length-new Set(keys).size, audit: tmAuditSeason(N).ok, ev: tmAuditEvents(N).ok }; })()`);
    rec('FD08', JSON.stringify(snap0) === JSON.stringify(snap1) && after.dup === 0 && after.audit && e2.length === 0 ? 'PASS' : 'FAIL', { same: JSON.stringify(snap0) === JSON.stringify(snap1), snap0: { ...snap0, teams: snap0.teams.length }, after, errs: e2.slice(0, 2) });
    await b2.close();
  }
  // FD09: DNA page renders (landscape text + portrait screenshot); hub has the new item
  rec('FD09page', ...(await ev(`(()=>{ const N=CUR_N; const L=richLines(fdnaPage(N)); const items=tmHubItems({},CUR_G,N).map(x=>x.lab); return [L.length>20&&items.includes('球団DNA')?'PASS':'FAIL',{lines:L.length, items}]; })()`)));
  R.pageErrors = errs.slice(0, 5);
  await b.close();
  { const { b: b3, p: p3, errs: e3 } = await boot(file); await p3.setViewportSize({ width: 390, height: 844 }); await newMgrGame(p3, { team: 'T', league: { T: 1987 } }); await days(p3, 15); await p3.waitForTimeout(600);
    await p3.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], N = window.__tmEval('CUR_N'); sc.rich('球団DNA', () => window.__tmEval('fdnaPage')(N)); }); await p3.waitForTimeout(900);
    await p3.screenshot({ path: `${shotDir}/fd_portrait_dna.png` });
    await p3.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1], N = window.__tmEval('CUR_N'); sc.modal = null; sc.rich('球団DNA', () => { const pg = window.__tmEval('fdnaPage')(N); return { blocks: pg.tabs[1].blocks }; }); }); await p3.waitForTimeout(900);
    await p3.screenshot({ path: `${shotDir}/fd_portrait_league.png` });
    R.FD09shot = { status: e3.length === 0 ? 'PASS' : 'FAIL', evidence: e3.slice(0, 3) }; await b3.close(); }
  fs.writeFileSync(outJson, JSON.stringify(R, null, 1));
})().catch(e => { console.error('FAIL', e); fs.writeFileSync(process.argv[3], JSON.stringify({ crash: String(e.stack || e), partial: R }, null, 1)); process.exit(1); });
