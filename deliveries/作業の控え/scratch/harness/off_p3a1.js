// OFFSEASON 2.0 P3a-1：秋季キャンプ・自主トレ・春季キャンプの練習・練習施設・新球種・メンター。node off_p3a1.js <html> <md100.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s100, , dir] = process.argv.slice(2); const j100 = fs.readFileSync(s100, 'utf8'); const t0 = Date.now();
  const B = await load(file, j100, 51); if (dir) await B.p.setViewportSize({ width: 390, height: 844 });
  const md0 = await B.ev(`ocpMd(CUR_N)`); const y0 = await B.ev(`CUR_N.S.y`);
  // ---- T089：施設は完成まで効かない／同じイベントをやり直しても二重に伸びない ----
  const f1 = await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,day=tmNowDay(N); const f=ocpFacInit(N,my); const lv0=ocpFacLv(N,my,day), top0=ocpFacTop(N,my);
    N.mgr.money = Math.max(num(N.mgr.money), 5e9); const m0=N.mgr.money; const b=ocpFacBuild(N,my,'監督'); const b2=ocpFacBuild(N,my,'監督'); const q=f.q[f.q.length-1];
    const lvNow=ocpFacLv(N,my,day), lvBefore=ocpFacLv(N,my,q?q.done-1:day), lvAfter=ocpFacLv(N,my,q?q.done:day);
    const w2=ocpFacBuild(N,my,'監督'); const pay=Object.values(offFin(N,my).paid).filter(x=>String(x.from).startsWith('fac:')).length;
    return { lv0, top0, b, again: b2, building: w2, q: q&&{lv:q.lv,start:q.start,done:q.done,cost:q.cost}, lvNow, lvBefore, lvAfter, mult:[OCP_FAC.mult[lvNow],OCP_FAC.mult[lvBefore],OCP_FAC.mult[lvAfter]], cashDelta: m0-N.mgr.money, pay }; })()`);
  const facOk = f1.b.ok && f1.lvBefore === f1.lv0 && f1.lvAfter === f1.q.lv && f1.mult[1] === f1.mult[0] && f1.mult[2] > f1.mult[1] && f1.cashDelta === f1.q.cost && f1.pay === 1 && !f1.building.ok && !f1.again.ok; // 2回目は建てない・二重に払わない
  // 再実施のガード（途中で止まって、やり直しても二重に伸びない）
  const dd = await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,K=ocpStore(N),y=N.S.y,ev='ac:'+y+':'+my; const ids=ocpAll(N,my); const snap=()=>JSON.stringify(ids.map(id=>{const p=N.L.players[id];return [p.eye,p.con,p.pow,p.spd,p.fld,p.arm,p.ctl,p.vel,p.brk,p.sta,p.pts&&p.pts.length,JSON.stringify(p.lrn||{})];}));
    const a0=snap(); const r1=ocpRun(N,my,'ac'); const a1=snap(); delete K.done[ev]; const r2=ocpRun(N,my,'ac'); const a2=snap(); const r3=ocpRun(N,my,'ac');
    // 他の球団も：完了の印がなくなっても、選手ごとの印で二重に伸びない
    const cp=Object.keys(N.L.teams).filter(t=>t!==my)[0], idc=ocpAll(N,cp), sn=()=>JSON.stringify(idc.map(id=>{const p=N.L.players[id];return [p.eye,p.con,p.pow,p.spd,p.fld,p.arm,p.ctl,p.vel,p.brk,p.sta];})); const c0=sn(); ocpRun(N,cp,'ac'); const c1=sn(); delete K.done['ac:'+y+':'+cp]; ocpRun(N,cp,'ac'); const c2=sn();
    return { changed: a0!==a1, n: r1.n, gain: r1.gain, again: r3.again||0, noDouble: a1===a2, cpuChanged: c0!==c1, cpuNoDouble: c1===c2, tag: N.L.players[ids[0]].dve }; })()`);
  rec('T089', facOk && dd.noDouble && dd.cpuNoDouble && dd.changed && dd.again ? 'PASS' : 'FAIL', { facility: f1, rerun: dd });
  // ---- 年の上限 ----
  const cap = await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,id=ocpAll(N,my).find(i=>N.L.players[i].pos!=='P'),p=N.L.players[id]; p.eye=50; p.con=50; p.dvy=null; let g1=0,g2=0; for(let i=0;i<30;i++){ g1+=ocpGain(p,'eye',1,N.S.y); g2+=ocpGain(p,'con',1,N.S.y);} const D=p.dvy; const g3=ocpGain(p,'pow',1,N.S.y); const y2=ocpGain(p,'eye',1,N.S.y+1); return { eye:g1, con:g2, tot:D.t, pow:g3, nextYear:y2, v:[p.eye,p.con] }; })()`);
  rec('OCP-CAP', cap.eye === 4 && cap.con === 4 && cap.tot === 8 && cap.pow === 0 && cap.nextYear === 1 ? 'PASS' : 'FAIL', cap);
  // ---- T090：故障中の高負荷をブロック／習得途中の新球種は持ち球に入らない ----
  const inj = await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,T=N.L.teams[my],id=T.bat.find(i=>i!=='ME'&&N.L.players[i].pos!=='P'),p=N.L.players[id],K=ocpStore(N); const keep=p.inj; p.inj=12;
    const set=ocpSet(N,'jt',id,'basic','eye'); const setY=ocpSet(N,'jt',id,'young','con'); const okRest=ocpSet(N,'jt',id,'rest',null); const okRehab=ocpSet(N,'jt',id,'rehab',null);
    const prop=ocpPropose(N,my,'jt',id); // 強制的に高負荷を上書き（古いデータ）しても実施でブロック
    const y=N.S.y; K.ov['jt:'+y]={ [id]: { g:'basic', th:'eye' } }; const pl=ocpPlan(N,my,'jt',id); const e0=p.eye; const r=ocpTrain(N,my,'jt',id,{}); const same=p.eye===e0; delete K.ov['jt:'+y]; const inj0=p.inj; p.inj=keep; return { set, setY, okRest, okRehab, prop, plan: pl, blockedFlag: r.blocked, noGain: same, injAfter: inj0 }; })()`);
  const ptT = await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,T=N.L.teams[my],id=T.pit.find(i=>N.L.players[i].pos==='P'&&N.L.players[i].brk>=50)||T.pit[0],p=N.L.players[id],K=ocpStore(N); p.inj=0; p.pts=['sl','fk']; p.brk=Math.max(p.brk,60); p.age=23; p.pot=1.1; delete p.lrn; const left=ocpPtLeft(p), k=left[0]; const y=N.S.y; K.ov['ac:'+y]={ [id]: { g:'basic', th:'pt:'+k } };
    const steps=[]; let learnedAt=null; const before=pitchSet(p).slice(); for(let i=0;i<6;i++){ p.dve=null; const r=ocpTrain(N,my,['ac','sc','jt'][i%3],id,{}); const inSet=pitchSet(p).includes(k); steps.push([p.lrn?p.lrn[k]:null,inSet,r.learned||null]); if(r.learned){ learnedAt=i; break; } }
    // 習得途中は持ち球にない：その間にエンジンが持ち球を読むときも新球種は入らない
    p.lrn={ [k]:60 }; p.pts=['sl','fk']; const calls=[]; const _ps=pitchSet; const g={pitchers:new Map(),seed:1}; const lp=leadPitcher(g,p,null); const types=lp.types||lp.t||null; const partialInSet=pitchSet(p).includes(k);
    delete K.ov['ac:'+y]; return { k, before, steps, learnedAt, partialInSet, lpKeys: Object.keys(lp||{}).slice(0,8), after: pitchSet(p) }; })()`);
  const ptOk = ptT.steps.length && ptT.steps.slice(0, ptT.learnedAt == null ? ptT.steps.length : ptT.learnedAt).every(s => s[1] === false) && !ptT.partialInSet && (ptT.learnedAt == null || ptT.steps[ptT.learnedAt][1] === true);
  rec('T090', !inj.set.ok && inj.set.blocked && !inj.setY.ok && inj.okRest.ok && inj.okRehab.ok && inj.prop.g === 'rehab' && inj.plan.g === 'rehab' && inj.blockedFlag && inj.noGain && ptOk && ptT.learnedAt != null ? 'PASS' : 'FAIL', { injured: inj, pitch: ptT });
  // ---- 習得途中の新球種が、実際の試合で投げられない（ほかの全投手のチェンジアップを外し、この投手だけが ch を持つ・持たない状態で試合を流す） ----
  const eng = await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,T=N.L.teams[my]; const all=Object.values(N.L.players).filter(p=>p.pos==='P'); all.forEach(p=>{ p.pts=['sl','cv']; delete p.lrn; });
    const id=T.pit.find(i=>N.L.players[i].role==='SP')||T.pit[0], p=N.L.players[id]; p.pts=['sl','cv']; p.lrn={ ch: 80 };
    const run=(maxG)=>{ const thrown=new Set(); let by=0; const _lc=leadCommit; leadCommit=function(st,q){ thrown.add(q.t); return _lc.apply(this,arguments); }; const _lp=leadPitcher; leadPitcher=function(g,pp,season){ if(pp.id===id) by++; return _lp.apply(this,arguments); };
      let games=0; try { const S0={bs:{},ps:{},rel:{},y:N.S.y}; const ctx={ L:N.L, S:S0, N, me:null, kind:'X', P:i=>N.L.players[i], sink:{ bat:i=>padA(S0.bs[i]||(S0.bs[i]=newB()),BL), pit:i=>padA(S0.ps[i]||(S0.ps[i]=newP()),PL_), rel:S0.rel, round:0 } };
        const opp=Object.keys(N.L.teams).filter(t=>t!==my)[0]; for(let g=0;g<maxG;g++){ ctx.sink.round=g; const dh=TEAM[my].lg==='P'; const H=prepTeam(ctx,g%2?my:opp,dh), A=prepTeam(ctx,g%2?opp:my,dh); simGame(ctx,H,A); games++; if(by>0&&games>=6) break; } } finally { leadCommit=_lc; leadPitcher=_lp; }
      return { games, types:[...thrown].sort(), pitcherSeen: by }; };
    const partial=run(40); p.lrn=null; delete p.lrn; p.pts=['sl','cv','ch']; const mastered=run(40); return { pid:id, partial, mastered, setPartial: pitchSet(p) }; })()`);
  rec('T090-GAME', eng.partial.pitcherSeen > 0 && !eng.partial.types.includes('ch') && eng.mastered.pitcherSeen > 0 && eng.mastered.types.includes('ch') ? 'PASS' : 'FAIL', eng);
  // ---- 秋季キャンプ（実際の日付）→ 自主トレ → 春季キャンプ → 翌年の開幕前 ----
  const snapA = await B.ev(`(()=>{ const N=CUR_N; return JSON.stringify(Object.values(N.L.players).map(p=>[p.id,p.eye,p.con,p.pow,p.spd,p.fld,p.arm,p.ctl,p.vel,p.brk,p.sta])); })()`);
  const trace = []; let last = null;
  for (let i = 0; i < 80; i++) { const st = await B.ev(`(()=>{ const N=CUR_N,K=ocpStore(N); return { md: ocpMd(N), y: N.S&&N.S.y, done: Object.keys(K.done).length }; })()`); if (!last || st.done !== last.done) trace.push(st); last = st; if (st.y > y0 && st.md >= 28) break; await days(B.p, 1); }
  const Z = await B.ev(`(()=>{ const N=CUR_N,K=ocpStore(N),y=${y0},my=N.mgr.team; const teams=Object.keys(N.L.teams); const has=(ph,yy)=>teams.every(t=>K.done[ph+':'+yy+':'+t]); const tot=(ph,yy)=>teams.reduce((s,t)=>s+(K.done[ph+':'+yy+':'+t]?K.done[ph+':'+yy+':'+t].gain:0),0);
    let nan=0,over=0; const yy=N.S.y; for(const id in N.L.players){ const p=N.L.players[id]; for(const a of ['eye','con','pow','spd','fld','arm','ctl','vel','brk','sta']) if(p[a]!=null&&!Number.isFinite(Number(p[a]))) nan++; if(p.dvy&&(p.dvy.t>OCP_CAP.total||Object.values(p.dvy.a).some(v=>v>OCP_CAP.attr))) over++; }
    const au=offAudit(N); const mine=Object.keys(K.dev).filter(k=>k.includes(':'+my+':')).length; const mentors=Object.values(K.dev).filter(d=>d.mentor).length; const logs=K.log.slice(-6).map(x=>x[1]);
    return { y:yy, ac: has('ac',y), jt: has('jt',yy), sc: has('sc',yy), gain:{ ac: tot('ac',y), jt: tot('jt',yy), sc: tot('sc',yy) }, doneKeys:Object.keys(K.done).length, nan, over, audit:{ err:(au.err||[]).slice(0,4), warn:(au.warn||[]).length }, mine, mentors, logs }; })()`);
  const snapB = await B.ev(`(()=>{ const N=CUR_N; return JSON.stringify(Object.values(N.L.players).map(p=>[p.id,p.eye,p.con,p.pow,p.spd,p.fld,p.arm,p.ctl,p.vel,p.brk,p.sta])); })()`);
  rec('OCP-YEAR', Z.ac && Z.jt && Z.sc && !Z.nan && !Z.over && !(Z.audit.err.length) && Z.mine > 30 && Z.gain.ac > 0 && Z.gain.jt >= 0 && Z.gain.sc > 0 ? 'PASS' : 'FAIL', { startMd: md0, startY: y0, trace, result: Z });
  // ---- 規則の同一性（監督の球団とCPU球団が同じ関数・同じ提案） ----
  const same = await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,K=ocpStore(N); K.ov={}; const ids=ocpAll(N,my).slice(0,25); const eq=ids.every(id=>{ const a=ocpPlan(N,my,'sc',id), b=ocpPropose(N,my,'sc',id); return a.g===b.g&&a.th===b.th; }); const cpu=Object.keys(N.L.teams).filter(t=>t!==my)[0]; const gcpu=ocpAll(N,cpu).slice(0,25).map(id=>ocpPlan(N,cpu,'sc',id).by); return { eq, cpuBy:[...new Set(gcpu)], sameFn: String(ocpRun).length>0 }; })()`);
  rec('OCP-SAME', same.eq && same.cpuBy.length === 1 && same.cpuBy[0] === 'CPU' ? 'PASS' : 'FAIL', same);
  // ---- メンター：ベテランの能力を複製しない・1人が教えるのは2人まで ----
  const mn = await B.ev(`(()=>{ const N=CUR_N,my=N.mgr.team,T=N.L.teams[my]; const ids=ocpAll(N,my).map(i=>N.L.players[i]); const vet=ids.find(p=>p.age>=30&&p.pos!=='P'&&p.eye>=60), kids=ids.filter(p=>p.age<=22&&p.pos!=='P'&&p.age>=18);
    kids.slice(0,3).forEach(k=>{ k.eye=Math.min(k.eye,vet?vet.eye-8:40); }); const used={}; const vetSnap=vet&&JSON.stringify(vet); const res=kids.slice(0,3).map(k=>{ const m=ocpMentor(N,my,k.id,'eye',used); return m&&m.id; }); const cnt=Object.values(used); const trSame=vet&&JSON.stringify(vet)===vetSnap;
    return { vet: vet&&vet.id, kids: kids.length, res, used, maxTaught: Math.max(0,...cnt), vetUnchanged: trSame }; })()`);
  rec('OCP-MENTOR', mn.vet && mn.maxTaught <= 2 && mn.vetUnchanged && mn.res.some(Boolean) ? 'PASS' : 'FAIL', mn);
  // ---- 画面：タブ・操作メニュー ----
  const ui = await B.p.evaluate(async () => { const ev = window.__tmEval, N = ev('CUR_N'); const P = ev('offPage')(N), tab = P.tabs.find(t => t.label === 'キャンプ'); const log = []; const my = N.mgr.team; const k = ev('ocpStore')(N); k.done = {};
    const sc = { async pick(t, opts, o) { log.push([t, opts.length]); const i = log.length; return i === 1 ? 0 : i === 2 ? 0 : i === 3 ? 0 : i === 4 ? 0 : -1; }, async info(t, l) { log.push(['info', t, Array.isArray(l) ? l.join('/') : l]); }, say(s) { log.push(['say', s]); } };
    let err = null; try { await ev('offCampFlow')(sc, N); } catch (e) { err = String(e).slice(0, 200); }
    const hub = ev('tmHubItems')(sc, window.__game, N).find(x => x.lab === '編成センター'); const items = (hub && hub.extra || []).map(x => x[0]);
    return { tab: !!tab, blocks: tab && tab.blocks.length, rows: tab && tab.blocks.filter(b => b.t === 'table').map(b => b.rows.length), hubItem: items.some(s => /キャンプ/.test(s)), log: log.slice(0, 6), err }; });
  rec('OCP-UI', ui.tab && ui.blocks >= 5 && ui.hubItem && !ui.err ? 'PASS' : 'FAIL', ui);
  if (dir) { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const ev = window.__tmEval, N = ev('CUR_N'); const P = ev('offPage')(N); const i = P.tabs.findIndex(t => t.label === 'キャンプ'); sc.rich('編成センター', () => ev('offPage')(N), { sub: 'オフシーズン・規則・台帳' }); const m = sc.modal; if (m) { const E = m.stack[m.stack.length - 1]; E.st.tab = i; } }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/camp_tab.png` }); }
  rec('PAGE-ERR', B.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.slice(0, 3));
  console.log('time', Math.round((Date.now() - t0) / 1000), 's'); process.exit(0);
})();
