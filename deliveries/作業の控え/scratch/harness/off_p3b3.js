// OFFSEASON 2.0 P3b-3：役職の引き継ぎと記録。node off_p3b3.js <html> <md76.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s76, , dir] = process.argv.slice(2); const j76 = fs.readFileSync(s76, 'utf8'); const t0 = Date.now();
  const B = await load(file, j76, 91); if (dir) await B.p.setViewportSize({ width: 390, height: 844 }); await days(B.p, 1);
  // 役職の準備：キャプテン・選手会長は元のゲームの記録。投手キャプテン・任意の役職・選手会の役員がなければ試験用に置く
  const st = await B.ev(`(()=>{ const N=CUR_N,S=N.S,my=N.mgr.team,T=N.L.teams[my],P=id=>N.L.players[id],Q=p2St(S),TS=k92TS(S,my); Q.captP=isObj(Q.captP)?Q.captP:{};
    if(!Q.captP[my]){ Q.captP[my]=T.pit.find(id=>P(id)&&id!==Q.capt[my]); } const used=new Set([Q.capt[my],Q.captP[my],Q.pres&&Q.pres[my]]); const opt=T.bat.find(id=>id!=='ME'&&!used.has(id)); used.add(opt); TS.r.vcap=TS.r.vcap||opt; const uni=T.bat.find(id=>id!=='ME'&&!used.has(id)); TS.u.dir1=TS.u.dir1||uni;
    return { my, capt:Q.capt[my], captP:Q.captP[my], pres:Q.pres&&Q.pres[my], vcap:TS.r.vcap, dir1:TS.u.dir1 }; })()`);
  await days(B.p, 1); // 記録の起点（いまの役職）
  // キャプテンと投手キャプテンを他球団へ移籍、任意の役職の選手は引退、選手会の役員は退団（所属なし）
  const mv = await B.ev(`(()=>{ const N=CUR_N,S=N.S,my='${st.my}',P=id=>N.L.players[id]; const to=Object.keys(N.L.teams).find(t=>t!==my); const T=N.L.teams[my],O=N.L.teams[to]; const move=(id)=>{ const p=P(id); for(const k of ['bat','pit','fb','fp']) T[k]=(T[k]||[]).filter(x=>x!==id); (p.pos==='P'?O.pit:O.bat).push(id); p.team=to; };
    move('${st.capt}'); move('${st.captP}'); N.mgr.capt='${st.capt}'; const r=P('${st.vcap}'); for(const k of ['bat','pit','fb','fp']) T[k]=(T[k]||[]).filter(x=>x!=='${st.vcap}'); r.team=null; r.retY=S.y; const u=P('${st.dir1}'); for(const k of ['bat','pit','fb','fp']) T[k]=(T[k]||[]).filter(x=>x!=='${st.dir1}'); u.team=null;
    const otherCapt=p2St(S).capt[to]; return { to, otherCapt }; })()`);
  await days(B.p, 1);
  const af = await B.ev(`(()=>{ const N=CUR_N,S=N.S,my='${st.my}',Q=p2St(S),TS=k92TS(S,my),K=rolStore(N); const M=rolMaps(N,my); const vals=[M.capt,M.captP,M.pres,...Object.values(M.r),...Object.values(M.u)]; const rel=K.log.filter(e=>e.k==='解除'&&e.tid===my).map(e=>[rolLab(e.role),tmName(N,e.pid),e.why,e.sys]);
    return { now: { capt:M.capt, captP:M.captP, vcap:M.r.vcap||null, dir1:M.u.dir1||null }, newCaptOnTeam: M.capt?N.L.players[M.capt].team===my:null, newCaptPOnTeam: M.captP?N.L.players[M.captP].team===my:null, oldInMy: vals.filter(v=>['${st.capt}','${st.captP}','${st.vcap}','${st.dir1}'].includes(v)), mgrCapt: N.mgr.capt, released: rel,
      holderOld: rolHolder(N,'${mv.to}','capt'), otherCaptNow: Q.capt['${mv.to}'], audit: rolAudit(N) }; })()`);
  const whyOk = af.released.some(r => r[0] === 'キャプテン' && /移籍/.test(r[2])) && af.released.some(r => r[0] === '投手キャプテン' && /移籍/.test(r[2])) && af.released.some(r => /引退/.test(r[2])) && af.released.some(r => /退団/.test(r[2]));
  rec('T094', !af.oldInMy.length && af.now.capt && af.now.capt !== st.capt && af.newCaptOnTeam && af.now.captP && af.now.captP !== st.captP && af.newCaptPOnTeam && !af.mgrCapt && whyOk && af.holderOld !== st.capt && af.otherCaptNow === mv.otherCapt && !af.audit.length ? 'PASS' : 'FAIL', { before: st, moved: mv, after: af });
  // 制度を分ける：選手会長・役員は「選手会」の選出、キャプテン・任意の役職は「球団」の任命。首脳陣の任命は役職の記録に入らない
  const sys = await B.ev(`(()=>{ const N=CUR_N,K=rolStore(N),my='${st.my}'; N.mgr.money=Math.max(num(N.mgr.money),5e9); const n0=K.log.length; const c=stfCands(N).find(x=>x.st==='open'&&x.ab.nego>=45&&!x.other); const r=c?stfOffer(N,c.cid,'gm',c.dem.sal*2,c.dem.yrs):null; rolSweep(N); const n1=K.log.length;
    const bad=K.log.filter(e=>(e.role==='pres'||(K92_UNI.some(x=>x[0]===e.role)))&&e.sys!=='選手会').length+K.log.filter(e=>(e.role==='capt'||e.role==='captP'||K92_OPT.some(x=>x[0]===e.role))&&e.sys!=='球団').length;
    const kinds={}; for(const e of K.log) kinds[e.sys+':'+e.k]=(kinds[e.sys+':'+e.k]||0)+1; const sample=K.log.filter(e=>e.tid===my&&e.k!=='解除').slice(-6).map(e=>[rolLab(e.role),e.k,e.sys,e.by]);
    return { gm: r&&r.ok, gmInRoleLog: n1-n0, mixed: bad, kinds, sample, staffRec: (stfStore(N).rec[String(N.S.y)]||[]).map(x=>[stfRoleN(x.role),x.n]) }; })()`);
  rec('T094-SYS', sys.gm && sys.gmInRoleLog === 0 && sys.mixed === 0 && Object.keys(sys.kinds).some(k => k.startsWith('選手会:')) && Object.keys(sys.kinds).some(k => k.startsWith('球団:')) ? 'PASS' : 'FAIL', sys);
  // 12球団：数日進めても、球団にいない選手が役職に残らない
  for (let i = 0; i < 5; i++) await days(B.p, 1);
  const all = await B.ev(`rolAudit(CUR_N)`);
  rec('ROL-ALL', all.length === 0 ? 'PASS' : 'FAIL', all);
  const ui = await B.ev(`(()=>{ const N=CUR_N; const it=tmHubItems({},window.__game,N).find(x=>x.lab==='役職の記録'); const pg=it&&it.page(); return { item: !!it, secs: pg&&pg.blocks.filter(b=>b.t==='sec').map(b=>b.title), rows: pg&&pg.blocks.filter(b=>b.t==='table').map(b=>b.rows.length) }; })()`);
  rec('ROL-UI', ui.item && ui.secs && ui.secs.length === 2 && ui.rows[0] > 0 && ui.rows[1] > 0 ? 'PASS' : 'FAIL', ui);
  if (dir) { await B.p.evaluate(() => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const ev = window.__tmEval, N = ev('CUR_N'); sc.rich('役職の記録', () => ev('rolPage')(N), { sub: 'キャプテン・選手会長の引き継ぎ' }); }); await B.p.waitForTimeout(700); await B.p.screenshot({ path: `${dir}/roles.png` }); }
  rec('PAGE-ERR', B.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.slice(0, 3));
  console.log('time', Math.round((Date.now() - t0) / 1000), 's'); process.exit(0);
})();
