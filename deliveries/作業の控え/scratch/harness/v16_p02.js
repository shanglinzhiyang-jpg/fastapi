// v1.6 P0-02 tests. node v16_p02.js <html> <out.json> [mode=all|t06only]
// T04: a pitcher already in the rotation cannot be added again. T05: conflicting proposals adopted back to back stay consistent.
// T06: a season where, every 5 games, the meeting adopts EVERY proposal of a list made at the start of the meeting (stale list on purpose):
//      no rotation double registration, no short-term reversal without an emergency, every decision has a status and a reason.
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 500)); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, out, mode = 'all', every = '5'] = process.argv.slice(2);
  const { b, p, errs, ev } = await boot(file);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  await ev(`(()=>{ const N=CUR_N,K=N.mgr; kmSetRotation(N, kmRotation(N)); K.cl=kmCloser(N); K.su=kmSetups(N).slice(0,2); K.ord.dh=kmAutoOrder(N,K.team,true); K.ord.nodh=kmAutoOrder(N,K.team,false); return 1; })()`);
  await days(p, 12);
  const has16 = await ev(`typeof tmAdopt === 'function'`);
  if (mode !== 't06only') {
    // T04
    const t04 = await ev(`(()=>{ const N=CUR_N,K=N.mgr; const rot0=K.rot.slice(); const pr={ id:'rot|'+rot0[1]+'|'+rot0[0], role:'投手コーチ', philo:'', k:'rot', t:'試験：ローテに同じ投手を追加', why:'試験', act:{type:'rot', out:rot0[1], in:rot0[0]} };
      const r=tmDecide(N, pr, 'adopt'); const direct = (()=>{ kmSetRotation(N, [rot0[0], rot0[0], ...rot0.slice(1)]); const x=K.rot.slice(); kmSetRotation(N, rot0); return x; })();
      return { rot0, after:K.rot, st:r.st||null, applied:r.applied, why:r.stWhy||null, directDup: direct.length - new Set(direct).size, rotDup: K.rot.length-new Set(K.rot).size }; })()`);
    rec('T04', !t04.applied && JSON.stringify(t04.rot0) === JSON.stringify(t04.after) && t04.rotDup === 0 && t04.directDup === 0 ? 'PASS' : 'FAIL', t04);
    // T05: the reported case — two starters replaced by the SAME candidate in one meeting; plus a closer change and its reverse; plus swap+promote on the same player
    const t05 = await ev(`(()=>{ const N=CUR_N,K=N.mgr,T=N.L.teams[K.team],P=id=>N.L.players[id]; const rot0=K.rot.slice();
      const C=(T.fp||[]).map(P).filter(q=>q&&!(num(q.inj)>0)).sort((a,b)=>spvOf(b)-spvOf(a))[0] || T.pit.map(P).find(q=>q&&!rot0.includes(q.id)&&q.id!==K.cl);
      const ver = typeof tmRosterVer==='function' ? tmRosterVer(N) : null;
      const mk=(o,t)=>({ id:'rot|'+o+'|'+C.id, role:'投手コーチ', philo:'', k:'rot', t, why:'試験', act:{type:'rot', out:o, in:C.id}, ver });
      const r1=tmDecide(N, mk(rot0[2],'A→C'), 'adopt'), r2=tmDecide(N, mk(rot0[3],'B→C'), 'adopt');
      const cl0=K.cl, su0=(K.su||[])[0]; const c1={ id:'cl|'+su0+'|', role:'投手コーチ', philo:'', k:'cl', t:'抑え交代', why:'試験', act:{type:'cl', id:su0, out:cl0}, ver: typeof tmRosterVer==='function'?tmRosterVer(N):null };
      const c2={ id:'cl|'+cl0+'|', role:'投手コーチ', philo:'', k:'cl', t:'抑えを戻す', why:'試験', act:{type:'cl', id:cl0, out:su0}, ver: c1.ver };
      const r3=tmDecide(N, c1, 'adopt'), r4=tmDecide(N, c2, 'adopt');
      const err = typeof tmRosterCheck==='function' ? tmRosterCheck(N) : [];
      return { cand:shortName(C), rot0:rot0.map(id=>tmName(N,id)), rot:K.rot.map(id=>tmName(N,id)), rotLen:[rot0.length,K.rot.length], rotDup:K.rot.length-new Set(K.rot).size,
        st:[r1.st||(r1.applied?'applied':'fail'), r2.st||(r2.applied?'applied':'fail'), r3.st||(r3.applied?'applied':'fail'), r4.st||(r4.applied?'applied':'fail')], why:[r2.stWhy, r4.stWhy], cl:[tmName(N,cl0), tmName(N,K.cl)], rosterErr:err }; })()`);
    rec('T05', t05.rotDup === 0 && t05.rotLen[0] === t05.rotLen[1] && t05.st[0] === 'applied' && t05.st[1] !== 'applied' && t05.st[2] === 'applied' && t05.st[3] !== 'applied' && t05.why.every(Boolean) ? 'PASS' : 'FAIL', t05);
  }
  // T06: season with aggressive adoption
  const series = [];
  let guard = 0;
  while (guard++ < 400) {
    const st = await ev(`(()=>{ const S=CUR_N.S; return { done:S.done, N:S.N, g: tmTeamGames(S, CUR_N.mgr.team) }; })()`);
    if (st.done >= st.N) break;
    const m = await ev(`(()=>{ const N=CUR_N,K=N.mgr; const L=tmProposals(N).filter(x=>x.act.type!=='fr'); const res=L.map(pr=>{ const r=tmDecide(N, pr, 'adopt'); return [pr.act.type, r.st||(r.applied?'applied':'fail')]; });
      const rot=K.rot||[]; return { g: tmTeamGames(N.S,K.team), n:L.length, res, rotDup: rot.length-new Set(rot).size, rotLen: rot.length }; })()`);
    series.push(m);
    await days(p, +every);
  }
  const fin = await ev(`(()=>{ const N=CUR_N,Z=N.S.tm,K=N.mgr; const dec=(Z.dec||[]).filter(r=>r.k==='prop');
      const ap=dec.filter(r=>r.applied && r.act && r.act.type!=='rest' && r.act.type!=='penRest');
      const rev=[]; for(let i=0;i<ap.length;i++) for(let j=i+1;j<ap.length;j++){ const a=ap[i].act,b2=ap[j].act; if(ap[j].g-ap[i].g>=10) continue; if (ap[j].stWhy && String(ap[j].stWhy).startsWith('緊急')) continue; if ((b2.in&&b2.in===a.out)||(b2.out&&b2.out===a.in)||(b2.type==='cl'&&a.type==='cl'&&b2.id===a.out)) rev.push([ap[i].t, ap[j].t, ap[j].g-ap[i].g]); }
      const by={}; for(const r of dec){ const k=r.dec==='adopt'?(r.st||(r.applied?'applied':'notApplied')):r.dec; by[k]=(by[k]||0)+1; }
      const noWhy = dec.filter(r=>r.dec==='adopt' && !r.applied && !r.stWhy).length;
      return { decisions:dec.length, status:by, appliedChanges:ap.length, reversals:rev.length, revSample:rev.slice(0,4), noWhy, audit: typeof tmPropAudit==='function'?tmPropAudit(N):null, rot:K.rot.map(id=>tmName(N,id)), rec:N.S.st[K.team] }; })()`);
  const dupMeet = series.filter(x => x.rotDup > 0).length, shrink = series.filter(x => x.rotLen < 5).length;
  rec('T06', has16 && dupMeet === 0 && fin.reversals === 0 && (fin.audit ? fin.audit.reversals === 0 && fin.audit.rotDup === 0 : false) && fin.noWhy === 0 ? 'PASS' : (has16 ? 'FAIL' : 'BASELINE'), { meetings: series.length, meetingsWithRotDup: dupMeet, meetingsRotUnder5: shrink, ...fin });
  R.pageErrors = errs.slice(0, 5);
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
  await b.close();
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); process.exit(1); });
