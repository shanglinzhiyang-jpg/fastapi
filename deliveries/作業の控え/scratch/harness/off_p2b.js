// OFFSEASON 2.0 P2b（現役ドラフト）tests. node off_p2b.js <html> <save md100.json> <out.json>
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
const mdOf = B => B.ev(`CUR_N.S.curMd`);
async function toMd(B, m) { for (let i = 0; i < 80; i++) { const x = await mdOf(B); if (x >= m && x < 120) return x; await days(B.p, 1); } return mdOf(B); }
const snapState = B => B.p.evaluate(() => JSON.stringify(window.__game.state));
(async () => {
  const [file, st] = process.argv.slice(2); const json0 = fs.readFileSync(st, 'utf8'); const t0 = Date.now();
  const B = await load(file, json0, 21); await toMd(B, 104);
  // ---- T37：候補の資格・提出の規則・非公開 ----
  const t37 = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,my=N.mgr.team,T=N.L.teams[my],A=offAdY(N,y); const all=[...T.bat,...T.pit,...(T.fb||[]),...(T.fp||[])].filter(id=>id!=='ME'&&N.L.players[id]);
    const E=all.map(id=>[id,offAdElig(N,id,y)]); const fr=E.find(([id])=>N.L.players[id].fr); const fa=E.find(([id,e])=>e.why.some(w=>/FA権/.test(w))); const big=E.find(([id,e])=>e.why.some(w=>/1億円以上/.test(w)));
    const ok=E.filter(([id,e])=>e.ok&&!e.hi).map(x=>x[0]); const mid=ok[0], c=offCon(N,mid), keep=JSON.stringify(c.yrs); c.yrs[y+1]={sal:c.yrs[y].sal,g:1,how:'複数年'}; c.yrs[y+2]={sal:c.yrs[y].sal,g:1,how:'複数年'}; const multi=offAdElig(N,mid,y); c.yrs=JSON.parse(keep);
    const cpu=Object.keys(N.L.teams).filter(t=>t!==my), ta=cpu[0], tb=cpu[1]; const pa=N.L.teams[ta].bat.find(id=>offAdElig(N,id,y).ok&&N.L.players[id].pos!=='C'), pb=N.L.teams[tb].bat.find(id=>offAdElig(N,id,y).ok&&N.L.players[id].pos!=='C');
    const tr=offTxCommit(N,{ id:'test:p2b:tr:'+y, type:'トレード', moves:[{pid:pa,from:ta,to:tb,list:'bat'},{pid:pb,from:tb,to:ta,list:'bat'}], why:'試験のトレード' }); const acq=offAdElig(N,pa,y);
    // 高年俸の規則：5000万円以上1億円未満の対象選手が2人以上いる球団で確かめる
    let hiT=null, hiE=null; for (const t of Object.keys(N.L.teams)) { const TT=N.L.teams[t]; const L=[...TT.bat,...TT.pit,...(TT.fb||[]),...(TT.fp||[])].filter(id=>id!=='ME'&&N.L.players[id]).map(id=>[id,offAdElig(N,id,y)]); const hi=L.filter(x=>x[1].ok&&x[1].hi).map(x=>x[0]), lo=L.filter(x=>x[1].ok&&!x[1].hi).map(x=>x[0]); if (hi.length>=2&&lo.length>=2) { hiT=t; hiE={ two:offAdCheckList(N,t,[hi[0],hi[1],lo[0]],y), oneTwo:offAdCheckList(N,t,[hi[0],lo[0]],y), oneThree:offAdCheckList(N,t,[hi[0],lo[0],lo[1]],y), sal:[hi[0],hi[1]].map(id=>offAdElig(N,id,y).sal) }; break; } }
    const lo=ok.slice(1); const s1=offAdSubmit(N,my,[lo[0]],'試験'), s4=fr?offAdSubmit(N,my,[fr[0],lo[0]],'試験'):null, s5=offAdSubmit(N,my,[lo[0],lo[0]],'試験'), own=offAdSubmit(N,ta,[N.L.teams[my].bat[0],lo[0]],'試験');
    const s6=offAdSubmit(N,my,[lo[0],lo[1]],'監督');
    return { st:A.st, foreign:fr&&{n:tmName(N,fr[0]),why:fr[1].why}, fa:fa&&{n:tmName(N,fa[0]),why:fa[1].why}, big:big&&{n:tmName(N,big[0]),why:big[1].why}, multi:{n:tmName(N,mid),why:multi.why}, trade:{ok:tr.ok,err:tr.err||null,n:tmName(N,pa),why:acq.why}, hiTeam:hiT, hi:hiE, s1, s4, s5, otherTeamsPlayer:own, s6, mine:(A.lists[my]||[]).map(id=>tmName(N,id)), cpuListsBeforeDeadline:Object.keys(A.lists).filter(t=>t!==my).length }; })()`);
  const hiOk = !t37.hi || (!t37.hi.two.ok && !t37.hi.oneTwo.ok && t37.hi.oneThree.ok);
  rec('T37', t37.st === '提出受付' && t37.foreign && t37.foreign.why.includes('外国人選手') && t37.multi.why.includes('複数年契約') && (!t37.fa || t37.fa.why.some(w => /FA権/.test(w))) && t37.trade.ok && t37.trade.why.some(w => /トレードで獲得/.test(w)) && !t37.s1.ok && /以上/.test(t37.s1.why) && (!t37.s4 || (!t37.s4.ok && /対象外/.test(t37.s4.why))) && !t37.s5.ok && /重複/.test(t37.s5.why) && !t37.otherTeamsPlayer.ok && t37.s6.ok && hiOk && t37.cpuListsBeforeDeadline === 0 ? 'PASS' : 'FAIL', t37);
  // ---- 締切（保留名簿の公示の日）：全球団の候補・資格の再確認 ----
  await toMd(B, 110);
  const lock = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,my=N.mgr.team,A=offAdY(N,y); const bad=[]; for (const [t,L] of Object.entries(A.lists)) { const c=offAdCheckList(N,t,L,y); if(!c.ok) bad.push([t,c.err]); } return { st:A.st, teams:Object.keys(A.lists).length, n:Object.keys(A.own).length, mineBy:A.sub[my]&&A.sub[my].by, bad, sizes:Object.fromEntries(Object.entries(A.lists).map(([t,L])=>[t,L.length])), none:Object.entries(A.sub).filter(([t,s])=>s.none).map(([t,s])=>[t,s.none]) }; })()`);
  // 監督の指名の希望：他球団の候補の評価の上位3人。自分の球団の選手は選べない
  const pref = await B.ev(`(()=>{ const N=CUR_N,y=N.S.y,my=N.mgr.team,A=offAdY(N,y); const mineOne=A.lists[my][0]; const bad=offAdSetPref(N,[mineOne]); const P=offAdPrefAuto(N,my,A).slice(0,3); const r=offAdSetPref(N,P); return { own:bad, set:r, pref:P.map(id=>[id,tmName(N,id),A.own[id]]) }; })()`);
  const preMeet = await snapState(B);
  await toMd(B, 112);
  const meet = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,my=N.mgr.team,A=offAdY(N,y); const wv=offAdWv(N); const P=A.picks, inN={}, outN={}; for (const x of P) { inN[x.t]=(inN[x.t]||0)+1; outN[x.from]=(outN[x.from]||0)+1; }
    const teams=Object.keys(A.lists); const one=teams.every(t=>inN[t]===1&&outN[t]===1); const self=P.filter(x=>x.t===x.from).length; const ids=[...P,...A.r2].filter(x=>x.id).map(x=>x.id); const dup=ids.length-new Set(ids).size; const prevPick=P.filter((x,i)=>i>0&&x.from===P[i-1].t).length;
    const top=Math.max(...teams.map(t=>A.tv[t]||0)); const tied=teams.filter(t=>(A.tv[t]||0)===top).sort((a,b)=>wv.indexOf(a)-wv.indexOf(b)); const firstOk=P[0]&&P[0].t===tied[0];
    // 次の指名球団の規則：指名された選手の球団（まだ指名していなければ）
    let chainOk=true; const done=new Set(); for (let i=0;i<P.length-1;i++){ done.add(P[i].t); const L=P[i].from; const exp=!done.has(L)?L:null; if (exp && P[i+1].t!==exp) chainOk=false; }
    const r2p=A.r2.filter(x=>x.id), dec=[]; let r2ok=true; for (const x of A.r2) { if(!x.id){ dec.push(x.t); continue; } if (dec.includes(x.from)) r2ok=false; } const lost2={}; for (const x of r2p) lost2[x.from]=(lost2[x.from]||0)+1; if (Object.values(lost2).some(v=>v>1)) r2ok=false;
    const minePick=P.find(x=>x.t===my); const myPref=A.pref[my]||[];
    const pend=ids.filter(id=>N.L.players[id]&&N.L.players[id].adPend===y).length;
    const tryTrade=(()=>{ const x=P[0], p=N.L.players[x.id]; const q=N.L.teams[x.t].bat.concat(N.L.teams[x.t].pit).map(id=>N.L.players[id]).find(z=>z&&z.id!=='ME'&&z.pos===p.pos); const r=trEval(N,x.t,x.from,[q],[p]); return { ok:r.ok, msg:r.msg }; })();
    const cons=P.concat(r2p).map(x=>{ const c=offCon(N,x.id,false); return [x.id, JSON.stringify(c?c.yrs:null)]; });
    return { st:A.st, picks:P.map(x=>[x.n,x.t,x.n0,x.from,x.how]), r2:A.r2.map(x=>[x.t,x.n0||'—',x.from||'—',x.how]), tv:A.tv, wv, one, self, dup, prevPick, firstOk, tied, chainOk, r2ok, mine:minePick&&{ n:minePick.n0, inPref:myPref.includes(minePick.id), how:minePick.how }, prefBy:A.prefBy[my], pend, tryTrade, cons, rosters:Object.fromEntries(Object.keys(N.L.teams).map(t=>[t,offRosterN(N,t)])) }; })()`);
  const postMeet = await snapState(B);
  await toMd(B, 114);
  const mv = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,A=offAdY(N,y),st=offTxStore(N); const P=[...A.picks,...A.r2].filter(x=>x.id); const cons=${JSON.stringify(meet.cons)};
    const placed=P.map(x=>{ const p=N.L.players[x.id]; return [x.n0, p&&p.team, x.t, (p&&p.hx||[]).some(h=>/現役ドラフト/.test(h[1]))]; });
    const conSame=cons.every(([id,j])=>{ const c=offCon(N,id,false); return JSON.stringify(c?c.yrs:null)===j; });
    const txs=Object.entries(st.tx).filter(([k,v])=>v.type==='現役ドラフト'); const a=offAudit(N); const r0=${JSON.stringify(meet.rosters)}; const net={}; for (const x of P) { net[x.t]=(net[x.t]||0)+1; net[x.from]=(net[x.from]||0)-1; }
    const c0=A.tx&&A.tx.cnt0, c1=A.tx&&A.tx.cnt1; const rosterOk=!!(c0&&c1)&&Object.keys(N.L.teams).every(t=>c1[t]-c0[t]===(net[t]||0)); const pend=P.filter(x=>N.L.players[x.id]&&N.L.players[x.id].adPend).length;
    return { st:A.st, tx:A.tx, txCount:txs.length, txMoves:txs.map(([k,v])=>[k,(v.moves||[]).length]), placed, allPlaced:placed.every(x=>x[1]===x[2]&&x[3]), conSame, rosterOk, pend, audit:(a.err||[]).length, auditSample:(a.err||[]).slice(0,3), plan:P.slice(0,3).map(x=>[x.n0,x.plan]) }; })()`);
  rec('T38', meet.st === '結果確定' && meet.one && meet.self === 0 && meet.dup === 0 && meet.prevPick === 0 && meet.firstOk && meet.chainOk && meet.r2ok && mv.st === '移籍済' && mv.allPlaced && mv.txCount >= 1 && mv.rosterOk && mv.audit === 0 ? 'PASS' : 'FAIL',
    { lock, picks: meet.picks, r2: meet.r2, votes: meet.tv, waiverOrder: meet.wv, everyTeamOneInOneOut: meet.one, selfPicks: meet.self, duplicates: meet.dup, pickedFromPreviousPicker: meet.prevPick, firstPickerIsMostVotes: meet.firstOk, tied: meet.tied, chainRule: meet.chainOk, round2Rule: meet.r2ok, transfer: { st: mv.st, tx: mv.tx, txMoves: mv.txMoves, allPlaced: mv.allPlaced, rosterNetMatches: mv.rosterOk }, audit: mv.audit });
  rec('T083', lock.bad.length === 0 && lock.teams >= 10 && mv.conSame && mv.allPlaced && mv.txCount >= 1 && mv.rosterOk && mv.pend === 0 && mv.audit === 0 ? 'PASS' : 'FAIL', { listsInvalidAtDeadline: lock.bad, teams: lock.teams, candidates: lock.n, sizes: lock.sizes, contractsUnchanged: mv.conSame, placed: mv.placed, rosterNetMatches: mv.rosterOk, pendingLeft: mv.pend, audit: mv.audit, auditSample: mv.auditSample });
  rec('AD-MGR', pref.set.ok && !pref.own.ok && /自分の球団/.test(pref.own.why || '') && meet.mine && meet.prefBy === '監督' && lock.mineBy === '監督' && !meet.tryTrade.ok && /現役ドラフト/.test(meet.tryTrade.msg || '') ? 'PASS' : 'FAIL',
    { note: '監督の提出と指名の希望が会議でそのまま使われる。自分の球団の選手は希望にできない。移籍待ちの選手はトレードで動かせない', submittedBy: lock.mineBy, prefSet: pref.set, ownRefused: pref.own, pref: pref.pref, myPick: meet.mine, prefBy: meet.prefBy, tradeOfPendingPlayer: meet.tryTrade, plan: mv.plan });
  // ---- 同点・2巡目の辞退・枠不足・史実準拠（会議の前の状態から） ----
  const B2 = await load(file, preMeet, 22);
  const edge = await B2.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,my=N.mgr.team,A=offAdY(N,y); const teams=Object.keys(A.lists), wv=offAdWv(N); const X=wv[5], Y=wv[2]; const cand=t=>A.lists[t][0]; const tgt={}, cnt={}; cnt[X]=0; cnt[Y]=0;
    for (const v of teams) { let t=null; if (v!==X&&cnt[X]<2) t=X; else if (v!==Y&&cnt[Y]<2) t=Y; else t=teams.find(u=>u!==v&&u!==X&&u!==Y&&!cnt[u]); if(!t) t=teams.find(u=>u!==v&&u!==X&&u!==Y&&cnt[u]<1)||teams.find(u=>u!==v); cnt[t]=(cnt[t]||0)+1; tgt[v]=t; A.pref[v]=[cand(t)]; A.prefBy[v]='試験'; }
    // 枠不足：カスタムの規則で支配下の上限を監督の球団の人数にする（2巡目に参加）
    const cfg=offCfg(N).cfg, m0=cfg.ruleMode, c0=JSON.stringify(cfg.custom); cfg.ruleMode='custom'; cfg.custom=Object.assign({}, cfg.custom, { 'roster.max': offRosterN(N,my) }); A.r2opt[my]=true;
    const r=offAdMeet(N); cfg.ruleMode=m0; cfg.custom=JSON.parse(c0);
    const myR2=A.r2.find(x=>x.t===my); const dec=A.r2.filter(x=>!x.id).map(x=>[x.t,x.how]);
    cfg.ruleMode='historic'; const h04=offAdRules(N,2004), h25=offAdRules(N,2025), h23=offAdRules(N,2023); cfg.ruleMode=m0;
    return { X, Y, cnt, tvTop:Object.entries(A.tv).sort((a,b)=>b[1]-a[1]).slice(0,3), first:A.picks[0]&&A.picks[0].t, expectFirst:Y, myR2, declined:dec, historic:{ y2004:{ok:h04.ok,why:h04.why}, y2023:{ok:h23.ok,why:h23.why}, y2025:{ok:h25.ok,why:h25.why} } }; })()`);
  rec('AD-EDGE', edge.first === edge.expectFirst && edge.myR2 && /枠が足りない/.test(edge.myR2.how) && !edge.historic.y2004.ok && /2022/.test(edge.historic.y2004.why) && !edge.historic.y2025.ok && /要確認/.test(edge.historic.y2025.why) ? 'PASS' : 'FAIL', edge);
  await B2.b.close();
  // ---- 中断・再開：会議のあと・移籍の公示の前のセーブから ----
  const B3 = await load(file, postMeet, 23); await toMd(B3, 114);
  const res3 = await B3.ev(`(()=>{ const N=CUR_N,y=N.S.y,A=offAdY(N,y),st=offTxStore(N); const P=[...A.picks,...A.r2].filter(x=>x.id); return { st:A.st, tx:Object.keys(st.tx).filter(k=>k.startsWith('adraft:')), placed:P.map(x=>[x.id, N.L.players[x.id]&&N.L.players[x.id].team, x.t]), audit:(offAudit(N).err||[]).length }; })()`);
  // もう一度同じ日の処理をしても二重に動かない
  const again = await B3.ev(`(()=>{ const N=CUR_N,y=N.S.y,A=offAdY(N,y); A.st='結果確定'; const r=offAdMove(N); const P=[...A.picks,...A.r2].filter(x=>x.id); return { r, placed:P.map(x=>[x.id, N.L.players[x.id]&&N.L.players[x.id].team, x.t]), where:P.map(x=>offWhere(N,x.id).length) }; })()`);
  rec('AD-RESUME', res3.st === '移籍済' && res3.placed.every(x => x[1] === x[2]) && res3.audit === 0 && again.where.every(n => n === 1) && again.placed.every(x => x[1] === x[2]) && res3.tx.length >= 1 ? 'PASS' : 'FAIL', { resumed: res3, secondRun: again });
  await B3.b.close();
  // ---- 実際の運用：監督が何もしない（同じセーブから翌年の開幕前まで） ----
  const B4 = await load(file, json0, 24); await toMd(B4, 113);
  const nat = await B4.ev(`(()=>{ const N=CUR_N,y=N.S.y,my=N.mgr.team,A=offAdY(N,y); return { st:A.st, mineBy:A.sub[my]&&A.sub[my].by, prefBy:A.prefBy[my], picks:A.picks.length, r2:A.r2.filter(x=>x.id).length, log:A.log.slice(-4) }; })()`);
  await toMd(B4, 115);
  for (let i = 0; i < 14; i++) { const m = await mdOf(B4); if (m >= 2 && m < 50) break; await days(B4.p, 1); }
  const nat2 = await B4.ev(`(()=>{ const N=CUR_N,my=N.mgr.team; const A=offAdY(N,N.S.y-1); const P=[...A.picks,...A.r2].filter(x=>x.id); const tab=offAdTab(N); const txt=JSON.stringify(tab); const a=offAudit(N); return { y:N.S.y, md:N.S.curMd, st:A.st, moved:P.filter(x=>x.done).length, stillThere:P.filter(x=>N.L.players[x.id]&&N.L.players[x.id].team===x.t).map(x=>x.n0), gone:P.filter(x=>!(N.L.players[x.id]&&N.L.players[x.id].team===x.t)).map(x=>[x.n0, N.L.players[x.id]?N.L.players[x.id].team:'削除']), nan:/NaN|undefined/.test(txt), sections:tab.blocks.filter(b=>b.t==='sec').map(b=>b.title), audit:(a.err||[]).length, auditSample:(a.err||[]).slice(0,3) }; })()`);
  rec('OFF-P2b-REAL', nat.st === '結果確定' && /編成部長/.test(nat.mineBy || '') && /編成部長/.test(nat.prefBy || '') && nat.picks >= 10 && nat2.y === 2005 && nat2.st === '移籍済' && nat2.moved === nat.picks + nat.r2 && !nat2.nan && nat2.audit === 0 ? 'PASS' : 'FAIL', { beforeMove: nat, nextYear: nat2, sec: Math.round((Date.now() - t0) / 1000) });
  process.exit(0);
})();
