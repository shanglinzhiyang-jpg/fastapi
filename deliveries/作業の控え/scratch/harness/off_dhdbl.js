// セ・リーグのDH・ダブルヘッダー。node off_dhdbl.js <html> <out.json> [shotDir]
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 800)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
const SC = `(picks, log) => { let i = 0; return { async pick(t, o, opt) { log.push({ t, n: o.length, items: o.map(x => x.label + (x.right ? '：' + x.right : '')) }); return picks[i++]; }, say(s) { log.push({ say: s }); }, async info(t, L) { log.push({ info: t, L }); } }; }`;
// 雨天中止と振替の照合：雨で流れた試合は、振替待ちか振替済み。振替の日は空いている日。球団ごとの試合数＝消化した節−振替待ち
const CHK = `(()=>{ const N=CUR_N,S=N.S,Q=dhSt(S); const rain=(Q.rain||[]).filter(x=>x.y===S.y); const lg=Q.dlog.filter(x=>x.y===S.y); const pend=Q.dres.filter(x=>x.y===S.y);
  let bad=[]; for(const x of lg){ if(x.dbl) continue; const fd=dhFree(S,x.r); if(!fd||\`\${fd.m}/\${fd.d}\`!==x.date) bad.push(x); const rd=rdDate(S,x.r); if(rd===x.date) bad.push({same:x}); if(!(x.r>x.r0)) bad.push({order:x}); }
  const GM=Object.values(tmSeason(N).games||{}); const unp=lg.filter(x=>!GM.some(g=>g.k==='R'&&g.mk&&g.h===x.h&&g.a===x.a&&g.r0===x.r0)); const per={}; for(const t of TEAMS){ const s=S.st[t.id]; const pd=pend.filter(x=>x.h===t.id||x.a===t.id).length; const fu=unp.filter(x=>x.h===t.id||x.a===t.id).length; per[t.id]=[s[0]+s[1]+s[2], S.done-pd-fu]; }
  const gOk=Object.values(per).every(([g,e])=>g===e); return { y:S.y, done:S.done, rain:rain.length, sched:lg.length, pend:pend.length, ppd:(Q.ppd||[]).length, dbl:lg.filter(x=>x.dbl).length, bad:bad.slice(0,3), gOk, per, ex:lg.slice(0,3), future:unp }; })()`; /* 振替の日が決まっていて、まだ行っていない試合（試合の記録に、元の節 r0 の振替〈mk〉がまだない）。修正33のあと、ダブルヘッダーなしでは空いている日に回すため、節の数より少ない球団が出る。納品73の版は「r>=done」で数えていたが、いちばん新しい節のすぐあとの空いている日の振替（r=done-1）を数えもらしていた */
