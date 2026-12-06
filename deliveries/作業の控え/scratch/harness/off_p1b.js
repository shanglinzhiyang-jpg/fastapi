// OFFSEASON 2.0 P1b tests (FA). node off_p1b.js <html> <md100-state.json> <out.json>
const { boot, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 600)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
async function load(file, json, seed) { const B = await boot(file, { seed: seed || 31 }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const N0 = `(CUR_N||window.__game.state.npb)`;
async function untilSt(B, st) { for (let i = 0; i < 60; i++) { const s = await B.ev(`offFaY(${N0},${N0}.S.y).st`); if (s === st) return true; await days(B.p, 1); } return false; }
async function toMd(B, md, y) { for (let i = 0; i < 400; i++) { const s = await B.ev(`(()=>{ const S=${N0}.S; return { y:S.y, md:S.curMd }; })()`); if ((y == null || s.y >= y) && s.md >= md) return s; await days(B.p, 1); } return null; }
(async () => {
  const [file, st, out] = process.argv.slice(2); const json0 = fs.readFileSync(st, 'utf8'); const t0 = Date.now();
  const B = await load(file, json0);
  // ---- T072（前半）：登録日数の重複を除く ／ T13：国内・海外・例外（大学・社会人）・史実準拠 ----
  const t13 = await B.ev(`(()=>{ const N=window.__game.state.npb; CUR_N=N; const S=N.S, y=S.y, o=offFaStore(N), L=N.L, my=N.mgr.team; const src=L.players[L.teams.G.bat[0]];
      const x=L.teams.G.bat[1], d=y*360+100; const keep=o.svc[x]; o.svc[x]={ iv:[[d,d+10,'G'],[d+5,d+20,'G'],[d+21,d+30,'H'],[d+25,d+28,'H']], o:null, t:null }; const dd=offSvcDays(N,x,y); o.svc[x]=keep;
      const real=offSvcDays(N,L.teams.T.bat[0],y), season=o.svcY[y].d1-o.svcY[y].d0+1;
      const mk=(age,joinY,rows,yr)=>{ const q=JSON.parse(JSON.stringify(src)); q.id=newId(L); q.team=null; q.fr=0; delete q.faY; q.age=age; q.joinY=joinY; q.yrs=yr; q.cy=rows.map(r=>({ y:r[0], t:'G', a:(()=>{ const a=newB(); a[B.G]=r[1]; a[B.PA]=r[1]*3; return a; })(), w:1 })); L.players[q.id]=q; return q.id; };
      const rows7=[2009,2010,2011,2012,2013,2014,2015].map(yy=>[yy,100]);
      const col=mk(29,2008,rows7,8), hs=mk(25,2008,rows7,8), full8=mk(26,2008,[2008,...rows7.map(r=>r[0])].map(yy=>[yy,100]),8), short=mk(26,2008,[[2008,100],...rows7.slice(0,6),[2015,90]],8), ovs=mk(27,2007,[2007,2008,...rows7.map(r=>r[0])].map(yy=>[yy,100]),9);
      const s=id=>{ const r=offFaStatus(N,id,2015); return { yrs:r.yrs, dom:r.dom, ovs:r.ovs, need:r.needDom, route:r.route }; };
      const res={ col:s(col), hs:s(hs), full8:s(full8), short:s(short), ovs:s(ovs) }; for (const id of [col,hs,full8,short,ovs]) delete L.players[id];
      const oc=offCfg(N), km=oc.cfg.ruleMode; oc.cfg.ruleMode='historic'; S.y=1990; const h1990=offFaActive(N); S.y=2010; const h2010=offFaActive(N); S.y=y; oc.cfg.ruleMode=km; const mod=offFaActive(N);
      return { dedupe:dd, realDays:real, seasonDays:season, ...res, h1990, h2010, mod }; })()`);
  rec('T13', t13.col.dom && !t13.hs.dom && t13.full8.dom && !t13.short.dom && t13.ovs.ovs && !t13.full8.ovs && t13.col.need === 7 && t13.hs.need === 8 && !t13.h1990 && t13.mod ? 'PASS' : 'FAIL', t13);
  // ---- T14：宣言前の他球団交渉は禁止 ----
  const pre = await B.ev(`(()=>{ const N=CUR_N, S=N.S, my=N.mgr.team; const x=N.L.teams.G.bat[0]; return offFaOffer(N,my,x,1e8,1); })()`);
  await untilSt(B, '資格確定');
  const elig = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, F=offFaY(N,y), my=N.mgr.team; const cpu=Object.entries(F.elig).filter(([,e])=>e.team!==my).map(([id])=>id); const r=offFaOffer(N,my,cpu[0],1e8,1); const mine=Object.entries(F.elig).filter(([,e])=>e.team===my).map(([id,e])=>({ id, n:tmName(N,id), rank:e.rank, yrs:e.yrs, conf:e.conf, est:e.est })); return { n:Object.keys(F.elig).length, cpu0:cpu[0], during:r, mine, md:N.S.curMd }; })()`);
  // 自軍の資格者に残留条件（査定案の1.1倍・2年）を出す
  const stay = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, F=offFaY(N,y), my=N.mgr.team; const out=[]; for (const [id,e] of Object.entries(F.elig)) if (e.team===my) { const K=offFaAsk(N,id); if (!K) continue; out.push([tmName(N,id), offFaStayOffer(N,id,Math.round(K.A.offer*1.1/1e4)*1e4,2)]); } return out; })()`);
  // ---- T11：予算と将来の債務を同時に検証（来季は収まるが再来季で超える提示は不可）・補償金の予約 ----
  await untilSt(B, '交渉');
  const t11 = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, F=offFaY(N,y), my=N.mgr.team, o=offConStore(N); const D=Object.keys(F.decl).filter(id=>F.decl[id].team!==my&&F.elig[id].rank!=='C');
      const x=D[0], K=offFaAsk(N,x), bo=offBudget(N,my,y+1), b0=bo.amt; bo.amt=b0+Math.round(K.ask*2/1e4)*1e4; const b=offFaBudget(N,y,my).amt; const ids=[...N.L.teams[my].bat,...N.L.teams[my].pit].filter(id=>id!=='ME'&&!(typeof offGone==='function'&&offGone(N,id,y))).slice(0,8); const keep=ids.map(id=>[id,JSON.stringify(offCon(N,id).yrs[y+2]||null)]);
      const share=Math.round((b-K.ask*0.5)/ids.length/1e4)*1e4; for (const id of ids) offCon(N,id).yrs[y+2]={ sal:share, g:1, how:'複数年' };
      const r3=offFaOffer(N,my,x,K.ask,3), r1=offFaOffer(N,my,x,K.ask,1); if (r1.ok) offFaWithdraw(N,my,x,'試験');
      for (const [id,j] of keep) { const v=JSON.parse(j); if (v) offCon(N,id).yrs[y+2]=v; else delete offCon(N,id).yrs[y+2]; }
      const m0=N.mgr.money; N.mgr.money=1e6; const rc=offFaOffer(N,my,x,K.ask,1); N.mgr.money=m0; if (rc.ok) offFaWithdraw(N,my,x,'試験'); bo.amt=b0;
      return { x:tmName(N,x), rank:F.elig[x].rank, ask:K.ask, budget:b, r3:{ ok:r3.ok, why:r3.why }, r1:{ ok:r1.ok }, cash:{ ok:rc.ok, why:rc.why } }; })()`);
  rec('T11', !t11.r3.ok && /年の年俸の見込みが予算をこえる/.test(t11.r3.why || '') && t11.r1.ok && !t11.cash.ok && /補償金の予約/.test(t11.cash.why || '') ? 'PASS' : 'FAIL', t11);
  const t14after = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, F=offFaY(N,y), my=N.mgr.team; const und=Object.keys(F.elig).find(id=>!F.decl[id]&&F.elig[id].team!==my); return { undeclared:offFaOffer(N,my,und,1e8,1) }; })()`);
  rec('T14', !pre.ok && !elig.during.ok && /宣言の前/.test(elig.during.why) && !t14after.undeclared.ok ? 'PASS' : 'FAIL', { before: pre, beforeDeclaration: elig.during, undeclaredAfter: t14after.undeclared });
  // 自軍が2人のFA（A・B）を獲得しにいく（補償の試験のため。予算の範囲で）・T073 の3球団の争奪
  const bid = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, F=offFaY(N,y), my=N.mgr.team; const b=offBudget(N,my,y+1); b.amt+=20e8; N.mgr.money=Math.max(N.mgr.money,40e8);
      const D=Object.keys(F.decl).filter(id=>F.decl[id].team!==my&&F.elig[id].rank!=='C').sort((a,c)=>Object.keys(F.offers[c]||{}).length-Object.keys(F.offers[a]||{}).length); const pick=D.slice(0,3); const r=pick.map(id=>{ const K=offFaAsk(N,id); return [tmName(N,id), F.elig[id].rank, offFaOffer(N,my,id,Math.round(K.ask*1.6/1e4)*1e4,4)]; });
      const multi=Object.entries(F.offers).map(([id,O])=>[id,Object.keys(O)]).sort((a,c)=>c[1].length-a[1].length)[0]; return { pick, names:r, multi:{ id:multi[0], n:tmName(N,multi[0]), teams:multi[1] } }; })()`);
  console.log('bid', JSON.stringify(bid).slice(0, 600));
  // T073：最も競合の多い候補だけを先に決着させ、負けた球団の予約が解放されるか
  const t073 = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, F=offFaY(N,y), id='${bid.multi.id}'; const teams=Object.keys(F.offers[id]||{}); const before=teams.map(t=>({ t, rsv:!!(F.rsv[t]&&F.rsv[t][id]), cash:Object.keys(offFin(N,t).res).filter(k=>k.includes(':'+id+':')).length }));
      offFaDecide(N,id); const win=F.res[id]; const after=teams.map(t=>({ t, rsv:!!(F.rsv[t]&&F.rsv[t][id]), cash:Object.keys(offFin(N,t).res).filter(k=>k.includes(':'+id+':')).length, other:Object.entries(F.offers).filter(([k,O])=>k!==id&&O[t]).length }));
      const nb=offFaCpuBid(N); const after2=teams.map(t=>({ t, other:Object.entries(F.offers).filter(([k,O])=>k!==id&&!F.res[k]&&O[t]).length })); return { n:tmName(N,id), teams, before, win, after, newBids:nb, after2, open:Object.keys(F.decl).filter(k=>!F.res[k]).length }; })()`);
  const losers = t073.after.filter(x => !t073.win || x.t !== t073.win.to);
  rec('T073', t073.teams.length >= 3 && t073.win && (t073.win.how === '移籍' || t073.win.how === '宣言残留') && losers.every(x => !x.rsv && !x.cash) && t073.after.every(x => !x.rsv) ? 'PASS' : (t073.teams.length < 3 ? 'UNVERIFIED' : 'FAIL'), t073);
  // T15 の場面：宣言した他球団の選手に、元の球団が最も良い条件（査定の要求の1.8倍・3年）を出す（自然に宣言残留が起きなかったときも検証できるように）
  const t15s = await B.ev(`(()=>{ const N=CUR_N,y=N.S.y,F=offFaY(N,y),my=N.mgr.team; const X=Object.keys(F.decl).find(id=>F.decl[id].team!==my && !F.res[id] && F.elig[id].rank!=='A' && id!=='${bid.multi.id}' && !${JSON.stringify(bid.pick)}.includes(id)); if(!X) return null; const t=F.decl[X].team, K=offFaAsk(N,X); const b=offBudget(N,t,y+1); b.amt+=10e8; if (F.offers[X]&&F.offers[X][t]) offFaWithdraw(N,t,X,'試験'); const sal=Math.round(K.ask*1.8/1e4)*1e4; F.stay[X]=Object.assign({}, F.stay[X]||{}, { sal, yrs:3, by:'試験（元の球団の最良の条件）' }); const r=offFaOffer(N,t,X,sal,3); return { id:X, n:tmName(N,X), team:t, rank:F.elig[X].rank, offer:{ ok:r.ok, why:r.why||'' } }; })()`);
  // 決着まで進める
  await untilSt(B, '決着');
  const fa = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, F=offFaY(N,y), my=N.mgr.team, C=offCompCases(N), tx=offTxStore(N).tx; const res=Object.entries(F.res).map(([id,r])=>[id,r.how,r.to]);
      const stayDecl=res.filter(r=>r[1]==='宣言残留').map(r=>({ n:tmName(N,r[0]), comp:Object.values(C).some(c=>c.pid===r[0]), moved:Object.keys(tx).some(k=>k.startsWith('fa:'+y+':'+r[0]+':')&&tx[k].res.ok) }));
      const nodecl=res.filter(r=>r[1]==='残留（宣言せず）'), nodeclComp=nodecl.filter(r=>Object.values(C).some(c=>c.pid===r[0])).length;
      const mineWon=res.filter(r=>r[2]===my&&r[1]==='移籍').map(r=>r[0]); const cases=F.comp.map(k=>C[k]).filter(c=>c.to===my).map(c=>({ id:c.id, pid:c.pid, rank:c.rank, st:c.st }));
      return { counts:res.reduce((m,r)=>(m[r[1]]=(m[r[1]]||0)+1,m),{}), stayDecl, nodecl:nodecl.length, nodeclComp, mineWon, cases }; })()`);
  const t15r = t15s ? await B.ev(`(()=>{ const N=CUR_N,y=N.S.y,F=offFaY(N,y),C=offCompCases(N),tx=offTxStore(N).tx,id='${t15s.id}',r=F.res[id]; const p=N.L.players[id]; return { how:r&&r.how, to:r&&r.to, team:p&&p.team, comp:Object.values(C).some(c=>c.pid===id), moved:Object.keys(tx).some(k=>k.startsWith('fa:'+y+':'+id+':')&&tx[k].res.ok) }; })()`) : null;
  const forcedOk = t15s && t15s.offer.ok && t15r && t15r.how === '宣言残留' && t15r.team === t15s.team && !t15r.comp && !t15r.moved;
  rec('T15', forcedOk && fa.stayDecl.every(x => !x.comp && !x.moved) ? 'PASS' : (t15s ? 'FAIL' : 'UNVERIFIED'), { scene: t15s, sceneResult: t15r, declaredAndStayed: fa.stayDecl, counts: fa.counts });
  // ---- T16：A/B/C と再取得の補償率・史実準拠 ----
  const t16 = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, my=N.mgr.team, T=N.L.teams[my]; const ids=[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])].filter(id=>!N.L.players[id].fr); const bySal=ids.map(id=>[id,offCon(N,id).yrs[y]?offCon(N,id).yrs[y].sal:-1]).sort((a,b)=>b[1]-a[1]||(a[0]<b[0]?-1:1));
      const rk=[0,2,3,9,10].map(i=>offFaRank(N,bySal[i][0],my).rank); const fr=ids.length<[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])].length?offFaRank(N,[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])].find(id=>N.L.players[id].fr),my).rank:null;
      const A=offCompRule(N,'A',false), Bb=offCompRule(N,'B',false), C=offCompRule(N,'C',false), reA=offCompRule(N,'A',true), reB=offCompRule(N,'B',true);
      const oc=offCfg(N), km=oc.cfg.ruleMode; oc.cfg.ruleMode='historic'; N.S.y=2010; const h=offCompRule(N,'A',false); N.S.y=y; oc.cfg.ruleMode=km;
      return { ranks:rk, foreign:fr, A:[A.money,A.plus,A.protect], B:[Bb.money,Bb.plus], C:C.none?'なし':'?', reA:[reA.money,reA.plus], reB:[reB.money,reB.plus], h2010:h }; })()`);
  rec('T16', t16.ranks.join() === 'A,A,B,B,C' && t16.A.join() === '0.8,0.5,28' && t16.B.join() === '0.6,0.4' && t16.C === 'なし' && t16.reA.join() === '0.6,0.3' && t16.h2010.blocked ? 'PASS' : 'FAIL', t16);
  // ---- T17 / T074：プロテクトの人数・対象外、保護・対象外は選べない ／ T18：二つの補償で同じ選手 ／ T19：補償金の支払と受領 ----
  const t17 = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, my=N.mgr.team, C=offCompCases(N); const cs=Object.values(C).filter(c=>c.to===my&&c.y===y&&c.st==='プロテクト待ち'&&c.pid!=='${bid.multi.id}'); if (!cs.length) return { none:1, all:Object.values(C).map(c=>[c.to,c.from,c.st]) };
      const c=cs[0], pool=offCompPool(N,c), T=N.L.teams[my], all=[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])]; const fr=all.find(id=>N.L.players[id].fr), fa=c.pid;
      const by=pool.map(id=>[id,offCompValue(N,id,c.from)]).sort((a,b)=>b[1]-a[1]).map(x=>x[0]);
      const over=offCompProtect(N,c.id,by.slice(0,29)), withFr=fr?offCompProtect(N,c.id,by.slice(0,27).concat([fr])):{ ok:false, why:'外国人なし' }, withFa=offCompProtect(N,c.id,by.slice(0,27).concat([fa]));
      const okL=by.slice(0,28); const ok1=offCompProtect(N,c.id,okL); const again=offCompProtect(N,c.id,by.slice(1,29));
      for (const x of cs.slice(1)) offCompProtect(N,x.id,okL);
      return { n:cs.length, pool:pool.length, over:{ ok:over.ok, why:over.why }, withFr:{ ok:withFr.ok, why:withFr.why }, withFa:{ ok:withFa.ok, why:withFa.why }, ok1, again:{ ok:again.ok, why:again.why }, ids:cs.map(x=>x.id), prot:okL, fr, fa }; })()`);
  let t18 = null, t19 = null, t074a = null;
  if (!t17.none) {
    t074a = await B.ev(`(()=>{ const N=CUR_N, C=offCompCases(N), c=C['${t17.ids[0]}']; const prot=c.prot[0]; const r1=offCompSelect(N,c.id,'選手',prot); const r2=offCompSelect(N,c.id,'選手','${t17.fa}'); const r3=${t17.fr ? `offCompSelect(N,c.id,'選手','${t17.fr}')` : `{ ok:false, why:'外国人なし（未検証）' }`}; return { protected:{ ok:r1.ok, why:r1.why }, faHimself:{ ok:r2.ok, why:r2.why }, foreign:{ ok:r3.ok, why:r3.why }, st:c.st }; })()`);
    t19 = await B.ev(`(()=>{ const N=CUR_N, C=offCompCases(N), c=C['${t17.ids[0]}']; const cand=offCompCands(N,c.id)[0]; const a0=offCash(N,c.to), b0=offCash(N,c.from); const r=offCompSelect(N,c.id,'選手',cand); const a1=offCash(N,c.to), b1=offCash(N,c.from); const r2=offCompSelect(N,c.id,'金銭'); const a2=offCash(N,c.to), b2=offCash(N,c.from);
        const o=offConStore(N); return { cand:tmName(N,cand), ok:r.ok, why:r.why, sel:c.sel, paid:a0-a1, recv:b1-b0, again:r2.dup||false, after2:[a2-a1,b2-b1], team:N.L.players[cand].team, from:c.from, ledger:[o.comp['compfee:'+c.id+':pay'], o.comp['compfee:'+c.id+':recv']].map(e=>e&&e.amt) }; })()`);
    if (t17.ids.length >= 2) t18 = await B.ev(`(()=>{ const N=CUR_N, C=offCompCases(N), c2=C['${t17.ids[1]}']; const first=C['${t17.ids[0]}'].sel.pid; const r=offCompSelect(N,c2.id,'選手',first); return { first:tmName(N,first), ok:r.ok, why:r.why, st:c2.st }; })()`);
  }
  rec('T17', !t17.none && !t17.over.ok && !t17.withFa.ok && t17.ok1.ok && t17.ok1.n === 28 && !t17.again.ok && (!t17.fr || !t17.withFr.ok) ? 'PASS' : (t17.none ? 'UNVERIFIED' : 'FAIL'), t17);
  rec('T19', t19 && t19.ok && t19.paid > 0 && t19.paid === t19.recv && t19.paid === t19.sel.amt && t19.again && t19.after2.every(v => v === 0) && t19.team === t19.from && t19.ledger[0] === t19.ledger[1] ? 'PASS' : (t19 ? 'FAIL' : 'UNVERIFIED'), t19 || { note: '自軍の補償案件がない' });
  rec('T18', t18 ? (!t18.ok ? 'PASS' : 'FAIL') : 'UNVERIFIED', t18 || { note: '同じ球団の補償案件が2件ない' });
  // ---- T20 / T074（指名権）：指名権補償（カスタムの実験）では人的補償なし・一つの指名権を二重に移せない ----
  const t20 = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, oc=offCfg(N), km=oc.cfg.ruleMode, cu=Object.assign({},oc.cfg.custom); const g=N.L.teams.G.bat[3], h=N.L.teams.H.bat[3];
      oc.cfg.ruleMode='custom'; oc.cfg.custom['comp.pick']=1; const c1=offCompOpen(N,g,'G','H',{ rank:'A', re:false, sal0:1e8 }), c2=offCompOpen(N,h,'C','H',{ rank:'A', re:false, sal0:1e8 });
      const pl=offCompSelect(N,c1.id,'選手',offCompCands(N,c1.id)[0]); const k1=offCompSelect(N,c1.id,'指名権'); const k2=offCompSelect(N,c2.id,'指名権'); const twice=offPickMove(N,c1.sel.pick,'D','試験');
      oc.cfg.ruleMode=km; oc.cfg.custom=cu; const n=N.L.teams.D.bat[4]; const c3=offCompOpen(N,n,'D','S',{ rank:'B', re:false, sal0:8e7 }); const k3=offCompSelect(N,c3.id,'指名権'); const m3=offCompSelect(N,c3.id,'金銭');
      return { pick1:{ pl:{ ok:pl.ok, why:pl.why }, k1:c1.sel, k2:c2.sel }, twice, std:{ pick:{ ok:k3.ok, why:k3.why }, money:m3.ok&&c3.sel.kind }, audit:offFaAudit(N) }; })()`);
  rec('T20', !t20.pick1.pl.ok && t20.pick1.k1 && t20.pick1.k1.kind === '指名権＋金銭' && !t20.std.pick.ok && t20.std.money === '金銭' ? 'PASS' : 'FAIL', t20);
  rec('T074', t074a && !t074a.protected.ok && !t074a.faHimself.ok && (t17.fr ? !t074a.foreign.ok : true) && t20.pick1.k2 && t20.pick1.k2.pick !== t20.pick1.k1.pick && !t20.twice.ok && !t20.audit.err.length ? 'PASS' : 'FAIL', { protectedAndExempt: t074a, pickTwice: t20.twice, picks: [t20.pick1.k1, t20.pick1.k2] });
  // ---- T072：宣言しない残留選手に補償案件なし（登録日数の重複は上で） ----
  rec('T072', t13.dedupe === 31 && t13.realDays <= t13.seasonDays && fa.nodecl > 0 && fa.nodeclComp === 0 ? 'PASS' : 'FAIL', { dedupe: t13.dedupe, realDays: t13.realDays, seasonDays: t13.seasonDays, nondeclared: fa.nodecl, nondeclaredWithComp: fa.nodeclComp });
  const json1 = await B.p.evaluate(() => JSON.stringify(window.__game.state)); await B.b.close();
  // ---- 補償の成立後に再読み込み：二重に移籍・支払しない ----
  const B2 = await load(file, json1, 32);
  const rl = await B2.ev(`(()=>{ const N=window.__game.state.npb; CUR_N=N; const C=offCompCases(N), done=Object.values(C).filter(c=>c.sel); const again=done.map(c=>offCompSelect(N,c.id,'金銭').dup||false); const where=done.filter(c=>c.sel.pid).map(c=>offWhere(N,c.sel.pid).length); return { n:done.length, again:again.every(Boolean), single:where.every(x=>x===1), audit:offAudit(N).err }; })()`);
  rec('COMP-RELOAD', rl.n > 0 && rl.again && rl.single && !rl.audit.length ? 'PASS' : 'FAIL', rl);
  await B2.b.close();
  // ---- 実際のオフ：自然に進めて翌年の開幕後まで（監督は残留条件・補償の選択だけ行う） ----
  const B4 = await load(file, json0, 34); const tr = Date.now();
  await untilSt(B4, '資格確定'); await B4.ev(`(()=>{ const N=CUR_N, y=N.S.y, F=offFaY(N,y), my=N.mgr.team; for (const [id,e] of Object.entries(F.elig)) if (e.team===my) { const K=offFaAsk(N,id); if (K) offFaStayOffer(N,id,K.A.offer,2); } })()`);
  await untilSt(B4, '決着'); const mid = await B4.ev(`(()=>{ const N=CUR_N, y=N.S.y, F=offFaY(N,y); return { counts:Object.values(F.res).reduce((m,r)=>(m[r.how]=(m[r.how]||0)+1,m),{}), moves:Object.entries(F.res).filter(([,r])=>r.how==='移籍').map(([id,r])=>[tmName(N,id),TEAM[F.decl[id].team].short,TEAM[r.to].short,r.sal,r.yrs]), page:richLines(offPage(N)).filter(s=>/NaN|undefined/.test(s)).slice(0,3), pp:richLines(offFaPlayerPage(N,Object.keys(F.decl)[0])).filter(s=>/NaN|undefined/.test(s)).slice(0,3) }; })()`);
  await toMd(B4, 108); await B4.ev(`(()=>{ const N=CUR_N; for (const r of offRenList(N)) offRenAuto(N,r.id); })()`);
  await toMd(B4, 31, (await B4.ev(`${N0}.S.y`)) + 1);
  const real = await B4.ev(`(()=>{ const N=CUR_N, S=N.S, y=S.y, o=offFaStore(N), F=o.fa[String(y-1)], C=Object.values(offCompCases(N)).filter(c=>c.y===y-1); const a=offAudit(N);
      const faCon=Object.entries(F.res).filter(([id,r])=>(r.how==='移籍'||r.how==='宣言残留')&&N.L.players[id]).map(([id,r])=>{ const c=offCon(N,id,false), x=c&&c.yrs[y]; return [tmName(N,id), r.how, x?x.how:'なし', x?x.sal:null, N.L.players[id]?N.L.players[id].team:null, r.to]; });
      return { y, md:S.curMd, counts:Object.values(F.res).reduce((m,r)=>(m[r.how]=(m[r.how]||0)+1,m),{}), comp:C.map(c=>[tmName(N,c.pid),c.to+'→'+c.from,c.rank,c.st,c.sel&&c.sel.kind]), faCon, unres:offRenList(N,true).filter(r=>r.cy===y&&r.cst!=='署名'&&r.cst!=='失効').length, audit:a.err, over:Object.keys(N.L.teams).filter(t=>offRosterN(N,t)>70).map(t=>({ t, n:offRosterN(N,t), log:(offCfg(N).regLog||[]).filter(e=>e[0]>=(y-1)*360+280&&(e[3]===t||e[4]===t)).map(e=>[tmDayLabel(e[0]),e[2],e[3],e[4],e[5],e[6]]) })), page:richLines(offPage(N)).filter(s=>/NaN|undefined/.test(s)).slice(0,3), svc:Object.keys(o.svcY) }; })()`);
  const conOk = real.faCon.every(x => x[2] === 'FA' || x[2] === 'FA残留' || x[4] !== x[5]);
  rec('OFF-P1b-REAL', real.y >= 2005 && !real.audit.length && !real.page.length && !mid.page.length && !mid.pp.length && real.comp.every(c => ['決定', '補償なし'].includes(c[3])) && conOk && real.unres === 0 ? 'PASS' : 'FAIL', { fa: mid, ...real, sec: Math.round((Date.now() - tr) / 1000) });
  R.pageErrors = [...B.errs, ...B2.errs, ...B4.errs].slice(0, 8); R.sec = Math.round((Date.now() - t0) / 1000);
  await B4.b.close(); fs.writeFileSync(out, JSON.stringify(R, null, 1));
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); process.exit(1); });
