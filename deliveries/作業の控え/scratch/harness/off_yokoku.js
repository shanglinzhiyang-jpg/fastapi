// 予告先発制度。node off_yokoku.js <html> <out.json> [shotDir]
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
const SC = `(picks, log) => { let i = 0; return { async pick(t, o, opt) { log.push({ t, n: o.length, items: o.map(x => x.label + (x.right ? '：' + x.right : ''))/* 全部の項目（O39：メニューが増えて最後の3つでは足りなくなった） */, note: (opt && opt.note || '').slice(0, 60) }); return picks[i++]; }, say(s) { log.push({ say: s }); }, async info(t, L) { log.push({ info: t, L }); } }; }`;
const LG = y => { const L = {}; for (const t of ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW']) L[t] = y; return L; };
// 予告なしの試合の集計（試合IDごと）
const SUM = `(()=>{ const N=CUR_N,S=N.S,Z=S.yk||{g:{},t:{}},me=N.mgr.team,TG=tmSeason(N).games; let ann=0,no=0,surp=0,miss=0,missOk=0,missBad=0,ce=0,pa=0,ceAnn=0,paAnn=0,surpAnn=0,mineSurp=0,spOk=0,spBad=[],surpStart=0,surpChk=0; const ex=[];
  for(const [gid,e] of Object.entries(Z.g)){ const lg=TEAM[e.h].lg===TEAM[e.a].lg?TEAM[e.h].lg:'X'; if(lg==='C'){ce++; if(e.ann) ceAnn++;} if(lg==='P'){pa++; if(e.ann) paAnn++;}
    if(e.ann){ ann++; continue; } no++;
    if(e.surp&&e.surp.length){ surp+=e.surp.length; if(e.surp.includes(me)) mineSurp++; for(const t of e.surp){ const o=t===e.h?e.a:e.h; surpChk++; if((e.miss||[]).includes(o)) missOk++; const G=TG[gid]; const sp=G&&G.c&&G.c[t]?G.c[t].sp:null; if(sp && sp===(t===e.h?e.sp[0]:e.sp[1])) surpStart++; if(ex.length<3) ex.push({gid, t, sp: e.sp, miss:e.miss, why: G&&G.c&&G.c[t]?G.c[t].spWhy:null, starterIs: sp}); } }
    miss+=(e.miss||[]).length; }
  for(const gid of Object.keys(TG)){ const G=TG[gid]; if(!G||!G.p||!G.c||!G.c[me]) continue; if(G.p.sp && G.c[me].sp){ if(G.p.sp===G.c[me].sp) spOk++; else if(spBad.length<3) spBad.push({gid, plan:G.p.sp, conf:G.c[me].sp, why:G.c[me].spWhy}); } }
  return { y:S.y, done:S.done, ann, no, surp, surpChk, surpStart, missOk, miss, ce, ceAnn, pa, paAnn, mineSurp, spOk, spBad, ex, t: Z.t[me], sum: ykSummary(N) }; })()`;
(async () => {
  const [file, out, dir] = process.argv.slice(2); OUT = out;
  // 規則（年代に合わせる）
  const A = await boot(file, { seed: 171 }); await newMgrGame(A.p, { team: 'T', league: { T: 2004 } });
  const r0 = await A.ev(`(()=>{ const N=CUR_N,f=(y,h,a,k)=>ykAnn(N,{y},h,a,k||'R')?1:0; const t={ ce1990:f(1990,'G','T'), pa1993:f(1993,'H','L'), pa1994:f(1994,'H','L'), ce2011:f(2011,'G','T'), ce2012:f(2012,'G','T'), il2005:f(2005,'G','H'), js2011:f(2011,'G','H','JS'), js2012:f(2012,'G','H','JS'), cs2008ce:f(2008,'G','T','CS'), cs2008pa:f(2008,'H','L','CS') };
    const C=npbCfg(N); C.yokoku='on'; const on=[f(1980,'G','T'),f(2004,'G','T','JS')]; C.yokoku='off'; const off=[f(2025,'G','T'),f(2025,'H','L')]; delete C.yokoku; return { t, on, off, val: ykVal(N), label: ykLabel(N) }; })()`);
  const t = r0.t; rec('YK-RULE', !t.ce1990 && !t.pa1993 && t.pa1994 && !t.ce2011 && t.ce2012 && t.il2005 && !t.js2011 && t.js2012 && !t.cs2008ce && t.cs2008pa && r0.on.every(x => x) && r0.off.every(x => !x) && r0.val === 'auto' ? 'PASS' : 'FAIL', r0);
  // 設定の画面（15番目の項目 → 予告しない → もう一度開いて年代に合わせる）
  const r1 = await A.p.evaluate(async (SC) => { const ev = window.__tmEval, N = ev('CUR_N'), log = []; await ev('npbStadiumMenu')(eval(SC)([14, 2, -1], log), window.__game, N); const v1 = ev('ykVal')(N); await ev('npbStadiumMenu')(eval(SC)([14, 0, -1], log), window.__game, N); return { log: log.slice(0, 3), v1, v2: ev('ykVal')(N), label: ev('ykLabel')(N) }; }, SC);
  rec('YK-MENU', r1.v1 === 'off' && r1.v2 === 'auto' && r1.log[0].items.some(s => /予告先発制度/.test(s)) && r1.log.some(x => x.info) ? 'PASS' : 'FAIL', r1);
  if (dir) { await A.p.setViewportSize({ width: 390, height: 844 }); await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; window.__tmEval('ykMenu')(sc, window.__tmEval('CUR_N')); }); await A.p.waitForTimeout(700); await A.p.screenshot({ path: `${dir}/yokoku_pick.png` }); await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; }); }
  // 2004年（セは予告なし、パは予告あり）：40日ほど進めて、試合ごとの記録を確かめる
  await A.ev(`(()=>{ const N=CUR_N; N.mgr.liveOff = true; N.mgr.rot = kmRotation(N).slice(0, 6); return tmUserRotOn(N); })()`); /* 監督の指示：先発ローテーションを決める（予定の先発＝指示） */
  await days(A.p, 45);
  const s1 = await A.ev(SUM);
  rec('YK-2004-SPLIT', s1.ce > 20 && s1.ceAnn === 0 && s1.pa > 20 && s1.paAnn === s1.pa && s1.no === s1.ce ? 'PASS' : 'FAIL', s1);
  rec('YK-SURPRISE', s1.surp > 0 && s1.surpStart === s1.surpChk && s1.missOk === s1.surpChk && s1.mineSurp === 0 ? 'PASS' : 'FAIL', { surp: s1.surp, surpChk: s1.surpChk, surpStart: s1.surpStart, missOk: s1.missOk, mineSurp: s1.mineSurp, ex: s1.ex });
  rec('YK-MY-SP', s1.spOk > 10 && s1.spBad.length === 0 ? 'PASS' : 'FAIL', { spOk: s1.spOk, spBad: s1.spBad, t: s1.t, sum: s1.sum });
  // 画面：ホームの次の試合と試合前の確認（セの試合なら予告なし）
  const ui = await A.p.evaluate(async () => { const ev = window.__tmEval, N = ev('CUR_N'), G = ev('kmNextGame')(N); const op = G ? ev('kmNextSPof')(N, G.o) : null; return { next: G ? { h: G.h, a: G.a, lgH: ev('TEAM')[G.h].lg, lgA: ev('TEAM')[G.a].lg } : null, ann: ev('ykNextAnn')(N), txt: ev('ykOppText')(N, op) }; });
  rec('YK-UI-TEXT', ui.next && ((ui.next.lgH === 'C' && ui.next.lgA === 'C') ? (!ui.ann && /^予告なし（予想：/.test(ui.txt)) : true) ? 'PASS' : 'FAIL', ui);
  if (dir) { await A.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; }); await A.p.waitForTimeout(900); await A.p.screenshot({ path: `${dir}/yokoku_home.png` }); }
  // 全試合で予告する：以後の試合は予告あり・奇襲なし
  const before = await A.ev(`Object.keys(CUR_N.S.yk.g).length`);
  await A.ev(`(()=>{ npbCfg(CUR_N).yokoku='on'; return 1; })()`); await days(A.p, 12);
  const s2 = await A.ev(`(()=>{ const Z=CUR_N.S.yk; const ks=Object.keys(Z.g).slice(${before}); return { n: ks.length, noAnn: ks.filter(k=>!Z.g[k].ann).length, surp: ks.filter(k=>Z.g[k].surp).length }; })()`);
  rec('YK-ON', s2.n > 20 && s2.noAnn === 0 && s2.surp === 0 ? 'PASS' : 'FAIL', s2);
  // 1990年（両リーグとも予告なし）：パの試合でも予想と奇襲
  const C = await boot(file, { seed: 172 }); await newMgrGame(C.p, { team: 'H', league: LG(1990) }); await C.ev(`(()=>{ const N=CUR_N; N.mgr.liveOff = true; N.mgr.rot = kmRotation(N).slice(0, 6); return 1; })()`); await days(C.p, 30);
  const s3 = await C.ev(SUM);
  rec('YK-1990', s3.y === 1990 && s3.ann === 0 && s3.pa > 20 && s3.ce > 20 && s3.surp > 0 && s3.spBad.length === 0 ? 'PASS' : 'FAIL', { y: s3.y, ann: s3.ann, no: s3.no, pa: s3.pa, ce: s3.ce, surp: s3.surp, spOk: s3.spOk, spBad: s3.spBad });
  rec('PAGE-ERR', A.errs.length + C.errs.length === 0 ? 'PASS' : 'FAIL', A.errs.concat(C.errs).slice(0, 3));
  process.exit(0);
})();