(async () => {
  const [file, out, dir] = process.argv.slice(2); OUT = out;
  const A = await boot(file, { seed: 231 }); await A.p.setViewportSize({ width: 390, height: 844 }); await newMgrGame(A.p, { team: 'T', league: { T: 2004 } });
  // セ・リーグのDHの判定
  const r0 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), S = { y: 2004 }, d = () => [ev('ilDH')(S, 'G', 'T'), ev('ilDH')(S, 'H', 'L'), ev('ilDH')(S, 'T', 'H')];
    const a = d(); const log = []; await ev('npbStadiumMenu')(eval(SC)([16, 1, -1], log), window.__game, N); const on = d(); ev('npbCfg')(N).ceDH = 'off'; const il = ev('ilCfg')(N), keep = il.dh; il.dh = 'all'; const off = d(); il.dh = keep; ev('npbCfg')(N).ceDH = 'on';
    return { auto: a, on, offWithAll: off, menu: log[0].items, val: ev('ceDhVal')(N), dbl: ev('dblVal')(N) }; }, SC);
  rec('CEDH-RULE', r0.auto.join() === 'false,true,false' && r0.on.join() === 'true,true,true' && r0.offWithAll.join() === 'false,true,false' && r0.menu.some(s => /セ・リーグのDH/.test(s)) && r0.val === 'on' ? 'PASS' : 'FAIL', r0);
  // 実際の試合：セの本拠地の試合でDHが出る（セ・リーグのDH＝あり）
  await A.ev(`(()=>{ CUR_N.mgr.liveOff = true; return 1; })()`); await days(A.p, 4);
  const r1 = await A.ev(`(()=>{ const N=CUR_N,G=tmSeason(N).games; let ce=0, ceDH=0, pa=0, paDH=0; for(const g of Object.values(G)){ if(g.k!=='R') continue; const dh=Object.values(g.x||{}).every(x=>(x.st||[]).some(r=>r[1]==='DH')); if(TEAM[g.h].lg==='C'){ ce++; if(dh) ceDH++; } else { pa++; if(dh) paDH++; } } return { ce, ceDH, pa, paDH }; })()`);
  rec('CEDH-GAME', r1.ce > 5 && r1.ceDH === r1.ce && r1.pa > 5 && r1.paDH === r1.pa ? 'PASS' : 'FAIL', r1);
  // ダブルヘッダー（既定はオフ）：40日ほど進めて、雨天中止の振替を照合
  await A.ev(`(()=>{ npbCfg(CUR_N).ceDH='auto'; return 1; })()`); await days(A.p, 40);
  const r2 = await A.ev(CHK);
  rec('DBL-OFF', r0.dbl === 'off' && r2.rain > 0 && r2.sched + r2.pend === r2.rain && r2.ppd === 0 && r2.bad.length === 0 && r2.gOk && r2.dbl === 0 ? 'PASS' : 'FAIL', r2);
  // あなたの球団の振替試合の日付（記録・日程の画面）
  const r3 = await A.ev(`(()=>{ const N=CUR_N,S=N.S; const L=(S.log||[]).filter(e=>e.rd); const sc=scList(N,S,N.mgr.team).filter(x=>x.rsv); const all=scList(N,S,N.mgr.team).filter(x=>x.e&&x.e.rd).map(x=>({ r:x.r, o:x.o, rsv:x.rsv||0, mk:x.mk||0, D:x.D.m+'/'+x.D.d, rd:x.e.rd, mkp:x.e.mkp||0 })); return { n:L.length, ex:L.map(e=>({ r:e.r, o:e.o, rd:e.rd, mkp:e.mkp||0, g:gDate(e), round: rdDate(S,e.r) })), sc: sc.map(x=>({ r:x.r, D:x.D, wd:x.wd })), all }; })()`);
  rec('DBL-DATE', r3.n === 0 || (r3.ex.every(x => x.g === x.rd && x.rd !== x.round) && r3.all.length === r3.n && r3.all.every(x => x.D === x.rd)) ? (r3.n ? 'PASS' : 'UNVERIFIED') : 'FAIL', r3);
  // オンに戻す：振替待ちは次の節に（ダブルヘッダー）。以後の雨天中止は翌日ダブルヘッダー
  const pend0 = r2.pend;
  await A.ev(`(()=>{ npbCfg(CUR_N).dblh='on'; return 1; })()`); await days(A.p, 20);
  const r4 = await A.ev(CHK); const r4b = await A.ev(`(()=>{ const Q=dhSt(CUR_N.S); return { pend: Q.dres.filter(x=>x.y===CUR_N.S.y).length, rain: (Q.rain||[]).filter(x=>x.y===CUR_N.S.y).length }; })()`);
  rec('DBL-ON', r4b.pend === 0 && r4.gOk && r4.sched === r2.sched && r4b.rain >= r2.rain ? 'PASS' : 'FAIL', { pend0, after: r4, r4b });
  if (dir) { await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('dblMenu')(sc, window.__tmEval('CUR_N')); }); await A.p.waitForTimeout(700); await A.p.screenshot({ path: `${dir}/dbl_pick.png` }); await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('ceDhMenu')(sc, window.__tmEval('CUR_N')); }); await A.p.waitForTimeout(700); await A.p.screenshot({ path: `${dir}/cedh_pick.png` }); }
  rec('PAGE-ERR', A.errs.length === 0 ? 'PASS' : 'FAIL', A.errs.slice(0, 3));
  process.exit(0);
})();
