// P0 scenario tests (targeted). node scen_p0.js <html> <outJson> [origHtmlForCompat]
const { boot, newMgrGame, days } = require('./lib');
const fs = require('fs');
const R = {};
const rec = (id, status, evidence) => { R[id] = { status, evidence }; console.log(id, status, JSON.stringify(evidence).slice(0, 300)); };
(async () => {
  const [file, outJson, orig] = process.argv.slice(2);
  // ---------- regression: title screen, soccer mode switch ----------
  {
    const { b, p, errs } = await boot(file);
    const r = await p.evaluate(async () => { const sw = document.querySelector('#modeSw button[data-m="soc"]'); if (!sw) return 'no switch'; sw.click(); await new Promise(z => setTimeout(z, 800)); const bb = document.querySelector('#modeSw button[data-m="bb"]'); const ok = !!window.SOC_UI || typeof window.__SOC_DATA === 'object'; bb && bb.click(); await new Promise(z => setTimeout(z, 300)); return { socUI: typeof window.SOC_UI, socData: typeof window.__SOC_DATA, ok }; });
    rec('REG-SOCCER', errs.length === 0 ? 'PASS' : 'FAIL', { r, errs: errs.slice(0, 3) });
    await b.close();
  }
  // ---------- main session ----------
  const { b, p, errs, ev } = await boot(file); let Y04E = null;
  await newMgrGame(p, { team: 'T', league: { T: 1987 } });
  await days(p, 12);
  // D01–D03, D06: data contract (fixed cases from the spec)
  rec('D01-D03', await ev(`(()=>{ const c=[[87,531,4.42],[83,490,4.57],[34,155,5.92]]; return c.every(([er,o,e])=>tmFmt(tmERA(er,o))===e.toFixed(2)); })()`) ? 'PASS' : 'FAIL', await ev(`[tmFmt(tmERA(87,531)), tmFmt(tmERA(83,490)), tmFmt(tmERA(34,155))]`));
  rec('D06', await ev(`tmERA(5,0)===null && tmBB9(null,10)===null && tmCol(null,TM_SEASON_P,'ER')===null && tmCol([],TM_SEASON_P,'ER')===null && tmFmt(null)==='—' && tmERA(0,27)===0`) ? 'PASS' : 'FAIL', await ev(`[tmERA(5,0), tmCol([],TM_SEASON_P,'ER'), tmFmt(null), tmERA(0,27)]`));
  rec('D05-unit', await ev(`tmUnearned(2,1) && tmUnearned(1,2) && !tmUnearned(2,0) && !tmUnearned(1,1)`) ? 'PASS' : 'FAIL', '失策で増えたアウト＋実際のアウト≧3以降の得点は非自責');
  // S10: preview prep does not change load / S.fat; same gid processed once
  rec('S10', await ev(`(()=>{ const N=CUR_N,S=N.S,tid=N.mgr.team; const f0=JSON.stringify(S.fat), l0=JSON.stringify(S.tm.load), lsp0=JSON.stringify(S.lsp); const ctx=mkGameCtx(N,S,tid,'G','R',S.curMd,S.done); prepTeam(ctx, tid, false, {noRotate:true}); const ok1 = f0===JSON.stringify(S.fat) && l0===JSON.stringify(S.tm.load);
      const gid=S.tm.order[S.tm.order.length-1], G=S.tm.games[gid], n0=S.tm.order.length; tmAfterGame(N,S,{gid, day:G.d, kind:G.k, round:G.r, h:G.h, a:G.a, conf:{}, plan:null, sp:{}}, {pl:{}, bl:{}, app:{}, hs:0, as:0}, false); const ok2 = S.tm.order.length===n0 && JSON.stringify(S.tm.load)===l0; return {ok:ok1&&ok2, ok1, ok2}; })()`).then(r => r.ok ? 'PASS' : 'FAIL'), 'プレビュー（noRotate）で負荷・選出負荷が変わらない／同じ試合IDの実績は二重に確定しない');
  // Y05: DH derivation — only the no-DH order is fixed; a DH game uses it plus a DH
  rec('Y05', await ev(`(()=>{ const N=CUR_N,S=N.S,K=N.mgr,tid=K.team; const save=JSON.stringify(K.ord); K.ord.nodh=kmAutoOrder(N,tid,false); K.ord.dh=null; const ctx=mkGameCtx(N,S,'H',tid,'R',S.curMd,S.done); const r=prepTeam(ctx, tid, true, {noRotate:true}); const ids=r.lineup.filter(id=>r.pos[id]); const keep=K.ord.nodh.every(o=>ids.includes(o.id)); const hasDH=ids.some(id=>r.pos[id]==='DH'); const why=(r.tmWhy||[]).map(w=>w.t); const legal=!(r.tmWarn||[]).some(w=>w.k==='legal'); K.ord=JSON.parse(save); return {ok: keep&&hasDH&&legal&&why.some(t=>/指名打者/.test(t)), keep, hasDH, legal, why}; })()`).then(r => r.ok ? 'PASS' : 'FAIL'), 'DHなしの固定打順＋DHありの試合 → 固定打順を保ち、指名打者を加え、理由を記録');
  // Y04 / pin: pin a catcher-only bench player into the 6th slot occupied by a SS → must not play SS silently
  rec('Y04', await ev(`(()=>{ const N=CUR_N,S=N.S,K=N.mgr,tid=K.team,T=N.L.teams[tid]; const save=JSON.stringify({ord:K.ord,lk:K.lk}); K.ord.nodh=kmAutoOrder(N,tid,false); K.ord.dh=kmAutoOrder(N,tid,true);
      const ord=K.ord.nodh, ssI=ord.findIndex(o=>o.pos==='SS'); const bench=T.bat.map(id=>N.L.players[id]).filter(p=>p&&p.id!=='ME'&&p.pos!=='P'&&!ord.some(o=>o.id===p.id)&&!(p.inj>0)); const benchC=bench.find(p=>p.pos==='C')||bench.find(p=>tmCanPlay(p,'SS')<1); /* 遊撃手を守れない控えの野手（捕手がいなければほかの守備の選手） */ if(!benchC||ssI<0){ K.ord=JSON.parse(save).ord; return {ok:false, skip:'no bench catcher'}; }
      K.lk = K.lk||{}; K.lk.slot={}; K.lk.slot[ssI+1]=benchC.id; const ctx=mkGameCtx(N,S,tid,'G','R',S.curMd,S.done); const r=prepTeam(ctx, tid, false, {noRotate:true});
      const ps=r.pos[benchC.id], why=(r.tmWhy||[]).map(w=>w.t), warn=(r.tmWarn||[]).map(w=>w.t); const o=JSON.parse(save); K.ord=o.ord; K.lk=o.lk;
      return {ok: ps!=null && (ps!=='SS' || warn.length>0) && why.some(t=>/打順の固定/.test(t)), ps, why, warn, bench: benchC.n, benchPos: benchC.pos}; })()`).then(r => { Y04E = r; return r.ok ? 'PASS' : r.skip ? 'UNVERIFIED' : 'FAIL'; }), '打順固定で守れない位置を引きついだ場合、守れる配置に直すか警告を記録');
  if (R.Y04 && Y04E) { R.Y04.evidence = { note: R.Y04.evidence, detail: Y04E }; }
  // A08 / Y08: trade — stars for prospects
  await (ev(`(()=>{ const N=CUR_N,me=N.mgr.team; const out=[]; let rej=0, acc=0, orig=0;
      for (const ot of ['G','D','YB','C','S']) { const OT=N.L.teams[ot], MT=N.L.teams[me]; const star=[...OT.bat,...OT.pit].map(id=>N.L.players[id]).filter(p=>p&&!(p.inj>0)).sort((a,b)=>ovrOf(b)-ovrOf(a))[0];
        const pros=[...MT.bat,...MT.pit,...MT.fb,...MT.fp].map(id=>N.L.players[id]).filter(p=>p&&p.id!=='ME'&&num(p.age)<=25).sort((a,b)=>kmTV(b)-kmTV(a)).slice(0,2);
        if(!star||!pros.length) continue; const r=trEval(N,me,ot,pros,[star]); const r0=_tmTrEval0(N,me,ot,pros,[star]); if(!r.ok) rej++; else acc++; if(r0.ok) orig++; out.push({star:shortName(star), give:pros.map(shortName), tm:r.ok, orig:r0.ok, ratio:r.tm&&r.tm.ratio, need:r.tm&&r.tm.need, why:r.why}); }
      // a fair one: a mid player for a similar mid player
      const ot='G', OT=N.L.teams[ot], MT=N.L.teams[me], mid=a=>a.map(id=>N.L.players[id]).filter(p=>p&&p.pos!=='P'&&!(p.inj>0)).sort((a,b)=>ovrOf(b)-ovrOf(a))[6];
      const f1=mid(MT.bat), f2=mid(OT.bat); const fair = f1&&f2 ? trEval(N,me,ot,[f1],[f2]) : null;
      // balanced: our best player + a prospect for their star → should be possible in some cases
      let bal=0, balN=0, balOld=0; const balL=[]; for (const ot of ['G','D','YB','C','S']) { const OT=N.L.teams[ot], MT=N.L.teams[me]; const star=[...OT.bat,...OT.pit].map(id=>N.L.players[id]).filter(p=>p&&!(p.inj>0)).sort((a,b)=>ovrOf(b)-ovrOf(a))[0]; const ours=[...MT.bat,...MT.pit].map(id=>N.L.players[id]).filter(p=>p&&p.id!=='ME'&&!(p.inj>0)).sort((a,b)=>ovrOf(b)-ovrOf(a)); if(!star||ours.length<3) continue; balN++; const r0=trEval(N,me,ot,[ours[0],ours[2]],[star]); if(r0.ok) balOld++;
        /* 釣り合いのとれた申し出：相手から見た価値の高い自軍の3人（一軍）。総合の順（1番目と3番目）は、年齢で価値の低い選手を含むことがあり、釣り合った申し出にならないため */ const byV=[...MT.bat,...MT.pit].map(id=>N.L.players[id]).filter(p=>p&&p.id!=='ME'&&!(p.inj>0)).sort((a,b)=>tmAssetVal(N,b,ot)-tmAssetVal(N,a,ot)).slice(0,3); const r=trEval(N,me,ot,byV,[star]); if(r.ok) bal++; balL.push([shortName(star), byV.map(shortName), r.tm&&r.tm.ratio, r.tm&&r.tm.need, r.ok]); }
      return {rej, acc, orig, bal, balN, balOld, balL, cases:out, fair: fair?{ok:fair.ok, ratio:fair.tm&&fair.tm.ratio, need:fair.tm&&fair.tm.need, msg:fair.msg}:null}; })()`).then(r => { const withWhy = r.cases.every(c => c.why && c.why.length); rec('A08', r.cases.length > 0 && r.rej / r.cases.length >= 0.8 && r.orig >= r.cases.length - 1 && r.bal >= 1 && withWhy ? 'PASS' : 'FAIL', r); return r; }), null);
  // A09 / D15: foreign signing atomic
  rec('A09', await ev(`(()=>{ const N=CUR_N,K=N.mgr; const C=kmFrCands(N); if(!C.length) return {ok:false, skip:'no cands'}; const c=C[0]; const scout=c.tmScout; const shown={...scout.est}; const m0=K.money;
      K.money = num(c.cost) - 1; const T=kmT(N), n0=T.fb.length+T.fp.length; const msg1=kmFrSign(N,0); const noChange = K.money===num(c.cost)-1 && (T.fb.length+T.fp.length)===n0 && kmFrCands(N).length===C.length;
      K.money = num(c.cost) + 1000; const id=c.id, msg2=kmFrSign(N,0); const once = K.money===1000 && (T.fb.length+T.fp.length)===n0+1 && N.L.players[id] && N.L.players[id].team===K.team;
      const p=N.L.players[id], differs = Object.keys(shown).some(k=>Math.round(p[k])!==Math.round(shown[k])) || scout.rel==='A'; K.money=m0;
      return {ok: !!msg1 && noChange && !msg2 && once, msg1, noChange, msg2, once, scoutRel: scout.rel, estOvr: scout.ovr, trueOvr: Math.round(ovrOf(p)), differs}; })()`).then(r => r.ok ? 'PASS' : 'FAIL'), '資金不足では何も変わらない／成功で資金は一度だけ減り、選手は二軍へ。推定値と真の値は別');
  // Y11: mixed-year league (YB 2010 + others 2025 → 2025 season, 143 games)
  {
    const { b: b2, p: p2, errs: e2, ev: ev2 } = await boot(file);
    const lg = { YB: 2010 }; for (const t of ['G', 'T', 'D', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW']) lg[t] = 2025;
    const okV = await ev2(`(()=>{ const v=kmVersions(); const has=t=>v.find(x=>x.tid===t).versions.some(z=>z.y===(t==='YB'?2010:2025)); return ['YB','G','T','D','C','S','H','L','F','M','Bu','BW'].map(t=>[t,has(t)]); })()`);
    const can = okV.every(x => x[1]);
    if (can) { await newMgrGame(p2, { team: 'YB', league: lg }); await days(p2, 2); }
    const r = can ? await ev2(`(()=>{ const N=CUR_N,S=N.S; return { y:S.y, N:S.N, mixed: window.__game.state.tmMixed||null, ybReal: N.L.teams.YB.real, gReal: N.L.teams.G.real }; })()`) : { versions: okV };
    rec('Y11', can ? (r.y === 2025 && r.N === 143 ? 'PASS' : 'FAIL') : 'UNVERIFIED', r);
    await b2.close();
  }
  // A11 / Y12: save → restore in a fresh page → continue
  {
    const json = await p.evaluate(() => { const G = window.__game; try { window.__tmEval('(typeof soloInstall)'); } catch (e) { } return JSON.stringify(G.state); });
    const snap0 = await ev(`(()=>{ const N=CUR_N,S=N.S; return { ord: JSON.stringify(N.mgr.ord), rot: JSON.stringify(N.mgr.rot), load: Object.keys(S.tm.load).length, games: S.tm.order.length, rotLast: S.tm.rotLast||null, cfg: JSON.stringify(N.tm.cfg) }; })()`);
    const { b: b3, p: p3, errs: e3, ev: ev3 } = await boot(file);
    await p3.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json);
    await p3.waitForTimeout(300);
    const snap1 = await ev3(`(()=>{ const N=window.__game.state.npb,S=N.S; return { ord: JSON.stringify(N.mgr.ord), rot: JSON.stringify(N.mgr.rot), load: Object.keys(S.tm.load).length, games: S.tm.order.length, rotLast: S.tm.rotLast||null, cfg: JSON.stringify(N.tm.cfg) }; })()`);
    await days(p3, 4);
    const after = await ev3(`(()=>{ const N=CUR_N,a=tmAuditSeason(N); return { games:N.S.tm.order.length, auditOk:a.ok, err:a.err.slice(0,3), ev:a.events }; })()`);
    const same = JSON.stringify(snap0) === JSON.stringify(snap1);
    rec('A11', same && after.auditOk && e3.length === 0 ? 'PASS' : 'FAIL', { same, snap0, snap1, after, errs: e3.slice(0, 3) });
    await b3.close();
  }
  // A12 / D18: one-game path (playRoundR directly, as kmPlayOne does) updates TM exactly like the daily path
  rec('A12', await ev(`(()=>{ const g=CUR_G,N=CUR_N,S=N.S,n0=S.tm.order.length,d0=S.done; const out={games:[],farm:[],notes:[],toasts:[]}; playRoundR(g,N,S,out); const n1=S.tm.order.length; const last=S.tm.games[S.tm.order[n1-1]]; return { ok: n1>n0 && S.done===d0+1 && !!last && !!last.x, added:n1-n0, hasLoad: Object.keys(S.tm.load).length>0, ev: tmAuditEvents(N).ok }; })()`).then(r => r.ok ? 'PASS' : 'FAIL'), '一試合ずつ（playRoundR を直接）でも、日送りと同じ記録・台帳・監査が更新される');
  // REG-1035: catcher-lead AI records keep updating
  { const r = await ev(`(()=>{ const S=CUR_N.S; return { ai1035Games: S.ai1035 ? S.ai1035.games : 0, leadV2Catchers: S.leadV2 ? Object.keys(S.leadV2.catchers||{}).length : 0 }; })()`); rec('REG-1035', r.ai1035Games > 0 && r.leadV2Catchers > 0 ? 'PASS' : 'FAIL', r); }
  // D09/D11: catcher evaluation reads leadV2, then legacy, else flags missing
  { const r = await ev(`(()=>{ const N=CUR_N,T=N.L.teams[N.mgr.team]; return T.bat.map(id=>N.L.players[id]).filter(p=>p&&p.pos==='C').map(p=>{const e=tmCatcherEval(N,p.id); return [shortName(p), e.src, e.outs, e.lrPer1000, e.bb9 && +e.bb9.toFixed(2)];}); })()`); rec('D09', r.length && r.every(x => x[1]) ? 'PASS' : 'FAIL', r); }
  // Y06: RP→SP conversion is recorded and the first starts are limited
  rec('Y06', await ev(`(()=>{ const N=CUR_N,K=N.mgr,T=kmT(N); const rp=T.pit.map(id=>N.L.players[id]).find(p=>p&&p.role!=='SP'&&!(p.inj>0)); if(!rp) return {ok:false}; const rot=kmRotation(N).slice(0,5).concat([rp.id]); const save=K.rot&&K.rot.slice(); kmSetRotation(N, rot); const conv=(N.tm.conv||[]).slice(-3); const lim0=trLimAdd(rp,true); rp.tmConv.n=2; const lim2=trLimAdd(rp,true); rp.tmConv.n=0; if(save) kmSetRotation(N, save); return {ok: conv.some(c=>c.id===rp.id&&c.to==='SP') && lim0 < lim2, conv, lim0, lim2}; })()`).then(r => r.ok ? 'PASS' : 'FAIL'), '救援→先発の転向を理由つきで記録し、最初の2先発は球数の上限を下げる');
  // A14: two seasons — year rollover keeps a legal team
  rec('A14-smoke', 'PENDING', 'season_run の2年目で確認');
  // compat: a save created by the ORIGINAL build loads and continues in this build
  if (orig) {
    const { b: b4, p: p4, ev: ev4 } = await boot(orig);
    await newMgrGame(p4, { team: 'T', league: { T: 1987 } }); await days(p4, 8);
    const json = await p4.evaluate(() => JSON.stringify(window.__game.state)); await b4.close();
    const { b: b5, p: p5, errs: e5, ev: ev5 } = await boot(file);
    await p5.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json);
    await days(p5, 6);
    const r = await ev5(`(()=>{ const N=CUR_N,S=N.S; return { tm: !!S.tm, games: S.tm ? S.tm.order.length : 0, audit: tmAuditEvents(N).ok, done:S.done }; })()`);
    rec('COMPAT-OLD-SAVE', r.tm && r.games > 0 && e5.length === 0 ? 'PASS' : 'FAIL', { r, errs: e5.slice(0, 3) });
    await b5.close();
  }
  R.pageErrors = errs.slice(0, 10);
  fs.writeFileSync(outJson, JSON.stringify(R, null, 1));
  await b.close();
})().catch(e => { console.error('FAIL', e); fs.writeFileSync(process.argv[3], JSON.stringify({ crash: String(e.stack || e), partial: R }, null, 1)); process.exit(1); });
