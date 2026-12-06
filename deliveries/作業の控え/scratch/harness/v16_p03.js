// v1.6 P0-03 tests. node v16_p03.js <html> <out.json>
// REPRO: a signing that fails half-way (exception after the base game deleted the cost) — before the fix the candidate lost its cost,
//        and signing it again turned the budget into NaN.
// T12: every candidate shows a number or "費用未確定" on every screen (no NaN, no fake 0). T13: no wrong contract with insufficient funds,
//      a full holding slot, an invalid cost, an invalid budget, or two candidates with the same name.
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 600)); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); };
const SNAP = `window.__v16fr = () => { const N=CUR_N,K=N.mgr,T=N.L.teams[K.team]; return JSON.stringify({ money:K.money, frc:(K.frc||[]).map(c=>[c.id,c.n,c.cost]), fb:T.fb, fp:T.fp, bat:T.bat, pit:T.pit, sign:(N.tm.sign||[]).length }); }; 1`;
(async () => {
  const [file, out] = process.argv.slice(2);
  const { b, p, errs, ev } = await boot(file);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } }); await days(p, 4); await ev(SNAP);
  const v16 = await ev(`typeof tmFrCost === 'function'`);
  // ---- REPRO: exception inside the base signing after the cost was deleted ----
  const repro = await ev(`(()=>{ const N=CUR_N,K=N.mgr; const C=kmFrCands(N); const c=C[0], id=c.id, cost0=c.cost, m0=K.money;
      const an=assignNumber; assignNumber=function(){ throw new Error('試験：背番号の割り当てで失敗'); };
      let msg; try { msg=kmFrSign(N,0); } finally { assignNumber=an; }
      const c2=kmFrCands(N).find(x=>x.id===id), after={ msg, costAfter: c2?c2.cost:'(一覧にない)', moneyAfter:K.money };
      // sign it again (the base game would take "undefined" as the price)
      const k=kmFrCands(N).findIndex(x=>x.id===id); const msg2=k>=0?kmFrSign(N,k):'(no cand)';
      return { cost0, m0, ...after, msg2, moneyAfter2:K.money, moneyIsNumber: Number.isFinite(K.money), signed: !!(N.L.players[id] && N.L.players[id].team===K.team) }; })()`);
  rec('REPRO', v16 ? (Number.isFinite(repro.moneyAfter2) && repro.costAfter === repro.cost0 ? 'PASS' : 'FAIL') : 'BASELINE', repro);
  // fresh game for T12/T13
  await b.close();
  const B2 = await boot(file); const p2 = B2.p, ev2 = B2.ev;
  await newMgrGame(p2, { team: 'T', league: { T: 1987 } }); await days(p2, 25); await ev2(SNAP);
  // ---- T12 ----
  const t12 = await ev2(`(()=>{ const N=CUR_N,K=N.mgr; const C=kmFrCands(N); const bad=[undefined, NaN, -5, 'abc']; const ids=[];
      C.slice(0,4).forEach((c,i)=>{ ids.push([c.n, c.id]); if (i<bad.length) { if (bad[i]===undefined) delete c.cost; else c.cost=bad[i]; } });
      const texts=[];
      try { texts.push(...richLines(tmPageScout(N)).map(String)); } catch(e) { texts.push('scout-err '+e); }
      try { const r=tmReinforceMeeting(N, 999); texts.push(...r.opts.filter(o=>o.k==='fr').map(o=>o.t+' / '+o.why)); } catch(e) { texts.push('meet-err '+e); }
      try { texts.push(...tmProposals(N).filter(x=>x.act.type==='fr').map(x=>x.t+' / '+x.why)); } catch(e) { texts.push('prop-err '+e); }
      // portrait foreign screen: record every string drawn
      const seen=[]; const t0=tx; tx=function(c,s){ seen.push(String(s)); return t0.apply(this,arguments); };
      try { const cv=document.createElement('canvas'); cv.width=400; cv.height=2400; const sc=window.__game.stack[window.__game.stack.length-1]; kmFrDraw(cv.getContext('2d'), sc, N, 0, 0, 380, ()=>{}); } catch(e) { seen.push('draw-err '+e); } finally { tx=t0; }
      texts.push(...seen.filter(s=>/円|費用|契約|資金/.test(s)));
      const nan=texts.filter(s=>/NaN/.test(s)), undecided=texts.filter(s=>/費用未確定/.test(s)).length;
      const zero=texts.filter(s=>/(^|[^0-9])0万円/.test(s));
      // signing a candidate with a broken cost
      const m0=K.money, r1=kmFrSign(N,0), r2=kmFrSign(N,1), r3=kmFrSign(N,2), r4=kmFrSign(N,3);
      return { nan, undecided, zero, sample: texts.filter(s=>/円|未確定/.test(s)).slice(0,10), refuse:[r1,r2,r3,r4], moneySame: K.money===m0, ids }; })()`);
  rec('T12', v16 && t12.nan.length === 0 && t12.undecided >= 4 && t12.zero.length === 0 && t12.moneySame && t12.refuse.every(Boolean) ? 'PASS' : (v16 ? 'FAIL' : 'BASELINE'), t12);
  // ---- T13 ----
  const B3 = await boot(file); const p3 = B3.p, ev3 = B3.ev;
  await newMgrGame(p3, { team: 'T', league: { T: 1987 } }); await days(p3, 25); await ev3(SNAP);
  const t13 = await ev3(`(()=>{ const N=CUR_N,K=N.mgr,T=N.L.teams[K.team],P=id=>N.L.players[id]; const C=kmFrCands(N), out={};
      const same=(f)=>{ const s0=__v16fr(); const r=f(); return { msg:r, unchanged: __v16fr()===s0 }; };
      // (a) insufficient funds
      const m0=K.money; K.money=num(C[0].cost)-1; out.funds=same(()=>kmFrSign(N,0)); K.money=m0;
      // (b) invalid budget
      K.money=NaN; out.nanMoney=same(()=>kmFrSign(N,0)); K.money=m0;
      // (c) invalid cost
      const c0=C[0].cost; C[0].cost='x'; out.badCost=same(()=>kmFrSign(N,0)); C[0].cost=c0;
      // (d) full holding slot: add foreign players to the farm until 8
      const added=[]; const hold=()=>[...T.bat,...T.pit,...T.fb,...T.fp].map(P).filter(q=>q&&q.fr).length;
      for (let i=0; hold()<8 && i<10; i++) { const q=genBatter(N.L,'OF',55,{foreign:true,age:28}); q.team=K.team; N.L.players[q.id]=q; T.fb.push(q.id); added.push(q.id); }
      out.holdFull=same(()=>kmFrSign(N,0)); out.holdCount=hold();
      for (const id of added) { T.fb.splice(T.fb.indexOf(id),1); delete N.L.players[id]; }
      // (e) same name: two candidates called ターナー with different roles and costs; sign the second by ID
      const A=C[2], Bc=C[3]; A.n='ターナー'; Bc.n='ターナー'; const costA=A.cost, costB=Bc.cost, idA=A.id, idB=Bc.id; const mB=K.money;
      const labels=[tmFrLabel(N,A), tmFrLabel(N,Bc)];
      const k=tmFrIdx(N, idB); const msg=kmFrSign(N,k);
      const left=kmFrCands(N).find(x=>x.id===idA);
      out.sameName={ labels, msg, signedB: !!(P(idB)&&P(idB).team===K.team), notSignedA: !(P(idA)&&P(idA).team===K.team), moneyDrop: mB-K.money, costB, otherCostKept: left?left.cost===costA:false };
      return out; })()`);
  const okNo = x => x.msg && x.unchanged;
  rec('T13', v16 && okNo(t13.funds) && okNo(t13.nanMoney) && okNo(t13.badCost) && okNo(t13.holdFull) && t13.sameName.msg === '' && t13.sameName.signedB && t13.sameName.notSignedA && t13.sameName.moneyDrop === t13.sameName.costB && t13.sameName.otherCostKept && t13.sameName.labels[0] !== t13.sameName.labels[1] ? 'PASS' : (v16 ? 'FAIL' : 'BASELINE'), t13);
  R.pageErrors = [...errs, ...B2.errs, ...B3.errs].slice(0, 5);
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
  await B2.b.close(); await B3.b.close();
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); process.exit(1); });
