// OFFSEASON 2.0 P0 tests. node off_p0.js <html> <out.json>
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 700)); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, out] = process.argv.slice(2);
  const B = await boot(file); await newMgrGame(B.p, { team: 'T', league: { T: 1987 } }); await days(B.p, 6);
  // T01 / T063 / T02
  const tx = await B.ev(`(()=>{ const N=CUR_N,L=N.L; const g=L.teams.G, h=L.teams.H; const a=g.bat[5], b=h.bat[5], c=g.pit[6], d=h.pit[6];
      // T01: put a player already on G onto H as a new registration → rejected
      const t1=offTxCommit(N,{ id:'t01', type:'test', moves:[{ pid:a, from:null, to:'H', list:'bat' }] });
      const w1=offWhere(N,a);
      // T063: 3-player trade; the last registration fails at commit → nobody moves
      const before=JSON.stringify({g:[g.bat,g.pit],h:[h.bat,h.pit]});
      const t3=offTxCommit(N,{ id:'t063', type:'trade', moves:[{pid:a,from:'G',to:'H',list:'bat'},{pid:b,from:'H',to:'G',list:'bat'},{pid:c,from:'G',to:'H',list:'pit'}], fail:()=>{ throw new Error('試験：最後の登録で失敗'); } });
      const after=JSON.stringify({g:[g.bat,g.pit],h:[h.bat,h.pit]});
      // T02: commit the same transaction twice (and pay once)
      const m0=offCash(N,'T'); const t2a=offTxCommit(N,{ id:'t02', type:'trade', moves:[{pid:a,from:'G',to:'H',list:'bat'},{pid:b,from:'H',to:'G',list:'bat'}], pay:[{tid:'T',amt:1e7}] }); const m1=offCash(N,'T');
      const t2b=offTxCommit(N,{ id:'t02', type:'trade', moves:[{pid:a,from:'G',to:'H',list:'bat'},{pid:b,from:'H',to:'G',list:'bat'}], pay:[{tid:'T',amt:1e7}] }); const m2=offCash(N,'T');
      return { t01:t1, t01where:w1, t063:t3, t063same: before===after, t02:[t2a,t2b], money:[m0,m1,m2], aTeam:L.players[a].team, bTeam:L.players[b].team, audit:offAudit(N).ok }; })()`);
  rec('T01', !tx.t01.ok && tx.t01where.length === 1 ? 'PASS' : 'FAIL', { res: tx.t01, where: tx.t01where });
  rec('T063', !tx.t063.ok && tx.t063same ? 'PASS' : 'FAIL', { res: tx.t063, unchanged: tx.t063same });
  rec('T02', tx.t02[0].ok && tx.t02[1].again && tx.money[0] - tx.money[1] === 1e7 && tx.money[1] === tx.money[2] && tx.aTeam === 'H' && tx.bTeam === 'G' && tx.audit ? 'PASS' : 'FAIL', tx);
  // finance T095 / T10 / T11 / T12
  const fin = await B.ev(`(()=>{ const N=CUR_N, K=N.mgr, tid=K.team, F=offFin(N,tid); const m0=K.money; K.money=5e8; F.retain=1e8;
      const r1=offReserve(N,tid,4e8,'試験：FAの予定'); const free=offFree(N,tid); const r2=offReserve(N,tid,1e7,'試験：追加'); const fr=kmFrSign(N,0);
      const rel=offRelease(N,tid,r1.id); const cashAfterRel=K.money, freeAfter=offFree(N,tid);
      const r3=offReserve(N,tid,2e8,'試験：契約'); const s1=offSettle(N,tid,r3.id,'pay-1'); const s2=offSettle(N,tid,r3.id,'pay-1'); const cashAfterPay=K.money;
      const rv=offRecv(N,tid,3e8,'試験：譲渡金'); const cashAfterRecv=K.money; const c1=offCollect(N,tid,rv.id), c2=offCollect(N,tid,rv.id); const cashAfterCollect=K.money;
      const bad=[offReserve(N,tid,NaN,'x').ok, offReserve(N,tid,-5,'x').ok, offReserve(N,tid,1.5,'x').ok];
      F.retain=0; K.money=m0; return { free, r2:r2.ok, r2why:r2.why, fr, cashAfterRel, freeAfter, s1, s2, cashAfterPay, cashAfterRecv, c1, c2, cashAfterCollect, bad }; })()`);
  rec('T095', fin.free === 0 && !fin.r2 && /自由資金/.test(fin.fr || '') && fin.cashAfterRel === 5e8 && fin.freeAfter === 4e8 ? 'PASS' : 'FAIL', fin);
  rec('T12', fin.cashAfterRecv === fin.cashAfterPay && fin.cashAfterCollect === fin.cashAfterPay + 3e8 && fin.c2.again && fin.s2.again && fin.cashAfterPay === 3e8 && fin.bad.every(x => !x) ? 'PASS' : 'FAIL', fin);
  // cases T061 / T101 / T10
  const cs = await B.ev(`(()=>{ const N=CUR_N, tid=N.mgr.team, pid=N.L.teams[tid].bat[3]; N.mgr.money=6e8;
      const r=offReserve(N,tid,1e8,'試験：FA交渉の予約');
      const fa=offCaseNew(N,{ type:'FA交渉', pid, tid, res:r.id }), tr=offCaseNew(N,{ type:'トレード', pid, tid }), wv=offCaseNew(N,{ type:'ウエイバー', pid, tid });
      const ok1=offCaseSet(N,tr.id,'確定','試験'); const ok2=offCaseSet(N,fa.id,'確定','試験'); const ok3=offCaseSet(N,wv.id,'確定','試験');
      const resLeft=Object.keys(offFin(N,tid).res).includes(r.id);
      const dep=offCaseNew(N,{ type:'人的補償', tid, deps:['case:none'] }); const ok4=offCaseSet(N,dep.id,'確定','試験');
      const exp=offCaseNew(N,{ type:'交渉期限の試験', tid, due: tmNowDay(N)-1 }); offCaseDaily(N);
      return { states:[offCases(N).cases[tr.id].st, offCases(N).cases[fa.id].st, offCases(N).cases[wv.id].st], ok:[ok1.ok, ok2.ok, ok3.ok], why:[ok2.why, ok3.why], resReleased:!resLeft, dep:ok4, expired:offCases(N).cases[exp.id].st }; })()`);
  rec('T061', cs.states[0] === '確定' && cs.states[1] === '失効' && cs.states[2] === '失効' && cs.ok[0] && !cs.ok[1] && !cs.ok[2] && !cs.dep.ok && cs.expired === '失効' ? 'PASS' : 'FAIL', cs);
  rec('T10', cs.resReleased ? 'PASS' : 'FAIL', { note: '交渉の失効（同じ選手の別の案件が確定）で資金の予約が解放される', ...cs });
  // rules T062
  const rl = await B.ev(`(()=>{ const N=CUR_N, o=offCfg(N), keep=o.cfg.ruleMode, y=N.S.y, r={};
      o.cfg.ruleMode='modern'; r.modern=offCheck(N,'fa.declare'); r.modernCut=offCheck(N,'salary.cut',{prev:1e8, offer:7.4e7}); r.modernCut2=offCheck(N,'salary.cut',{prev:1.2e8, offer:7.2e7}); r.modernCut3=offCheck(N,'salary.cut',{prev:8e7, offer:5.9e7, consent:true});
      o.cfg.ruleMode='historic'; N.S.y=1987; r.h1987=offCheck(N,'fa.declare'); N.S.y=2010; r.h2010fa=offCheck(N,'fa.declare'); r.h2010cut=offCheck(N,'salary.cut',{prev:1e8, offer:8e7}); N.S.y=y; o.cfg.ruleMode=keep;
      return r; })()`);
  rec('T062', rl.modern.allowed && !rl.h1987.allowed && rl.h1987.reasonCodes.includes('FA制度なし') && rl.h2010fa.allowed && !rl.h2010cut.allowed && rl.h2010cut.missingFields.length > 0 && !rl.modernCut.allowed && rl.modernCut.floor === 7.5e7 && rl.modernCut2.allowed && rl.modernCut2.floor === 7.2e7 && rl.modernCut3.allowed ? 'PASS' : 'FAIL', rl);
  // same name instances T064 / T116
  const sn = await B.ev(`(()=>{ const N=CUR_N, L=N.L, src=L.players[L.teams.G.bat[2]]; const cl=JSON.parse(JSON.stringify(src)); cl.id=newId(L); L.players[cl.id]=cl; cl.team=null;
      const t=offTxCommit(N,{ id:'t064', type:'sign', moves:[{ pid:cl.id, from:null, to:'H', list:'fb' }] });
      N.S.bs[src.id]=N.S.bs[src.id]||newB(); const hr0=num(N.S.bs[src.id][B.HR]);
      const i1=offIdOf(N,src.id), i2=offIdOf(N,cl.id); const t2=offTxCommit(N,{ id:'t064b', type:'trade', moves:[{ pid:cl.id, from:'H', to:'T', list:'fb' }] });
      return { names:[src.n, cl.n], inst:[i1.inst, i2.inst], person:[i1.person, i2.person], teams:[L.players[src.id].team, L.players[cl.id].team], hrKept: num(N.S.bs[src.id][B.HR])===hr0, ok:[t.ok, t2.ok], err:[t.err, t2.err], fullD: offTxCommit(N,{ id:'t064c', type:'trade', moves:[{ pid:cl.id, from:'T', to:'D', list:'fb' }] }) }; })()`);
  rec('T064', sn.names[0] === sn.names[1] && sn.inst[0] !== sn.inst[1] && sn.teams[0] === 'G' && sn.teams[1] === 'T' && sn.hrKept && sn.ok.every(Boolean) ? 'PASS' : 'FAIL', sn);
  // T03: migration on first load + save/reload keeps everything
  const json = await B.p.evaluate(() => JSON.stringify(window.__game.state));
  // T102: year rollover fails half-way → everything restored; then runs once
  const yr = await B.ev(`(()=>{ const N=CUR_N, g=CUR_G, out={games:[],farm:[],notes:[],toasts:[]}; const ages=()=>{ let s=0; for(const t in N.L.teams) for(const id of N.L.teams[t].bat) s+=num(N.L.players[id]&&N.L.players[id].age); return s; };
      const a0=ages(), n0=Object.keys(N.L.players).length; const rd=retireDecide; let calls=0; retireDecide=function(){ if(++calls===30) throw new Error('試験：年度の切り替えの途中で失敗'); return rd.apply(this,arguments); };
      let threw=null; try { yearRollover(g,N,out,N.S.y+1); } catch(e){ threw=String(e.message||e); } retireDecide=rd; const a1=ages(), n1=Object.keys(N.L.players).length;
      return { threw, calls, before:{ages:a0, players:n0}, afterFail:{ages:a1, players:n1}, rollFail:(offCfg(N).rollFail||[]).length }; })()`);
  rec('T102', yr.threw && yr.afterFail.ages === yr.before.ages && yr.afterFail.players === yr.before.players && yr.rollFail >= 1 ? 'PASS' : (yr.threw ? 'FAIL' : 'UNVERIFIED'), { ...yr, note: '年度の切り替えの途中の失敗：名簿・選手の状態が切り替え前に戻る（強制終了の場合はセーブが切り替え前のまま残るため、読み込み後に最初からやり直しになる）' });
  const B2 = await boot(file); await B2.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B2.p.waitForTimeout(300);
  const t03 = await B2.ev(`(()=>{ const N=window.__game.state.npb, o=offCfg(N); return { mig:o.migLog, tx:offTxStore(N).txOrder.length, again:offTxCommit(N,{ id:'t02', type:'trade', moves:[] }).again||false, audit:offAudit(N).ok }; })()`);
  rec('T03', t03.mig && t03.mig.ok && t03.mig.before.players === t03.mig.after.players && t03.again && t03.audit ? 'PASS' : 'FAIL', t03);
  // T04: payroll / unknown salaries are never 0 or NaN in the display
  const t04 = await B2.ev(`(()=>{ const N=window.__game.state.npb; CUR_N=CUR_N||N; const tid=N.mgr.team, p=N.L.players[N.L.teams[tid].bat[0]]; const keep=p.ovr; const pr=offPayroll(N,tid); const lines=richLines(offPage(N)).join('\\n'); return { payroll:pr, nan:/NaN|undefined/.test(lines), unknownShown:/推定/.test(lines) }; })()`);
  rec('T04', !t04.nan && t04.unknownShown && Number.isFinite(t04.payroll.est) ? 'PASS' : 'FAIL', t04);
  // a real off-season: through the end of the season, the off-season and into the next season
  let guard = 0; const y0 = await B2.ev(`(CUR_N||window.__game.state.npb).S.y`);
  while (guard++ < 220) { const s = await B2.ev(`(()=>{ const S=(CUR_N||window.__game.state.npb).S; return { y:S.y, done:S.done }; })()`); if (s.y > y0 && s.done >= 6) break; await days(B2.p, 3); }
  const real = await B2.ev(`(()=>{ const N=CUR_N, o=offCfg(N), a=offAudit(N); const L=o.regLog||[]; const kinds={}; for(const e of L) kinds[e[5]]=(kinds[e[5]]||0)+1; const ev={}; for(const e of L) ev[e[6]]=(ev[e[6]]||0)+1; return { y:N.S.y, audit:a, kinds, byEvent:ev, sample:L.slice(-5), rollFail:(o.rollFail||[]).length }; })()`);
  rec('OFF-REAL', real.audit.ok && Object.keys(real.kinds).length >= 2 && real.y > y0 ? 'PASS' : 'FAIL', real);
  R.pageErrors = [...B.errs, ...B2.errs].slice(0, 5);
  await B.b.close(); await B2.b.close();
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); process.exit(1); });
