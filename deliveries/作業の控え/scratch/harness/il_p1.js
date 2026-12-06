// INTERLEAGUE 1.0 P1 tests. node il_p1.js <html> <out.json>
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 700)); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); };
async function fresh(file, team, league, cfg, flags) {
  const B = await boot(file); if (flags) await B.p.evaluate(f => Object.assign(window, f), flags);
  await newMgrGame(B.p, { team, league });
  await B.ev(`(()=>{ const N=CUR_N||window.__game.state.npb; Object.assign(ilCfg(N), ${JSON.stringify(cfg)}); return 1; })()`);
  await days(B.p, 1); return B;
}
(async () => {
  const [file, out] = process.argv.slice(2);
  // ---- Central team (no DH order yet) through an 18-game interleague, adopting EVERY proposal every day ----
  const B = await fresh(file, 'T', { T: 1987 }, { mode: '18', total: 'keep' });
  await B.ev(`(()=>{ const N=CUR_N,K=N.mgr; K.ord={ dh:null, nodh:kmAutoOrder(N,K.team,false) }; kmSetRotation(N,kmRotation(N)); K.cl=kmCloser(N); K.su=kmSetups(N).slice(0,2); return 1; })()`);
  await B.ev(`(()=>{ const f=mgrPickSP; window.__SPLOG={}; mgrPickSP=function(ctx,tid,peek){ const p=f.apply(this,arguments); try{ if(!peek && p && TM_CUR && tid===tmMyTeam(ctx.N)) window.__SPLOG[TM_CUR.gid]=[p.id, num(p.inj)]; }catch(e){} return p; }; return 1; })()`);
  const Rg = await B.ev(`ilRange(CUR_N.S)`);
  const log = [];
  let guard = 0;
  while (guard++ < 300) {
    const d = await B.ev(`CUR_N.S.done`); if (d > Rg.iE + 6) break;
    const injBefore = await B.ev(`(()=>{ const N=CUR_N,T=N.L.teams[N.mgr.team]; return { inj:T.pit.filter(id=>num(N.L.players[id]&&N.L.players[id].inj)>0), n:N.S.tm.order.length }; })()`);
    const m = await B.ev(`(()=>{ const N=CUR_N; const L=tmProposals(N); const il=L.filter(x=>x.il); const res=L.filter(x=>x.act.type!=='fr').map(pr=>{ const r=tmDecide(N,pr,'adopt'); return [pr.act.type, r.st||(r.applied?'applied':'fail'), pr.il?1:0]; }); return { d:N.S.done, il:il.map(x=>x.act.type), res, rot:N.mgr.rot.slice(), keep:tmCfg(N).keep }; })()`);
    await days(B.p, 1);
    m.injStarts = await B.ev(`(()=>{ const N=CUR_N,Z=N.S.tm,my=N.mgr.team, inj=new Set(${JSON.stringify(injBefore.inj)}); const out=[]; for (const id of Z.order.slice(${injBefore.n})) { const G=Z.games[id], X=G&&G.x&&G.x[my]; const q=X&&X.pit.find(r=>r[1]); if (q && inj.has(q[0])) out.push([id,q[0], (window.__SPLOG[id]||[])[1]]); } return out; })()`);
    log.push(m);
  }
  const fin = await B.ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm,my=N.mgr.team,T=N.L.teams[my]; const st={}; const starts=[]; for(const id of Z.order){ const G=Z.games[id]; const X=G&&G.x&&G.x[my]; if(!X) continue; const q=X.pit.find(r=>r[1]); if(q) starts.push([G.d,q[0],id]); }
      const last={}, short=[]; for(const [d,id,gid] of starts){ if(last[id]!=null && d-last[id] < TM_MIN_REST){ const G=Z.games[gid]; const why=(G.c&&G.c[my]&&G.c[my].spWhy)||''; if(!/最も休んだ/.test(why)) short.push([id,d-last[id],why]); } last[id]=d; }
      const injStart = starts.filter(([d,id])=>false).length;
      const a=tmAuditSeason(N); const pa=tmPropAudit(N); const dec=(Z.dec||[]).filter(r=>r.k==='prop'); const ilDec=dec.filter(r=>['ilOrder','ilRot','ilKeep'].includes(r.type)); const by={}; for(const r of ilDec){ const k=r.type+':'+(r.st||r.dec); by[k]=(by[k]||0)+1; }
      // 4 consecutive days / two appearances in a day for relievers
      let tri=0, dh2=0; const dh2L=[]; for (const id of T.pit){ const e=Z.pen[id]; if(!e) continue; const days=[...new Set(e.e.map(x=>x[0]))].sort((x,y)=>x-y); const cnt={}; for(const x of e.e) cnt[x[0]]=(cnt[x[0]]||0)+1; for (const [dd,v] of Object.entries(cnt)) if (v>1) { const emg=(Z.alerts||[]).some(a=>a.k==='emg'&&a.id===id&&a.d==dd); dh2L.push([id,+dd,v,emg?'緊急（記録あり）':'記録なし']); if(!emg) dh2++; } for(let i=3;i<days.length;i++) if(days[i]-days[i-3]===3) tri++; }
      return { starts:starts.length, shortRest:short, rotDup:pa.rotDup, rotLen:pa.rotLen, reversals:pa.reversals, rosterErr:pa.rosterErr, dh2List:dh2L, injAtPick:Object.entries(window.__SPLOG).filter(([g,v])=>v[1]>0), audit:a.ok, ilDecisions:by, tri, dh2, ordDh:(N.mgr.ord.dh||[]).length, keepNow:tmCfg(N).keep, keepDone:Z.ilKeepDone||null }; })()`);
  const dhUse = await B.ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm,my=N.mgr.team; const L=Z.order.map(id=>Z.games[id]).filter(G=>G&&G.c&&G.c[my]&&G.c[my].dh&&TEAM[G.h].lg!==TEAM[G.a].lg); return { dhGames:L.length, fixed:L.filter(G=>G.p&&G.p.src==='fixed').length }; })()`);
  const ilTypes = [...new Set(log.flatMap(m => m.il))];
  const injSnap = log.flatMap(m => m.injStarts || []);
  const injStarts = fin.injAtPick; // 先発を決めた時点で故障中だった投手（判定の根拠）。前日の時点で故障中でも、同じ日の前の節で治っていれば登板できる
  rec('T06', fin.rotDup === 0 && fin.shortRest.length === 0 && injStarts.length === 0 && fin.reversals === 0 && fin.tri === 0 && fin.dh2 === 0 && fin.audit && fin.rosterErr.filter(e => /二重|先発と救援/.test(e)).length === 0 ? 'PASS' : 'FAIL', { meetings: log.length, ilProposalTypes: ilTypes, injuredStarts: injStarts, injuredBeforeDayButHealed: injSnap.filter(x => !(x[2] > 0)), note: '故障した投手がローテの名簿に残っていても、先発には使われない（登板の判定で飛ばす）ことを確認', ...fin });
  rec('IL-AI-EFFECT', fin.ordDh >= 9 && dhUse.dhGames > 0 && dhUse.fixed === dhUse.dhGames && ilTypes.includes('ilOrder') && (fin.keepDone || !ilTypes.includes('ilKeep')) && fin.keepNow !== 'win' ? 'PASS' : 'FAIL', { ilProposalTypes: ilTypes, dhOrderLength: fin.ordDh, ...dhUse, keepNow: fin.keepNow, keepDone: fin.keepDone, decisions: fin.ilDecisions });
  const keep = await B.ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm,c=tmCfg(N); const before=c.keep; const pr={ id:'ilKeep||keep', role:'編成部長', philo:'', k:'ilKeep', t:'試験：勝利優先', why:'試験', act:{ type:'ilKeep', keep:'win', until:S.done, tag:'keep' }, ver: tmRosterVer(N) }; const r=tmDecide(N,pr,'adopt'); const during=c.keep; tmAfterGameHooks(N,S,{gid:'x'},{},{k:'R'}); return { before, applied:r.applied, during, after:c.keep, done:!!Z.ilKeepDone }; })()`);
  rec('IL-KEEP', keep.applied && keep.during === 'win' && keep.after === keep.before && keep.done ? 'PASS' : 'FAIL', keep);
  const t07 = await B.ev(`(()=>{ const N=CUR_N, a=ilLeadAudit(N), X=ilZ(N.S); const sumOuts=Object.values(X.c35||{}).reduce((s,c)=>s+c.outs,0); const il=N.S.tm.order.map(id=>N.S.tm.games[id]).filter(G=>G&&G.k==='R'&&TEAM[G.h].lg!==TEAM[G.a].lg); const pitOuts=il.reduce((s,G)=>s+[G.h,G.a].reduce((t,k)=>t+(G.x[k].pit||[]).reduce((u,q)=>u+q[2],0),0),0); return { ...a, catcherOuts:sumOuts, pitcherOuts:pitOuts }; })()`);
  rec('T07', t07.ok && t07.games >= 108 && t07.recorded === t07.games && t07.missing === 0 && t07.catcherOuts === t07.pitcherOuts ? 'PASS' : 'FAIL', t07);
  const sc = await B.ev(`(()=>{ const N=CUR_N; const s=ilScout(N, 'H'); return { rate:s.rate, h2h:s.h2h, firstSP:s.firstSP.length, notes:s.notes.length, page: richLines(ilPage(N)).length }; })()`);
  rec('IL-SCOUT', Object.values(sc.rate).every(v => v != null && v >= 1 && v <= 99) && ['未確認', '参考程度', '低', '中'].includes(sc.h2h.rel) && sc.page > 40 ? 'PASS' : 'FAIL', sc);
  R.pageErrors1 = B.errs.slice(0, 5); await B.b.close();
  // ---- 1035 off: interleague games are counted as "missing", not 0 ----
  const B2 = await fresh(file, 'H', {}, { mode: '18', total: 'keep' }, { __FD_OFF: 1 });
  const R2 = await B2.ev(`ilRange(CUR_N.S)`); while ((await B2.ev(`CUR_N.S.done`)) < R2.iS + 6) await days(B2.p, 3);
  const off = await B2.ev(`(()=>{ const N=CUR_N, a=ilLeadAudit(N); const t=ilCatcherTab(N); return { ...a, note:t.blocks[0].text.slice(0,120), empty:t.blocks[1].empty, rows:t.blocks[1].rows.length }; })()`);
  rec('T07-1035off', off.games > 0 && off.missing === off.games && off.rows === 0 && /欠測/.test(off.empty) ? 'PASS' : 'FAIL', off);
  await B2.b.close();
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[3], JSON.stringify(R, null, 1)); process.exit(1); });
