// OFFSEASON 2.0 P1a tests (contracts / renewal). node off_p1a.js <html> <md105-state.json> <out.json>
const { boot, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 600)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
async function load(file, json, seed) { const B = await boot(file, { seed: seed || 11 }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
async function toMd(B, md, y) { for (let i = 0; i < 400; i++) { const s = await B.ev(`(()=>{ const S=(CUR_N||window.__game.state.npb).S; return { y:S.y, md:S.curMd }; })()`); if ((y == null || s.y >= y) && s.md >= md && (y == null || s.y > y - 1)) return s; await days(B.p, 1); } return null; }
async function toDay(B, day) { let last=''; for (let i = 0; i < 200; i++) { const d = await B.ev(`tmNowDay(CUR_N||window.__game.state.npb)`); const s = await B.ev(`(()=>{ const N=CUR_N||window.__game.state.npb, p=N.L.players[window.__Q||'p77']; return [N.S.curMd, !!p, p&&p.team, (offP2(N).rel[window.__Q||'p77']||{}).st||null, p&&(p.hx||[]).slice(-1)]; })()`); const k=JSON.stringify(s); if (k!==last) { console.log('DBG', d, k); last=k; } if (d >= day) return d; await days(B.p, 1); } return null; }
(async () => {
  const [file, st, out] = process.argv.slice(2); const json0 = fs.readFileSync(st, 'utf8'); const t0 = Date.now();
  const B = await load(file, json0);
  // ---- 準備（11月中旬の前）：複数年契約・オプション・境界の年俸・出来高・CPUの複数年 ----
  const sel = await B.ev(`(()=>{ const N=window.__game.state.npb; CUR_N=N; const S=N.S, y=S.y, my=N.mgr.team, T=N.L.teams[my], o=offConStore(N);
      const pa=id=>num(S.bs[id]&&S.bs[id][B.PA]); const fa=id=>{ try { return typeof offFaStatus==='function'&&offFaStatus(N,id).dom; } catch(e){ return false; } }; const regs=[...T.bat,...(T.fb||[])].filter(id=>id!=='ME'&&N.L.players[id].pos!=='C'&&!fa(id)).sort((a,b)=>pa(b)-pa(a));
      const M5=regs[2], O1=regs[3], F1=regs[4], F2=regs[5], F3=regs[6], I1=T.pit[0], I2=T.pit[1]; const C5=N.L.teams[my==='G'?'D':'G'].bat.slice().sort((a,b)=>pa(b)-pa(a))[0];
      const poor=id=>{ const a=S.bs[id]; a[B.H]=Math.round(a[B.AB]*0.13); a[B.D]=0; a[B.T]=0; a[B.HR]=0; a[B.BB]=Math.round(a[B.PA]*0.02); a[B.HBP]=0; a[B.SB]=0; a[B.WPA]=-3; a[B.RE24]=-25; };
      for (const [id,amt] of [[M5,2e8],[C5,3e8]]) { const c=offCon(N,id); for (let k=-2;k<=2;k++) c.yrs[y+k]={ sal:amt, g:1, how:'複数年' }; poor(id); }
      const co=offCon(N,O1); co.yrs[y]={ sal:1e8, g:1, how:'複数年' }; co.opt=[{ y:y+1, sal:1.5e8, by:'球団', st:'未行使' }];
      offCon(N,F1).yrs[y]={ sal:1e8, g:1, how:'更改' }; offCon(N,F2).yrs[y]={ sal:1.2e8, g:1, how:'更改' }; offCon(N,F3).yrs[y]={ sal:8e7, g:1, how:'更改' };
      offCon(N,I1).inc=[{ id:'inc:'+I1+':'+y, y, k:'G', th:1, amt:1e7 }]; offCon(N,I2).inc=[{ id:'inc:'+I2+':'+y, y, k:'G', th:999, amt:1e7 }]; if (o.p1.inc) delete o.p1.inc[y];
      return { y, my, md:S.curMd, M5, O1, F1, F2, F3, I1, I2, C5, names:[M5,O1,F1,F2,F3,I1,I2,C5].map(id=>tmName(N,id)) }; })()`);
  console.log('setup', sel);
  const y = sel.y, s111 = await toMd(B, 111);
  // ---- T05：1億円ちょうど25%・超40% ----
  const t05 = await B.ev(`(()=>{ const N=CUR_N, R=offRen(N), y=${y}, k=id=>offRenKey(id,y+1), r1=R[k('${sel.F1}')], r2=R[k('${sel.F2}')], r3=R[k('${sel.F3}')];
      const below1=offRenOffer(N,r1.id,{ sal:7.49e7 }), below2=offRenOffer(N,r2.id,{ sal:7.19e7 });
      return { floors:[r1.A.floor, r2.A.floor, r3.A.floor], lims:[r1.A.lim, r2.A.lim, r3.A.lim], prev:[r1.A.S0, r2.A.S0, r3.A.S0], below1, below2, ck:[offCheck(N,'salary.cut',{prev:1e8,offer:7.5e7}).allowed, offCheck(N,'salary.cut',{prev:1e8,offer:7.49e7}).allowed, offCheck(N,'salary.cut',{prev:1.2e8,offer:7.2e7}).allowed, offCheck(N,'salary.cut',{prev:1.2e8,offer:7.19e7}).allowed] }; })()`);
  rec('T05', t05.floors[0] === 7.5e7 && t05.floors[1] === 7.2e7 && t05.floors[2] === 6e7 && !t05.below1.ok && !t05.below2.ok && t05.ck.join() === 'true,false,true,false' ? 'PASS' : 'FAIL', t05);
  // ---- T06：同意なしの超過減俸は締結できない（同意を求めても拒否なら締結しない） ----
  const t06 = await B.ev(`(()=>{ const N=CUR_N, y=${y}; const L=offRenList(N).filter(r=>r.cst==='未提示'&&r.W&&!['球団愛','家族・地域','功労重視'].includes(r.W.type)&&r.W.acc>=r.A.lim&&r.A.lim-1e6>=r.A.min);
      if (!L.length) return { none:1 }; const r=L[0]; const noC=offRenOffer(N,r.id,{ sal:r.A.lim-1e6 }); const withC=offRenOffer(N,r.id,{ sal:r.A.lim-1e6, consent:1 });
      return { pid:r.pid, n:tmName(N,r.pid), type:r.W.type, lim:r.A.lim, acc:r.W.acc, noC:{ ok:noC.ok, why:noC.why }, withC:withC.ok?withC.res:withC, cst:r.cst, sal:offSal(N,r.pid,y+1)===undefined?'未契約':offSal(N,r.pid,y+1), audit:offConAudit(N).err }; })()`);
  rec('T06', !t06.none && !t06.noC.ok && t06.withC.k === '拒否' && t06.cst !== '署名' && t06.sal === '未契約' && !t06.audit.length ? 'PASS' : (t06.none ? 'UNVERIFIED' : 'FAIL'), t06);
  // ---- T07 / T070：複数年契約の保証年度を上書きしない・不振でも保証は減らない・オプション未行使は保証に入れない ----
  const t07 = await B.ev(`(()=>{ const N=CUR_N, y=${y}, R=offRen(N), my='${sel.my}'; const m=offCon(N,'${sel.M5}'), c=offCon(N,'${sel.C5}'), o1=offCon(N,'${sel.O1}');
      const over=offConSet(N,'${sel.M5}',y+1,{ sal:1e8, how:'更改' }); const A=offAssess(N,'${sel.M5}');
      const g1=offCommitted(N,my,y+1).gsum; const keep=o1.opt; o1.opt=[]; const g2=offCommitted(N,my,y+1).gsum; o1.opt=keep;
      return { m5case:!!R[offRenKey('${sel.M5}',y+1)], m5:[m.yrs[y+1], m.yrs[y+2]], m5score:A.score, m5cur:A.cur, m5bat:A.axes.find(x=>x.k==='bat').qa, m5rawIfRenewed:A.raw, over:{ ok:over.ok, why:over.why }, c5:[c.yrs[y+1], c.yrs[y+2]], o1case:!!R[offRenKey('${sel.O1}',y+1)], o1opt:o1.opt, o1next:o1.yrs[y+1]||null, gsumWithOpt:g1, gsumNoOpt:g2 }; })()`);
  rec('T07', !t07.m5case && t07.m5[0].sal === 2e8 && t07.m5[1].sal === 2e8 && !t07.over.ok && t07.c5[0].sal === 3e8 && t07.c5[0].how === '複数年' ? 'PASS' : 'FAIL', t07);
  rec('T070', t07.m5bat < 25 && t07.m5cur < t07.m5score && t07.m5[0].sal === 2e8 && t07.m5[1].sal === 2e8 && t07.o1case && t07.o1opt[0].st === '未行使' && !t07.o1next && t07.gsumWithOpt === t07.gsumNoOpt ? 'PASS' : 'FAIL', t07);
  // ---- T08：出来高 未達0・達成で1回だけ ----
  const t08 = await B.ev(`(()=>{ const N=CUR_N, y=${y}, o=offConStore(N); const a=o.comp['inc:${sel.I1}:'+y+':pay'], b=o.comp['inc:${sel.I2}:'+y+':pay']; const again=offIncPay(N); return { met:a, unmet:b, again, n:Object.keys(o.comp).filter(k=>k.startsWith('inc:')).length }; })()`);
  rec('T08', t08.met && t08.met.amt === 1e7 && t08.met.st === '支払' && t08.unmet && t08.unmet.amt === 0 && t08.unmet.st === '未達' && t08.again === 0 ? 'PASS' : 'FAIL', t08);
  // ---- T065：50打席のOPS1.2と600打席の同じ成績は同額にならない・比較対象0人でもNaNなし ----
  const t065 = await B.ev(`(()=>{ const N=CUR_N, S=N.S, y=${y}, my='${sel.my}', L=N.L, src=L.players[L.teams[my].bat[0]]; const mk=(m)=>{ const q=JSON.parse(JSON.stringify(src)); q.id=newId(L); q.cy=[]; q.hx=[]; q.yrs=5; q.pos='1B'; L.players[q.id]=q; q.team=my; const a=newB(); a[B.G]=Math.round(12*m); a[B.PA]=50*m; a[B.AB]=44*m; a[B.H]=17*m; a[B.D]=4*m; a[B.HR]=4*m; a[B.BB]=6*m; a[B.R]=8*m; a[B.RBI]=10*m; S.bs[q.id]=a; const c=offCon(N,q.id); c.yrs[y]={ sal:5e7, g:1, how:'更改' }; return q.id; };
      const a=mk(1), b=mk(12); const A=offAssess(N,a), Bb=offAssess(N,b); const ax=(X,k)=>X.axes.find(x=>x.k===k);
      const o=offConStore(N), keep=o.con; o.con={}; const Z=offAssess(N,L.teams[my].pit[3]); o.con=keep;
      for (const id of [a,b]) { delete L.players[id]; delete S.bs[id]; delete o.con[id]; }
      return { bat50:{ q:ax(A,'bat').q, qa:ax(A,'bat').qa, n:ax(A,'bat').n }, bat600:{ q:ax(Bb,'bat').q, qa:ax(Bb,'bat').qa, n:ax(Bb,'bat').n }, score:[A.score, Bb.score], offer:[A.offer, Bb.offer], zero:{ how:Z.M.how, offer:Z.offer, raw:Z.raw, finite:Number.isFinite(Z.offer) } }; })()`);
  rec('T065', t065.bat50.qa < t065.bat600.qa && t065.offer[0] < t065.offer[1] && /比較対象なし/.test(t065.zero.how) && t065.zero.finite ? 'PASS' : 'FAIL', t065);
  // ---- T066：手修正しても元の査定が残る（同じ入力で再現）・守備指標なしでも守備0点にしない ----
  const t066 = await B.ev(`(()=>{ const N=CUR_N, S=N.S, y=${y}; const r=offRenList(N).find(r=>r.cst==='未提示'&&r.A.offer!=null); const orig=r.A.offer; const m=offRenModify(N,r.id,orig*1.1,'功労への配慮'); const again=offAssess(N,r.pid);
      const my='${sel.my}', T=N.L.teams[my]; const d=T.bat.find(id=>id!=='ME'&&['2B','SS','3B','OF'].includes(N.L.players[id].pos)&&Object.keys(S.fs).some(k=>k.startsWith(id+'@'))&&num(S.bs[id]&&S.bs[id][B.PA])>=200);
      const keep={}; for (const k of Object.keys(S.fs)) if (k.startsWith(d+'@')) { keep[k]=S.fs[k]; delete S.fs[k]; } const A=offAssess(N,d); for (const k in keep) S.fs[k]=keep[k];
      const def=A.axes.find(x=>x.k==='def'), okw=A.axes.filter(x=>x.ok&&x.w>0), zero=okw.reduce((s,x)=>s+x.qa*x.w,0)/A.axes.filter(x=>x.w>0).reduce((s,x)=>s+x.w,0);
      return { pid:r.pid, orig, after:r.A.offer, mod:r.mod, reassess:again.offer, defPlayer:tmName(N,d), def:{ ok:def.ok, w:def.w, w2:def.w2, why:def.why }, w2sum:Math.round(A.axes.reduce((s,x)=>s+x.w2,0)*10)/10, cur:A.cur, zeroScore:Math.round(zero*10)/10 }; })()`);
  rec('T066', t066.after === t066.orig && t066.mod.before === t066.orig && t066.mod.after > t066.orig && t066.reassess === t066.orig && !t066.def.ok && t066.def.w2 === 0 && Math.abs(t066.w2sum - 100) < 0.5 && t066.cur > t066.zeroScore ? 'PASS' : 'FAIL', t066);
  // ---- T067：控え捕手（200打席未満）の守備・配球が反映・二重加点なし ----
  const t067 = await B.ev(`(()=>{ const N=CUR_N, S=N.S, lead=(S.leadV2&&S.leadV2.catchers)||{}; const c=Object.keys(S.bs).filter(id=>id!=='ME'&&N.L.players[id]&&N.L.players[id].pos==='C'&&num(S.bs[id][B.PA])<200&&S.fs[id+'@C']&&lead[id]&&num(lead[id].calls)>=50).sort((a,b)=>num(lead[b].calls)-num(lead[a].calls))[0];
      if (!c) return { none:1 }; const A=offAssess(N,c); const g=k=>A.axes.find(x=>x.k===k); return { n:tmName(N,c), pa:num(S.bs[c][B.PA]), role:A.role, sub:A.sub, calls:num(lead[c].calls), opp:g('opp'), lead:g('lead'), arm:g('arm'), w2sum:Math.round(A.axes.reduce((s,x)=>s+x.w2,0)*10)/10, leadAxes:A.axes.filter(x=>x.k==='lead').length, keys:A.axes.map(x=>x.k) }; })()`);
  rec('T067', t067.none ? 'UNVERIFIED' : (t067.role === 'cat' && t067.opp.ok && t067.opp.w2 > 0 && t067.lead.ok && t067.lead.w2 > 0 && Math.abs(t067.w2sum - 100) < 0.5 && t067.leadAxes === 1 && new Set(t067.keys).size === t067.keys.length ? 'PASS' : 'FAIL'), t067);
  // ---- T068：同じ提示を20回くり返しても合意しない・予算超過は承認なしに契約しない ----
  const t068 = await B.ev(`(()=>{ const N=CUR_N, y=${y}, my='${sel.my}', o=offConStore(N); const elig=id=>{ const p=N.L.players[id]; return p&&!p.fr&&ovrOf(p)>=68&&num(p.age)>=24&&num(p.age)<=32&&Math.max(num(p.yrs),num(p.age)-22)>=6; };
      const C=offRenList(N).filter(r=>r.cst==='未提示'&&r.A.offer!=null&&r.W.acc>r.A.offer*1.05).sort((a,b)=>(elig(b.pid)?1:0)-(elig(a.pid)?1:0)); const q=C[0]; const res=[]; for (let i=0;i<20;i++) { const x=offRenOffer(N,q.id,{ sal:q.A.offer }); res.push(x.ok?{ k:x.res.k, ctr:x.res.ctr||null }:{ ng:x.why }); }
      const Z=offRenList(N).find(r=>r.cst==='未提示'&&r.A.offer!=null&&r.W.wish>r.A.S0&&r.pid!==q.pid); const key=my+':'+(y+1); const sum=offCommitted(N,my,y+1).sum; o.pay[key]={ amt:sum-5e8, src:'試験' }; N.mgr.trust=0;
      const z1=offRenOffer(N,Z.id,{ sal:Z.W.wish }); const zSt1=Z.cst, zSal1=offSal(N,Z.pid,y+1); const z2=offRenApprove(N,Z.id); const zSt2=Z.cst, zSal2=offSal(N,Z.pid,y+1);
      o.pay[key]={ amt:sum+1e9, src:'試験' }; const z3=offRenOffer(N,Z.id,{ sal:Z.W.wish }); delete o.pay[key];
      return { q:{ pid:q.pid, n:tmName(N,q.pid), elig:elig(q.pid), offer:q.A.offer, acc:q.W.acc, cst:q.cst, sal:offSal(N,q.pid,y+1)===undefined?'未契約':'?' }, res, z:{ pid:Z.pid, wish:Z.W.wish, r1:z1.ok?z1.res.k:z1.why, st1:zSt1, sal1:zSal1===undefined?'未契約':zSal1, r2:z2.ok?z2.res.k:z2.why, st2:zSt2, sal2:zSal2===undefined?'未契約':zSal2, r3:z3.ok?z3.res.k:z3.why, sal3:offSal(N,Z.pid,y+1) } }; })()`);
  const okRes = t068.res.slice(0, 4), first = JSON.stringify(okRes[0]);
  rec('T068', okRes.every(x => x.k === '反対提案' && JSON.stringify(x) === first) && t068.res.slice(4).every(x => x.ng) && !t068.res.some(x => x.k === '合意' || x.k === '署名') && t068.q.cst === '保留' && t068.q.sal === '未契約' && t068.z.r1 === '承認待ち' && t068.z.sal1 === '未契約' && t068.z.r2 === '不承認' && t068.z.sal2 === '未契約' && t068.z.r3 === '署名' && t068.z.sal3 === t068.z.wish ? 'PASS' : 'FAIL', t068);
  // ---- T09 / T069：調停中は報酬未確定・期限を保持（セーブ再開）、保留選手は勝手に移籍しない、決定は一件だけ ----
  const arb = await B.ev(`(()=>{ const N=CUR_N, y=${y}; const r=offRen(N)[offRenKey('${t068.q.pid}',y+1)]; const f=offRenArbFile(N,r.id,'球団'); return { ok:f.ok, why:f.why, arb:r.arb, yr:offCon(N,r.pid).yrs[y+1], pend:offCommitted(N,'${sel.my}',y+1).pend, day:tmNowDay(N) }; })()`);
  const json1 = await B.p.evaluate(() => JSON.stringify(window.__game.state));
  const guard = await B.ev(`(()=>{ const N=CUR_N, S=N.S, y=${y}, my='${sel.my}', T=N.L.teams[my], q='${t068.q.pid}', g=CUR_G, out={ games:[], farm:[], notes:[], toasts:[] };
      const p=N.L.players[q]; const kind=p.pos==='P'?'pit':'bat'; const shuf=pnShuf, rb=baseballRandom; let mlb=null;
      pnShuf=a=>{ const i=a.findIndex(x=>x&&x.id===q); return i>=0?[a[i],...a.filter((x,j)=>j!==i)]:a.slice(); }; baseballRandom=()=>0.0001;
      try { p2MLB(g,N,S,out); mlb={ team:p.team, onRoster:T[kind].includes(q)||(T[kind==='bat'?'fb':'fp']||[]).includes(q), inj:p.inj }; } catch(e){ mlb={ err:String(e.message) }; } finally { pnShuf=shuf; baseballRandom=rb; }
      // 登録人数の調整：交渉中で最も力の落ちる選手を、元の処理が外す立場に置く
      const hold=new Set(offHoldIds(N)); const low=T.bat.filter(id=>id!=='ME').map(id=>N.L.players[id]).sort((a,b)=>ovrOf(a)-ovrOf(b)); let tgt=low.find(x=>hold.has(x.id)); if (!tgt) { const r=offRenList(N).find(r=>r.cst==='未提示'&&N.L.players[r.pid].pos!=='P'&&T.bat.includes(r.pid)); r.cst='保留'; tgt=N.L.players[r.pid]; }
      const lowest=T.bat.filter(id=>id!=='ME').map(id=>N.L.players[id]).sort((a,b)=>ovrOf(a)-ovrOf(b)); const addFrom=(T.fb||[]).filter(id=>id!=='ME').slice(0,Math.max(0,18-T.bat.length)); for (const id of addFrom) { T.fb=T.fb.filter(x=>x!==id); T.bat.push(id); }
      const tgtLowRank=T.bat.filter(id=>id!=='ME').map(id=>N.L.players[id]).sort((a,b)=>ovrOf(a)-ovrOf(b)).findIndex(x=>x.id===tgt.id); const n0=T.bat.length; pnRosterCap(N,S);
      return { mlb, mlbElig:${t068.q.elig}, cap:{ tgt:tgt.n, tgtRank:tgtLowRank, before:n0, after:T.bat.length, kept:T.bat.includes(tgt.id)&&tgt.team===my } }; })()`);
  await B.b.close();
  const B2 = await load(file, json1, 12); await B2.p.evaluate(q=>{ window.__Q=q; }, t068.q.pid); console.log('Q', t068.q.pid);
  const t09 = await B2.ev(`(()=>{ const N=window.__game.state.npb, y=${y}; const r=offRen(N)[offRenKey('${t068.q.pid}',y+1)]; return { arb:r.arb, yr:offCon(N,r.pid).yrs[y+1], cst:r.cst, rs:offCon(N,r.pid).rs }; })()`);
  rec('T09', arb.ok && arb.yr.sal === null && arb.yr.how === '調停中' && arb.pend >= 1 && arb.arb.due === arb.arb.filed + 30 && t09.arb.due === arb.arb.due && t09.yr.sal === null && t09.cst === '資料提出' && !t09.arb.dec ? 'PASS' : 'FAIL', { arb, afterReload: t09 });
  await toDay(B2, arb.arb.due + 1);
  const dec = await B2.ev(`(()=>{ const N=CUR_N, y=${y}; const r=offRen(N)[offRenKey('${t068.q.pid}',y+1)]; return { arb:r.arb, yr:offCon(N,r.pid).yrs[y+1], cst:r.cst, comp:offConStore(N).comp['sal:'+r.pid+':'+(y+1)], day:tmNowDay(N) }; })()`);
  console.log('DEC', JSON.stringify(dec).slice(0,300)); process.exit(0);
  const B3 = await load(file, json2, 13);
  const dec2 = await B3.ev(`(()=>{ const N=window.__game.state.npb, y=${y}; CUR_N=N; const r=offRen(N)[offRenKey('${t068.q.pid}',y+1)]; const again=offRenArbDecide(N,r.id); const comp=Object.values(offConStore(N).comp).filter(e=>e.pid===r.pid&&e.y===y+1); const news=(N.S.news||[]).filter(x=>/年俸調停/.test(JSON.stringify(x))&&JSON.stringify(x).includes(tmName(N,r.pid))).length;
      const cats={}; for (const e of Object.values(offConStore(N).comp)) cats[e.cat]=(cats[e.cat]||0)+1; return { yr:offCon(N,r.pid).yrs[y+1], dec:r.arb.dec, again:{ ok:again.ok, dup:again.dup }, comp, news, cats, audit:offConAudit(N) }; })()`);
  const mlbOk = guard.mlb && !guard.mlb.err && guard.mlb.team === sel.my && guard.mlb.onRoster;
  rec('T069', dec.arb.dec && dec.yr.sal === dec.arb.dec.sal && dec2.yr.sal === dec.arb.dec.sal && dec2.again.dup && dec2.comp.length === 1 && dec2.comp[0].amt === dec.arb.dec.sal && dec.arb.dec.sal >= Math.min(dec.arb.team, dec.arb.player) && dec.arb.dec.sal <= Math.max(dec.arb.team, dec.arb.player) && mlbOk && guard.cap.kept && guard.cap.after <= 16 && !dec2.audit.err.length ? 'PASS' : 'FAIL', { decided: dec.arb.dec, team: dec.arb.team, player: dec.arb.player, afterReload: dec2.yr, again: dec2.again, compEntries: dec2.comp.length, news: dec2.news, mlbGuard: guard.mlb, mlbEligible: guard.mlbElig, capGuard: guard.cap });
  rec('T106', dec2.cats['参稼報酬'] >= 1 && dec2.cats['参稼報酬（調停）'] >= 1 && dec2.cats['出来高'] >= 1 && !dec2.audit.err.length ? 'PARTIAL' : 'FAIL', { cats: dec2.cats, note: '保証契約（参稼報酬）・出来高・調停決定は別の区分・別の支払IDで記録。登録追加報酬は未実装（P2の一軍登録日数と一緒に入れる）' });
  await B3.b.close();
  // ---- T107：1億円の境界・0出場・不明の年俸・複数年を混ぜて査定 → 規則違反・NaN 0件 ----
  const B5 = await load(file, json0, 15);
  const t107 = await B5.ev(`(()=>{ const N=window.__game.state.npb; CUR_N=N; const S=N.S, y=S.y, my=N.mgr.team, T=N.L.teams[my], all=[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])].filter(id=>id!=='ME');
      const zero=all.find(id=>{ const p=N.L.players[id]; return p.pos==='P'?!S.ps[id]:!S.bs[id]; }); const u=all[all.length-1]; const b1=all[1], b2=all[2], mm=all[3];
      offCon(N,u).yrs[y]={ sal:null, g:1, how:'不明' }; offCon(N,b1).yrs[y]={ sal:1e8, g:1, how:'更改' }; offCon(N,b2).yrs[y]={ sal:1e8+1e4, g:1, how:'更改' }; const cm=offCon(N,mm); for (let k=0;k<3;k++) cm.yrs[y+k]={ sal:2.5e8, g:1, how:'複数年' };
      const bad=[]; let n=0; for (const id of all) { const A=offAssess(N,id); if (!A) continue; n++; for (const k of ['score','cur','raw','offer','lim','prop','adj']) { const v=A[k]; if (v!=null&&!Number.isFinite(v)) bad.push(id+':'+k); } if (A.offer!=null&&A.offer<A.lim) bad.push(id+':下限未満'); if (A.offer!=null&&A.offer%1e4) bad.push(id+':万円未満'); }
      const U=offAssess(N,u), Z=zero?offAssess(N,zero):null, A1=offAssess(N,b1), A2=offAssess(N,b2); return { n, bad, unknown:{ offer:U.offer, why:U.why }, zero:Z?{ n:tmName(N,zero), score:Z.score, offer:Z.offer, lim:Z.lim }:null, b1:A1.floor, b2:A2.floor, multi:cm.yrs[y+1], audit:offConAudit(N).err }; })()`);
  rec('T107', t107.n > 30 && !t107.bad.length && t107.unknown.offer === null && t107.b1 === 7.5e7 && t107.b2 === Math.ceil((1e8 + 1e4) * 0.6 / 1e4) * 1e4 && (!t107.zero || Number.isFinite(t107.zero.offer)) && !t107.audit.length ? 'PASS' : 'FAIL', t107);
  await B5.b.close();
  // ---- 実際のオフ：GMに一任して翌年の開幕後まで進める ----
  const B4 = await load(file, json0, 14); const tr = Date.now();
  await toMd(B4, 108);
  const deleg = await B4.ev(`(()=>{ const N=CUR_N; let n=0, signed=0; for (const r of offRenList(N)) { const x=offRenAuto(N,r.id); if (x) n++; if (r.cst==='署名') signed++; } const st={}; for (const r of offRenList(N,true)) st[r.cst]=(st[r.cst]||0)+1; return { n, signed, st }; })()`);
  const sh = await B4.ev(`(()=>{ const N=CUR_N, P=offPage(N), t=P.tabs.find(x=>x.label==='契約更改'); const r=offRenList(N,true)[0]; return { tabs:P.tabs.map(x=>x.label), lines:richLines({ blocks:t.blocks }).length, nan:richLines(P).concat(richLines(offAsmPage(N,r.id))).filter(s=>/NaN|undefined|null円/.test(s)).slice(0,5) }; })()`);
  await toMd(B4, 31, y + 1);
  const real = await B4.ev(`(()=>{ const N=CUR_N, S=N.S, y=S.y, o=offConStore(N), my=N.mgr.team; const R=offRenList(N,true).filter(r=>r.cy===y); const st={}; for (const r of R) st[r.cst]=(st[r.cst]||0)+1;
      const unres=R.filter(r=>r.cst!=='署名'&&r.cst!=='失効').map(r=>[tmName(N,r.pid),r.cst,r.dlNote||'']); let cpu=0, cpuEst=0, cpuHow={}; for (const t in N.L.teams) { if (t===my) continue; const T=N.L.teams[t]; for (const id of [...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])]) { const c=offCon(N,id,false), r=c&&c.yrs[y]; cpu++; const h=r?r.how:'なし'; cpuHow[h]=(cpuHow[h]||0)+1; } }
      const arbs=R.filter(r=>r.arb).map(r=>({ n:tmName(N,r.pid), team:r.arb.team, player:r.arb.player, dec:r.arb.dec&&r.arb.dec.sal })); const news=(S.news||[]).length; const comp={}; for (const e of Object.values(o.comp)) comp[e.cat]=(comp[e.cat]||0)+1;
      return { y, md:S.curMd, st, unres, cpu, cpuHow, arbs:arbs.slice(0,6), nArb:arbs.length, comp, audit:offConAudit(N), gone:o.conGone.length, budget:offBudget(N,my,y), committed:offCommitted(N,my,y), page:richLines(offPage(N)).filter(s=>/NaN|undefined/.test(s)).slice(0,5), open:o.p1.openAudit }; })()`);
  rec('OFF-P1a-REAL', real.y === y + 1 && !real.unres.length && !real.audit.err.length && !real.page.length && !sh.nan.length && (real.cpuHow['更改'] || 0) > 500 ? 'PASS' : 'FAIL', { delegate: deleg, page: sh, ...real, sec: Math.round((Date.now() - tr) / 1000) });
  R.pageErrors = [...B.errs, ...B2.errs, ...B3.errs, ...B4.errs, ...B5.errs].slice(0, 8); R.sec = Math.round((Date.now() - t0) / 1000);
  await B4.b.close();
  fs.writeFileSync(out, JSON.stringify(R, null, 1));
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); process.exit(1); });
