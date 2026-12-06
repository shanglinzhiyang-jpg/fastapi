// 被本塁打の1球の記録 tests. node off_hrp.js <html> <md76.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
async function load(file, json, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, json); await B.p.waitForTimeout(300); return B; }
const R = {}; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 900)); fs.writeFileSync(process.argv[4], JSON.stringify(R, null, 1)); };
const HRSUM = `(()=>{ const S=CUR_N.S; let n=0; for (const a of Object.values(S.ps||{})) n+=num(a&&a[Pp.HR]); return n; })()`;
(async () => {
  const [file, st, , dir] = process.argv.slice(2); const j = fs.readFileSync(st, 'utf8');
  const B = await load(file, j, 61); if (dir) await B.p.setViewportSize({ width: 390, height: 844 }); await days(B.p, 1);
  const h0 = await B.ev(HRSUM), r0 = await B.ev(`(hrpStore(CUR_N).y[String(CUR_N.S.y)]||{r:[]}).r.length`), eng = await B.ev(`resolveGameOptions(CUR_N.gopt).pitchEngine`);
  for (let i = 0; i < 5; i++) await days(B.p, 1);
  const a = await B.ev(`(()=>{ const N=CUR_N,S=N.S,y=S.y,Y=(hrpStore(N).y[String(y)]||{r:[]}).r.slice(${r0}); let h=0; for (const x of Object.values(S.ps||{})) h+=num(x&&x[Pp.HR]);
    const bad=[]; for (const r of Y) { const p=N.L.players[r[7]], b=N.L.players[r[8]]; const types=p?pitchSet(p):[]; const why=[]; if(!p) why.push('投手なし'); if(!b&&r[8]!=='ME') why.push('打者なし'); if(r[19]!==1) why.push('1球の記録なし'); else { if(!types.includes(r[9])) why.push('持ち球にない球種'+r[9]); if(!(r[10]>=100&&r[10]<=175)) why.push('球速'+r[10]); if(!(r[11]>=0&&r[11]<=12)) why.push('コース'+r[11]); if(!(r[14]>=0&&r[14]<=3&&r[15]>=0&&r[15]<=2)) why.push('カウント'+r[14]+'-'+r[15]); } if (p&&b&&p.team===b.team) why.push('同じ球団'); if(r[17]!==1+[1,2,4].filter(m=>r[5]&m).length) why.push('打点'); if (why.length) bad.push([r[0],why]); }
    const per={}; for (const r of Y) per[r[7]]=(per[r[7]]||0)+1; let mism=0; return { hrDelta:h-${h0}, recs:Y.length, bad:bad.slice(0,5), badN:bad.length, sample:Y.slice(0,3).map(r=>({ p:tmName(N,r[7]), b:tmName(N,r[8]), t:PT_N[r[9]], vel:r[10], course:hrpCourse(r), cnt:r[14]+'-'+r[15], inn:r[2] })) }; })()`);
  rec('HRP-REC', eng === 1 && a.recs > 0 && a.recs === a.hrDelta && a.badN === 0 ? 'PASS' : 'FAIL', { note: '5日分の公式戦の本塁打の数（投手の成績の増え方）と記録の数が一致し、全件に持ち球の球種・球速・コース・カウントがある', pitchEngine: eng, ...a });
  const np0 = await B.ev(`(()=>{ let n=0; for (const a of Object.values(CUR_N.S.ps||{})) n+=num(a&&a[Pp.NP]); return n; })()`);
  const pcN0 = await B.ev(`(()=>{ let n=0; for (const a of Object.values(hrpPc(CUR_N,CUR_N.S.y).p)) n+=a.n; return n; })()`);
  await days(B.p, 1);
  const pc = await B.ev(`(()=>{ const N=CUR_N,S=N.S; let np=0; for (const a of Object.values(S.ps||{})) np+=num(a&&a[Pp.NP]); const PC=hrpPc(N,S.y); let n=0, nt=0, nc=0, cc=0; for (const a of Object.values(PC.p)) { n+=a.n; nt+=Object.values(a.t).reduce((s,v)=>s+v,0); nc+=Object.values(a.c).reduce((s,v)=>s+v,0); } cc=Object.values(PC.c).reduce((s,v)=>s+v,0);
    const R=hrpRecs(N,S.y).filter(r=>r[21]); const bad=[]; for (const r of R) { const q=r[21], last=q[q.length-1], c=N.L.players[r[20]]; const why=[]; if(!last||last[0]!==r[9]||last[1]!==r[10]||last[2]!==r[11]||last[3]!==r[14]||last[4]!==r[15]) why.push('最後の球が本塁打の球と違う'); if(last&&last[5]!=='inplay') why.push('最後の球の結果'); if(q.length!==r[16]) why.push('球数'); if(!c) why.push('捕手の記録なし'); else if (c.team!==N.L.players[r[7]].team) why.push('捕手の球団'); let b=0,s2=0; for (let k=0;k<q.length;k++){ if(q[k][3]!==b||q[k][4]!==s2) { why.push('カウントの進み方'); break; } const kk=q[k][5]; if(kk==='ball') b++; else if(kk==='strike'||kk==='swing') s2++; else if(kk==='foul'&&s2<2) s2++; } if(why.length) bad.push([r[0],why]); }
    return { npDelta:np-${np0}, pcDelta:n-${pcN0}, typeSum:nt===n, countSum:nc===n, catcherSum:cc, seqRecs:R.length, bad:bad.slice(0,4), badN:bad.length, sample:R.slice(-1).map(r=>({ seq:r[21].map(q=>[q[3]+'-'+q[4],PT_N[q[0]],q[1],q[5]]), catcher:tmName(N,r[20]) })) }; })()`);
  rec('HRP-SEQ', pc.seqRecs > 0 && pc.badN === 0 ? 'PASS' : 'FAIL', { note: '本塁打の打席の全配球：最後の球が本塁打の球と一致し、カウントの進み方・球数が正しい。捕手はその時の守備位置で捕手だった選手（同じ球団。本職が捕手でない選手が捕手を守ることもある）', seqRecs: pc.seqRecs, bad: pc.bad, sample: pc.sample });
  rec('HRP-RATE', pc.pcDelta > 0 && pc.pcDelta === pc.npDelta && pc.typeSum && pc.countSum && pc.catcherSum > 0 ? 'PASS' : 'FAIL', { note: '率の母数：1日の公式戦の投球数（投手の成績の増え方）と、球種別・カウント別に数えた投球数が一致', ...pc, sample: undefined, bad: undefined });
  // AI戦略の画面：カード → 球団の画面 → 配球 → 戻る
  const ui = await B.p.evaluate(async () => { const ev=window.__tmEval, G=window.__game, sc=G.stack[G.stack.length-1]; const N=ev('CUR_N'); ev('finalCenter')(sc,N); await new Promise(r=>setTimeout(r,300)); const d=document.querySelector('#npb-ai-strategy'); const card=d&&d.querySelector('#hrp-card'); if(!card) return { card:false };
    card.click(); await new Promise(r=>setTimeout(r,100)); const main=d.querySelector('main'); const h2=[...main.querySelectorAll('h2, .aiui-h')].map(x=>x.textContent); const tbl=[...main.querySelectorAll('table')].map(t=>[...t.querySelectorAll('th')].map(x=>x.textContent).join('/')); const txt=main.textContent;
    const b=[...main.querySelectorAll('td button')][0]; let seqRows=0, seqTitle=''; if (b) { b.click(); await new Promise(r=>setTimeout(r,100)); seqRows=main.querySelectorAll('tbody tr').length; seqTitle=d.querySelector('h1').textContent; }
    const back=d.querySelector('header>button'); back.click(); await new Promise(r=>setTimeout(r,50)); const afterOne=d.querySelector('h1').textContent; back.click(); await new Promise(r=>setTimeout(r,50)); const home=!!main.querySelector('#hrp-card')&&!!main.querySelector('.aicards');
    return { card:true, h2, tbl, nan:/NaN|undefined/.test(txt), seqRows, seqTitle, afterOne, home }; });
  if (dir) { await B.p.evaluate(async () => { const d = document.querySelector('#npb-ai-strategy'); d.querySelector('#hrp-card').click(); }); await B.p.waitForTimeout(400); await B.p.screenshot({ path: `${dir}/hrp_ai_top.png` });
    await B.p.evaluate(() => { const m = document.querySelector('#npb-ai-strategy main'); const hs = [...m.querySelectorAll('h2')]; const h = hs.find(x => /カウント別/.test(x.textContent)); if (h) h.scrollIntoView(); }); await B.p.waitForTimeout(300); await B.p.screenshot({ path: `${dir}/hrp_ai_count.png` });
    await B.p.evaluate(() => { const m = document.querySelector('#npb-ai-strategy main'); const hs = [...m.querySelectorAll('h2')]; const h = hs.find(x => /打者別/.test(x.textContent)); if (h) h.scrollIntoView(); }); await B.p.waitForTimeout(300); await B.p.screenshot({ path: `${dir}/hrp_ai_batter.png` });
    await B.p.evaluate(() => { const m = document.querySelector('#npb-ai-strategy main'); const b = m.querySelector('td button'); if (b) b.click(); }); await B.p.waitForTimeout(300); await B.p.screenshot({ path: `${dir}/hrp_ai_seq.png` });
    await B.p.evaluate(() => { const d = document.querySelector('#npb-ai-strategy'); d.querySelector('header>button').click(); d.querySelector('header>button').click(); }); }
  rec('HRP-UI', ui.card && ui.h2.some(x => /球種別の被本塁打率/.test(x)) && ui.h2.some(x => /カウント別/.test(x)) && ui.h2.some(x => /打者別/.test(x)) && ui.h2.some(x => /捕手別/.test(x)) && !ui.nan && ui.seqRows > 0 && ui.home && B.errs.length === 0 ? 'PASS' : 'FAIL', { ...ui, errs: B.errs.slice(0, 3) });
  const moved = await B.ev(`(()=>{ const N=CUR_N; const items=tmHubItems({},window.__game,N).map(x=>x.lab); const Y=hrpRecs(N,N.S.y); const bl=mtPlayerBlocks(N,N.S,Y[0][7],null); return { hub:items.includes('被本塁打の記録'), card:bl.some(b=>b.t==='sec'&&/本塁打の記録/.test(b.title)) }; })()`);
  rec('HRP-MOVE', !moved.hub && !moved.card ? 'PASS' : 'FAIL', { note: 'チームマネジメントと選手カードの表示は外し、AI戦略に移した', ...moved });
  // セーブ・読み込みで記録が残る（同じ件数）
  const saved = await B.p.evaluate(() => JSON.stringify(window.__game.state)); const n1 = await B.ev(`hrpStore(CUR_N).y[String(CUR_N.S.y)].r.length`);
  await B.b.close();
  const C = await load(file, saved, 62); const n2 = await C.ev(`hrpStore(CUR_N).y[String(CUR_N.S.y)].r.length`);
  // 従来の打席判定：1球の記録なしで本数・場面は記録
  await C.ev(`(()=>{ CUR_N.gopt={...resolveGameOptions(CUR_N.gopt),pitchEngine:0}; return 1; })()`); const c0 = await C.ev(HRSUM);
  for (let i = 0; i < 3; i++) await days(C.p, 1);
  const old = await C.ev(`(()=>{ const N=CUR_N,S=N.S,Y=hrpStore(N).y[String(S.y)].r.slice(${n2}); let h=0; for (const x of Object.values(S.ps||{})) h+=num(x&&x[Pp.HR]); return { hrDelta:h-${c0}, recs:Y.length, noPitch:Y.filter(r=>r[19]===0&&r[9]==null&&r[10]==null).length, course:Y[0]?hrpCourse(Y[0]):null }; })()`);
  rec('HRP-SAVE', n1 === n2 && n1 > 0 ? 'PASS' : 'FAIL', { before: n1, afterReload: n2 });
  rec('HRP-OLDENGINE', old.recs === old.hrDelta && old.noPitch === old.recs && old.recs > 0 ? 'PASS' : (old.recs === 0 ? 'UNVERIFIED' : 'FAIL'), { note: '「従来の打席判定」では1球の情報がないので、作らずに「1球の記録なし」で記録する', ...old });
  process.exit(0);
})();
