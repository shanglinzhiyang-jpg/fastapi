const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
(async () => {
  const [file, outJson] = process.argv.slice(2);
  const { b, p, errs, ev } = await boot(file);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await days(p, 4);
  const set = await ev(`(()=>{ const N=CUR_N,K=N.mgr,T=N.L.teams[K.team],P=id=>N.L.players[id]; K.autoRoster=1;
    const core=tmCore(N,K.team); const p=T.bat.map(P).filter(q=>q&&core.has(q.id)&&q.pos!=='C'&&!(q.inj>0)).sort((a,b)=>bvalOf(b,b.pos)-bvalOf(a,a.pos))[0];
    const f=T.fb.map(P).find(q=>q&&q.pos!=='C'&&!(q.inj>0)); p.inj=6; const msg=kmSwap(N,p.id,f.id); window.__s06=p.id; return {p:shortName(p), farmUp:shortName(f), swap:msg||'ok'}; })()`);
  await ev(`(()=>{ window.__mv=null; const names=['cpuFront','cpuFrontTeam','kmDaily','farmSim','trFixMine','tmPromote','kmSwap','updateRole','playRoundR','processDay','tmRoundEnd','critDaily','frTrim','pnRosterCap','tmFixForeign','evDispatch','deliverMorning'];
    for (const nm of names) { let f; try { f = eval(nm); } catch(e) { continue; } if (typeof f!=='function') continue; const w = function(){ const N=CUR_N, id=window.__s06, T=N&&N.L.teams[N.mgr.team], b0=T&&T.bat.includes(id); const r=f.apply(this,arguments); const b1=T&&T.bat.includes(id); if(!b0&&b1&&!window.__mv) window.__mv={fn:nm, stack:new Error().stack.split(String.fromCharCode(10)).slice(1,6).join(' | ')}; return r; }; try { eval(nm+' = w'); } catch(e) {} } return 1; })()`);
  await days(p, 1);
  const hold = await ev(`(()=>{ const N=CUR_N,id=window.__s06; return {state: tmSeason(N).inj[id] && tmSeason(N).inj[id].st, hold: tmInjHold(N,id,'監督の判断で保留（試験）',120)}; })()`);
  const trace = [];
  for (let i = 0; i < 9; i++) { await days(p, 2); trace.push(await ev(`(()=>{ const N=CUR_N,id=window.__s06,R=tmSeason(N).inj[id],T=N.L.teams[N.mgr.team]; return [R&&R.st, R&&R.hold||'', T.bat.includes(id)?'1軍':'2軍', N.L.players[id].inj]; })()`)); }
  const held = trace.every(t => t[2] === '2軍');
  const reachedCand = trace.some(t => t[0] === 'cand');
  await ev(`(()=>{ const R=tmSeason(CUR_N).inj[window.__s06]; delete R.userHold; delete R.hold; return 1; })()`);
  await days(p, 4);
  const after = await ev(`(()=>{ const N=CUR_N,id=window.__s06,R=tmSeason(N).inj[id],T=N.L.teams[N.mgr.team]; return { st:R&&R.st, why:R&&R.why, in1:T.bat.includes(id), hist:R&&R.hist }; })()`);
  const mv = await ev(`window.__mv`);
  const r = { mv, status: held && reachedCand && after.in1 ? 'PASS' : 'FAIL', set, hold, trace, after, pageErrors: errs.slice(0, 3) };
  fs.writeFileSync(outJson, JSON.stringify(r, null, 1)); console.log(JSON.stringify(r, null, 1).slice(0, 2500));
  await b.close();
})();
