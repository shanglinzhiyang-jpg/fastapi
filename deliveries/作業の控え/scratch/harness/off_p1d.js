// OFFSEASON 2.0 P1d tests (trade / draft). node off_p1d.js <html> <md76-state.json> <out.json>
const { boot, days } = require('./lib');
const fs = require('fs');
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 600)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
async function load(file, json, seed) { const B = await boot(file, { seed: seed || 71 }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const N0 = `(CUR_N||window.__game.state.npb)`;
async function toMd(B, md, y) { for (let i = 0; i < 500; i++) { const s = await B.ev(`(()=>{ const S=${N0}.S; return { y:S.y, md:S.curMd }; })()`); if ((y == null || s.y >= y) && s.md >= md) return s; await days(B.p, 1); } return null; }
(async () => {
  const [file, st, out] = process.argv.slice(2); const json0 = fs.readFileSync(st, 'utf8'); const t0 = Date.now();
  const B = await load(file, json0);
  await days(B.p, 1); await toMd(B, 80);
  // 調査・指名ボード・移された指名権（T36の準備）・入団拒否を起こす候補（T35の準備）
  const prep = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, R=offDrY(N,y), my=N.mgr.team; const L=Object.values(R.cands).map(c=>[c.id,offDrEst(N,my,c.id)]).sort((a,b)=>b[1].est-a[1].est); const top=L[0][0];
      const s0=offDrEst(N,my,top).sig; const i1=offDrInvestigate(N,top), i2=offDrInvestigate(N,top), i3=offDrInvestigate(N,top), i4=offDrInvestigate(N,top); const s3=offDrEst(N,my,top).sig;
      const bd=offDrBoard(N,L.slice(0,8).map(x=>x[0]),6); const k=offPick(N,y,'G',3); const mv=offPickMove(N,k.id,'H','試験：指名権補償の実験'); const tr=offPickTrade(N,offPick(N,y,'D',4).id,'C');
      return { top, sig:[s0,i1.est&&i1.est.sig,i2.est&&i2.est.sig,s3], fourth:i4, board:bd.board.length, right:k.id, mv, pickTrade:tr }; })()`);
  await toMd(B, 98);
  // ---- T31：抽選の結果は再読み込みでも変わらない ／ T32：外れ1位の再入札 ／ T33：指名済みの選手の二重指名は拒否 ----
  const dr = await B.ev(`(()=>{ const N=CUR_N, S=N.S, y=S.y, R=offDrY(N,y), D=S.draft; const again=offDrMeeting(N,S); const L=R.lots[0]; const re=L?offDrLot(y,L.c,L.wave,L.teams):null; const losers=R.lots.filter(x=>x.wave===0).flatMap(x=>x.teams.filter(t=>t!==x.win));
      const dup=offDrPick(N,R,'G',R.picksMade[3].c,3); const twice=offPickMove(N,'${prep.right}','D','試験：二度目'); const used=offFaStore(N).picks['${prep.right}']; const slotG3=(D.rounds[3]||[]).find(x=>x.t==='H'&&R.picksMade.some(p=>p.c===x.c&&p.slot==='${prep.right}'));
      return { lots:R.lots, lotsBase:D.lots, sameObj:again===R, re, losers:losers.map(t=>({ t, r1:D.r1[t] })), dup, nPicks:R.picksMade.length, right:used, slotG3:!!slotG3, twice, audit:offAudit(N).err, myPicks:R.picksMade.filter(x=>x.t===N.mgr.team).map(x=>[x.rd,R.cands[x.c].p.n]), boardFirst:R.board[0], r1mine:D.r1[N.mgr.team] }; })()`);
  // 入団拒否を起こす：CPU球団の3位指名の候補を他球団志望にする（署名の日の前）
  const t35p = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, R=offDrY(N,y), my=N.mgr.team; const x=R.picksMade.find(p=>p.t!==my&&p.rd===3&&R.neg[p.c].st==='交渉中'); const other=TEAMS.map(t=>t.id).find(t=>t!==x.t); R.cands[x.c].wish=other; if (N.S.draft.cands[x.c]) N.S.draft.cands[x.c].wish=other; const mine=R.picksMade.find(p=>p.t===my&&p.rd>=2); return { cid:x.c, t:x.t, wish:other, mine:mine&&mine.c }; })()`);
  const json1 = await B.p.evaluate(() => JSON.stringify(window.__game.state));
  const B2 = await load(file, json1, 72);
  const t31b = await B2.ev(`(()=>{ const N=window.__game.state.npb; CUR_N=N; const R=offDrY(N,N.S.y); const r=offDrMeeting(N,N.S); return { lots:R.lots, lotsBase:N.S.draft.lots, st:R.st, n:R.picksMade.length }; })()`);
  await B2.b.close();
  rec('T31', dr.lots.length >= 1 && JSON.stringify(dr.lots) === JSON.stringify(t31b.lots) && JSON.stringify(dr.lotsBase) === JSON.stringify(t31b.lotsBase) && dr.re && dr.re.win === dr.lots[0].win && dr.re.roll === dr.lots[0].roll && t31b.n === dr.nPicks ? 'PASS' : (dr.lots.length ? 'FAIL' : 'UNVERIFIED'), { lots: dr.lots, afterReload: t31b.lots, recomputed: dr.re });
  rec('T32', dr.losers.length > 0 && dr.losers.every(x => x.r1 && x.r1.wave >= 1) ? 'PASS' : (dr.losers.length ? 'FAIL' : 'UNVERIFIED'), { losers: dr.losers });
  rec('T33', !dr.dup.ok && /二重/.test(dr.dup.why) && !dr.audit.some(e => /二重に指名/.test(e)) ? 'PASS' : 'FAIL', { dup: dr.dup, audit: dr.audit });
  // 自軍の入団交渉：1人は契約金を上げて合意
  const neg = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, R=offDrY(N,y); const r=offDrNegotiate(N,'${t35p.mine}',R.neg['${t35p.mine}'].bonus*1.2); return { r:r.res, g:R.neg['${t35p.mine}'] }; })()`);
  await toMd(B, 112);
  const t35 = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, R=offDrY(N,y), g=R.neg['${t35p.cid}']; return { st:g.st, why:g.why, bonusEntry:offConStore(N).comp['bonus:'+y+':${t35p.cid}']||null, inLater:offDrStore(N).later.some(x=>x.c.id==='${t35p.cid}'), baseIn:N.S.draft.cands['${t35p.cid}']&&N.S.draft.cands['${t35p.cid}'].in, neg:Object.values(R.neg).reduce((m,x)=>(m[x.st]=(m[x.st]||0)+1,m),{}) }; })()`);
  // ---- T078：余剰と不足の交換で双方の不足が減る・最後の捕手は出さない ----
  const t078 = await B.ev(`(()=>{ const N=CUR_N, my=N.mgr.team, ids=TEAMS.map(t=>t.id).filter(t=>t!==my); let f=null, A=null, Bb=null; for (const a of ids) { for (const b of ids) { if (a===b) continue; f=offTradeFind(N,a,b); if (f) { A=a; Bb=b; break; } } if (f) break; }
      const P=id=>N.L.players[id]; let cat=null; { const t=ids[0], T=N.L.teams[t], cs=offTrIds(N,[t]).filter(id=>P(id).pos==='C'), extra=cs.slice(2), hold={}; for (const k of ['bat','pit','fb','fp']) hold[k]=(T[k]||[]).slice(); for (const k of ['bat','fb']) T[k]=(T[k]||[]).filter(id=>!extra.includes(id)); for (const id of extra) P(id).team=null; const ev=trEval(N,my,t,[P(N.L.teams[my].bat.find(id=>P(id).pos!=='C'))],[P(cs[1])]); const ev2=offTradeEval(N,my,t,[N.L.teams[my].bat.find(id=>P(id).pos!=='C')],[cs[1]],5e8); for (const k of ['bat','pit','fb','fp']) T[k]=hold[k]; for (const id of extra) P(id).team=t; cat={ t, catchersLeft:1, ok:ev.ok, msg:ev.msg, ourEval:{ ok:ev2.ok, why:ev2.why } }; }
      return { f, A, B:Bb, groups:f&&[f.gA,f.gB], cat }; })()`);
  rec('T078', t078.f && t078.f.dA > 0 && t078.f.dB > 0 && t078.cat && !t078.cat.ok && /捕手/.test(t078.cat.msg) && !t078.cat.ourEval.ok ? 'PASS' : 'FAIL', t078);
  // ---- T079 / T039：2対1で受け入れ側の枠が足りなければ全取引を拒否（何も動かない）・旧契約の年俸の義務は消えない・CPUの年俸予算 ----
  const t079 = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, my=N.mgr.team, P=id=>N.L.players[id], MT=N.L.teams[my], other=TEAMS.map(t=>t.id).find(t=>t!==my); const OT=N.L.teams[other];
      // 自軍が受け入れ側（1対2）。自軍は70人で二軍が空（自由契約の候補がない）→ 全取引を拒否
      const hold={ bat:MT.bat.slice(), pit:MT.pit.slice(), fb:MT.fb.slice(), fp:MT.fp.slice() }; MT.bat=[...MT.bat,...MT.fb]; MT.pit=[...MT.pit,...MT.fp]; MT.fb=[]; MT.fp=[]; const fill=[]; for (let i=0;i<30&&offRosterN(N,my)<70;i++) { const q=JSON.parse(JSON.stringify(P(hold.bat[0]))); q.id=newId(N.L); q.team=my; delete q.retAnn; N.L.players[q.id]=q; MT.bat.push(q.id); fill.push(q.id); } const full=offRosterN(N,my);
      const give=[MT.bat.find(id=>P(id).pos!=='C'&&!fill.includes(id))], take=OT.bat.filter(id=>P(id).pos!=='C').slice(-2); const before=JSON.stringify([MT,OT].map(T=>[T.bat,T.pit,T.fb,T.fp])); const r=offTradeExec(N,my,other,give,take,0,null); const after=JSON.stringify([MT,OT].map(T=>[T.bat,T.pit,T.fb,T.fp]));
      for (const id of fill) delete N.L.players[id]; MT.bat=hold.bat; MT.pit=hold.pit; MT.fb=hold.fb; MT.fp=hold.fp;
      // 確定の途中で失敗させる → 全て戻る
      const g1=[MT.bat.find(id=>P(id).pos!=='C')], t1=[OT.pit[OT.pit.length-1]]; const b1=JSON.stringify([MT,OT].map(T=>[T.bat,T.pit,T.fb,T.fp])); const f=trDo(N,my,other,g1.map(P),t1.map(P),{ origin:'test', _fail:()=>{ throw new Error('試験：確定の途中で失敗'); } }); const a1=JSON.stringify([MT,OT].map(T=>[T.bat,T.pit,T.fb,T.fp])); const teams1=[...g1,...t1].map(id=>P(id).team);
      // 成立する2対1：旧契約の年俸の義務は消えない
      const g2=MT.bat.filter(id=>P(id).pos!=='C').slice(-2), t2=[OT.pit[OT.pit.length-1]]; const c2=g2.map(id=>JSON.stringify(offCon(N,id).yrs)); const r2=offTradeExec(N,my,other,g2,t2,0,null); const c2b=g2.map(id=>JSON.stringify(offCon(N,id).yrs));
      // CPUの年俸予算：高い年俸の選手を押しつける
      const rich=[...MT.bat,...MT.pit].filter(id=>P(id).pos!=='C'&&!trMoved(N,id)&&!g2.includes(id)).sort((a,b)=>num((offCon(N,b).yrs[y]||{}).sal)-num((offCon(N,a).yrs[y]||{}).sal))[0]; const bo=offBudget(N,other,y+1), b0=bo.amt; bo.amt=Math.floor(offCommitted(N,other,y+1).sum/1.05)-1; const ev3=offTradeEval(N,my,other,[rich],[OT.bat.filter(id=>!trMoved(N,id)&&P(id).pos!=='C').slice(-1)[0]],0); bo.amt=b0;
      return { other, full, rej:r, unchanged:before===after, fail:f, failRestored:b1===a1, teams1, ok2:r2, team2:g2.map(id=>P(id).team), conKept:c2.every((c,i)=>c===c2b[i]), budget:ev3.why, rosterAfter:[offRosterN(N,my),offRosterN(N,other)] }; })()`);
  rec('T079', !t079.rej.ok && t079.unchanged && t079.fail && t079.fail.failed && t079.failRestored && t079.ok2.ok && t079.conKept && t079.team2.every(t => t === t079.other) && t079.rosterAfter.every(n => n <= 70) ? 'PASS' : 'FAIL', t079);
  rec('T39', !t079.rej.ok && t079.unchanged && t079.budget.some(w => /年俸予算/.test(w)) ? 'PASS' : 'FAIL', { rosterFull: t079.rej, budget: t079.budget });
  // ---- T105：プロテクトの提出後に別のトレードで対象の選手が動いたら、補償の選択で再判定 ----
  const t105 = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, my=N.mgr.team; const ids=TEAMS.map(t=>t.id).filter(t=>t!==my); const from=ids[0], to=ids[1], third=ids[2]; const C0=offCompCases(N); const fa=N.L.teams[from].bat.find(id=>!Object.values(C0).some(c=>c.pid===id)); const c=offCompOpen(N,fa,from,to,{ rank:'B', re:false, sal0:1e8 }); const x=offCompCands(N,c.id)[0];
      const zs=[...N.L.teams[third].bat,...(N.L.teams[third].fb||[])].filter(id=>N.L.players[id].pos!=='C'&&N.L.players[id].pos===N.L.players[x].pos||OFF_GRP(N.L.players[id])===OFF_GRP(N.L.players[x])).sort((a,b)=>Math.abs(ovrOf(N.L.players[a])-ovrOf(N.L.players[x]))-Math.abs(ovrOf(N.L.players[b])-ovrOf(N.L.players[x]))); let r={ ok:false }; for (const z of zs.slice(0,6)) { r=offTradeExec(N,to,third,[x],[z],0,null); if (r.ok) break; } const sel=offCompSelect(N,c.id,'選手',x); const stillCand=offCompCands(N,c.id).includes(x);
      const out={ case:c.id, st:c.st, moved:r.ok&&N.L.players[x].team===third, why:r.err, team:N.L.players[x].team, sel:{ ok:sel.ok, why:sel.why }, stillCand }; delete C0[c.id]; const F=offFaY(N,c.y); F.comp=F.comp.filter(k=>k!==c.id); delete offCases(N).cases[c.id]; return out; })()`);
  rec('T105', t105.moved && !t105.sel.ok && !t105.stillCand ? 'PASS' : (t105.moved ? 'FAIL' : 'UNVERIFIED'), t105);
  // ---- トレード志願：監督の球団の選手は自動で動かない（監督への申し入れ） ----
  const req = await B.ev(`(()=>{ const N=CUR_N, S=N.S, my=N.mgr.team, P=id=>N.L.players[id]; const id=N.L.teams[my].bat.find(x=>!P(x).fr&&P(x).pos!=='C'&&P(x).pos!=='P'&&num(P(x).age)>=26); const p=P(id), keep={}; for (const k of ['con','pow','eye','spd','fld','arm']) { keep[k]=p[k]; p[k]=95; } const keepAge=p.age; if (num(p.age)<26) p.age=27; const a=S.bs[id]; const pa0=a?a[B.PA]:null; if (a) a[B.PA]=10;
      const other=TEAMS.map(t=>t.id).find(t=>t!==my), q=P(N.L.teams[other].bat.find(x=>P(x).pos!=='P'&&P(x).pos!=='C')), qk={}; for (const k of ['con','pow','eye','spd','fld','arm']) { qk[k]=q[k]; q[k]=95; } const sh=pnShuf, pt=pnTradeable; let first=true; pnShuf=arr=>{ if (first&&arr.some(z=>z&&z.id===id)) { first=false; return [p]; } return sh(arr); }; pnTradeable=(N2,T2,isP)=>T2===N.L.teams[other]?[q]:[]; let err=null; try { p5TradeReq(CUR_G,N,S,{ notes:[], toasts:[], games:[], farm:[] }); } catch(e){ err=String(e.message); } pnShuf=sh; pnTradeable=pt; for (const k in qk) q[k]=qk[k]; for (const k in keep) p[k]=keep[k]; p.age=keepAge; if (a) a[B.PA]=pa0;
      return { n:tmName(N,id), team:p.team, my, q:tmName(N,q.id), qTeam:q.team, other, req:offTrStore(N).req.filter(r=>r.id===id), err }; })()`);
  rec('TRADE-REQ', req.team === req.my && req.qTeam === req.other && req.req.length === 1 && !req.err ? 'PASS' : 'FAIL', req);
  // T36 の確定：移された指名権は持ち主が一度だけ使う
  rec('T36', prep.mv.ok && !prep.pickTrade.ok && dr.right && dr.right.used === 1 && dr.slotG3 && !dr.twice.ok ? 'PASS' : 'FAIL', { pickTradeStandard: prep.pickTrade, transferred: prep.mv, rightAfterDraft: dr.right, usedAtGSlot: dr.slotG3, secondMove: dr.twice });
  // 年度の切り替えのあと：拒否した選手は登録されない・合意した新人は登録され契約がある
  await toMd(B, 5, (await B.ev(`${N0}.S.y`)) + 1);
  const join = await B.ev(`(()=>{ const N=CUR_N, y=N.S.y, R=offDrStore(N)[String(y-1)]; const sig=Object.entries(R.neg).filter(([,g])=>g.st==='合意'); const ref='${t35p.cid}'; return { refusedOnRoster:!!(N.L.players[ref]&&N.L.players[ref].team), refusedCon:!!offCon(N,ref,false), signed:sig.length, joined:sig.filter(([,g])=>g.joined).length, withCon:sig.filter(([c])=>{ const k=offCon(N,c,false); return k&&k.yrs[y]&&k.yrs[y].how==='新人契約'; }).length, mine:sig.filter(([,g])=>g.t===N.mgr.team).map(([c,g])=>[tmName(N,c),g.joined,g.bonus]), cancelled:Object.values(R.neg).filter(g=>g.st==='入団取消（枠）').length, audit:offAudit(N).err }; })()`);
  rec('T35', t35.st === '入団拒否' && !t35.bonusEntry && t35.inLater && t35.baseIn && !join.refusedOnRoster && !join.refusedCon ? 'PASS' : 'FAIL', { refusal: t35, afterRollover: { onRoster: join.refusedOnRoster, contract: join.refusedCon } });
  rec('DRAFT-JOIN', join.signed > 0 && join.joined === join.signed && join.withCon === join.joined && !join.audit.length ? 'PASS' : 'FAIL', { negotiateRaised: neg, ...join });
  R.pageErrors = B.errs.slice(0, 6);
  await B.b.close();
  // ---- 実際の運用：9月→ドラフト→オフのトレード→翌年の開幕後 ----
  const B4 = await load(file, json0, 74); const tr = Date.now();
  await toMd(B4, 98); const mid = await B4.ev(`(()=>{ const N=CUR_N, R=offDrY(N,N.S.y); return { lots:R.lots.length, picks:R.picksMade.length, page:richLines(offPage(N)).filter(s=>/NaN|undefined/.test(s)).slice(0,3) }; })()`);
  await toMd(B4, 31, (await B4.ev(`${N0}.S.y`)) + 1);
  const real = await B4.ev(`(()=>{ const N=CUR_N, y=N.S.y, R=offDrStore(N)[String(y-1)], my=N.mgr.team; const T=offTrStore(N); return { y, neg:Object.values(R.neg).reduce((m,g)=>(m[g.st]=(m[g.st]||0)+1,m),{}), trades:T.log.filter(e=>e.d>=(y-1)*360+200).map(e=>[e.A,e.give.length,e.B,e.take.length,e.origin]), userInvolved:T.log.filter(e=>e.d>=(y-1)*360+200&&(e.A===my||e.B===my)).length, req:T.req.length, audit:offAudit(N).err, page:richLines(offPage(N)).filter(s=>/NaN|undefined/.test(s)).slice(0,3) }; })()`);
  rec('OFF-P1d-REAL', real.y >= 2005 && !real.audit.length && !real.page.length && !mid.page.length && real.userInvolved === 0 && !(real.neg['交渉中']) ? 'PASS' : 'FAIL', { draft: mid, ...real, sec: Math.round((Date.now() - tr) / 1000) });
  R.pageErrors = (R.pageErrors || []).concat(B4.errs.slice(0, 4)); R.sec = Math.round((Date.now() - t0) / 1000);
  await B4.b.close(); fs.writeFileSync(out, JSON.stringify(R, null, 1));
})().catch(e => { console.error('FAIL', e); R.crash = String(e.stack || e); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); process.exit(1); });
