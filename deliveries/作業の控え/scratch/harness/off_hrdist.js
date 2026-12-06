// 本塁打の飛距離の記録（O34）。node off_hrdist.js <O34.html> <O33.html> <md76.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 700)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
async function load(file, j, seed) { const B = await boot(file, { seed }); await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j); await B.p.waitForTimeout(300); return B; }
const SNAP = `(()=>{ const N=CUR_N,S=N.S; let hr=0,runs=0; for (const a of Object.values(S.ps||{})) hr+=num(a&&a[Pp.HR]); return { done:S.done, st:JSON.stringify(S.st), hr, recs:(hrpStore(N).y[String(S.y)]||{r:[]}).r.length, hrd:JSON.stringify((p5St(S).hrd||[]).map(e=>[e.id,e.d])) }; })()`;
(async () => {
  const [f34, f33, st, out, dir] = process.argv.slice(2); OUT = out; const j = fs.readFileSync(st, 'utf8');
  const B = await load(f34, j, 77);
  // 試合の結果は変わらない：飛距離を決める処理は、試合の乱数を1回も使わない（同じ版でも試合は毎回少し違うので、乱数の呼ばれた回数で確かめる）
  const nr = await B.p.evaluate(() => { const ev = window.__tmEval; return ev(`(()=>{ const o0 = baseballRandom, f0 = o0 || baseRandom; let n = 0; baseballRandom = () => { n++; return f0(); }; const ps = Object.values(CUR_N.L.players), out = []; for (let i = 0; i < 300; i++) { const b = ps[i % ps.length], p = ps[(i * 7) % ps.length]; out.push(hrdMake({ c: 'HR', z: i % 13 }, b, p, 'k' + i).d); } const n1 = n; RND(); const n2 = n; baseballRandom = o0; return { calls: n1, probe: n2 - n1, n: out.length, min: Math.min(...out), max: Math.max(...out), avg: out.reduce((s, v) => s + v, 0) / out.length }; })()`); });
  rec('HRD-NO-RNG', nr.calls === 0 && nr.probe === 1 ? 'PASS' : 'FAIL', { note: '飛距離を300回決めても試合の乱数は0回（数え方が働いていることは、乱数を1回呼んで確かめた）。特大本塁打の処理も、元と同じく乱数を1回使う', ...nr });
  const r0 = await B.ev(`(hrpStore(CUR_N).y[String(CUR_N.S.y)]||{r:[]}).r.length`); const hd0 = await B.ev(`JSON.stringify((p5St(CUR_N.S).hrd||[]).map(e=>[e.id,e.d]))`); await B.ev(`(()=>{ const _t = hrdTake; window.__HT = []; hrdTake = function (id) { const d = _t(id); window.__HT.push([id, d]); return d; }; return 1; })()`);
  for (let i = 0; i < 3; i++) await days(B.p, 1);
  // すべての本塁打に飛距離
  const c = await B.ev(`(()=>{ const N=CUR_N,S=N.S,Y=(hrpStore(N).y[String(S.y)]||{r:[]}).r.slice(${r0}); const has=Y.filter(r=>Array.isArray(r[22])), bad=has.filter(r=>!(r[22][0]>=92&&r[22][0]<=165&&r[22][1]>=130&&r[22][1]<=192&&r[22][2]>=20&&r[22][2]<=40&&['左','中','右'].includes(r[22][3])));
    const cen=has.filter(r=>r[22][3]==='中').map(r=>r[22][0]), ds=has.map(r=>r[22][0]); const P=id=>N.L.players[id]; const hi=has.filter(r=>P(r[8])&&num(P(r[8]).pow)>=75).map(r=>r[22][0]), lo=has.filter(r=>P(r[8])&&num(P(r[8]).pow)<60).map(r=>r[22][0]); const av=L=>L.length?L.reduce((s,v)=>s+v,0)/L.length:null;
    return { n:Y.length, has:has.length, bad:bad.length, min:Math.min(...ds), max:Math.max(...ds), avg:av(ds), cenMin:cen.length?Math.min(...cen):null, sides:{l:has.filter(r=>r[22][3]==='左').length,c:cen.length,r:has.filter(r=>r[22][3]==='右').length}, powHi:av(hi), nHi:hi.length, powLo:av(lo), nLo:lo.length, sample:has.slice(0,3).map(r=>[tmName(N,r[8]),r[22]]) }; })()`);
  rec('HRD-EVERY', c.n > 0 && c.has === c.n && c.bad === 0 && c.cenMin >= 120 && c.avg > 100 && c.avg < 135 && (c.powHi == null || c.powLo == null || c.powHi > c.powLo) ? 'PASS' : 'FAIL', { note: '新しい本塁打は全部、飛距離・打球速度・角度・方向がある。中堅は120m以上。長打力の高い打者ほど遠い', ...c });
  // 特大本塁打の記録（今季）とニュースは、記録した飛距離を使う
  const d = await B.ev(`(()=>{ const N=CUR_N,S=N.S,Y=(hrpStore(N).y[String(S.y)]||{r:[]}).r.slice(${r0}); const old=${hd0}; const now=(p5St(S).hrd||[]).map(e=>[e.id,e.d]); const added=now.filter(e=>!old.some(o=>o[0]===e[0]&&o[1]===e[1])); const okL=added.filter(([id,dd])=>Y.some(r=>r[8]===id&&Array.isArray(r[22])&&r[22][0]===dd)); const news=[...new Set((JSON.stringify(S).match(/推定飛距離[0-9]+メートル/g)||[]))]; const big=Y.filter(r=>Array.isArray(r[22])&&r[22][0]>=150).map(r=>r[22][0]); const newsOk=big.every(dd=>news.includes('推定飛距離'+dd+'メートル')); const HT=window.__HT||[], taken=HT.filter(x=>x[1]!=null), tOk=taken.filter(([id,dd])=>Y.some(r=>r[8]===id&&Array.isArray(r[22])&&r[22][0]===dd)); return { added:added.length, matched:okL.length, calls:HT.length, taken:taken.length, takenOk:tOk.length, top:now.slice(0,5), news, big, newsOk, queueLeft:HRD_Q.length }; })()`);
  rec('HRD-RECORDS', d.taken > 0 && d.takenOk === d.taken && d.taken === d.calls && d.matched === d.added && d.newsOk ? 'PASS' : 'FAIL', { note: '特大本塁打のニュースと記録の処理に渡した飛距離は、すべて記録した飛距離と同じ（本塁打1本ごとに確かめる）。今季の上位12本に入ったものも同じ', ...d });
  // ニュース・記録への受け渡し：その打者の今日の本塁打の飛距離を古い順に使う。前の日までの使われなかった分は使わない
  const q = await B.ev(`(()=>{ const t=num(CUR_N.S.done); HRD_Q.length=0; HRD_Q.push({id:'X1',d:155,t},{id:'X1',d:131,t},{id:'X2',d:140,t:t-3}); const a=hrdTake('X1'), b=hrdTake('X1'), c=hrdTake('X1'), d=hrdTake('X2'); return { a, b, c, d, left:HRD_Q.length }; })()`);
  rec('HRD-QUEUE', q.a === 155 && q.b === 131 && q.c === null && q.d === null && q.left === 0 ? 'PASS' : 'FAIL', { note: '同じ打者の2本は打った順。3日前の使われなかった分は捨てる（別の本塁打の飛距離にしない）', ...q });
  // 観戦中の「打球」タブ：同じ本塁打は何度見ても同じ飛距離
  const e = await B.ev(`(()=>{ const N=CUR_N,ps=Object.values(N.L.players), b=ps.find(p=>p.pos!=='P'&&num(p.pow)>=70), p=ps.find(x=>x.pos==='P'); const r={c:'HR',z:4}; const o1=lvBatted(r,b,p), o2=lvBatted(r,b,p), r2={c:'HR',z:4}, o3=lvBatted(r2,b,p); const h=r.hrd; return { o1:[o1.dist,o1.ev,o1.side], o2:[o2.dist,o2.ev,o2.side], h:[h.d,h.ev,h.side], fresh:[o3.dist], hit:lvBatted({c:'1B'},b,p).dist!==undefined }; })()`);
  rec('HRD-LIVE', JSON.stringify(e.o1) === JSON.stringify(e.o2) && e.o1[0] === e.h[0] && e.o1[1] === e.h[1] ? 'PASS' : 'FAIL', { note: '「打球」タブの本塁打は、記録と同じ飛距離・打球速度・方向（前は見るたびに乱数で変わった）', ...e });
  // 被本塁打の画面：飛距離の列・最長・1本の画面
  const u = await B.p.evaluate(() => window.__tmEval(`(async ()=>{ const ev=window.__tmEval,G=window.__game,sc=G.stack[G.stack.length-1],N=ev('CUR_N'); ev('finalCenter')(sc,N); await new Promise(r=>setTimeout(r,300)); const d=document.querySelector('#npb-ai-strategy'); d.querySelector("#hrp-card").click(); await new Promise(r=>setTimeout(r,300));
    const t=[...d.querySelectorAll('table')].find(x=>/^日/.test((x.querySelector('th')||{}).textContent||'')); const head=[...t.querySelectorAll('th')].map(x=>x.textContent); const col=head.indexOf('飛距離'); const vals=[...t.querySelectorAll('tbody tr')].map(tr=>tr.children[col].textContent); const note=(d.querySelector('.hrd-note')||{}).textContent, badge=(d.querySelector('.hrd-badge')||{}).textContent;
    const b=[...t.querySelectorAll('td button')][0]; let line=null; if(b){ b.click(); await new Promise(r=>setTimeout(r,200)); line=(d.querySelector('.hrd-line')||{}).textContent; } return { head, vals:vals.slice(0,8), dash:vals.filter(v=>v==='—').length, n:vals.length, note, badge, line }; })()`));
  if (dir) await B.p.screenshot({ path: `${dir}/hrd_hr.png` });
  rec('HRD-UI', u.head.includes('飛距離') && u.vals.some(v => /^\d+m$/.test(v)) && /最長/.test(u.note || '') && /最長 \d+m/.test(u.badge || '') && (!u.line || /飛距離 \d+m/.test(u.line)) ? 'PASS' : 'FAIL', { note: 'この版より前の本塁打は「—」', ...u });
  // 保存して読み直しても残る
  const sv = await B.ev(`(()=>{ const G=window.__game; const s=JSON.stringify(G.state); const N=JSON.parse(s).npb; const Y=(N.hrp.y[String(N.S.y)]||{r:[]}).r; return { withD:Y.filter(r=>Array.isArray(r[22])).length }; })()`);
  rec('HRD-SAVE', sv.withD >= c.has ? 'PASS' : 'FAIL', sv);
  rec('PAGE-ERR', B.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.slice(0, 3));
  process.exit(0);
})();
