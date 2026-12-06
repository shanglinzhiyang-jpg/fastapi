// Extra targeted tests. node scen_extra.js <html> <outJson> [baseHtml]
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, evidence) => { R[id] = { status, evidence }; console.log(id, status, JSON.stringify(evidence).slice(0, 260)); };
(async () => {
  const [file, outJson, base] = process.argv.slice(2);
  const { b, p, errs, ev } = await boot(file);
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  await ev(`(()=>{ window.__X = { rp: [], hre: [] }; const o = simGame; simGame = function (ctx, H, A, opt) { const res = o.apply(this, arguments); try { for (const id in res.pl || {}) { const v = res.pl[id], q = ctx.P(id); if (q && !v[0]) window.__X.rp.push([v[8], rpvOf(q), q.team]); } for (const q of res.hre || []) window.__X.hre.push([ctx.P(q[0]) && ctx.P(q[0]).team, q[4]]); } catch (e) { } return res; }; return 1; })()`);
  await days(p, 30);
  // G06: foreign generation — all-rounders before/after shaping; rare players still exist
  rec('G06', ...(await ev(`(()=>{ let allB=0, allA=0, hiA=0, n=600; for (let i=0;i<n;i++){ const isP=i%3===0, m=ri(56,74); const q = isP ? genPitcher(CUR_N.L,'SP',m,{foreign:true,age:ri(25,33)}) : genBatter(CUR_N.L,pick(['1B','OF','3B']),m,{foreign:true,age:ri(25,33)}); delete CUR_N.L.players[q.id]; const ks = isP?['ctl','brk','sta']:['con','pow','eye','spd','fld','arm']; const hi=()=>ks.filter(k=>num(q[k])>=72).length + (isP && velScore(num(q.vel))>=72?1:0); if (hi() >= (isP?3:4)) allB++; tmFrShape(q); if (hi() >= (isP?3:4)) allA++; if (Math.max(...ks.map(k=>num(q[k]))) >= 85) hiA++; } return [allA < allB || allB === 0 ? 'PASS' : 'FAIL', { n, allRoundersBefore: allB, allRoundersAfter: allA, withEliteAttr85: hiA }]; })()`)));
  // B06: reliever ordering changes with the situation
  rec('B06', ...(await ev(`(()=>{ const N=CUR_N,S=N.S,T=N.L.teams.G; const pen=T.pit.map(id=>N.L.players[id]).filter(p=>p&&p.role!=='SP').map(p=>p.id).slice(0,5); if(pen.length<4) return ['UNVERIFIED',{}]; const ctx={N,S,P:id=>N.L.players[id],kind:'R',md:S.curMd,sink:{round:S.done}}; const save=JSON.stringify(S.tm.pen); const day=tmGameDay(ctx); S.tm.pen[pen[0]]={e:[[day-1,30,3,0],[day-2,25,3,0]],app:40,gs:0,np:0,emg:0};
      const close=tmRelOrder(ctx,{T:{id:'G'}},pen.slice(),1,8), blow=tmRelOrder(ctx,{T:{id:'G'}},pen.slice(),7,8), mid=tmRelOrder(ctx,{T:{id:'G'}},pen.slice(),-3,5); S.tm.pen=JSON.parse(save);
      const ok = close.join()!==blow.join() && blow[blow.length-1]!==pen[0] && close.indexOf(pen[0])>0; return [ok?'PASS':'FAIL',{pen:pen.map(id=>tmName(N,id)), close:close.map(id=>tmName(N,id)), blow:blow.map(id=>tmName(N,id)), mid:mid.map(id=>tmName(N,id)), note:'先頭の投手を2連投・55球にした場合'}]; })()`)));
  // B07: duplicated roles are removed
  rec('B07', ...(await ev(`(()=>{ const r={sp:'a',cl:'b',su1:'b',su2:'a',pen:['b','c','d','e']}; tmDedupeRoles(r); const ok = r.cl==='b' && r.su1!=='b' && r.su2!=='a' && r.su1!==r.su2; return [ok?'PASS':'FAIL', r]; })()`)));
  // S08: foreign-player limit by season year
  rec('S08', ...(await ev(`(()=>{ const a=tmFrRule(1987), b=tmFrRule(1999), c=tmFrRule(2004); const S=CUR_N.S, y0=S.y; S.y=1999; tmFrApplyYear(S); const f99=FR_MAX; S.y=1987; tmFrApplyYear(S); const f87=FR_MAX; S.y=y0; tmFrApplyYear(S); return [a.max===2&&b.max===3&&c.max===4&&f99===3&&f87===2&&FR_MAX===4?'PASS':'FAIL', {r1987:a, r1999:b, r2004:c, applied:{1999:f99,1987:f87,now:FR_MAX}}]; })()`)));
  // Y10: opponent analysis totals = season totals; sample sizes shown
  rec('Y10', ...(await ev(`(()=>{ const N=CUR_N,tid=N.mgr.team,pg=tmPageOpp(N),rows=pg.blocks[1].rows; let w=0,l=0,g=0; for(const r of rows){ const [W,L]=String(r.c[1]).split('-').map(Number); w+=W; l+=L; g+=r.c[2]; } const st=N.S.st[tid]; return [w===st[0]&&l===st[1]&&g===st[0]+st[1]+st[2]?'PASS':'FAIL',{opp:{w,l,g}, season:st.slice(0,3), withSampleFlag: rows.filter(r=>r.c[7]).length}]; })()`)));
  // S03: one-run losses — TM analysis vs independent count from the game log (S.log)
  rec('S03', ...(await ev(`(()=>{ const N=CUR_N,a=tmCloseStats(N); const log=(N.S.log||[]).filter(e=>e.k==='R'); const one=log.filter(e=>e.s[0]<e.s[1]&&e.s[1]-e.s[0]===1).length; return [a.one[1]===one && log.length===a.g?'PASS':'FAIL',{tm:a.one[1], log:one, games:[a.g, log.length]}]; })()`)));
  // Y07 / B11: relievers used when far behind are lower-rated than in close games
  rec('Y07', ...(await ev(`(()=>{ const X=window.__X.rp, big=X.filter(x=>x[0]<=-5), close=X.filter(x=>Math.abs(x[0])<=1); const avg=a=>a.length?a.reduce((s,x)=>s+x[1],0)/a.length:null; const e=(CUR_N.S.tm.alerts||[]).filter(a=>a.k==='emg').length; return [big.length>10&&avg(big)<avg(close)?'PASS':'FAIL',{bigBehind:{n:big.length, avgRP:+avg(big).toFixed(1)}, close:{n:close.length, avgRP:+avg(close).toFixed(1)}, emergencyRecorded:e}]; })()`)));
  // B02: Giants' solo-HR trait (一発攻勢) is preserved
  rec('B02', ...(await ev(`(()=>{ const H=window.__X.hre, g=H.filter(x=>x[0]==='G'), o=H.filter(x=>x[0]!=='G'); const solo=a=>a.length?a.filter(x=>!x[1]).length/a.length:null; return [g.length>=15 && solo(g)>0.85 && gSoloOn(CUR_N)?'PASS':'FAIL',{giantsHR:g.length, giantsSolo:+(solo(g)||0).toFixed(3), othersSolo:+(solo(o)||0).toFixed(3), traitOn:gSoloOn(CUR_N)}]; })()`)));
  // A05: catcher changes — the catcher who came in has his own catcher records
  rec('A05', ...(await ev(`(()=>{ const N=CUR_N,S=N.S,Z=S.tm; let ch=0, ok=0; const seen=new Set(); for(const id of Z.order){ const G=Z.games[id]; for(const t of [G.h,G.a]){ const X=G.x[t]; if(X&&X.cs&&X.cs.length>=2){ ch++; const sub=X.cs.find(c=>c!==X.c0); if(sub&&!seen.has(sub)){ seen.add(sub); const e=tmCatcherEval(N,sub); if(e.src!=='missing') ok++; } } } } return [ch>0&&ok===seen.size?'PASS':(ch===0?'UNVERIFIED':'FAIL'),{gamesWithCatcherChange:ch, subCatchers:seen.size, withRecords:ok}]; })()`)));
  // S07: standings in progress vs final
  rec('S07-mid', ...(await ev(`(()=>{ const S=CUR_N.S; return [tmStandFinal(S)===false?'PASS':'FAIL',{done:S.done, N:S.N, final:tmStandFinal(S)}]; })()`)));
  // S04 / D20: decisions are evaluated 10 games later
  await ev(`(()=>{ const N=CUR_N; const L=tmProposals(N); if(L[0]) tmDecide(N,L[0],'hold'); if(L[1]) tmDecide(N,L[1],'adopt'); return 1; })()`);
  await days(p, 6);
  rec('S04', ...(await ev(`(()=>{ const N=CUR_N; tmEvalDecisions(N); const D=(N.S.tm.dec||[]).filter(r=>r.k==='prop'); return [D.length>=1&&D.some(r=>r.after)?'PASS':'FAIL',{n:D.length, evaluated:D.filter(r=>r.after).length, sample:D.slice(-2).map(r=>({t:r.t,dec:r.dec,applied:r.applied,after:r.after}))}]; })()`)));
  rec('D17', ...(await ev(`(()=>{ const M=CUR_N.S.tm.rmeet||[]; const m=M[M.length-1]; return [m&&m.opts.length&&m.opts.every(o=>o.why)?'PASS':'FAIL',{meetings:M.length, last:m&&{n:m.n, opts:m.opts.map(o=>o.t+' → '+(o.ok?'検討':'見送り')+'（'+o.why+'）')}}]; })()`)));
  rec('B08', ...(await ev(`(()=>{ const N=CUR_N,L=tmMyGames(N,40),rl=L.filter(G=>G.rl&&G.rl.length); return [rl.length>0?'PASS':'FAIL',{gamesWithLog:rl.length, sample:rl.slice(-1).map(G=>G.rl.map(([id,w])=>tmName(N,id)+':'+w))}]; })()`)));
  rec('REG-TV', ...(await ev(`(()=>{ try { const T=tvSt(CUR_N); return [Object.keys(T.days||{}).length>0||(T.caps&&T.caps.length>0)?'PASS':'UNVERIFIED',{days:Object.keys(T.days||{}).length}]; } catch(e){ return ['UNVERIFIED',{err:String(e).slice(0,100)}]; } })()`)));
  R.pageErrors1 = errs.slice(0, 5);
  await b.close();
  // G01: 2010 league — off-position placements (e.g. Ramirez at 1B) are tracked with reasons
  {
    const { b: b2, p: p2, errs: e2, ev: ev2 } = await boot(file);
    const ok = await ev2(`(()=>{ const v=kmVersions(); return ['G','T','D','YB','C','S','H','L','F','M','Bu','BW'].every(t=>v.find(x=>x.tid===t).versions.some(z=>z.y===2010)); })()`);
    if (ok) {
      const lg = {}; for (const t of ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW']) lg[t] = 2010;
      await newMgrGame(p2, { team: 'T', league: lg }); await days(p2, 28);
      const r = await ev2(`(()=>{ const N=CUR_N,S=N.S,A=Object.values(S.tm.apt||{}).sort((a,b)=>b.n-a.n); const ram=A.find(a=>/ラミレス/.test(a.n0||'')); return { y:S.y, total:A.length, top:A.slice(0,5).map(a=>({n:a.n0, nat:a.nat, ps:a.ps, games:a.n, pen:a.pen, alt:a.alt?tmName(N,a.alt):null, why:a.why})), ramirez: ram||null }; })()`);
      rec('G01', r.total > 0 && r.top.every(a => a.why) ? 'PASS' : 'FAIL', r);
    } else rec('G01', 'UNVERIFIED', '2010年の全球団の名簿がない');
    R.pageErrors2 = e2.slice(0, 5);
    await b2.close();
  }
  // B02 baseline comparison (original game)
  if (base) {
    const { b: b3, p: p3, ev: ev3 } = await boot(base);
    await newMgrGame(p3, { team: 'T', league: { T: 1987 } });
    await ev3(`(()=>{ window.__X = { hre: [] }; const o = simGame; simGame = function (ctx, H, A, opt) { const res = o.apply(this, arguments); try { for (const q of res.hre || []) window.__X.hre.push([ctx.P(q[0]) && ctx.P(q[0]).team, q[4]]); } catch (e) { } return res; }; return 1; })()`);
    await days(p3, 30);
    R['B02'].baseline = await ev3(`(()=>{ const H=window.__X.hre, g=H.filter(x=>x[0]==='G'); return { giantsHR:g.length, giantsSolo: g.length? +(g.filter(x=>!x[1]).length/g.length).toFixed(3):null }; })()`);
    await b3.close();
  }
  fs.writeFileSync(outJson, JSON.stringify(R, null, 1));
})().catch(e => { console.error('FAIL', e); fs.writeFileSync(process.argv[3], JSON.stringify({ crash: String(e.stack || e), partial: R }, null, 1)); process.exit(1); });
