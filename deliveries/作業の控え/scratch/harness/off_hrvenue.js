// 本塁打のラッキーゾーンと空調の記録（O35）。node off_hrvenue.js <html> <md76.json> <out.json> [shotDir]
const { boot, days } = require('./lib'); const fs = require('fs');
const R = {}; let OUT; const rec = (id, status, ev) => { R[id] = { status, evidence: ev }; console.log(id, status, JSON.stringify(ev).slice(0, 700)); fs.writeFileSync(OUT, JSON.stringify(R, null, 1)); };
(async () => {
  const [file, st, out, dir] = process.argv.slice(2); OUT = out; const j = fs.readFileSync(st, 'utf8');
  const B = await boot(file, { seed: 91 }); await B.p.setViewportSize({ width: 390, height: 844 });
  await B.p.evaluate(j => { const G = window.__game; G.state = JSON.parse(j); G.stack = []; G.morningNotes = []; window.__tmEval('openNPB')(G); }, j); await B.p.waitForTimeout(300);
  // 決め方（たくさん作って割合を見る）：ラッキーゾーン・空調・乱数を使わない
  const u = await B.ev(`(()=>{ const N=CUR_N,S=N.S; const C=npbCfg(N); C.lucky='on'; C.ac.G='home'; C.ac.D='in'; const o0=baseballRandom, f0=o0||baseRandom; let n=0; baseballRandom=()=>{n++;return f0();};
    const ps=Object.values(N.L.players).filter(p=>p.pos!=='P'); const run=(home,bh,k)=>{ const out=[]; for(let i=0;i<2000;i++){ const b=ps[i%ps.length], r={c:'HR',z:i%13}; hrdMake(r,b,null,k+i); const side='左中右'[i%3]; out.push(hrdSide({N,S,home},r,side,{T:{id:bh?home:'X'}},b.id)); } return out; };
    const T=run('T',true,'t'), G=run('G',true,'g'), Ga=run('G',false,'ga'), D=run('D',true,'d'), YB=run('YB',true,'y'); const calls=n; baseballRandom=o0;
    const lz=T.filter(h=>h.v.in==='lz'), lzC=lz.filter(h=>h.side==='中').length, lzD=lz.map(h=>h.d); const shr=lz.length/T.length;
    const help=G.filter(h=>h.v.ac.help).length/G.length; const nearF=G.filter(h=>h.v.ac.help).every(h=>h.d<=h.fence+5);
    return { calls, lzShare:shr, expect:hrvLuckyShare(), lzCenter:lzC, lzMin:Math.min(...lzD), lzMax:Math.max(...lzD), allT:T.every(h=>h.v.lz===1&&['lz','st'].includes(h.v.in)), stBeyond:T.filter(h=>h.v.in==='st').every(h=>h.d>=h.fence),
      gHome:G[0].v.ac, gAway:Ga[0].v.ac, d:D[0].v.ac, helpShare:help, helpExpect:1-1/1.15, helpNear:nearF, awayHelp:Ga.filter(h=>h.v.ac.help).length, dHelp:D.filter(h=>h.v.ac.help).length, ybNo:YB.every(h=>!h.v.ac&&!h.v.lz), sides:[...new Set(T.map(h=>h.side))] }; })()`);
  rec('HRV-RULES', u.calls === 0 && Math.abs(u.lzShare - u.expect) < 0.05 && u.lzCenter === 0 && u.lzMin >= 100 && u.lzMax <= 112 && u.allT && u.stBeyond && u.gHome.m === 1.15 && u.gHome.dm === 4 && u.gAway.m === 0.97 && u.gAway.dm < 0 && u.d.m === 0.88 && u.d.dm < -3 && Math.abs(u.helpShare - u.helpExpect) < 0.04 && u.helpNear && u.awayHelp === 0 && u.dHelp === 0 && u.ybNo ? 'PASS' : 'FAIL', { note: 'ラッキーゾーンの割合はゲームの本塁打の出やすさ（×0.85と×1.32）から（センターは0）。空調の倍率は設定と同じ。空調で入るのは倍率が1より大きいときだけで、割合は1−1/倍率。乱数は0回', ...u });
  // 実際の試合：設定をかえて4日進める
  const r0 = await B.ev(`(()=>{ const C=npbCfg(CUR_N); C.lucky='on'; C.ac.G='home'; C.ac.D='in'; return (hrpStore(CUR_N).y[String(CUR_N.S.y)]||{r:[]}).r.length; })()`);
  for (let i = 0; i < 4; i++) await days(B.p, 1);
  const g = await B.ev(`(()=>{ const N=CUR_N,S=N.S,Y=(hrpStore(N).y[String(S.y)]||{r:[]}).r.slice(${r0}); const home=r=>{ const m=/\\/([A-Za-z]+)\\/([A-Za-z]+)$/.exec(String(r[0])); return null; };
    const all=Y.length, withV=Y.filter(r=>r[23]&&Array.isArray(r[22])).length; const lzRecs=Y.filter(r=>r[23]&&r[23].lz), acRecs=Y.filter(r=>r[23]&&r[23].ac);
    const koshien=lzRecs.every(r=>/甲子園/.test(r[23].pk)), domes=acRecs.every(r=>/ドーム/.test(r[23].pk)), noBoth=Y.every(r=>!(r[23]&&r[23].lz&&r[23].ac));
    const lzIn=lzRecs.filter(r=>r[23].in==='lz'); const lzOk=lzIn.every(r=>r[22][0]>=100&&r[22][0]<=112&&r[22][3]!=='中');
    const gHome=acRecs.filter(r=>/東京ドーム/.test(r[23].pk)&&r[23].ac.at==='home').every(r=>r[23].ac.m===1.15), dIn=acRecs.filter(r=>/ナゴヤ/.test(r[23].pk)).every(r=>r[23].ac.m===0.88&&!r[23].ac.help);
    const q=(p5St(S).hrd||[]); return { all, withV, lz:lzRecs.length, lzIn:lzIn.length, ac:acRecs.length, acHelp:acRecs.filter(r=>r[23].ac.help).length, koshien, domes, noBoth, lzOk, gHome, dIn, sample:Y.filter(r=>r[23]&&(r[23].lz||r[23].ac)).slice(0,4).map(r=>[tmName(N,r[8]),r[22],r[23]]) }; })()`);
  rec('HRV-GAMES', g.all > 0 && g.withV === g.all && g.koshien && g.domes && g.noBoth && g.lzOk && g.gHome && g.dIn && g.ac > 0 ? 'PASS' : 'FAIL', { note: '4日分の本塁打すべてに球場の記録。甲子園だけラッキーゾーン、ドームだけ空調。設定どおりの倍率', ...g });
  // 方向は実況の文と同じ：方向が決まったところで書きかわる（記録・飛距離）
  const sd = await B.ev(`(()=>{ const N=CUR_N,S=N.S; const b=Object.values(N.L.players).find(p=>p.pos!=='P'); const out={}; for (const side of ['左','中','右']) { const r={c:'HR',z:4}; hrdMake(r,b,null,'side'+side); const rec=[0,0,0,0,0,0,0,'p',b.id]; r.hrdRec=rec; hrdSide({N,S,home:'YB'},r,side,{T:{id:'YB'}},b.id); out[side]=[rec[22][3], rec[22][0], r.hrd.d]; } return out; })()`);
  rec('HRV-SIDE', ['左', '中', '右'].every(k => sd[k][0] === k && sd[k][1] === sd[k][2]) && sd['中'][1] >= 120 ? 'PASS' : 'FAIL', { note: '記録の方向＝実況の方向（左・中・右）。センターは120m以上', ...sd });
  // 観戦中の「打球」タブ：最後に決まった値（ラッキーゾーンならフェンスはラッキーゾーン）
  const lv = await B.ev(`(()=>{ const N=CUR_N,S=N.S; const ps=Object.values(N.L.players), b=ps.find(p=>p.pos!=='P'), p=ps.find(x=>x.pos==='P'); let r=null,h=null; for (let i=0;i<200&&!(h&&h.v.in==='lz');i++){ r={c:'HR',z:4}; const o=lvBatted(r,b,p); h=hrdSide({N,S,home:'T'},r,'左',{T:{id:'T'}},b.id); var oo=o; } bb8AlignDir(oo,'左本',b,p); return { d:h.d, in:h.v.in, dist:oo.dist, ev:[oo.ev,h.ev], fence:oo.fence, la:[oo.la,h.ang] }; })()`);
  rec('HRV-LIVE', lv.in === 'lz' && lv.dist === lv.d && lv.ev[0] === lv.ev[1] && lv.fence === 99 && lv.la[0] === lv.la[1] ? 'PASS' : 'FAIL', lv);
  // 画面：備考の列・まとめの文・1本の画面
  const ui = await B.p.evaluate(() => window.__tmEval(`(async ()=>{ const ev=window.__tmEval,G=window.__game,sc=G.stack[G.stack.length-1],N=ev('CUR_N'); ev('finalCenter')(sc,N); await new Promise(r=>setTimeout(r,300)); const d=document.querySelector('#npb-ai-strategy'); d.querySelector('#hrp-card').click(); await new Promise(r=>setTimeout(r,300));
    const pick=async t=>{ const sel=[...d.querySelectorAll('.aiui-fbar label')].find(l=>/球団/.test(l.textContent)).querySelector('select'); sel.value=t; sel.onchange(); await new Promise(r=>setTimeout(r,250)); const tb=[...d.querySelectorAll('table')].find(x=>/^日/.test((x.querySelector('th')||{}).textContent||'')); const head=[...tb.querySelectorAll('th')].map(x=>x.textContent); const col=head.indexOf('備考'); return { head:head.includes('備考'), tags:[...tb.querySelectorAll('tbody tr')].map(tr=>tr.children[col]&&tr.children[col].textContent).slice(0,6), note:(d.querySelector('.hrv-note')||{}).textContent||null }; };
    const T=await pick('T'), Gi=await pick('G'); let lines=null; const b=[...d.querySelectorAll('table td button')][0]; if(b){ b.click(); await new Promise(r=>setTimeout(r,250)); lines=[...d.querySelectorAll('.hrv-line')].map(x=>x.textContent); } return { T, G:Gi, lines }; })()`));
  if (dir) await B.p.screenshot({ path: `${dir}/hrv_hr.png` });
  rec('HRV-UI', ui.T.head && ui.G.head && (ui.T.note || ui.G.note) && ui.lines && ui.lines.length >= 1 && /球場/.test(ui.lines[0]) ? 'PASS' : 'FAIL', ui);
  // ラッキーゾーンを撤去すると記録しない
  const off = await B.ev(`(()=>{ const N=CUR_N,S=N.S; npbCfg(N).lucky='off'; const b=Object.values(N.L.players).find(p=>p.pos!=='P'); const r={c:'HR',z:4}; hrdMake(r,b,null,'off'); const h=hrdSide({N,S,home:'T'},r,'左',{T:{id:'T'}},b.id); npbCfg(N).lucky='on'; return { lz:h.v.lz||0, pk:h.v.pk }; })()`);
  rec('HRV-LUCKY-OFF', off.lz === 0 && !/ラッキー/.test(off.pk) ? 'PASS' : 'FAIL', off);
  const sv = await B.ev(`(()=>{ const s=JSON.parse(JSON.stringify(window.__game.state)); const Y=(s.npb.hrp.y[String(s.npb.S.y)]||{r:[]}).r; return { v:Y.filter(r=>r[23]).length }; })()`);
  rec('HRV-SAVE', sv.v >= g.withV ? 'PASS' : 'FAIL', sv);
  rec('PAGE-ERR', B.errs.length === 0 ? 'PASS' : 'FAIL', B.errs.slice(0, 3));
  process.exit(0);
})();
