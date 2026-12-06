// OFFSEASON 2.0 P3b-1：首脳陣人事・監督の辞任と撤回の承認・監督代行。node off_p3b1.js <html> <md76.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s76, , dir] = process.argv.slice(2); const j76 = fs.readFileSync(s76, 'utf8'); const t0 = Date.now();
  const B = await load(file, j76, 71); if (dir) await B.p.setViewportSize({ width: 390, height: 844 }); const w00 = await B.ev(`CUR_N.S.st[CUR_N.mgr.team].slice(0,3)`); await days(B.p, 1);
  // 監督の指示：控えの選手を4番に固定（試合の準備に反映されるか）
  const prepIn = `(()=>{ const N=CUR_N,my=N.mgr.team; const S0={bs:{},ps:{},rel:{},y:N.S.y}; const ctx={L:N.L,S:N.S,N,me:null,P:id=>N.L.players[id],sink:{bat:()=>newB(),pit:()=>newP(),rel:{},round:0},md:num(N.S.curMd,60),home:my,away:Object.keys(N.L.teams).find(t=>t!==my)}; const dh=TEAM[my].lg==='P'; const r=mgrPrep(ctx,my,dh,{noRotate:true}); const K=N.mgr, U=K.ord[dh?'dh':'nodh']||[], want=U.map(o=>o.id); const same=r&&want.filter((id,i)=>r.lineup[i]===id).length; return { lineup: r&&r.lineup, four: r&&r.lineup[3], has: !!(r&&r.lineup[3]===window.__BENCH), sameSlots: same, want: want.length }; })()`; // has＝監督が4番に置いた控えの選手が4番（監督の指示が使われた）
  const set = await B.ev(`(()=>{ const N=CUR_N,K=N.mgr,T=N.L.teams[K.team],P=id=>N.L.players[id]; const dh=TEAM[K.team].lg==='P'; const ctx={L:N.L,S:N.S,N,me:null,P,sink:{bat:()=>newB(),pit:()=>newP(),rel:{},round:0},md:num(N.S.curMd,60),home:K.team,away:Object.keys(N.L.teams).find(t=>t!==K.team)}; K.ord={dh:null,nodh:null}; const r=mgrPrep(ctx,K.team,dh,{noRotate:true}); const L=r.lineup.slice(); const bench=T.bat.filter(id=>id!=='ME'&&!L.includes(id)&&!(num(P(id).inj)>0)&&P(id).pos!=='C').sort((a,b)=>ovrOf(P(b))-ovrOf(P(a)))[0]; window.__BENCH=bench; const victim=L.find(id=>r.pos[id]===P(bench).pos&&id!==bench)||L.find(id=>r.pos[id]!=='C'&&r.pos[id]!=='DH'); const ord=L.map(id=>({id: id===victim?bench:id, pos: id===victim?r.pos[id]:r.pos[id]})); const o2=[ord[0],ord[1],ord[2],ord.find(o=>o.id===bench),...ord.filter(o=>o.id!==bench).slice(3)].filter(Boolean).slice(0,L.length); K.ord[dh?'dh':'nodh']=o2; return { bench, name: tmName(N,bench), victim, dh, ordN: o2.length }; })()`);
  const p0 = await B.ev(prepIn);
  // 辞任 → 翌日に受理 → 代行
  const r1 = await B.ev(`stfResign(CUR_N,'試験')`); const sameDay = await B.ev(`[stfRsg(CUR_N).st, stfActing(CUR_N)]`); const pSame = await B.ev(prepIn);
  const w0 = await B.ev(`(()=>{ const S=CUR_N.S,my=CUR_N.mgr.team; return S.st[my].slice(0,3); })()`);
  await days(B.p, 1); const acc = await B.ev(`(()=>{ const R=stfRsg(CUR_N); return { st:R.st, act:R.act, live: kmLiveOn(CUR_N), acting: stfActing(CUR_N) }; })()`); const pAct = await B.ev(prepIn);
  for (let i = 0; i < 4; i++) await days(B.p, 1);
  // 撤回の申し出（承認前）：権限は戻らない
  const wr = await B.ev(`stfWithdraw(CUR_N)`); const pW = await B.ev(prepIn); const stW = await B.ev(`[stfRsg(CUR_N).st, stfActing(CUR_N), kmLiveOn(CUR_N)]`);
  // 信頼が低い → 却下（代行のまま）
  await B.ev(`CUR_N.mgr.trust=20`); await days(B.p, 1); const den = await B.ev(`[stfRsg(CUR_N).st, stfActing(CUR_N)]`); const pD = await B.ev(prepIn);
  const again = await B.ev(`stfWithdraw(CUR_N)`); // 7日たっていない
  for (let i = 0; i < 7; i++) await days(B.p, 1);
  await B.ev(`CUR_N.mgr.trust=60`); const wr2 = await B.ev(`stfWithdraw(CUR_N)`); await days(B.p, 1); const app = await B.ev(`[stfRsg(CUR_N).st, stfActing(CUR_N), kmLiveOn(CUR_N)]`); const pBack = await B.ev(prepIn);
  for (let i = 0; i < 3; i++) await days(B.p, 1);
  const mr = await B.ev(`(()=>{ const N=CUR_N,S=N.S,my=N.mgr.team,Y=stfMrec(N,S.y); const st=S.st[my]; let w=0,l=0,t=0; for(const v of Object.values(Y)){ w+=v.w; l+=v.l; t+=v.t; } return { rec: Y, sum:[w,l,t], team: st.slice(0,3), log: stfRsg(N).log }; })()`);
  const teamDelta = [mr.team[0] - w00[0], mr.team[1] - w00[1], mr.team[2] - w00[2]];
  const actKeys = Object.keys(mr.rec).filter(k => k.startsWith('act:'));
  rec('T47', r1.ok && sameDay[0] === 'req' && !sameDay[1] && pSame.has && acc.st === 'acting' && acc.acting && !acc.live && !pAct.has && wr.ok && stW[0] === 'wreq' && stW[1] && !pW.has && den[0] === 'wdeny' && den[1] && !pD.has && !again.ok && wr2.ok && app[0] === 'withdrawn' && !app[1] && pBack.has ? 'PASS' : 'FAIL',
    { setOrder: set, before: p0.has, resign: r1, sameDay, sameDayOrderUsed: pSame.has, accepted: acc, actingOrderUsed: pAct.has, withdrawReq: wr, beforeApproval: { st: stW, orderUsed: pW.has }, denied: { st: den, orderUsed: pD.has, againWithin7: again }, approved: { req: wr2, st: app, orderUsed: pBack.has }, log: mr.log });
  rec('T092', actKeys.length === 1 && mr.rec.mgr && mr.rec[actKeys[0]].w + mr.rec[actKeys[0]].l + mr.rec[actKeys[0]].t > 0 && JSON.stringify(mr.sum) === JSON.stringify(teamDelta) ? 'PASS' : 'FAIL', { rec: mr.rec, sumOfPersons: mr.sum, teamSinceResign: teamDelta, note: '読み込んだ日（この版で記録を始めた日）からの球団の勝敗＝担当者ごとの勝敗の合計（監督と代行を分けて記録）' });
  // 採用市場：候補・面談・提示・合意・任命／断る／二重任命の防止／兼任／配置転換／解任（残りの契約）
  const hire = await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team; N.mgr.money=Math.max(num(N.mgr.money),5e9); const ST=stfMy(N), C=stfCands(N); const srcs=[...new Set(C.map(c=>c.src))]; const fields=C.every(c=>c.n&&c.age&&c.ab&&c.philo&&c.dem&&c.cur);
    const oth=C.find(c=>c.other); const othR=oth?stfOffer(N,oth.cid,'bat',oth.dem.sal,oth.dem.yrs):null;
    const low=C.filter(c=>c.st==='open'&&!c.other); let refused=null; for(const c of low){ const r=stfOffer(N,c.cid,'bat2',Math.round(c.dem.sal*0.5/1e6)*1e6,1); if(!r.ok&&r.refused){ refused={n:c.n,r}; break; } if(r.ok){ break; } }
    const c=stfCands(N).find(x=>x.st==='open'&&!x.other&&x.ab.nego>=0); const prev=ST.pit, prevP=stfPerson(N,prev.pid), prevLeft=Math.max(0,prev.con.to-N.S.y)*prev.con.sal; const m0=N.mgr.money; const ok=stfOffer(N,c.cid,'pit',Math.round(c.dem.sal*1.2/1e6)*1e6,c.dem.yrs); const m1=N.mgr.money; const ST2=stfMy(N); const salNow=ST2.pit.con.sal, newPitNow=(stfPerson(N,ST2.pit.pid)||{}).n, eyeNow=[ST2.pit.eye,(stfPerson(N,ST2.pit.pid)||{ab:{}}).ab.anal];
    const again=stfOffer(N,c.cid,'head',c.dem.sal,1); // 同じ人をもう一つの役職へ（任命済み）
    const kenR=stfKen(N,'head','bat2'); const au1=stfAudit(N); const ST3=stfMy(N);
    const sw=stfSwap(N,'bat','pit'); const ST4=stfMy(N); const rel=stfRelease(N,'bat','試験の解任',false); const ST5=stfMy(N); const au2=stfAudit(N);
    return { n:C.length, srcs, fields, otherDuringSeason: othR, refused, appointed: ok, cash: m0-m1, expectCash: (ok.ok? stfOffer.length*0 : 0), salPaid: salNow, prevLeft, prevName: prevP&&prevP.n, newPit: newPitNow, eye: eyeNow, candName: c.n, again, ken: kenR, kenRec: ST3.bat2.ken, samePid: ST3.bat2.pid===ST3.head.pid, auditKen: au1, swap: sw, swapped: [ (stfPerson(N,ST4.bat.pid)||{}).n, (stfPerson(N,ST4.pit.pid)||{}).n ], release: rel, filled: STF_ROLES.every(r=>ST5[r]&&ST5[r].pid), auditEnd: au2, rec: stfStore(N).rec[String(N.S.y)] }; })()`);
  const cashOk = hire.appointed.ok && hire.cash === hire.salPaid + hire.prevLeft;
  rec('T092-HIRE', hire.n >= 6 && hire.fields && hire.srcs.length >= 3 && (!hire.otherDuringSeason || !hire.otherDuringSeason.ok) && hire.appointed.ok && cashOk && hire.eye[0] === hire.eye[1] && !hire.again.ok && hire.ken.ok && hire.kenRec === 'head' && hire.samePid && !hire.auditKen.length && hire.swap.ok && hire.release && hire.filled && !hire.auditEnd.length ? 'PASS' : 'FAIL', hire);
  // 二重任命の監査：兼任の記録なしで同じ人を2つの役職に置く（古いデータ）→ 監査で見つかる
  const dbl = await B.ev(`(()=>{ const N=CUR_N,ST=stfMy(N); const keep=JSON.stringify(ST.bat); ST.bat=Object.assign({},ST.pit,{role:'打撃コーチ',ken:null}); ST.pit.ken=null; const a=stfAudit(N); ST.bat=JSON.parse(keep); return a; })()`);
  rec('STF-AUDIT', dbl.length >= 1 ? 'PASS' : 'FAIL', dbl);
  // 能力の効果：指導の能力でキャンプの伸びやすさが変わる・分析の能力が提案の眼力
  const eff = await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,ST=stfMy(N),q=stfPerson(N,ST.bat.pid),p=N.L.players[N.L.teams[my].bat.find(id=>id!=='ME'&&N.L.players[id].pos!=='C'&&N.L.players[id].pos!=='P')]; const keep=q.ab.coach; q.ab.coach=90; const hi=stfCoachK(N,my,p); q.ab.coach=30; const lo=stfCoachK(N,my,p); q.ab.coach=keep; const cpu=Object.keys(N.L.teams).find(t=>t!==my); return { hi, lo, cpu: stfCoachK(N,cpu,p), eyes: STF_ROLES.map(r=>[r, ST[r].eye, (stfPerson(N,ST[r].pid)||{ab:{}}).ab.anal]) }; })()`);
  rec('STF-EFFECT', eff.hi > 1 && eff.lo < 1 && eff.cpu === 1 ? 'PASS' : 'FAIL', eff);
  // 画面
  const ui = await B.p.evaluate(async () => { const ev = window.__tmEval, N = ev('CUR_N'); const items = ev('tmHubItems')({}, window.__game, N); const it = items.find(x => x.lab === '首脳陣人事'); const pg = it && it.page(); const log = []; let i = 0; const picks = [1, 0, 1, -1, -1];
    const sc = { async pick(t, o) { log.push([t, o.length]); return picks[i++]; }, async info(t, l) { log.push(['info', t, String(l).slice(0, 80)]); }, say() { } }; let err = null; try { await ev('stfFlow')(sc, N); } catch (e) { err = String(e).slice(0, 200); }
    return { item: !!it, secs: pg && pg.blocks.filter(b => b.t === 'sec').map(b => b.title), log, err }; });
  rec('STF-UI', ui.item && ui.secs && ui.secs.length >= 4 && !ui.err ? 'PASS' : 'FAIL', ui);
  if (dir) { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const ev = window.__tmEval, N = ev('CUR_N'); sc.rich('首脳陣人事', () => ev('stfPage')(N), { sub: '採用・契約・去就・辞任' }); }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/staff.png` }); }
  // シーズン終わりまで代行 → 辞任が確定。通算の勝敗に代行の試合を入れない。年度の切り替えで首脳陣の年俸・契約満了
  const B2 = await load(file, j76, 72); await days(B2.p, 1); await B2.ev(`(()=>{ CUR_N.mgr.money=Math.max(num(CUR_N.mgr.money),5e9); const ST=stfMy(CUR_N); ST.bat2.con.to=CUR_N.S.y; ST.head.con.to=CUR_N.S.y+2; return stfResign(CUR_N,'試験'); })()`);
  const ins = await B2.ev(`(()=>{ const N=CUR_N; const c=stfCands(N).find(x=>x.other); const md=ocpMd(N); const r=c?stfOffer(N,c.cid,'bat',c.dem.sal*2,c.dem.yrs):null; return { md, cand: c&&c.n, team: c&&c.other, r, st: c&&c.st }; })()`);
  rec('STF-SEASON', ins.r && !ins.r.ok && /シーズン中/.test(ins.r.why) && ins.st === 'open' && ins.md < 88 ? 'PASS' : 'FAIL', ins);
  const pre = await B2.ev(`(()=>{ const N=CUR_N,my=N.mgr.team; return { y:N.S.y, st:N.S.st[my].slice(0,3), h: (N.mgr.hist||[]).length, b2: stfMy(N).bat2.pid, head: stfMy(N).head.pid }; })()`);
  for (let i = 0; i < 80; i++) { const y = await B2.ev(`[CUR_N.S.y, ocpMd(CUR_N)]`); if (y[0] > pre.y && y[1] >= 6) break; await days(B2.p, 1); }
  const fin = await B2.ev(`(()=>{ const N=CUR_N,K=N.mgr,h=(K.hist||[]).find(x=>x.y===${pre.y}),Y=stfMrec(N,${pre.y}),ST=stfMy(N),F=offFin(N,K.team); const sal=Object.keys(F.paid).filter(k=>k.startsWith('pay:stfsal:')).length; return { rsg: stfRsg(N).st, out: K.out, hist: h, rec: Y, b2now: ST.bat2.pid, b2src: (stfPerson(N,ST.bat2.pid)||{}).src, headSame: ST.head.pid==='${pre.head}', salPaid: sal, filled: STF_ROLES.every(r=>ST[r]&&ST[r].pid), audit: stfAudit(N) }; })()`);
  const mW = fin.rec.mgr ? fin.rec.mgr.w : 0, aW = Object.entries(fin.rec).filter(([k]) => k.startsWith('act:')).reduce((s, [, v]) => s + v.w, 0);
  rec('T47-FINAL', fin.rsg === 'final' && fin.out && fin.out.why === '辞任' && fin.hist && fin.hist.act && fin.hist.team && fin.hist.team.w === fin.hist.w + aW && fin.hist.w > (fin.rec.mgr ? fin.rec.mgr.w : 0) ? 'PASS' : 'FAIL', { pre, fin });
  rec('STF-ROLL', fin.b2now !== pre.b2 && fin.b2src === '内部昇格' && fin.headSame && fin.salPaid >= 1 && fin.filled && !fin.audit.length ? 'PASS' : 'FAIL', { b2before: pre.b2, b2after: fin.b2now, src: fin.b2src, headKept: fin.headSame, salaryPaid: fin.salPaid, filled: fin.filled });
  rec('PAGE-ERR', B.errs.length === 0 && B2.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.concat(B2.errs).slice(0, 3));
  console.log('time', Math.round((Date.now() - t0) / 1000), 's'); process.exit(0);
})();
