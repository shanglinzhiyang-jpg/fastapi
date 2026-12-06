// MLB・マイナー・KBOの成績（OVS-1）。node off_ovs.js <html> <md100.json> <out.json> [shotDir]
const { boot, newMgrGame, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
(async () => {
  const [file, s100, , dir] = process.argv.slice(2); const B = await load(file, fs.readFileSync(s100, 'utf8'), 141); if (dir) await B.p.setViewportSize({ width: 390, height: 844 });
  // 海外にいる選手（強い打者・弱い打者・投手）を置いて、年ごとの処理を1回
  const ab = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=num(S.y),P=offPostStore(N); const all=Object.values(N.L.players).filter(p=>p.team&&p.team!==N.mgr.team&&!p.fr); const bat=all.filter(p=>p.pos!=='P').sort((a,b)=>ovrOf(b)-ovrOf(a)), pit=all.filter(p=>p.pos==='P'&&p.role==='SP').sort((a,b)=>ovrOf(b)-ovrOf(a));
    const pick=[bat[0], bat[bat.length-1], pit[0]]; const cy0={}; for(const p of pick){ cy0[p.id]=JSON.stringify(p.cy||[]); P.abroad[p.id]={ pid:p.id, n:p.n, from:p.team, y0:y-1, kind:'ポスティング', case:null, tm:'mlb', tn:'マリナーズ', con:{ kind:'MLB', G:0, yrs:3 }, seasons:{}, st:'在籍', ev:[] }; }
    offAbroadYear(N); const out=pick.map(p=>({ id:p.id, n:p.n, ovr:Math.round(ovrOf(p)), est: P.abroad[p.id].seasons[y], ovs:(p.ovs||[]).map(r=>({ y:r.y, lg:r.lg, tm:r.tm, line: r.b?[r.b[B.G],r.b[B.PA],r.b[B.AB],r.b[B.H],r.b[B.HR],r.b[B.BB],r.b[B.K]]:[r.p[Pp.G],r.p[Pp.W],r.p[Pp.L],r.p[Pp.OUT],r.p[Pp.ER],r.p[Pp.K]] })), cySame: JSON.stringify(p.cy||[])===cy0[p.id] }));
    offAbroadYear(N); const again=pick.map(p=>(p.ovs||[]).length); return { y, out, again }; })()`);
  const okAb = ab.out.every(o => o.ovs.length >= 1 && o.cySame && o.ovs.every(r => r.y === ab.y)) && ab.out[0].ovs.some(r => r.lg === 'MLB') && ab.out[1].ovs.some(r => ['AAA', 'AA', 'A+', 'A'].includes(r.lg)) && ab.out.every((o, i) => o.ovs.length === ab.again[i]);
  const consist = ab.out.every(o => { const m = o.ovs.find(r => r.lg === 'MLB'); if (!m || !o.est) return true; return o.est.IP ? true : m.line[0] === o.est.G || o.ovs.length > 1; });
  rec('OVS-ABROAD', okAb && consist ? 'PASS' : 'FAIL', ab);
  // 外国人の候補：所属に合わせた過去3年の成績。入団した後も残る
  const cd = await B.ev(`(()=>{ const N=CUR_N,C=kmFrCands(N)||[]; const out=C.slice(0,10).map(c=>({ n:shortName(c), mk:c.fm&&c.fm.mk, lgs:[...new Set((c.ovs||[]).map(r=>r.lg))], years:[...new Set((c.ovs||[]).map(r=>r.y))], line: ovsLine(N,c) })); const ok=out.every(o=>o.years.length>=2&&o.lgs.length>=1&&((/KBO/.test(o.mk)&&o.lgs.includes('KBO'))||(/CPBL/.test(o.mk)&&o.lgs.includes('CPBL'))||(/独立/.test(o.mk)&&o.lgs.includes('米独立'))||(/メキシコ/.test(o.mk)&&o.lgs.includes('メキシコ'))||(/AAA/.test(o.mk)&&o.lgs.some(l=>['AAA','AA','MLB'].includes(l)))||(/MLB/.test(o.mk)&&o.lgs.some(l=>['MLB','AAA'].includes(l)))));
    N.mgr.money=Math.max(num(N.mgr.money),5e9); { const T=N.L.teams[N.mgr.team]; for(let i=0;i<3;i++){ const id=(T.fb||[]).filter(x=>x!=='ME'&&N.L.players[x]&&!N.L.players[x].fr).slice(-1)[0]; if(id){ T.fb=T.fb.filter(x=>x!==id); N.L.players[id].team=null; } } } const c0=C.find(c=>c.fm&&c.fm.st!=='契約中'&&c.fm.asked)||C[0]; const id=c0&&c0.id, rows=c0?(c0.ovs||[]).length:0; let sign=null; try { const i=C.indexOf(c0); sign=kmFrSign(N,i); } catch(e){ sign='err:'+String(e).slice(0,100); } const p=N.L.players[id]; return { out, ok, signed: { id, n:c0&&c0.n, sign: String(sign).slice(0,80), team: p&&p.team, rowsBefore: rows, rowsAfter: p?(p.ovs||[]).length:null, cy: p?(p.cy||[]).length:null } }; })()`);
  rec('OVS-CAND', cd.ok && cd.signed.team === (await B.ev(`CUR_N.mgr.team`)) && cd.signed.rowsAfter === cd.signed.rowsBefore && cd.signed.rowsAfter > 0 ? 'PASS' : 'FAIL', cd);
  // 選手カードの「年度別」に海外の成績の表（画面の撮影）
  const cardOk = await B.p.evaluate(async (id) => { const G = window.__game, sc = G.stack[G.stack.length - 1]; sc.modal = null; const N = window.__tmEval('CUR_N'); const p = N.L.players[id]; sc.card(p); const m = sc.modal; if (m) m.pg = 4; return !!m; }, cd.signed.id);
  await B.p.waitForTimeout(800); if (dir) await B.p.screenshot({ path: `${dir}/ovs_card.png` });
  const sec = await B.ev(`(()=>{ const N=CUR_N,p=N.L.players['${cd.signed.id}']; return { rows: ovsRows(N,p).length }; })()`);
  rec('OVS-CARD', cardOk && sec.rows > 0 && B.errs.length === 0 ? 'PASS' : 'FAIL', { cardOk, sec, errs: B.errs.slice(0, 2) });
  // 実在のデータ：李大浩（2014年のソフトバンク）の2017〜2022年はKBOの記録（NPBの年度別・通算に入らない）
  const C2 = await boot(file, { seed: 142 }); const L = {}; for (const t of ['G', 'T', 'D', 'YB', 'C', 'S', 'H', 'L', 'F', 'M', 'Bu', 'BW']) L[t] = 2014; await newMgrGame(C2.p, { team: 'H', league: L });
  const lee = await C2.ev(`(()=>{ const N=CUR_N,p=Object.values(N.L.players).find(q=>/李\\s?大浩/.test(q.n)); if(!p) return null; const ov=ovsRows(N,p); return { n:p.n, team:p.team, cyYears:(p.cy||[]).map(r=>r.y+':'+r.t), kbo: ov.filter(r=>r.lg==='KBO').map(r=>[r.y,r.tm,r.b[B.G],r.b[B.HR],r.b[B.RBI]]), bioB: OB_BIO['李大浩'].b.map(r=>r[0]+':'+r[1]) }; })()`);
  rec('OVS-LEE', lee && lee.kbo.length === 6 && !lee.bioB.some(s => /^20(1[7-9]|2[0-2]):M$/.test(s)) && !lee.cyYears.some(s => /^20(1[7-9]|2[0-2])/.test(s)) && lee.kbo.find(r => r[0] === 2018)[3] === 37 ? 'PASS' : 'FAIL', lee);
  rec('PAGE-ERR', B.errs.length + C2.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.concat(C2.errs).slice(0, 3)); process.exit(0);
})();
